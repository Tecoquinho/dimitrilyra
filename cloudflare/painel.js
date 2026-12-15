// Servidor do painel (Cloudflare Worker).
//
// Guarda o código de acesso do GitHub e confere a senha. O navegador do Dimitri só recebe uma sessão
// (um comprovante que vence em 14 dias): o código do GitHub nunca sai daqui. Depois de entrar, o painel
// fala com o GitHub por este servidor, que só repassa o que o painel precisa e só no repositório do site.
//
// Configuração (Settings › Variables and Secrets, no painel da Cloudflare):
//   REPO            texto    Tecoquinho/dimitrilyra
//   ALLOWED_ORIGIN  texto    endereço do site, ex.: https://dimitrilyra.vercel.app (vários: separados por vírgula)
//   GITHUB_TOKEN    segredo  código do GitHub (Contents: Read and write)
//   PANEL_PASSWORD  segredo  a senha do Dimitri (use uma frase longa)
//   SESSION_SECRET  segredo  texto aleatório e longo, que assina as sessões
// Vídeos grandes (opcional): um bucket R2 ligado com o nome VIDEOS (wrangler.toml) e
//   VIDEOS_URL      texto    endereço público do bucket, ex.: https://pub-xxxx.r2.dev
// Opcional: um "Rate Limiting" chamado LOGIN_LIMIT limita as tentativas de senha por endereço.

const DAYS = 14;
const enc = new TextEncoder();

const ROUTES = [
  ['GET', /^$/],
  ['GET', /^\/git\/ref\/heads\/main$/],
  ['GET', /^\/git\/(commits|trees|blobs)\/[0-9a-f]{40}$/],
  ['GET', /^\/actions\/runs$/],
  ['GET', /^\/commits\/[0-9a-f]{40}\/status$/],
  ['POST', /^\/git\/(blobs|trees|commits)$/],
  ['PATCH', /^\/git\/refs\/heads\/main$/],
];

const toBase64Url = (bytes) =>
  btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

const sha256 = async (text) => new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(text)));

/** Compara dois textos sem revelar, pelo tempo, onde eles diferem. */
async function same(a, b) {
  const [x, y] = await Promise.all([sha256(a), sha256(b)]);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
}

async function sign(secret, text) {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return toBase64Url(new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(text))));
}

async function createSession(env) {
  const exp = Math.floor(Date.now() / 1000) + DAYS * 86400;
  const payload = toBase64Url(enc.encode(JSON.stringify({ exp })));
  return { session: `${payload}.${await sign(env.SESSION_SECRET, payload)}`, exp };
}

async function validSession(env, header) {
  const [payload, signature] = (header ?? '').replace(/^Bearer /, '').split('.');
  if (!payload || !signature || !(await same(signature, await sign(env.SESSION_SECRET, payload)))) return false;
  try {
    const { exp } = JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/')));
    return Number(exp) > Date.now() / 1000;
  } catch {
    return false;
  }
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') ?? '';
    const allowed = (env.ALLOWED_ORIGIN ?? '').split(',').map((s) => s.trim().replace(/\/$/, '')).filter(Boolean);
    const headers = {
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, OPTIONS',
      'Access-Control-Allow-Headers': 'Authorization, Content-Type, X-GitHub-Api-Version',
      'Access-Control-Max-Age': '86400',
      'Cache-Control': 'no-store',
      Vary: 'Origin',
    };
    const reply = (body, status = 200) =>
      new Response(JSON.stringify(body), { status, headers: { ...headers, 'Content-Type': 'application/json' } });

    // só o site do Dimitri pode falar com este servidor
    if (!allowed.includes(origin)) return new Response(JSON.stringify({ message: 'Origem não permitida.' }), { status: 403 });
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });

    const missing = ['REPO', 'GITHUB_TOKEN', 'PANEL_PASSWORD', 'SESSION_SECRET'].filter((name) => !env[name]);
    if (missing.length) return reply({ message: `O servidor do painel não está configurado: falta ${missing.join(', ')}.` }, 500);

    const url = new URL(request.url);

    if (url.pathname === '/entrar' && request.method === 'POST') {
      if (env.LOGIN_LIMIT) {
        const { success } = await env.LOGIN_LIMIT.limit({ key: request.headers.get('CF-Connecting-IP') ?? 'sem-ip' });
        if (!success) return reply({ message: 'Muitas tentativas. Espere um pouco.' }, 429);
      }
      const { password } = await request.json().catch(() => ({}));
      if (typeof password !== 'string' || !(await same(password.trim(), env.PANEL_PASSWORD.trim()))) {
        await new Promise((resolve) => setTimeout(resolve, 1000)); // desanima quem tenta adivinhar
        return reply({ message: 'Senha incorreta.' }, 401);
      }
      return reply(await createSession(env));
    }

    // ---- vídeos grandes: envio em partes para o R2 ----
    if (url.pathname.startsWith('/videos/')) {
      if (!(await validSession(env, request.headers.get('Authorization')))) return reply({ message: 'Sessão inválida ou vencida.' }, 401);
      if (!env.VIDEOS || !env.VIDEOS_URL) return reply({ message: 'O armazenamento de vídeos ainda não está ligado no servidor do painel.' }, 501);
      const base = env.VIDEOS_URL.replace(/\/$/, '');
      const KEY = /^[a-z0-9][a-z0-9._-]{0,120}\.(mp4|m4v|mov|webm)$/;
      const MAX = 1.5 * 1024 * 1024 * 1024;
      const body = request.method === 'POST' ? await request.json().catch(() => ({})) : {};

      if (url.pathname === '/videos/iniciar' && request.method === 'POST') {
        const name = String(body.name ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9.]+/g, '-').replace(/^-+/, '');
        const key = `${Date.now().toString(36)}-${name}`.slice(0, 120);
        if (!KEY.test(key)) return reply({ message: 'Use um arquivo .mp4, .mov ou .webm.' }, 400);
        const upload = await env.VIDEOS.createMultipartUpload(key, { httpMetadata: { contentType: String(body.type || 'video/mp4') } });
        return reply({ key, id: upload.uploadId, url: `${base}/${key}` });
      }

      const key = url.searchParams.get('key') ?? body.key ?? '';
      const id = url.searchParams.get('id') ?? body.id ?? '';

      if (url.pathname === '/videos/parte' && request.method === 'PUT') {
        const n = Number(url.searchParams.get('n'));
        if (!KEY.test(key) || !id || !Number.isInteger(n) || n < 1 || n > 10000) return reply({ message: 'Pedido inválido.' }, 400);
        const part = await env.VIDEOS.resumeMultipartUpload(key, id).uploadPart(n, await request.arrayBuffer());
        return reply({ partNumber: part.partNumber, etag: part.etag });
      }

      if (url.pathname === '/videos/concluir' && request.method === 'POST') {
        if (!KEY.test(key) || !id || !Array.isArray(body.parts)) return reply({ message: 'Pedido inválido.' }, 400);
        const object = await env.VIDEOS.resumeMultipartUpload(key, id).complete(body.parts);
        if (object.size > MAX) {
          await env.VIDEOS.delete(key);
          return reply({ message: 'O vídeo passa de 1,5 GB e foi recusado.' }, 413);
        }
        return reply({ url: `${base}/${key}` });
      }

      if (url.pathname === '/videos/abortar' && request.method === 'POST') {
        if (KEY.test(key) && id) await env.VIDEOS.resumeMultipartUpload(key, id).abort().catch(() => {});
        return reply({ ok: true });
      }

      // só apaga o que está neste bucket
      if (url.pathname === '/videos/apagar' && request.method === 'POST') {
        const target = String(body.url ?? '');
        const name = target.startsWith(`${base}/`) ? target.slice(base.length + 1) : '';
        if (KEY.test(name)) await env.VIDEOS.delete(name);
        return reply({ ok: true });
      }
      return reply({ message: 'Não encontrado.' }, 404);
    }

    const prefix = `/gh/repos/${env.REPO}`;
    if (url.pathname.startsWith(`${prefix}`) && (url.pathname === prefix || url.pathname[prefix.length] === '/')) {
      if (!(await validSession(env, request.headers.get('Authorization')))) return reply({ message: 'Sessão inválida ou vencida.' }, 401);
      const rest = url.pathname.slice(prefix.length);
      if (!ROUTES.some(([method, pattern]) => method === request.method && pattern.test(rest))) {
        return reply({ message: 'Este pedido não é permitido pelo servidor do painel.' }, 403);
      }
      const upstream = await fetch(`https://api.github.com/repos/${env.REPO}${rest}${url.search}`, {
        method: request.method,
        headers: {
          Accept: 'application/vnd.github+json',
          Authorization: `Bearer ${env.GITHUB_TOKEN}`,
          'Content-Type': 'application/json',
          'User-Agent': 'painel-do-site',
          'X-GitHub-Api-Version': '2022-11-28',
        },
        body: request.method === 'GET' ? undefined : await request.text(),
      });
      // o código guardado aqui venceu: o problema não é da sessão do Dimitri
      if (upstream.status === 401) {
        return reply({ message: 'O código do GitHub guardado no servidor venceu. Quem cuida do site precisa trocá-lo na Cloudflare.' }, 502);
      }
      return new Response(upstream.body, { status: upstream.status, headers: { ...headers, 'Content-Type': 'application/json' } });
    }

    return reply({ message: 'Não encontrado.' }, 404);
  },
};

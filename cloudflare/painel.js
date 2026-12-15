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
      'Access-Control-Allow-Methods': 'GET, POST, PATCH, OPTIONS',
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

// O que as telas do painel têm em comum: avisos, imagens, gravação e a "foto" atual do repositório.
import { parse, stringify } from 'yaml';
import { ApiError, github, type Change } from './github';

export type Text = { pt: string; en?: string };

export const $ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) => root.querySelector<T>(sel)!;
export const $$ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) => [...root.querySelectorAll<T>(sel)];
export const repo = document.body.dataset.repo!;
/** Endereço do servidor do painel (Cloudflare). Vazio = entra com o código do GitHub, sem servidor. */
export const server = (document.body.dataset.server ?? '').replace(/\/$/, '');

export const CONFIG = 'src/data/config.json';
export const TEXTS = 'src/data/texts.json';

// ---------- elementos e avisos ----------
export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs: Record<string, string> = {},
  ...children: (Node | string)[]
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
  el.append(...children);
  return el;
}

export function button(label: string, onClick: () => void, attrs: Record<string, string> = {}) {
  const el = h('button', { type: 'button', ...attrs }, label);
  el.addEventListener('click', onClick);
  return el;
}

export function say(message: string, kind: 'info' | 'ok' | 'error' = 'info', link?: string) {
  const status = $('[data-status]');
  status.textContent = message;
  status.dataset.kind = kind;
  if (link) status.append(' ', h('a', { href: link, target: '_blank', rel: 'noopener' }, 'Abrir o site ↗'));
}

function explain(error: unknown) {
  if (error instanceof TypeError) return `Não consegui falar com ${server ? 'o servidor do painel' : 'o GitHub'}. Confira a internet e tente de novo.`;
  if (!(error instanceof ApiError)) return (error as Error).message;
  if (error.status === 401) return server ? 'A sessão venceu. Entre de novo com a senha.' : 'Código de acesso inválido ou vencido.';
  if (error.status === 403) {
    if (/rate limit/i.test(error.message)) return 'O limite de uso do GitHub foi atingido. Espere alguns minutos e tente de novo.';
    return `O GitHub não deixou gravar com este código (${error.message}). Ele precisa ter sido criado na conta dona do site, com o repositório dimitrilyra escolhido e a permissão Contents: Read and write.`;
  }
  if (error.status === 404) return 'O código não dá acesso ao repositório do site.';
  return `O GitHub recusou o pedido (${error.status}): ${error.message}`;
}

// ---------- alterações não salvas ----------
export const state = { dirty: false };
export const touch = () => (state.dirty = true);
export const discard = () => !state.dirty || (confirm('Descartar o que você mudou e não salvou?') && !(state.dirty = false));

/** Tela de progresso no meio da página, para tarefas demoradas (envio de vídeo). */
export const overlay = (() => {
  const box = $('[data-overlay]');
  const part = (name: string) => $(`[data-overlay-${name}]`, box);
  let cancel: (() => void) | undefined;
  const hold = (e: BeforeUnloadEvent) => e.preventDefault();
  part('cancel').addEventListener('click', () => cancel?.());
  return {
    open(title: string, file: string, onCancel: () => void) {
      cancel = onCancel;
      part('title').textContent = title;
      part('file').textContent = file;
      part('cancel').hidden = false;
      box.classList.remove('plain');
      this.set(0, '');
      box.hidden = false;
      window.addEventListener('beforeunload', hold);
      part('cancel').focus();
    },
    /** Espera sem medida (entrar no painel): só o círculo girando e uma frase. */
    wait(title: string, detail = '') {
      cancel = undefined;
      part('title').textContent = title;
      part('file').textContent = '';
      part('detail').textContent = detail;
      box.classList.add('plain');
      box.hidden = false;
    },
    /** `fraction` de 0 a 1; `detail` é a linha pequena (megabytes, velocidade, tempo que falta). */
    set(fraction: number, detail: string) {
      const pct = Math.round(Math.min(Math.max(fraction, 0), 1) * 100);
      part('bar').style.width = `${pct}%`;
      part('pct').textContent = `${pct}%`;
      part('track').setAttribute('aria-valuenow', String(pct));
      part('detail').textContent = detail;
    },
    /** Na reta final não dá para medir: tira o botão de cancelar e avisa. */
    finishing(text: string) {
      part('title').textContent = text;
      part('cancel').hidden = true;
      this.set(1, '');
    },
    close() {
      box.hidden = true;
      box.classList.remove('plain');
      cancel = undefined;
      window.removeEventListener('beforeunload', hold);
    },
  };
})();

export function show(view: string) {
  $$('[data-view]').forEach((s) => (s.hidden = s.dataset.view !== view));
  const out = view === 'login';
  $('[data-logout]').hidden = out;
  $('[data-tabs]').hidden = out;
  const tab = view === 'preview' || view === 'work' ? 'works' : view;
  $$('[data-tab]').forEach((b) => b.setAttribute('aria-current', String(b.dataset.tab === tab)));
  document.body.classList.toggle('previewing', view === 'preview');
  window.scrollTo(0, 0);
}

// ---------- repositório ----------
export let api: ReturnType<typeof github>;
/** O código em uso nesta sessão (a tela de senha precisa dele para cifrar). */
export let currentToken = '';
export const connect = (token: string) => {
  currentToken = token;
  api = github(token, repo, 'main', server ? `${server}/gh` : undefined);
};

/** A versão do repositório que está na tela: o commit e todos os arquivos. */
export let snapshot: { commit: string; files: Map<string, string> } = { commit: '', files: new Map() };

export async function refresh() {
  const head = await api.head();
  const entries = await api.tree(head.tree);
  snapshot = { commit: head.commit, files: new Map(entries.filter((e) => e.type === 'blob').map((e) => [e.path, e.sha])) };
}

export const read = async (path: string) => {
  const sha = snapshot.files.get(path);
  return sha ? api.read(sha) : undefined;
};

/** Endereço de um arquivo do repositório, para mostrar imagens já gravadas. */
export const raw = (path: string) => `https://raw.githubusercontent.com/${repo}/${snapshot.commit}/${path}`;

export type Item = { slug: string; data: Record<string, any>; body: string };

/** Lê as pastas de uma coleção (cada uma com um index.md). */
export async function folder(root: string): Promise<Item[]> {
  const pattern = new RegExp(`^${root}/([^/]+)/index\\.md$`);
  const slugs = [...snapshot.files.keys()].flatMap((path) => pattern.exec(path)?.[1] ?? []);
  return Promise.all(
    slugs.map(async (slug) => {
      const text = (await read(`${root}/${slug}/index.md`))!;
      const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
      return { slug, data: match ? (parse(match[1]!) ?? {}) : {}, body: match?.[2] ?? '' };
    }),
  );
}

export const filesIn = (dir: string) => [...snapshot.files.keys()].filter((path) => path.startsWith(`${dir}/`));

// ---------- conteúdo ----------
export const clean = (path: unknown) => String(path ?? '').replace(/^\.\//, '');
export const pt = (value: unknown) => (typeof value === 'object' && value ? (value as Text).pt : String(value ?? ''));
export const en = (value: unknown) => (typeof value === 'object' && value ? ((value as Text).en ?? '') : '');
export const both = (ptText: string, enText: string): Text => (enText ? { pt: ptText, en: enText } : { pt: ptText });

export const slugify = (title: string, fallback = 'trabalho') =>
  title
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || fallback;

export function freeSlug(title: string, taken: string[], fallback?: string) {
  const base = slugify(title, fallback);
  let slug = base;
  for (let n = 2; taken.includes(slug); n++) slug = `${base}-${n}`;
  return slug;
}

const toBase64 = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1]!);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });

/** Um arquivo qualquer (vídeo, por exemplo) a gravar, sem mexer no conteúdo. */
export const binaryFile = async (path: string, blob: Blob): Promise<Change> => ({ path, content: await toBase64(blob) });

/** Um arquivo de texto a gravar. */
export const textFile = async (path: string, text: string): Promise<Change> => ({ path, content: await toBase64(new Blob([text])) });

export const jsonFile = (path: string, data: unknown) => textFile(path, `${JSON.stringify(data, null, 2)}\n`);

export function markdownFile(path: string, data: unknown, body: string) {
  const yaml = stringify(JSON.parse(JSON.stringify(data)), { defaultStringType: 'QUOTE_DOUBLE', defaultKeyType: 'PLAIN', lineWidth: 0 });
  return textFile(path, `---\n${yaml}---\n${body}`);
}

/**
 * Reduz a imagem e salva em JPEG: o repositório fica leve e os dados da câmera não vão junto.
 * Com `crop`, recorta no centro para o tamanho exato.
 */
export async function imageFile(path: string, file: File, crop?: [number, number]): Promise<Change> {
  say(`Preparando ${file.name}…`);
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' }).catch(() => {
    throw new Error(`Não consegui abrir "${file.name}". Use JPG, PNG ou WebP.`);
  });
  const scale = crop ? Math.max(crop[0] / bitmap.width, crop[1] / bitmap.height) : Math.min(1, 2400 / Math.max(bitmap.width, bitmap.height));
  const [w, ht] = [bitmap.width * scale, bitmap.height * scale];
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = crop ?? [Math.round(w), Math.round(ht)];
  const ctx = canvas.getContext('2d')!;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, (canvas.width - w) / 2, (canvas.height - ht) / 2, w, ht);
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/jpeg', 0.86));
  if (!blob) throw new Error(`Não consegui converter "${file.name}".`);
  return { path, content: await toBase64(blob) };
}

// ---------- tarefas e gravação ----------
const busy = (on: boolean) => $$<HTMLButtonElement>('main button, [data-tabs] button').forEach((b) => (b.disabled = on));

let unauthorized = () => {};
export const onUnauthorized = (fn: () => void) => (unauthorized = fn);

/** Roda uma tarefa com os botões travados e mostra o erro, se houver. */
export async function act(task: () => unknown) {
  busy(true);
  try {
    await task();
  } catch (error) {
    // código vencido ou errado: esquece o que estava guardado e volta para a entrada
    if (error instanceof ApiError && error.status === 401) unauthorized();
    say(explain(error), 'error');
  } finally {
    busy(false);
    $$<HTMLButtonElement>('[data-off]').forEach((b) => (b.disabled = true));
  }
}

let watch = 0;
export const stopWatching = () => clearInterval(watch);

function follow(sha: string) {
  stopWatching();
  let tries = 0;
  watch = window.setInterval(async () => {
    // a publicação pode ser vista de dois jeitos: pelo GitHub Actions ou pelo aviso que a Vercel deixa no commit
    const run = await api.run(sha).catch(() => undefined);
    const check = await api.status(sha).catch(() => undefined);
    const checked = check && check.statuses.length > 0 ? check.state : undefined;
    const failed = (run?.status === 'completed' && !['success', 'cancelled'].includes(run.conclusion ?? '')) || checked === 'failure' || checked === 'error';
    const done = (run?.status === 'completed' && run.conclusion === 'success') || checked === 'success';
    if (done || failed) {
      stopWatching();
      if (done) say('Pronto, o site foi atualizado.', 'ok', document.body.dataset.site);
      else say('A atualização do site falhou. Avise quem cuida do site.', 'error');
    } else if (++tries >= 36) {
      stopWatching();
      say('Não consegui confirmar que o site foi atualizado. Confira em alguns minutos.', 'info', document.body.dataset.site);
    }
  }, 10000);
}

/** Grava um commit, relê o repositório (chamando `reload`) e acompanha a publicação. */
export async function publish(message: string, changes: Change[], reload: () => Promise<void>) {
  say('Gravando…');
  const sha = await api.commit(message, changes);
  state.dirty = false;
  await reload();
  say('Salvo. O site está sendo atualizado e leva cerca de 2 minutos.');
  follow(sha);
}

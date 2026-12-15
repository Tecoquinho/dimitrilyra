// Arquivos de vídeo enviados pelo painel: conferência e gravação em public/videos.
import { act, binaryFile, button, currentToken, h, say, server, touch } from './core';
import type { Change } from './github';

/** Até este tamanho o vídeo vai para o próprio site (GitHub); acima, para o armazenamento de vídeos (R2). */
export const SITE_LIMIT_MB = 25;
export const MAX_VIDEO_MB = 1024;
const PART = 20 * 1024 * 1024;
const EXT = /\.(mp4|m4v|mov|webm)$/i;

export const videoExt = (file: File) => EXT.exec(file.name)?.[0].toLowerCase() ?? '';

/** Confere o formato, o tamanho e se o navegador consegue tocar. Lança um erro com a explicação. */
export async function checkVideoFile(file: File) {
  const name = `"${file.name}"`;
  if (!videoExt(file)) throw new Error(`${name} não é um vídeo que o site toca. Use .mp4 (ideal), .mov em H.264 ou .webm.`);
  const mb = file.size / 1024 / 1024;
  if (mb > MAX_VIDEO_MB) {
    throw new Error(
      `${name} tem ${mb.toFixed(0)} MB e o limite é 1 GB. Exporte um MP4 (H.264) mais leve, ou suba no YouTube e cole o link.`,
    );
  }
  const url = URL.createObjectURL(file);
  try {
    await new Promise<void>((ok, fail) => {
      const video = document.createElement('video');
      video.preload = 'auto';
      video.muted = true;
      const timer = setTimeout(fail, 15000, new Error('timeout'));
      video.onloadeddata = () => (clearTimeout(timer), video.videoWidth ? ok() : fail(new Error('sem imagem')));
      video.onerror = () => (clearTimeout(timer), fail(new Error('erro')));
      video.src = url;
    });
  } catch {
    throw new Error(
      `${name} não toca no navegador. ProRes e alguns .mov não tocam: exporte um MP4 (H.264) ou suba no YouTube e cole o link.`,
    );
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Um vídeo que o painel enviou (arquivo do site ou do armazenamento de vídeos), não um link do Vimeo/YouTube. */
export const isStoredVideo = (url: string) => Boolean(repoPath(url)) || (/^https?:\/\//i.test(url) && EXT.test(new URL(url).pathname));

async function call(path: string, init: RequestInit = {}) {
  const res = await fetch(`${server}/videos/${path}`, { ...init, headers: { Authorization: `Bearer ${currentToken}`, ...(init.headers ?? {}) } });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.message ?? `O armazenamento de vídeos respondeu com erro (${res.status}).`);
  return body;
}

/** Envia o arquivo em partes para o R2 e devolve o endereço público. */
async function toStorage(file: File): Promise<string> {
  if (!server) throw new Error('Arquivos acima de 25 MB precisam do servidor do painel, que não está ligado.');
  const start = await call('iniciar', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: file.name, type: file.type || 'video/mp4' }),
  });
  try {
    const parts: unknown[] = [];
    const total = Math.ceil(file.size / PART);
    for (let n = 1; n <= total; n++) {
      say(`Enviando ${file.name}: ${Math.round(((n - 1) / total) * 100)}%…`);
      parts.push(await call(`parte?key=${encodeURIComponent(start.key)}&id=${encodeURIComponent(start.id)}&n=${n}`, { method: 'PUT', body: file.slice((n - 1) * PART, n * PART) }));
    }
    say(`Terminando o envio de ${file.name}…`);
    const done = await call('concluir', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key: start.key, id: start.id, parts }),
    });
    return done.url as string;
  } catch (error) {
    await call('abortar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key: start.key, id: start.id }) }).catch(() => {});
    throw error;
  }
}

/**
 * Envia o vídeo: arquivos leves vão para o próprio site (junto com a publicação), os pesados para o R2.
 * `change` só existe no primeiro caso.
 */
export async function sendVideo(name: string, file: File): Promise<{ change?: Change; url: string }> {
  if (file.size <= SITE_LIMIT_MB * 1024 * 1024) {
    const stored = `${name}${videoExt(file)}`;
    return { change: await binaryFile(`public/videos/${stored}`, file), url: `/videos/${stored}` };
  }
  return { url: await toStorage(file) };
}

/** Apaga do R2 os vídeos que deixaram de ser usados (os do site saem junto com a publicação). Falhas não travam nada. */
export async function forgetVideos(urls: string[]) {
  for (const url of urls) {
    if (/^https?:\/\//i.test(url) && server) {
      await call('apagar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url }) }).catch(() => {});
    }
  }
}

/** Caminho do arquivo no repositório para um endereço /videos/…; undefined se não for um arquivo do site. */
export const repoPath = (value: string) => (value.startsWith('/videos/') ? `public${value}` : undefined);

export const VIDEO_ACCEPT = '.mp4,.m4v,.mov,.webm,video/mp4,video/quicktime,video/webm';

export type VideoRow = { title: string; link: string; stored: string; file?: File | undefined };

/** Lista de vídeos de um trabalho: cada um com título opcional, link ou arquivo; dá para mudar a ordem e tirar. */
export function videoList(root: HTMLElement) {
  let data: VideoRow[] = [];
  const list = h('div', { class: 'rows' });
  const add = button('+ Vídeo', () => {
    data.push({ title: '', link: '', stored: '' });
    touch();
    paint();
  });
  root.replaceChildren(list, add);

  const paint = () =>
    list.replaceChildren(
      ...data.map((row, i) => {
        const title = h('input', { placeholder: 'Ex.: Filme 1 (30 s)' });
        title.value = row.title;
        title.addEventListener('input', () => (row.title = title.value));

        const link = h('input', { type: 'url', placeholder: 'https://vimeo.com/…' });
        link.value = row.link;
        link.addEventListener('input', () => (row.link = link.value));

        const file = h('input', { type: 'file', accept: VIDEO_ACCEPT });
        const hint = h('p', { class: 'hint' }, row.stored ? 'Já há um arquivo enviado. Escolha outro para trocar.' : '');
        file.addEventListener('change', () => {
          const chosen = file.files?.[0];
          row.file = undefined;
          hint.textContent = row.stored ? 'Já há um arquivo enviado. Escolha outro para trocar.' : '';
          if (!chosen) return;
          void act(async () => {
            try {
              await checkVideoFile(chosen);
            } catch (error) {
              file.value = '';
              throw error;
            }
            say('');
            row.file = chosen;
            hint.textContent = `${chosen.name}: pronto para enviar ✓`;
            touch();
          });
        });

        const tools = h('div', { class: 'row-tools' });
        if (i > 0) {
          tools.append(
            button('↑', () => {
              [data[i - 1], data[i]] = [data[i]!, data[i - 1]!];
              touch();
              paint();
            }, { 'aria-label': 'Subir' }),
          );
        }
        tools.append(
          button('×', () => {
            data.splice(i, 1);
            touch();
            paint();
          }, { 'aria-label': 'Remover' }),
        );
        return h(
          'div',
          { class: 'item video-item' },
          h('label', {}, 'Título (opcional)', title),
          h('label', {}, 'Link (Vimeo ou YouTube)', link),
          h('label', {}, 'Ou o arquivo (.mp4 ou .mov, até 1 GB)', file),
          hint,
          tools,
        );
      }),
    );

  return {
    /** Endereços já gravados: /videos/… vira "arquivo enviado"; o resto é link. */
    reset(videos: { title?: string; url: string }[]) {
      data = videos.map((v) => ({ title: v.title ?? '', link: isStoredVideo(v.url) ? '' : v.url, stored: isStoredVideo(v.url) ? v.url : '' }));
      paint();
    },
    rows: () => data,
  };
}

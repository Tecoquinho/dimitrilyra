// Arquivos de vídeo enviados pelo painel: conferência e gravação em public/videos.
import { act, binaryFile, button, h, say, touch } from './core';
import type { Change } from './github';

export const MAX_VIDEO_MB = 25;
const EXT = /\.(mp4|m4v|mov|webm)$/i;

export const videoExt = (file: File) => EXT.exec(file.name)?.[0].toLowerCase() ?? '';

/** Confere o formato, o tamanho e se o navegador consegue tocar. Lança um erro com a explicação. */
export async function checkVideoFile(file: File) {
  const name = `"${file.name}"`;
  if (!videoExt(file)) throw new Error(`${name} não é um vídeo que o site toca. Use .mp4 (ideal), .mov em H.264 ou .webm.`);
  const mb = file.size / 1024 / 1024;
  if (mb > MAX_VIDEO_MB) {
    throw new Error(
      `${name} tem ${mb.toFixed(0)} MB e o limite aqui é ${MAX_VIDEO_MB} MB. ProRes e arquivos pesados não cabem: exporte um MP4 (H.264) mais leve, ou suba no Vimeo e cole o link.`,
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
      `${name} não toca no navegador. ProRes e alguns .mov não tocam: exporte um MP4 (H.264) ou suba no Vimeo e cole o link.`,
    );
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Grava o vídeo em public/videos e devolve o endereço que o site usa. */
export async function videoChange(name: string, file: File): Promise<{ change: Change; path: string }> {
  const file_ = `${name}${videoExt(file)}`;
  return { change: await binaryFile(`public/videos/${file_}`, file), path: `/videos/${file_}` };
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
          h('label', {}, 'Ou o arquivo (.mp4 ou .mov, até 25 MB)', file),
          hint,
          tools,
        );
      }),
    );

  return {
    /** Endereços já gravados: /videos/… vira "arquivo enviado"; o resto é link. */
    reset(videos: { title?: string; url: string }[]) {
      data = videos.map((v) => ({ title: v.title ?? '', link: repoPath(v.url) ? '' : v.url, stored: repoPath(v.url) ? v.url : '' }));
      paint();
    },
    rows: () => data,
  };
}

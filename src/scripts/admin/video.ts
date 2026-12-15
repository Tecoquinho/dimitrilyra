// Arquivos de vídeo enviados pelo painel: conferência e gravação em public/videos.
import { binaryFile } from './core';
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

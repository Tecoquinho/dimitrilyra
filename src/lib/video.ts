/** Converte um link do Vimeo ou YouTube no endereço do player; '' quando não reconhece. */
export function embedUrl(url: string) {
  const vimeo = url.match(/vimeo\.com\/(?:video\/)?(\d+)(?:\/(\w+))?/);
  if (vimeo) return `https://player.vimeo.com/video/${vimeo[1]}?autoplay=1${vimeo[2] ? `&h=${vimeo[2]}` : ''}`;
  const yt = url.match(/(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{11})/);
  if (yt) return `https://www.youtube-nocookie.com/embed/${yt[1]}?autoplay=1&rel=0`;
  return '';
}

/** Arquivo de vídeo que toca direto no navegador (enviado pelo painel ou um link direto). */
export const isVideoFile = (url: string) => /\.(mp4|m4v|mov|webm)(\?|#|$)/i.test(url);

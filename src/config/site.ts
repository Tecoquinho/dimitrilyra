// Dados do site. O que o painel (/admin/) altera fica em src/data/config.json;
// tudo o que estiver vazio ('') aparece como "em breve".
import data from '../data/config.json';

export const site = {
  ...data,
  /** Seções da página Sobre escondidas pelo painel: 'skills', 'timeline' ou 'tools'. */
  hideSections: (data.hideSections ?? []) as string[],
  // a função e a assinatura, em cada idioma, ficam em src/i18n/ui.ts (textos do painel)

  /** Repositório onde o painel grava as mudanças. */
  repo: 'Tecoquinho/dimitrilyra',

  /** Preenchido automaticamente na publicação (ver astro.config.mjs). */
  url: (import.meta.env.SITE ?? '').replace(/\/$/, ''),

  showreel: {
    /** Link do Vimeo ou YouTube, ou arquivo em /videos/ enviado pelo painel, aberto pelo botão "Assistir ao showreel". */
    video: data.showreel.startsWith('/') ? import.meta.env.BASE_URL.replace(/\/$/, '') + data.showreel : data.showreel,
    /** Opcional: loop curto sem som na capa, ex.: '/videos/reel.mp4' (arquivo em public/videos). */
    loop: '',
  },
};

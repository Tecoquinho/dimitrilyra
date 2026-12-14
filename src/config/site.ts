// Dados do site. Edite aqui: tudo o que estiver vazio ('') aparece como "em breve".
export const site = {
  name: 'Dimitri Lyra',
  // a função e a assinatura, em cada idioma, ficam em src/i18n/ui.ts

  /** true = mostra o aviso de conteúdo demonstrativo e pede aos buscadores que não indexem. */
  demo: true,

  /** TV antiga: moldura simples, ruído na imagem e troca de canal entre páginas. false desliga. */
  tv: true,

  /** Preenchido automaticamente na publicação (ver astro.config.mjs). */
  url: (import.meta.env.SITE ?? '').replace(/\/$/, ''),

  email: '',
  /** Só números, com país e DDD, ex.: '5521999999999'. */
  whatsapp: '',

  social: {
    instagram: '',
    behance: '',
    vimeo: '',
    linkedin: '',
  },

  showreel: {
    /** Link do Vimeo ou YouTube, aberto pelo botão "Assistir ao showreel". */
    video: '',
    /** Opcional: loop curto sem som na capa, ex.: '/videos/reel.mp4' (arquivo em public/videos). */
    loop: '',
  },

  /** Lista provisória: confirme o que você realmente usa. */
  tools: ['Midjourney', 'Runway', 'Kling', 'Veo', 'ComfyUI', 'Magnific', 'After Effects', 'DaVinci Resolve'],
};

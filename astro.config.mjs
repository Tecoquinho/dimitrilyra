import { defineConfig } from 'astro/config';

export default defineConfig({
  // A publicação no GitHub Pages informa o endereço por estas variáveis; no computador, fica na raiz.
  site: process.env.SITE_URL || undefined,
  base: process.env.BASE_PATH || '/',
  trailingSlash: 'always',
  compressHTML: true, // preserva os espaços entre linhas de texto
  devToolbar: { enabled: false },
});

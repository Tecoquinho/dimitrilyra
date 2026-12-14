// Cria a pasta de um projeto novo:  npm run novo-projeto -- "Nome do Projeto"
import { copyFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const name = process.argv.slice(2).join(' ').trim();
const slug = name
  .normalize('NFD')
  .replace(/[̀-ͯ]/g, '')
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/^-|-$/g, '');

if (!slug) {
  console.error('Informe o nome: npm run novo-projeto -- "Nome do Projeto"');
  process.exit(1);
}
const dir = join(root, 'src', 'content', 'projects', slug);
if (existsSync(dir)) {
  console.error(`Já existe: ${dir}`);
  process.exit(1);
}

mkdirSync(dir, { recursive: true });
copyFileSync(join(root, 'public', 'og.jpg'), join(dir, 'capa.jpg'));
const q = JSON.stringify;
writeFileSync(
  join(dir, 'index.md'),
  `---
title: { pt: ${q(name)}, en: ${q(name)} }
category: publicidade   # publicidade | filme | autoral | imagem
year: ${new Date().getFullYear()}
order: 10               # menor aparece primeiro
featured: false         # true = capa e destaques da Home
draft: true             # apague esta linha (ou use false) para publicar
format: '16:9'
# client: "Nome do cliente"
cover: ./capa.jpg       # substitua o arquivo capa.jpg pelo seu quadro
# gallery: [./01.jpg, ./02.jpg]
# reference: ./referencia.jpg
video: ""               # link do Vimeo ou YouTube
scene: { pt: "INT. LUGAR — HORA", en: "INT. PLACE — TIME" }
line: { pt: "A cena em uma frase.", en: "The scene in one sentence." }
description: { pt: "Sobre o projeto.", en: "About the project." }
role: { pt: "Sua participação", en: "Your role" }
tools: []
credits:
  - { role: { pt: "Direção", en: "Direction" }, name: "Dimitri Lyra" }
---
`,
);
console.log(`Projeto criado em src/content/projects/${slug}/`);
console.log('1) troque capa.jpg  2) edite index.md  3) mude draft para false');

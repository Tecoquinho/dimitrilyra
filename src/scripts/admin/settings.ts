// Aba "Ajustes": contatos, imagens, categorias e opções do site (src/data/config.json).
import initial from '../../data/config.json';
import { embedUrl } from '../../lib/video';
import { $, act, CONFIG, h, imageFile, jsonFile, publish, raw, read, slugify, freeSlug, touch } from './core';
import type { Change } from './github';
import { usedCategories, workList } from './works';
import { imagePicker, rows } from './widgets';

const PORTRAIT = 'src/assets/retrato.jpg';
const SHARE = 'public/og.jpg';

/** Os ajustes atuais, relidos do repositório a cada carga. */
export let config: typeof initial = initial;

const form = $<HTMLFormElement>('[data-settings]');
const field = <T extends Element = HTMLInputElement>(name: string) => form.elements.namedItem(name) as unknown as T;
const value = (name: string) => field(name).value.trim();
const portrait = imagePicker($('[data-pick="portrait"]'));
const share = imagePicker($('[data-pick="share"]'));
const categories = rows($('[data-categories]'), [{ label: 'Nome' }, { label: 'Em inglês', lang: 'en' }], {
  add: '+ Categoria',
  removable: (id) => (usedCategories().has(id) ? 'Há trabalhos nesta categoria. Mude a categoria deles antes de removê-la.' : undefined),
});

export async function readConfig() {
  const text = await read(CONFIG);
  config = text ? { ...initial, ...JSON.parse(text) } : initial;
}

/** Preenche a tela. Chamar depois de carregar os trabalhos. */
export function fillSettings() {
  for (const name of ['name', 'email', 'whatsapp', 'showreel'] as const) field(name).value = config[name];
  for (const name of ['instagram', 'behance', 'vimeo', 'linkedin'] as const) field(name).value = config.social[name];
  field('tools').value = config.tools.join(', ');
  field('demo').checked = config.demo;
  field('tv').checked = config.tv;
  field<HTMLSelectElement>('processWork').replaceChildren(
    h('option', { value: '' }, 'O primeiro da lista'),
    ...workList().map((w) => h('option', { value: w.slug }, w.title)),
  );
  field('processWork').value = workList().some((w) => w.slug === config.processWork) ? config.processWork : '';
  categories.reset(config.categories.map((c) => [c.pt, c.en]), config.categories.map((c) => c.id));
  portrait.reset(raw(PORTRAIT));
  share.reset(raw(SHARE));
}

/** Aceita o link completo ou só o @usuario. */
function link(name: string, profile: string) {
  const text = value(name);
  if (!text) return '';
  if (text.startsWith('@')) return profile + text.slice(1);
  const url = /^https?:\/\//i.test(text) ? text : `https://${text}`;
  if (!URL.canParse(url) || !new URL(url).hostname.includes('.')) throw new Error(`O link de ${name} não parece um endereço.`);
  return url;
}

async function save(after: () => Promise<void>) {
  if (!value('name')) throw new Error('Preencha o nome do site.');
  const email = value('email');
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('O e-mail parece incompleto.');
  const whatsapp = value('whatsapp').replace(/\D/g, '');
  if (whatsapp && whatsapp.length < 10) throw new Error('WhatsApp: informe país, DDD e número, ex.: 55 21 99999-9999.');
  const showreel = value('showreel');
  if (showreel && !embedUrl(showreel)) throw new Error('Showreel: cole o endereço de um vídeo do Vimeo ou do YouTube.');

  const ids = categories.tags();
  const list: typeof initial.categories = [];
  categories.values().forEach(([ptName, enName], i) => {
    if (!ptName) throw new Error('Categorias: preencha o nome, ou remova a linha.');
    const id = ids[i] || freeSlug(slugify(ptName!), [...ids, ...list.map((c) => c.id)], 'categoria');
    list.push({ id, pt: ptName!, en: enName || ptName! });
  });
  if (!list.length) throw new Error('Deixe pelo menos uma categoria.');

  const changes: Change[] = [];
  if (portrait.file()) changes.push(await imageFile(PORTRAIT, portrait.file()!));
  if (share.file()) changes.push(await imageFile(SHARE, share.file()!, [1200, 630]));
  changes.push(
    await jsonFile(CONFIG, {
      ...config,
      name: value('name'),
      email,
      whatsapp,
      social: {
        instagram: link('instagram', 'https://www.instagram.com/'),
        behance: link('behance', 'https://www.behance.net/'),
        vimeo: link('vimeo', 'https://vimeo.com/'),
        linkedin: link('linkedin', 'https://www.linkedin.com/in/'),
      },
      showreel,
      processWork: value('processWork'),
      tools: value('tools').split(',').map((t) => t.trim()).filter(Boolean),
      categories: list,
      demo: field('demo').checked,
      tv: field('tv').checked,
    }),
  );
  await publish('Painel: atualiza os ajustes', changes, after);
}

export function initSettings(after: () => Promise<void>) {
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    void act(() => save(after));
  });
  form.addEventListener('input', touch);
}

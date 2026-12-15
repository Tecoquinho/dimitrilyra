// Aba "Experimentos": a folha de contato do site (src/content/experiments).
import {
  $, act, both, button, clean, discard, en, filesIn, folder, freeSlug, h, imageFile, markdownFile, pt, publish, raw, say, show, state, touch,
  type Item,
} from './core';
import type { Change } from './github';
import { imagePicker } from './widgets';

const ROOT = 'src/content/experiments';

let items: Item[] = [];
let editing: Item | undefined;
let reload: () => Promise<void>;

const form = $<HTMLFormElement>('[data-experiment]');
const field = <T extends Element = HTMLInputElement>(name: string) => form.elements.namedItem(name) as unknown as T;
const value = (name: string) => field(name).value.trim();
const cover = imagePicker($('[data-pick="experiment"]'));

const dir = (slug: string) => `${ROOT}/${slug}`;

export async function loadExperiments() {
  items = (await folder(ROOT)).sort((a, b) => (a.data.order ?? 100) - (b.data.order ?? 100));
  $('[data-experiments]').replaceChildren(
    ...items.map((item) => {
      const { data, slug } = item;
      return h(
        'li',
        data.draft ? { class: 'hidden-item' } : {},
        h('img', { src: raw(`${dir(slug)}/${clean(data.cover)}`), alt: '', loading: 'lazy' }),
        h('div', {}, h('strong', {}, pt(data.title) || slug), h('small', {}, [data.date, data.draft && 'Escondido'].filter(Boolean).join(' · '))),
        button('Editar', () => discard() && open(item)),
        button('Excluir', () => destroy(item), { class: 'danger' }),
      );
    }),
  );
  if (!items.length) $('[data-experiments]').append(h('li', {}, 'Nenhum experimento ainda.'));
}

function destroy(item: Item) {
  const title = pt(item.data.title) || item.slug;
  if (!discard() || !confirm(`Excluir "${title}" do site? A imagem sai junto.`)) return;
  void act(() => publish(`Painel: exclui o experimento "${title}"`, filesIn(dir(item.slug)).map((path) => ({ path })), reload));
}

function open(item?: Item) {
  editing = item;
  form.reset();
  say('');
  const data = item?.data ?? {};
  $('[data-experiment-title]').textContent = item ? `Editar: ${pt(data.title)}` : 'Novo experimento';
  for (const name of ['title', 'note']) {
    field(name).value = pt(data[name]);
    field(`${name}_en`).value = en(data[name]);
  }
  field('date').value = data.date ?? new Date().toISOString().slice(0, 7);
  field('top').checked = !item;
  field('draft').checked = Boolean(data.draft);
  cover.reset(data.cover ? raw(`${dir(item!.slug)}/${clean(data.cover)}`) : '');
  state.dirty = false;
  show('experiment');
}

async function save() {
  const old = editing?.data ?? {};
  if (!value('title')) throw new Error('Preencha o título.');
  if (!value('note')) throw new Error('Escreva uma frase sobre o experimento.');
  if (!/^\d{4}-\d{2}$/.test(value('date'))) throw new Error('Informe o mês no formato 2026-08.');
  if (!cover.file() && !old.cover) throw new Error('Escolha a imagem.');

  const title = value('title');
  const slug = editing?.slug ?? freeSlug(title, items.map((i) => i.slug), 'experimento');
  const changes: Change[] = [];
  let path: string = old.cover;
  if (cover.file()) {
    const name = `capa-${Date.now().toString(36)}.jpg`;
    changes.push(await imageFile(`${dir(slug)}/${name}`, cover.file()!));
    if (old.cover) changes.push({ path: `${dir(slug)}/${clean(old.cover)}` });
    path = `./${name}`;
  }
  const others = items.filter((i) => i.slug !== slug).map((i) => Number(i.data.order ?? 100));
  const data = {
    ...old,
    title: both(title, value('title_en')),
    date: value('date'),
    order: field('top').checked ? Math.min(100, ...others) - 1 : (old.order ?? 100),
    draft: field('draft').checked,
    cover: path,
    note: both(value('note'), value('note_en')),
  };
  changes.push(await markdownFile(`${dir(slug)}/index.md`, data, editing?.body ?? ''));
  await publish(`Painel: ${editing ? 'atualiza' : 'adiciona'} o experimento "${title}"`, changes, async () => {
    await reload();
    show('experiments');
  });
}

export function initExperiments(after: () => Promise<void>) {
  reload = after;
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    void act(save);
  });
  form.addEventListener('input', touch);
  $('[data-new-experiment]').addEventListener('click', () => discard() && open());
  $('[data-cancel-experiment]').addEventListener('click', () => discard() && (say(''), show('experiments')));
}

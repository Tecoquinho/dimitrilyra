// Aba "Trabalhos": listar, ordenar, cadastrar, visualizar e excluir (src/content/projects).
import { embedUrl } from '../../lib/video';
import { config } from './settings';
import {
  $, $$, act, both, button, clean, discard, en, filesIn, folder, freeSlug, h, imageFile, markdownFile, pt, publish, raw, say, show, snapshot, state, touch,
  type Item, type Text,
} from './core';
import type { Change } from './github';
import { fill, type Sample } from './preview';
import { forgetVideos, isStoredVideo, repoPath, sendVideo, videoList } from './video';
import { galleryPicker, imagePicker, rows } from './widgets';

type Credit = { role: Text; name: string | Text };

const ROOT = 'src/content/projects';

let works: Item[] = [];
let editing: Item | undefined;
let order: string[] = []; // ordem escolhida na lista e ainda não salva
let reload: () => Promise<void>;

const form = $<HTMLFormElement>('[data-work]');
const field = <T extends Element = HTMLInputElement>(name: string) => form.elements.namedItem(name) as unknown as T;
const value = (name: string) => field(name).value.trim();
const cover = imagePicker($('[data-pick="cover"]'));
const reference = imagePicker($('[data-pick="reference"]'));
const gallery = galleryPicker($('[data-pick="gallery"]'));
const videos = videoList($('[data-videos]'));
const credits = rows($('[data-credits]'), [{ label: 'Função' }, { label: 'Função em inglês', lang: 'en' }, { label: 'Nome' }], {
  add: '+ Crédito',
});

const sorted = (list: Item[]) => list.sort((a, b) => (a.data.order ?? 100) - (b.data.order ?? 100) || b.data.year - a.data.year);
const dir = (slug: string) => `${ROOT}/${slug}`;
const file = (slug: string, name: unknown) => raw(`${dir(slug)}/${clean(name)}`);
const category = (id: string): Text => config.categories.find((c) => c.id === id) ?? { pt: id };

export const usedCategories = () => new Set(works.map((w) => String(w.data.category)));
export const workList = () => works.map((w) => ({ slug: w.slug, title: pt(w.data.title) || w.slug }));

export async function loadWorks() {
  works = sorted(await folder(ROOT));
  order = [];
  renderList();
}

// ---------- lista ----------
const rewrite = (work: Item, changes: Record<string, unknown>) =>
  markdownFile(`${dir(work.slug)}/index.md`, { ...work.data, ...changes }, work.body);

function renderList() {
  const list = order.length ? order.map((slug) => works.find((w) => w.slug === slug)!) : works;
  const move = (i: number, step: number) => {
    order = list.map((w) => w.slug);
    [order[i], order[i + step]] = [order[i + step]!, order[i]!];
    touch();
    renderList();
  };

  $('[data-works]').replaceChildren(
    ...list.map((work, i) => {
      const { data, slug } = work;
      const title = pt(data.title) || slug;
      const flags = [data.draft && 'Escondido', data.demo && 'Exemplo', data.featured && 'Na página inicial'].filter(Boolean);
      const up = button('↑', () => move(i, -1), { 'aria-label': `Subir ${title}` });
      const down = button('↓', () => move(i, 1), { 'aria-label': `Descer ${title}` });
      if (i === 0) up.setAttribute('data-off', '');
      if (i === list.length - 1) down.setAttribute('data-off', '');
      up.disabled = i === 0;
      down.disabled = i === list.length - 1;
      return h(
        'li',
        data.draft ? { class: 'hidden-item' } : {},
        h('img', { src: file(slug, data.cover), alt: '', loading: 'lazy' }),
        h('div', {}, h('strong', {}, title), h('small', {}, [category(data.category).pt, data.year, ...flags].join(' · '))),
        up,
        down,
        button(data.draft ? 'Mostrar' : 'Esconder', () => toggle(work)),
        button('Editar', () => discard() && open(work)),
        button('Excluir', () => destroy(work), { class: 'danger' }),
      );
    }),
  );
  if (!works.length) $('[data-works]').append(h('li', {}, 'Nenhum trabalho ainda.'));
  $('[data-order]').hidden = !order.length;
}

function toggle(work: Item) {
  if (!discard()) return;
  const hide = !work.data.draft;
  void act(async () =>
    publish(`Painel: ${hide ? 'esconde' : 'mostra'} "${pt(work.data.title)}"`, [await rewrite(work, { draft: hide })], reload),
  );
}

function saveOrder() {
  void act(async () => {
    const changes: Change[] = [];
    for (const [i, slug] of order.entries()) {
      const work = works.find((w) => w.slug === slug)!;
      const next = (i + 1) * 10;
      if (work.data.order !== next) changes.push(await rewrite(work, { order: next }));
    }
    if (changes.length) await publish('Painel: muda a ordem dos trabalhos', changes, reload);
    else (state.dirty = false), await reload();
  });
}

function destroy(work: Item) {
  const title = pt(work.data.title) || work.slug;
  if (!discard() || !confirm(`Excluir "${title}" do site? As imagens deste trabalho saem junto.`)) return;
  void act(() => publish(`Painel: exclui "${title}"`, filesIn(dir(work.slug)).map((path) => ({ path })), reload));
}

// ---------- formulário ----------
/** Caixas marcáveis com as ferramentas cadastradas; as outras ficam no campo de texto. */
function drawTools(chosen: string[]) {
  $('[data-tool-chips]').replaceChildren(
    ...config.tools.map((tool) => {
      const box = h('input', { type: 'checkbox', value: tool });
      box.checked = chosen.includes(tool);
      return h('label', { class: 'chip' }, box, tool);
    }),
  );
  field('tools').value = chosen.filter((t) => !config.tools.includes(t)).join(', ');
}

const chosenTools = () => [
  ...$$<HTMLInputElement>('[data-tool-chips] input:checked').map((box) => box.value),
  ...value('tools').split(',').map((t) => t.trim()).filter(Boolean),
];

function options(name: string, list: [string, string][], selected: string) {
  const select = field<HTMLSelectElement>(name);
  if (selected && !list.some(([v]) => v === selected)) list.push([selected, selected]);
  select.replaceChildren(...list.map(([v, label]) => h('option', { value: v }, label)));
  select.value = selected || list[0]![0];
}

function open(work?: Item) {
  editing = work;
  form.reset();
  say('');
  const data = work?.data ?? {};
  $('[data-work-title]').textContent = work ? `Editar: ${pt(data.title)}` : 'Novo trabalho';

  for (const name of ['title', 'line', 'description', 'role', 'scene', 'client']) {
    field(name).value = pt(data[name]);
    field(`${name}_en`).value = en(data[name]);
  }
  if (field('line').value === pt(data.title)) {
    field('line').value = '';
    if (en(data.line) === en(data.title)) field('line_en').value = '';
  }
  options('category', config.categories.map((c) => [c.id, c.pt]), data.category ?? '');
  options('format', ['16:9', '9:16', '1:1', '4:5', '2.39:1'].map((f) => [f, f]), data.format ?? '16:9');
  field('year').value = String(data.year ?? new Date().getFullYear());
  videos.reset(oldVideos(data));
  field('hideTools').checked = Boolean(data.hideTools);
  drawTools(data.tools ?? []);

  const list: Credit[] = work
    ? (data.credits ?? [])
    : [{ role: { pt: 'Direção e IA generativa', en: 'Direction and generative AI' }, name: config.name }];
  credits.reset(list.map((c) => [pt(c.role), en(c.role), pt(c.name)]), list.map((c) => JSON.stringify(c)));

  field('featured').checked = work ? Boolean(data.featured) : true;
  field('draft').checked = Boolean(data.draft);
  field('top').checked = !work;
  field('demo').checked = Boolean(data.demo);
  $('[data-only="demo"]').hidden = !data.demo;
  $('[data-only="reference"]').hidden = !data.reference;

  cover.reset(data.cover ? file(work!.slug, data.cover) : '');
  reference.reset(data.reference ? file(work!.slug, data.reference) : '');
  gallery.reset((data.gallery ?? []).map((name: string) => ({ stored: name, url: file(work!.slug, name) })));
  $$<HTMLDetailsElement>('details', form).forEach((d) => (d.open = false));
  state.dirty = false;
  show('work');
}

/** Os dados do trabalho a partir do formulário; as imagens entram como forem informadas. */
function compose(slug: string, coverPath: string, referencePath: string | undefined, images: string[], films: { title?: string; url: string }[]) {
  const old = editing?.data ?? {};
  const tags = credits.tags();
  const list: Credit[] = [];
  credits.values().forEach(([role, roleEn, name], i) => {
    if (!role && !name) return;
    if (!role || !name) throw new Error('Créditos: preencha a função e o nome, ou remova a linha.');
    // mantém o nome bilíngue de um crédito que não mudou
    const same: Credit | undefined = tags[i] ? JSON.parse(tags[i]!) : undefined;
    list.push({ role: both(role!, roleEn!), name: same && pt(same.name) === name ? same.name : name! });
  });

  const title = value('title');
  const others = works.filter((w) => w.slug !== slug).map((w) => Number(w.data.order ?? 100));
  return {
    ...old,
    title: both(title, value('title_en')),
    category: value('category'),
    year: Number(value('year')),
    order: field('top').checked ? Math.min(100, ...others) - 1 : (old.order ?? 100),
    featured: field('featured').checked,
    draft: field('draft').checked,
    demo: Boolean(old.demo) && field('demo').checked,
    format: value('format') || '16:9',
    client: value('client') ? (value('client_en') ? both(value('client'), value('client_en')) : value('client')) : undefined,
    cover: coverPath,
    reference: referencePath,
    gallery: images,
    video: undefined,
    videos: films,
    hideTools: field('hideTools').checked,
    scene: both(value('scene'), value('scene_en')),
    line: both(value('line') || title, value('line_en') || (value('line') ? '' : value('title_en'))),
    description: both(value('description'), value('description_en')),
    role: both(value('role'), value('role_en')),
    tools: chosenTools(),
    credits: list,
  };
}

/** Os vídeos que o trabalho já tem (o formato antigo guardava um só). */
const oldVideos = (data: Record<string, any>): { title?: string; url: string }[] => [
  ...(data.video ? [{ url: String(data.video) }] : []),
  ...((data.videos ?? []) as { title?: string; url: string }[]),
];

function checkVideos() {
  for (const row of videos.rows()) {
    const link = row.link.trim();
    if (!row.file && link && !embedUrl(link)) throw new Error(`Vídeos: não reconheci o link "${link}". Cole o endereço de um vídeo do Vimeo ou do YouTube.`);
    if (!row.file && !link && !row.stored) throw new Error('Vídeos: coloque um link ou um arquivo, ou remova a linha em branco.');
  }
}

/** Monta o arquivo do trabalho e a lista de mudanças a gravar. */
async function build(): Promise<{ title: string; changes: Change[]; dropped: string[] }> {
  const old = editing?.data ?? {};
  for (const [name, label] of [['title', 'o título'], ['description', 'a descrição'], ['role', 'o que você fez']] as const) {
    if (!value(name)) throw new Error(`Preencha ${label}.`);
  }
  if (!cover.file() && !old.cover) throw new Error('Escolha a imagem de capa.');
  checkVideos();

  const title = value('title');
  const slug = editing?.slug ?? freeSlug(title, works.map((w) => w.slug));
  const stamp = Date.now().toString(36);
  const changes: Change[] = [];
  const add = async (upload: File, name: string) => {
    changes.push(await imageFile(`${dir(slug)}/${name}`, upload));
    return `./${name}`;
  };

  const coverPath = cover.file() ? await add(cover.file()!, `capa-${stamp}.jpg`) : old.cover;
  let referencePath: string | undefined = field('removeReference').checked ? undefined : old.reference;
  if (reference.file()) referencePath = await add(reference.file()!, `referencia-${stamp}.jpg`);
  const images: string[] = [];
  for (const [i, shot] of gallery.shots().entries()) {
    images.push(shot.upload ? await add(shot.upload, `imagem-${stamp}-${i + 1}.jpg`) : shot.stored!);
  }

  const films: { title?: string; url: string }[] = [];
  for (const [n, row] of videos.rows().entries()) {
    let url = row.link.trim() || row.stored;
    if (row.file) {
      const sent = await sendVideo(`${slug}-${stamp}-${n + 1}`, row.file);
      if (sent.change) changes.push(sent.change);
      url = sent.url;
    }
    films.push({ ...(row.title.trim() ? { title: row.title.trim() } : {}), url });
  }
  // apaga os arquivos de vídeo que o trabalho deixou de usar
  const kept = new Set(films.map((f) => f.url));
  const dropped: string[] = []; // do armazenamento de vídeos: só se apagam depois de publicar
  for (const { url } of oldVideos(old)) {
    if (kept.has(url)) continue;
    const file = repoPath(url);
    if (file && snapshot.files.has(file)) changes.push({ path: file });
    else if (!file && isStoredVideo(url)) dropped.push(url);
  }

  const data = compose(slug, coverPath, referencePath, images, films);

  // apaga as imagens que o trabalho deixou de usar
  const used = new Set([coverPath, referencePath, ...images].map(clean));
  const existing = new Set(filesIn(dir(slug)));
  for (const name of [old.cover, old.reference, ...(old.gallery ?? [])].map(clean)) {
    if (name && !used.has(name) && existing.has(`${dir(slug)}/${name}`)) changes.push({ path: `${dir(slug)}/${name}` });
  }

  changes.push(await markdownFile(`${dir(slug)}/index.md`, data, editing?.body ?? ''));
  return { title, changes, dropped };
}

// ---------- prévia ----------
const frame = $<HTMLIFrameElement>('[data-frame]');
let sample: Sample | undefined;
let device: 'desktop' | 'mobile' = window.innerWidth < 760 ? 'mobile' : 'desktop';
let language: 'pt' | 'en' = 'pt';

/** A tela simulada tem o tamanho real e é reduzida para caber na janela. */
function fit() {
  const [w, ht] = device === 'desktop' ? [1280, 800] : [390, 780];
  const box = $('[data-screen]');
  const scale = Math.min(1, box.parentElement!.clientWidth / w, (window.innerHeight - 24) / ht);
  Object.assign(frame.style, { width: `${w}px`, height: `${ht}px`, transform: `scale(${scale})` });
  Object.assign(box.style, { width: `${w * scale}px`, height: `${ht * scale}px` });
}

function paint() {
  $$('[data-device]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.device === device)));
  $$('[data-preview-lang]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.previewLang === language)));
  fit();
  if (sample) fill(frame.contentDocument!, sample, language);
}

function openPreview() {
  if (!value('title')) throw new Error('Preencha o título para visualizar.');
  if (!cover.url()) throw new Error('Escolha a imagem de capa para visualizar.');
  checkVideos();
  if (!frame.contentDocument?.querySelector('[data-p="cover"]')) throw new Error('A prévia ainda está carregando. Tente de novo em um instante.');

  const keep = field('removeReference').checked && !reference.file() ? undefined : reference.url() || undefined;
  const films = videos.rows().map((r) => ({ ...(r.title.trim() ? { title: r.title.trim() } : {}), url: r.link.trim() || r.stored || 'arquivo' }));
  const data = compose(editing?.slug ?? freeSlug(value('title'), works.map((w) => w.slug)), cover.url(), keep, gallery.shots().map((s) => s.url), films);
  sample = { ...data, categoryName: category(data.category) };

  const first = videos.rows().find((r) => r.link.trim() && !r.file);
  const test = $<HTMLAnchorElement>('[data-test-video]');
  test.hidden = !first;
  test.href = first?.link.trim() || '#';
  say('');
  show('preview');
  paint();
  frame.contentWindow!.scrollTo(0, 0);
  $('.preview-bar').scrollIntoView();
}

// ---------- ligações ----------
export function initWorks(after: () => Promise<void>) {
  reload = after;

  // na prévia os links não levam a lugar nenhum
  const holdLinks = () => frame.contentDocument?.addEventListener('click', (e) => (e.target as Element).closest('a') && e.preventDefault());
  frame.addEventListener('load', holdLinks);
  if (frame.contentDocument?.readyState === 'complete') holdLinks();

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    void act(async () => {
      const isNew = !editing;
      if (document.body.classList.contains('previewing')) show('work');
      const { title, changes, dropped } = await build();
      await publish(`Painel: ${isNew ? 'adiciona' : 'atualiza'} "${title}"`, changes, async () => {
        await forgetVideos(dropped);
        await reload();
        show('works');
      });
    });
  });
  form.addEventListener('input', touch);

  $('[data-new-work]').addEventListener('click', () => discard() && open());
  $('[data-save-order]').addEventListener('click', saveOrder);
  $('[data-reset-order]').addEventListener('click', () => {
    order = [];
    state.dirty = false;
    renderList();
  });
  $('[data-cancel-work]').addEventListener('click', () => discard() && (say(''), show('works')));
  $('[data-see]').addEventListener('click', () => void act(openPreview));
  $('[data-back]').addEventListener('click', () => show('work'));
  $('[data-publish]').addEventListener('click', () => form.requestSubmit());
  $$('[data-device]').forEach((b) => b.addEventListener('click', () => ((device = b.dataset.device as typeof device), paint())));
  $$('[data-preview-lang]').forEach((b) => b.addEventListener('click', () => ((language = b.dataset.previewLang as typeof language), paint())));
  window.addEventListener('resize', () => sample && fit());
}

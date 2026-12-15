// Preenche a página de prévia (/admin/previa/) com o que está no formulário.
import { t, tx, type Lang, type Text } from '../../i18n/ui';

/** Os dados do trabalho, com as imagens já como endereços que o navegador abre. */
export type Sample = Record<string, any> & { cover: string; reference?: string | undefined; gallery: string[] };

export function fill(doc: Document, data: Sample, lang: Lang) {
  const ui = t(lang);
  const el = <T extends HTMLElement = HTMLElement>(name: string) => doc.querySelector<T>(`[data-p="${name}"]`)!;
  const text = (name: string, value: string) => (el(name).textContent = value);
  const section = (name: string, visible: boolean) => (doc.querySelector<HTMLElement>(`[data-s="${name}"]`)!.hidden = !visible);
  const say = (value: unknown) => (typeof value === 'object' && value ? tx(value as Text, lang) : String(value ?? ''));
  const node = (tag: string, props: Record<string, string>, ...children: Node[]) => {
    const n = Object.assign(doc.createElement(tag), props);
    n.append(...children);
    return n;
  };

  doc.documentElement.lang = lang === 'pt' ? 'pt-BR' : 'en';
  doc.querySelectorAll<HTMLElement>('[data-lang]').forEach((n) => (n.hidden = n.dataset.lang !== lang));
  doc.querySelectorAll<HTMLElement>('[data-l]').forEach((n) => (n.textContent = ui.project[n.dataset.l as keyof typeof ui.project]));

  const cover = el<HTMLImageElement>('cover');
  // capa em pé: inteira no centro, com o fundo desfocado, como no site
  cover.onload = () => {
    const tall = cover.naturalHeight > cover.naturalWidth;
    el('hero').classList.toggle('tall', tall);
    el('backdrop').hidden = !tall;
  };
  for (const name of ['cover', 'backdrop', 'after', 'cardCover']) el<HTMLImageElement>(name).src = data.cover;

  text('scene', say(data.scene));
  text('title', say(data.title));
  text('line', say(data.line));
  el('line').hidden = say(data.line) === say(data.title);
  text('description', say(data.description));

  const category = say(data.categoryName);
  const meta = [
    [ui.project.client, say(data.client)],
    [ui.project.year, String(data.year)],
    [ui.project.category, category],
    [ui.project.role, say(data.role)],
    [ui.project.tools, data.hideTools ? '' : (data.tools as string[]).join(', ')],
    [ui.project.format, String(data.format)],
  ].filter(([, value]) => value);
  el('meta').replaceChildren(
    ...meta.map(([label, value]) => node('div', {}, node('dt', { className: 'mono', textContent: label! }), node('dd', { textContent: value! }))),
  );

  const films = (data.videos ?? []) as { title?: string }[];
  section('video', films.length > 0);
  el('videos').classList.toggle('multi', films.length > 1);
  el('videos').replaceChildren(
    ...films.map((film) =>
      node(
        'figure',
        {},
        node('button', { type: 'button', className: 'facade' }, node('img', { src: data.cover, alt: '' }), node('span', { textContent: `▶ ${ui.project.playVideo}` })),
        ...(film.title ? [node('figcaption', { className: 'mono', textContent: film.title })] : []),
      ),
    ),
  );
  section('compare', Boolean(data.reference));
  if (data.reference) el<HTMLImageElement>('before').src = data.reference;
  const range = el<HTMLInputElement>('range');
  range.oninput = () => el('compare').style.setProperty('--cut', `${range.value}%`);

  section('gallery', data.gallery.length > 0);
  el('gallery').replaceChildren(...data.gallery.map((src) => node('button', { type: 'button' }, node('img', { src, alt: '' }))));

  const credits = data.credits as { role: Text; name: string | Text }[];
  section('credits', credits.length > 0);
  el('credits').replaceChildren(
    ...credits.map((c) => node('li', {}, node('span', { className: 'mono', textContent: say(c.role) }), node('span', { textContent: say(c.name) }))),
  );

  text('cardLabel', lang === 'pt' ? 'Como aparece no portfólio' : 'How it shows in the work list');
  text('cardScene', say(data.scene));
  text('cardTitle', say(data.title));
  text('cardMeta', `${category} · ${data.year}${data.demo ? ' · demo' : ''}`);
}

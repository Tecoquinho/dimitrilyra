// Aba "Textos": tudo o que está escrito no site, em português e inglês.
// Só o que for diferente do original é gravado, em src/data/texts.json.
import { defaults, type Lang } from '../../i18n/ui';
import { $, act, button, CONFIG, h, jsonFile, publish, read, touch, TEXTS } from './core';
import { config } from './settings';
import { rows, type Column } from './widgets';

/** text: uma linha; long: várias; lines: um item por linha; paragraphs: separados por linha em branco. */
type Kind = 'text' | 'long' | 'lines' | 'paragraphs' | 'rows';
type Field = { key: string; label: string; kind?: Kind; columns?: Column[]; fixed?: boolean; add?: string; hint?: string; section?: string };
type Page = 'home' | 'portfolio' | 'about' | 'contact';
type Group = { title: string; where: string; page: Page; fields: Field[] };

const f = (key: string, label: string, kind: Kind = 'text', hint?: string, section?: string): Field => ({ key, label, kind, ...(hint ? { hint } : {}), ...(section ? { section } : {}) });
const pair: Column[] = [{ label: 'Nome' }, { label: 'Texto', long: true, grow: 2 }];

const GROUPS: Group[] = [
  {
    title: 'Página inicial',
    where: 'A primeira página do site: nome, showreel e trabalhos em destaque.',
    page: 'home',
    fields: [
      f('focus', 'Frase abaixo do seu nome'),
      f('role', 'Sua função (também na claquete)'),
      f('home.statement', 'Frase grande de apresentação', 'long'),
      f('home.where', 'Linha pequena sob a apresentação', 'long'),
      f('home.selected', 'Título dos trabalhos em destaque'),
      f('home.all', 'Botão para ver todos os trabalhos'),
      f('reel.watch', 'Botão do showreel'),
      f('reel.empty', 'Aviso quando não há showreel'),
      f('reel.noticeTitle', 'Aviso de direitos: título', 'text', 'A janela que aparece antes do showreel começar.'),
      f('reel.notice', 'Aviso de direitos: texto', 'long'),
      f('reel.noticeOk', 'Aviso de direitos: botão'),
      f('reel.lens', 'Dica sobre passar o mouse', 'text', 'Aparece embaixo do showreel, só em computador.'),
      f('reel.pause', 'Botão pausar'),
      f('reel.play', 'Botão continuar'),
      f('reel.frame', 'Nome de cada quadro'),
    ],
  },
  {
    title: 'Do roteiro ao quadro',
    where: 'O carrossel da página inicial com as quatro etapas, ao lado da imagem.',
    page: 'home',
    fields: [
      f('process.title', 'Título'),
      f('process.heading', 'Cabeçalho do roteiro', 'text', 'A linha em maiúsculas que parece o cabeçalho de um roteiro.'),
      f('process.line', 'Frase que é digitada', 'long'),
      f('process.step', 'Palavra "passo"'),
      { key: 'process.stages', label: 'As quatro etapas', kind: 'rows', columns: pair, fixed: true },
    ],
  },
  {
    title: 'Sobre',
    where: 'A página "Sobre": apresentação, especialidades, trajetória e ferramentas.',
    page: 'about',
    fields: [
      f('about.title', 'Título da página'),
      f('about.lead', 'Frase de abertura', 'long'),
      f('about.body', 'Sua apresentação (deixe uma linha em branco entre os parágrafos)', 'paragraphs'),
      f('about.craft', 'Habilidades: título da seção', 'text', undefined, 'skills'),
      { key: 'about.skills', label: 'Habilidades (uma por linha)', kind: 'rows', columns: pair, add: '+ Habilidade', section: 'skills' },
      f('about.path', 'Formação e trajetória: título da seção', 'text', undefined, 'timeline'),
      {
        key: 'about.timeline',
        label: 'Formação, cargos e marcos (um por linha)',
        kind: 'rows',
        columns: [{ label: 'Ano', grow: 0 }, { label: 'Formação, cargo ou marco' }, { label: 'Descrição', long: true, grow: 2 }],
        add: '+ Formação ou marco',
        section: 'timeline',
      },
      f('about.tools', 'Ferramentas: título da seção', 'text', 'A lista das ferramentas fica em Ajustes.', 'tools'),
      f('about.toolsNote', 'Observação sobre as ferramentas (só no modo demonstração)'),
      f('about.portraitAlt', 'Descrição do retrato (para leitores de tela)'),
    ],
  },
  {
    title: 'Contato',
    where: 'A página "Contato": o botão de WhatsApp e o formulário de orçamento.',
    page: 'contact',
    fields: [
      f('contact.title', 'Título da página'),
      f('contact.lead', 'Frase de abertura', 'long'),
      f('contact.chat', 'Botão grande de WhatsApp'),
      f('contact.chatText', 'Frase acima do botão de WhatsApp', 'long'),
      f('contact.chatMsg', 'Mensagem pronta do botão de WhatsApp', 'long', 'O texto que já aparece escrito quando a pessoa abre o WhatsApp.'),
      f('contact.quoteTitle', 'Título da parte de orçamento'),
      f('contact.quoteText', 'Frase da parte de orçamento', 'long'),
      f('contact.nameLabel', 'Rótulo: nome'),
      f('contact.companyLabel', 'Rótulo: empresa'),
      f('contact.typeLabel', 'Rótulo: tipo de trabalho'),
      f('contact.whenLabel', 'Rótulo: prazo'),
      f('contact.hello', 'Começo da mensagem enviada'),
      f('contact.namePh', 'Campo do nome'),
      f('contact.from', 'Ligação antes da empresa'),
      f('contact.companyPh', 'Campo da empresa'),
      f('contact.need', 'Antes do tipo de trabalho'),
      f('contact.types', 'Tipos de trabalho (um por linha)', 'lines'),
      f('contact.when', 'Antes do prazo'),
      f('contact.deadlines', 'Prazos (um por linha)', 'lines'),
      f('contact.scene', 'Título da caixa de texto'),
      f('contact.scenePh', 'Exemplo dentro da caixa'),
      f('contact.whatsapp', 'Botão de WhatsApp'),
      f('contact.email', 'Botão de e-mail'),
      f('contact.copy', 'Botão de copiar'),
      f('contact.subject', 'Assunto do e-mail'),
      f('contact.direct', 'Título das redes sociais'),
      f('contact.copied', 'Aviso: copiado'),
      f('contact.copyFail', 'Aviso: não deu para copiar', 'long'),
      f('contact.need_name', 'Aviso: falta o nome'),
      f('contact.pending', 'Aviso: canais ainda não configurados', 'long'),
    ],
  },
  {
    title: 'Portfólio e páginas de trabalho',
    where: 'A lista de trabalhos e a página de cada trabalho (ficha, vídeo, imagens e créditos).',
    page: 'portfolio',
    fields: [
      f('portfolio.title', 'Título do portfólio'),
      f('portfolio.intro', 'Frase do portfólio', 'long'),
      f('portfolio.all', 'Filtro "Tudo"'),
      f('portfolio.grid', 'Botão grade'),
      f('portfolio.index', 'Botão índice'),
      f('portfolio.empty', 'Categoria vazia'),
      f('project.client', 'Cliente'),
      f('project.year', 'Ano'),
      f('project.category', 'Categoria'),
      f('project.role', 'Minha participação'),
      f('project.tools', 'Ferramentas'),
      f('project.format', 'Formato'),
      f('project.about', 'Título da descrição'),
      f('project.video', 'Título do vídeo'),
      f('project.playVideo', 'Botão do vídeo'),
      f('project.compare', 'Título da comparação'),
      f('project.before', 'Etiqueta antes'),
      f('project.after', 'Etiqueta depois'),
      f('project.compareLabel', 'Descrição da comparação (para leitores de tela)'),
      f('project.gallery', 'Título das imagens'),
      f('project.credits', 'Título dos créditos'),
      f('project.next', 'Próximo projeto'),
      f('project.open', 'Ampliar imagem'),
      f('project.prev', 'Anterior'),
      f('project.forward', 'Próxima'),
    ],
  },
  {
    title: 'Abertura e claquete',
    where: 'A claquete que abre o site, antes da página inicial.',
    page: 'home',
    fields: [
      f('slate.enter', 'Convite para entrar'),
      f('slate.skip', 'Botão pular'),
      f('slate.hint', 'Dica sob a claquete'),
      f('slate.label', 'Nome da claquete (para leitores de tela)'),
      f('slate.channel', 'Canal mostrado na TV'),
      f('slate.production', 'Campo "Produção"'),
      f('slate.role', 'Campo "Função"'),
      f('slate.roll', 'Campo "Rolo"'),
      f('slate.scene', 'Campo "Cena"'),
      f('slate.take', 'Campo "Tomada"'),
      f('slate.format', 'Campo "Formato"'),
      f('slate.formatValue', 'O formato escrito na claquete'),
      f('slate.place', 'Campo "Locação"'),
      f('slate.placeValue', 'A locação escrita na claquete'),
    ],
  },
  {
    title: 'Menu, rodapé e avisos',
    where: 'O que se repete em todas as páginas: menu do topo, rodapé, avisos e a página de erro.',
    page: 'home',
    fields: [
      f('tagline', 'Assinatura curta no topo'),
      f('nav.portfolio', 'Menu: portfólio'),
      f('nav.about', 'Menu: sobre'),
      f('nav.contact', 'Menu: contato'),
      f('menu', 'Botão do menu no celular'),
      f('close', 'Botão fechar'),
      f('skip', 'Atalho para o conteúdo'),
      f('footer.cta', 'Rodapé: pergunta'),
      f('footer.talk', 'Rodapé: chamada'),
      f('footer.based', 'Rodapé: cidade'),
      f('soon', 'Rede ainda sem link'),
      f('demo', 'Selo de demonstração'),
      f('tv.home', 'Nome do canal inicial'),
      f('tv.sound', 'Botão de som'),
      f('description', 'Descrição do site no Google e em links compartilhados', 'long'),
      f('notFound.title', 'Página não encontrada: título'),
      f('notFound.text', 'Página não encontrada: texto', 'long'),
      f('notFound.back', 'Página não encontrada: botão'),
    ],
  },
];

const langs: [Lang, string][] = [['pt', 'Português (site em português)'], ['en', 'English (site em inglês)']];
const original = (lang: Lang, key: string) => key.split('.').reduce((n: any, k) => n[k], defaults[lang]) as unknown;
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

type Editor = { key: string; lang: Lang; set: (value: any) => void; get: () => unknown };
type FieldView = { field: Field; fieldset: HTMLElement; badge: HTMLElement; shown?: HTMLInputElement };
type GroupView = { group: Group; details: HTMLDetailsElement; count: HTMLElement; fields: FieldView[] };
let editors: Editor[] = [];
let views: GroupView[] = [];
const SECTION_NAMES: Record<string, string> = { skills: 'Habilidades', timeline: 'Formação e trajetória', tools: 'Ferramentas' };

/** Listas que podem ficar vazias de propósito (a seção some do site). */
const MAY_BE_EMPTY = ['about.skills', 'about.timeline'];

/** O que vale para gravar: `reset` = volta ao texto original (caixa vazia ou igual ao original). */
function effective({ key, lang, get }: Editor) {
  const value = get();
  const cleared = Array.isArray(value) && !value.length && !MAY_BE_EMPTY.includes(key);
  return { value, reset: value === '' || cleared || same(value, original(lang, key)) };
}

const plain = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
let saved: Record<Lang, Record<string, unknown>> = { pt: {}, en: {} };

function column(field: Field, lang: Lang, name: string) {
  const kind = field.kind ?? 'text';
  const reset = button('Desfazer: voltar ao original', () => {
    editor.set(original(lang, field.key));
    touch();
    mark();
  }, { class: 'reset' });
  const wrap = h('div', { class: 'col' }, h('span', { class: 'lang' }, name, reset));
  const mark = () => (reset.hidden = same(editor.get(), original(lang, field.key)));
  let editor: Editor;

  if (kind === 'rows') {
    const holder = h('div');
    const list = rows(holder, field.columns!, { fixed: field.fixed ?? false, ...(field.add ? { add: field.add } : {}) });
    editor = {
      key: field.key,
      lang,
      set: (value: string[][]) => list.reset(value),
      get: () => list.values().filter((row) => row.some(Boolean)),
    };
    wrap.append(holder);
  } else {
    const box = h(kind === 'text' ? 'input' : 'textarea', { lang, 'aria-label': `${field.label} (${name})` });
    if (kind !== 'text') box.setAttribute('rows', kind === 'paragraphs' ? '8' : kind === 'lines' ? '6' : '3');
    editor = {
      key: field.key,
      lang,
      set: (value: string | string[]) => (box.value = Array.isArray(value) ? value.join(kind === 'paragraphs' ? '\n\n' : '\n') : value),
      get: () => {
        const text = box.value.trim();
        if (kind === 'lines') return text.split('\n').map((s) => s.trim()).filter(Boolean);
        if (kind === 'paragraphs') return text.split(/\n\s*\n/).map((s) => s.trim()).filter(Boolean);
        return text;
      },
    };
    wrap.append(box);
  }
  wrap.addEventListener('input', mark);
  wrap.addEventListener('click', () => mark());
  editors.push({ ...editor, set: (value) => (editor.set(value), mark()) });
  return wrap;
}

function draw() {
  editors = [];
  const pages: Record<string, string> = JSON.parse(document.body.dataset.pages ?? '{}');
  views = GROUPS.map((group) => {
    const count = h('span', { class: 'count' });
    count.hidden = true;
    const summary = h('summary', {}, group.title, count);
    const link = h('a', { href: pages[group.page] ?? '/', target: '_blank', rel: 'noopener' }, 'Ver esta página no site ↗');
    const fields = group.fields.map((field): FieldView => {
      const badge = h('span', { class: 'badge' }, 'alterado');
      badge.hidden = true;
      // as seções da página Sobre podem ser escondidas: o texto fica guardado, só não aparece no site
      let shown: HTMLInputElement | undefined;
      const toggle: HTMLElement[] = [];
      if (field.section && (field.kind === 'rows' || field.section === 'tools')) {
        shown = h('input', { type: 'checkbox' });
        shown.dataset.section = field.section;
        shown.checked = !config.hideSections.includes(field.section);
        toggle.push(h('label', { class: 'check show-section' }, shown, `Mostrar a seção "${SECTION_NAMES[field.section]}" no site`));
      }
      const fieldset = h(
        'fieldset',
        {},
        h('legend', {}, field.label, badge),
        ...toggle,
        ...(field.hint ? [h('p', { class: 'hint field-hint' }, field.hint)] : []),
        ...langs.map(([lang, name]) => column(field, lang, name)),
      );
      return { field, fieldset, badge, ...(shown ? { shown } : {}) };
    });
    const details = h('details', {}, summary, h('p', { class: 'hint where' }, group.where, ' ', link), ...fields.map((v) => v.fieldset));
    return { group, details, count, fields };
  });
  $('[data-texts]').replaceChildren(...views.map((v) => v.details));
}

/** Marca o que está diferente do original: em cada texto, em cada parte e no total. */
function marks() {
  let total = 0;
  for (const view of views) {
    let changed = 0;
    for (const item of view.fields) {
      const edited = editors.some((e) => e.key === item.field.key && !effective(e).reset) || Boolean(item.shown && !item.shown.checked);
      item.badge.hidden = !edited;
      item.fieldset.classList.toggle('edited', edited);
      item.fieldset.classList.toggle('off', Boolean(item.shown && !item.shown.checked));
      if (edited) changed++;
    }
    view.count.hidden = !changed;
    view.count.textContent = `${changed} alterado${changed > 1 ? 's' : ''}`;
    total += changed;
  }
  $('[data-texts-total]').textContent = total
    ? `${total} texto${total > 1 ? 's' : ''} diferente${total > 1 ? 's' : ''} do original.`
    : 'Nada foi mudado ainda: tudo está como no original.';
}

/** A busca olha o nome do campo, a parte e o que está escrito agora (inclusive o que você vê no site). */
function search(query: string) {
  const words = plain(query).split(/\s+/).filter(Boolean);
  let anyGroup = false;
  for (const view of views) {
    let any = false;
    for (const item of view.fields) {
      const written = editors.filter((e) => e.key === item.field.key).map((e) => JSON.stringify(e.get()));
      const text = plain([item.field.label, item.field.hint ?? '', view.group.title, ...written].join(' '));
      const show = words.every((w) => text.includes(w));
      item.fieldset.hidden = !show;
      any ||= show;
    }
    view.details.hidden = !any;
    if (words.length) view.details.open = any;
    anyGroup ||= any;
  }
  $('[data-texts-empty]').hidden = anyGroup;
}

export async function loadTexts() {
  if (!editors.length) draw();
  const data = JSON.parse((await read(TEXTS)) ?? '{}');
  saved = { pt: data.pt ?? {}, en: data.en ?? {} };
  for (const editor of editors) editor.set(saved[editor.lang][editor.key] ?? original(editor.lang, editor.key));
  for (const view of views) {
    for (const item of view.fields) if (item.shown) item.shown.checked = !config.hideSections.includes(item.field.section!);
  }
  marks();
  search(($<HTMLInputElement>('[data-texts-search]')).value);
}

export function initTexts(after: () => Promise<void>) {
  $('[data-texts]').addEventListener('input', touch);
  $('[data-texts]').addEventListener('input', marks);
  $('[data-texts]').addEventListener('click', () => setTimeout(marks));
  $<HTMLInputElement>('[data-texts-search]').addEventListener('input', (e) => search((e.target as HTMLInputElement).value));
  $('[data-save-texts]').addEventListener('click', () =>
    void act(async () => {
      // parte do que já estava gravado, para não perder mudanças em textos que esta tela não mostra
      const out = structuredClone(saved);
      for (const editor of editors) {
        // caixa vazia = volta o original; numa lista de itens, vazio de verdade (a seção some)
        const { value, reset } = effective(editor);
        if (reset) delete out[editor.lang][editor.key];
        else out[editor.lang][editor.key] = value;
      }
      // o que está marcado para esconder vai para os ajustes do site
      const hidden = views.flatMap((v) => v.fields.flatMap((item) => (item.shown && !item.shown.checked ? [item.field.section!] : [])));
      const changes = [await jsonFile(TEXTS, out)];
      if (JSON.stringify([...hidden].sort()) !== JSON.stringify([...config.hideSections].sort())) {
        changes.push(await jsonFile(CONFIG, { ...config, hideSections: hidden }));
      }
      await publish('Painel: atualiza os textos', changes, after);
    }),
  );
}

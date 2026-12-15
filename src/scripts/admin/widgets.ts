// Campos que o navegador não tem prontos: imagem com arrastar e soltar, galeria e listas de itens.
import { button, h, touch } from './core';

/** Área de imagem: clique ou arraste. Mostra a atual e a recém-escolhida. */
export function imagePicker(root: HTMLElement) {
  const input = root.querySelector('input')!;
  const img = root.querySelector('img')!;
  let current = '';
  let temporary = '';
  const paint = () => {
    URL.revokeObjectURL(temporary);
    const file = input.files?.[0];
    temporary = file ? URL.createObjectURL(file) : '';
    const src = temporary || current;
    img.hidden = !src;
    if (src) img.src = src;
    else img.removeAttribute('src');
  };
  input.addEventListener('change', paint);
  dropzone(root, (files) => {
    const list = new DataTransfer();
    list.items.add(files[0]!);
    input.files = list.files;
    touch();
    paint();
  });
  return {
    reset(url = '') {
      current = url;
      input.value = '';
      paint();
    },
    file: () => input.files?.[0],
    /** O que aparece agora: a nova, ou a que já estava gravada. */
    url: () => temporary || current,
  };
}

function dropzone(root: HTMLElement, add: (files: File[]) => void) {
  root.addEventListener('dragover', (e) => {
    e.preventDefault();
    root.classList.add('over');
  });
  root.addEventListener('dragleave', () => root.classList.remove('over'));
  root.addEventListener('drop', (e) => {
    e.preventDefault();
    root.classList.remove('over');
    const files = [...(e.dataTransfer?.files ?? [])].filter((f) => f.type.startsWith('image/'));
    if (files.length) add(files);
  });
}

export type Shot = { stored?: string; upload?: File; url: string };

/** Várias imagens, na ordem em que aparecem no site: dá para mover e tirar. */
export function galleryPicker(root: HTMLElement) {
  const input = root.querySelector('input')!;
  const list = root.querySelector<HTMLElement>('[data-shots]')!;
  let shots: Shot[] = [];

  const move = (from: number, to: number) => {
    [shots[from], shots[to]] = [shots[to]!, shots[from]!];
    touch();
    paint();
  };
  const paint = () =>
    list.replaceChildren(
      ...shots.map((shot, i) => {
        const back = button('←', () => move(i, i - 1), { 'aria-label': 'Mover para antes' });
        const next = button('→', () => move(i, i + 1), { 'aria-label': 'Mover para depois' });
        const drop = button(
          '×',
          () => {
            shots.splice(i, 1);
            touch();
            paint();
          },
          { 'aria-label': 'Tirar esta imagem' },
        );
        if (i === 0) back.setAttribute('data-off', '');
        if (i === shots.length - 1) next.setAttribute('data-off', '');
        back.disabled = i === 0;
        next.disabled = i === shots.length - 1;
        return h('figure', {}, h('img', { src: shot.url, alt: '' }), h('div', {}, back, next, drop));
      }),
    );
  const add = (files: File[]) => {
    shots.push(...files.map((upload) => ({ upload, url: URL.createObjectURL(upload) })));
    input.value = '';
    touch();
    paint();
  };
  input.addEventListener('change', () => add([...(input.files ?? [])]));
  dropzone(root, add);

  return {
    reset(stored: Shot[] = []) {
      shots.forEach((s) => s.upload && URL.revokeObjectURL(s.url));
      shots = stored;
      input.value = '';
      paint();
    },
    shots: () => shots,
  };
}

export type Column = { label: string; long?: boolean; lang?: string; grow?: number };

/**
 * Lista de itens com várias caixas cada (créditos, trajetória, categorias).
 * `fixed` = a quantidade não muda. `removable` pode barrar a exclusão de um item.
 */
export function rows(root: HTMLElement, columns: Column[], options: { fixed?: boolean; add?: string; removable?: (tag: string) => string | undefined } = {}) {
  type Row = { values: string[]; tag: string };
  let data: Row[] = [];
  const list = h('div', { class: 'rows' });
  const add = button(options.add ?? '+ Adicionar', () => {
    data.push({ values: columns.map(() => ''), tag: '' });
    touch();
    paint();
  });
  root.replaceChildren(list, ...(options.fixed ? [] : [add]));

  const paint = () =>
    list.replaceChildren(
      ...data.map((row, i) => {
        const fields = columns.map((column, c) => {
          const box = h(column.long ? 'textarea' : 'input', column.lang ? { lang: column.lang } : {});
          if (column.long) box.setAttribute('rows', '2');
          box.value = row.values[c] ?? '';
          box.addEventListener('input', () => (row.values[c] = box.value));
          const label = h('label', {}, column.label, box);
          label.style.flexGrow = String(column.grow ?? 1);
          return label;
        });
        const tools = h('div', { class: 'row-tools' });
        if (!options.fixed) {
          if (i > 0) {
            tools.append(
              button(
                '↑',
                () => {
                  [data[i - 1], data[i]] = [data[i]!, data[i - 1]!];
                  touch();
                  paint();
                },
                { 'aria-label': 'Subir' },
              ),
            );
          }
          tools.append(
            button(
              '×',
              () => {
                const reason = row.tag && options.removable?.(row.tag);
                if (reason) return alert(reason);
                data.splice(i, 1);
                touch();
                paint();
              },
              { 'aria-label': 'Remover' },
            ),
          );
        }
        return h('div', { class: 'item' }, ...fields, tools);
      }),
    );

  return {
    /** `tag` acompanha a linha mesmo que ela mude de lugar (ex.: o id de uma categoria). */
    reset(values: string[][], tags: string[] = []) {
      data = values.map((v, i) => ({ values: columns.map((_, c) => v[c] ?? ''), tag: tags[i] ?? '' }));
      paint();
    },
    values: () => data.map((row) => row.values.map((v) => v.trim())),
    tags: () => data.map((row) => row.tag),
  };
}

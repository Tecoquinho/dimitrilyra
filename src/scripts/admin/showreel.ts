// Aba "Showreel": o vídeo do botão "Assistir ao showreel" (arquivo enviado ou link do Vimeo/YouTube).
import { embedUrl } from '../../lib/video';
import { $, act, button, CONFIG, h, jsonFile, publish, raw, say, snapshot, touch } from './core';
import type { Change } from './github';
import { config } from './settings';
import { checkVideoFile, forgetVideos, isStoredVideo, repoPath, sendVideo } from './video';

const form = $<HTMLFormElement>('[data-showreel]');
const field = (name: string) => form.elements.namedItem(name) as HTMLInputElement;
const next = $<HTMLVideoElement>('[data-showreel-new]');
const fileHint = $('[data-showreel-file-hint]');
const listBox = $('[data-showreel-list]');
const empty = $('[data-showreel-empty]');
const live = $('[data-showreel-live]');
const nowState = $('[data-showreel-state]');
let afterPublish: () => Promise<void> = async () => {};

/** Todos os showreels guardados: a lista, mais o que está no site (de versões antigas, que não tinham lista). */
function library(): string[] {
  const saved = ((config as { showreels?: string[] }).showreels ?? []).filter(Boolean);
  return config.showreel && !saved.includes(config.showreel) ? [config.showreel, ...saved] : saved;
}

const isFile = (url: string) => Boolean(repoPath(url)) || isStoredVideo(url);

const nameOf = (url: string) =>
  isFile(url) ? decodeURIComponent(url.split('/').pop() ?? url).replace(/^[a-z0-9]{6,9}-/, '') : url;

const sourceOf = (url: string) => {
  const local = repoPath(url);
  if (local) return snapshot.files.has(local) ? raw(local) : '';
  return url;
};

function card(url: string) {
  const active = url === config.showreel;
  const src = isFile(url) ? sourceOf(url) : '';
  const thumb = h('div', { class: 'reel-thumb' });
  if (src) {
    const video = h('video', { preload: 'metadata', muted: '', playsinline: '' });
    video.muted = true;
    video.src = `${src}#t=1`;
    thumb.append(video);
  } else {
    thumb.append(url.includes('youtu') ? 'YouTube' : url.includes('vimeo') ? 'Vimeo' : isFile(url) ? 'Arquivo não encontrado' : 'Link');
  }
  const actions = h('div', { class: 'reel-actions' });
  if (active) actions.append(button('Tirar do site', () => void act(() => setActive('', 'Painel: tira o showreel do site'))));
  else actions.append(button('Colocar no site', () => void act(() => setActive(url, 'Painel: troca o showreel')), { class: 'primary' }));
  const watch = sourceOf(url);
  if (watch) actions.append(h('a', { href: watch, target: '_blank', rel: 'noopener' }, 'Assistir ↗'));
  actions.append(button('Excluir', () => void act(() => remove(url)), { class: 'danger' }));

  return h(
    'li',
    { class: `reel-card${active ? ' on' : ''}` },
    thumb,
    h(
      'div',
      { class: 'reel-info' },
      h(
        'div',
        { class: 'reel-name' },
        ...(active ? [h('span', { class: 'reel-badge' }, 'NO SITE')] : []),
        nameOf(url),
        h('small', {}, isFile(url) ? 'Arquivo enviado pelo painel' : 'Link do Vimeo ou YouTube'),
      ),
      actions,
    ),
  );
}

/** Mostra o que está guardado e o que está no site. Chamar depois de ler os ajustes. */
export function fillShowreel() {
  form.reset();
  fileHint.textContent = '';
  next.hidden = true;
  next.removeAttribute('src');
  // o que está no site aparece primeiro
  const items = library().sort((a, b) => Number(b === config.showreel) - Number(a === config.showreel));
  listBox.replaceChildren(...items.map(card));
  empty.hidden = items.length > 0;

  const value = config.showreel;
  const missing = Boolean(repoPath(value)) && !snapshot.files.has(repoPath(value)!);
  live.classList.toggle('on', Boolean(value) && !missing);
  nowState.textContent = !value
    ? 'Nenhum showreel no site agora: o botão da página inicial mostra "em breve".'
    : missing
      ? 'O arquivo do showreel não foi encontrado no site. Envie de novo.'
      : `No site agora: ${nameOf(value)}`;
}

async function setActive(url: string, message: string) {
  const change = await jsonFile(CONFIG, { ...config, showreel: url, showreels: library() });
  await publish(message, [change], afterPublish);
}

async function add() {
  const file = field('file').files?.[0];
  const link = field('link').value.trim();
  if (!file && !link) throw new Error('Escolha um arquivo ou cole um link do Vimeo ou do YouTube.');
  if (file && link) throw new Error('Use só uma das duas opções: o arquivo ou o link.');
  const list = library();
  const changes: Change[] = [];
  let active: string;

  if (file) {
    await checkVideoFile(file);
    const sent = await sendVideo(`showreel-${Date.now().toString(36)}`, file);
    if (sent.change) changes.push(sent.change);
    active = sent.url;
  } else {
    if (!embedUrl(link)) throw new Error('Não reconheci o link. Cole o endereço de um vídeo do Vimeo ou do YouTube.');
    active = link;
  }
  if (!list.includes(active)) list.push(active);
  changes.push(await jsonFile(CONFIG, { ...config, showreel: active, showreels: list }));
  await publish('Painel: adiciona um showreel', changes, afterPublish);
}

async function remove(url: string) {
  if (!confirm(`Excluir "${nameOf(url)}" de vez? ${isFile(url) ? 'O arquivo é apagado e não dá para desfazer.' : 'O link sai da lista.'}`)) return;
  const path = repoPath(url);
  const changes: Change[] = [];
  const dropped: string[] = [];
  if (path && snapshot.files.has(path)) changes.push({ path });
  else if (!path && isStoredVideo(url)) dropped.push(url);
  const list = library().filter((item) => item !== url);
  const active = url === config.showreel ? '' : config.showreel;
  changes.push(await jsonFile(CONFIG, { ...config, showreel: active, showreels: list }));
  await publish('Painel: exclui um showreel', changes, async () => {
    await forgetVideos(dropped);
    await afterPublish();
  });
}

export function initShowreel(after: () => Promise<void>) {
  afterPublish = after;
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    void act(add);
  });
  form.addEventListener('input', touch);
  field('file').addEventListener('change', () => {
    const file = field('file').files?.[0];
    next.hidden = true;
    fileHint.textContent = '';
    if (!file) return;
    void act(async () => {
      try {
        await checkVideoFile(file);
      } catch (error) {
        field('file').value = '';
        throw error;
      }
      say('');
      fileHint.textContent = `${file.name}: pronto para enviar ✓`;
      next.src = URL.createObjectURL(file);
      next.hidden = false;
    });
  });
}

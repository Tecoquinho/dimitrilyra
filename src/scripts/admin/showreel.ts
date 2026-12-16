// Aba "Showreel": o vídeo do botão "Assistir ao showreel" (arquivo enviado ou link do Vimeo/YouTube).
import { embedUrl } from '../../lib/video';
import { $, act, CONFIG, h, jsonFile, publish, raw, say, snapshot, touch } from './core';
import type { Change } from './github';
import { config } from './settings';
import { checkVideoFile, forgetVideos, isStoredVideo, repoPath, sendVideo } from './video';

const form = $<HTMLFormElement>('[data-showreel]');
const field = (name: string) => form.elements.namedItem(name) as HTMLInputElement;
const now = $<HTMLVideoElement>('[data-showreel-now]');
const next = $<HTMLVideoElement>('[data-showreel-new]');
const nowState = $('[data-showreel-state]');
const fileHint = $('[data-showreel-file-hint]');

const listBox = $('[data-showreel-list]');
const pick = () => (form.elements.namedItem('active') as RadioNodeList).value;

/** Todos os showreels guardados: a lista, mais o que está no site (de versões antigas, que não tinham lista). */
function library(): string[] {
  const saved = ((config as { showreels?: string[] }).showreels ?? []).filter(Boolean);
  return config.showreel && !saved.includes(config.showreel) ? [config.showreel, ...saved] : saved;
}

const nameOf = (url: string) => {
  if (repoPath(url) || isStoredVideo(url)) return decodeURIComponent(url.split('/').pop() ?? url).replace(/^[a-z0-9]{6,9}-/, '');
  return url;
};

const sourceOf = (url: string) => {
  const local = repoPath(url);
  if (local) return snapshot.files.has(local) ? raw(local) : '';
  return url;
};

function drawList() {
  const items = library();
  const row = (value: string, label: string, sub: string, link = '', deletable = true) => {
    const li = h('li', {});
    const radio = h('input', { type: 'radio', name: 'active' });
    radio.value = value;
    radio.checked = value === config.showreel;
    radio.setAttribute('aria-label', `Mostrar no site: ${label}`);
    const box = h('input', { type: 'checkbox' });
    box.value = value;
    box.dataset.del = '1';
    box.disabled = !deletable;
    box.setAttribute('aria-label', `Selecionar para excluir: ${label}`);
    li.append(
      radio,
      deletable ? box : h('span', {}),
      h('span', { class: 'name' }, label, h('small', {}, sub)),
      link ? h('a', { href: link, target: '_blank', rel: 'noopener' }, 'Ver ↗') : h('span', {}),
    );
    radio.addEventListener('change', sync);
    return li;
  };
  function sync() {
    for (const li of listBox.children) li.classList.toggle('on', Boolean((li.querySelector('input[type=radio]') as HTMLInputElement)?.checked));
  }
  listBox.replaceChildren(
    row('', 'Nenhum (esconder o showreel)', 'O botão mostra "em breve".', '', false),
    ...items.map((url) =>
      row(url, nameOf(url), repoPath(url) || isStoredVideo(url) ? 'Arquivo enviado pelo painel' : 'Link do Vimeo ou YouTube', sourceOf(url)),
    ),
  );
  sync();
}

/** Mostra o que está no site agora. Chamar depois de ler os ajustes. */
export function fillShowreel() {
  form.reset();
  fileHint.textContent = '';
  next.hidden = true;
  next.removeAttribute('src');
  drawList();
  const value = config.showreel;
  const local = repoPath(value);
  const remote = !local && isStoredVideo(value);
  const missing = Boolean(local) && !snapshot.files.has(local!);
  now.hidden = !value || !(remote || (local && !missing));
  if (!now.hidden) now.src = remote ? value : raw(local!);
  else now.removeAttribute('src');
  nowState.textContent = !value
    ? 'Ainda não há showreel no site: o botão mostra "em breve".'
    : missing
      ? 'O arquivo não foi encontrado no site. Envie de novo.'
      : local || remote
        ? 'Arquivo enviado pelo painel.'
        : `Link: ${value}`;
}

async function save(after: () => Promise<void>) {
  const file = field('file').files?.[0];
  const link = field('link').value.trim();
  let active = pick();
  const list = library();
  const changes: Change[] = [];

  if (file) {
    await checkVideoFile(file);
    const sent = await sendVideo(`showreel-${Date.now().toString(36)}`, file);
    if (sent.change) changes.push(sent.change);
    active = sent.url;
    list.push(sent.url);
  } else if (link) {
    if (!embedUrl(link)) throw new Error('Não reconheci o link. Cole o endereço de um vídeo do Vimeo ou do YouTube.');
    if (!list.includes(link)) list.push(link);
    active = link;
  }
  if (active === config.showreel && !file && !link) throw new Error('Nada mudou. Escolha outro showreel na lista ou adicione um novo.');

  changes.push(await jsonFile(CONFIG, { ...config, showreel: active, showreels: list }));
  await publish('Painel: atualiza o showreel', changes, after);
}

async function removeSelected(after: () => Promise<void>) {
  const chosen = [...listBox.querySelectorAll<HTMLInputElement>('input[data-del]:checked')].map((box) => box.value);
  if (!chosen.length) throw new Error('Marque a caixinha dos showreels que quer excluir.');
  if (!confirm(`Excluir ${chosen.length === 1 ? 'este showreel' : `estes ${chosen.length} showreels`} de vez? Os arquivos são apagados e não dá para desfazer.`)) return;

  const changes: Change[] = [];
  const dropped: string[] = [];
  for (const url of chosen) {
    const path = repoPath(url);
    if (path && snapshot.files.has(path)) changes.push({ path });
    else if (!path && isStoredVideo(url)) dropped.push(url);
  }
  const list = library().filter((url) => !chosen.includes(url));
  const active = chosen.includes(config.showreel) ? '' : config.showreel;
  changes.push(await jsonFile(CONFIG, { ...config, showreel: active, showreels: list }));
  await publish('Painel: exclui showreels', changes, async () => {
    await forgetVideos(dropped);
    await after();
  });
}

export function initShowreel(after: () => Promise<void>) {
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    void act(() => save(after));
  });
  form.addEventListener('input', touch);
  $('[data-showreel-delete]').addEventListener('click', () => void act(() => removeSelected(after)));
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

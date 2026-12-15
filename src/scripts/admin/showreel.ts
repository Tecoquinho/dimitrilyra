// Aba "Showreel": o vídeo do botão "Assistir ao showreel" (arquivo enviado ou link do Vimeo/YouTube).
import { embedUrl } from '../../lib/video';
import { $, act, CONFIG, jsonFile, publish, raw, say, snapshot, touch } from './core';
import type { Change } from './github';
import { config } from './settings';
import { checkVideoFile, forgetVideos, isStoredVideo, repoPath, sendVideo } from './video';

const form = $<HTMLFormElement>('[data-showreel]');
const field = (name: string) => form.elements.namedItem(name) as HTMLInputElement;
const now = $<HTMLVideoElement>('[data-showreel-now]');
const next = $<HTMLVideoElement>('[data-showreel-new]');
const nowState = $('[data-showreel-state]');
const fileHint = $('[data-showreel-file-hint]');

/** Mostra o que está no site agora. Chamar depois de ler os ajustes. */
export function fillShowreel() {
  form.reset();
  fileHint.textContent = '';
  next.hidden = true;
  next.removeAttribute('src');
  const value = config.showreel;
  const local = repoPath(value);
  const remote = !local && isStoredVideo(value);
  const missing = Boolean(local) && !snapshot.files.has(local!);
  now.hidden = !value || !(remote || (local && !missing));
  if (!now.hidden) now.src = remote ? value : raw(local!);
  else now.removeAttribute('src');
  nowState.textContent = !value
    ? 'Ainda não há showreel: o botão mostra "em breve".'
    : missing
      ? 'O arquivo não foi encontrado no site. Envie de novo.'
      : local || remote
        ? 'Arquivo enviado pelo painel.'
        : `Link: ${value}`;
}

async function save(after: () => Promise<void>) {
  const file = field('file').files?.[0];
  const link = field('link').value.trim();
  let value = config.showreel;
  const changes: Change[] = [];

  if (file) {
    await checkVideoFile(file);
    const sent = await sendVideo(`showreel-${Date.now().toString(36)}`, file);
    if (sent.change) changes.push(sent.change);
    value = sent.url;
  } else if (link) {
    if (!embedUrl(link)) throw new Error('Não reconheci o link. Cole o endereço de um vídeo do Vimeo ou do YouTube.');
    value = link;
  } else if (field('remove').checked) {
    value = '';
  } else {
    throw new Error('Escolha um arquivo, cole um link ou marque "Tirar o showreel do site".');
  }
  if (value === config.showreel) throw new Error('Esse já é o showreel do site.');

  // apaga o arquivo antigo, para o repositório não crescer
  const old = repoPath(config.showreel);
  if (old && snapshot.files.has(old)) changes.push({ path: old });
  const dropped = !old && isStoredVideo(config.showreel) ? [config.showreel] : [];
  changes.push(await jsonFile(CONFIG, { ...config, showreel: value }));
  await publish('Painel: atualiza o showreel', changes, async () => {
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

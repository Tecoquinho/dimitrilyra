// Painel: entrada, abas e carga. Cada aba tem o seu arquivo.
import { $, $$, act, connect, discard, onUnauthorized, refresh, say, show, state, stopWatching, api } from './core';
import { initExperiments, loadExperiments } from './experiments';
import { fillSettings, initSettings, readConfig } from './settings';
import { initTexts, loadTexts } from './texts';
import { initWorks, loadWorks } from './works';

const KEY = 'dl-painel';
const loginForm = $<HTMLFormElement>('[data-login]');

/** Relê o repositório e atualiza todas as abas. */
async function load() {
  await refresh();
  await readConfig();
  await Promise.all([loadWorks(), loadExperiments(), loadTexts()]);
  fillSettings();
}

async function enter(token: string) {
  connect(token);
  say('Entrando…');
  await api.check();
  await load();
  show('works');
  say('');
}

function leave() {
  localStorage.removeItem(KEY);
  sessionStorage.removeItem(KEY);
  stopWatching();
  state.dirty = false;
  loginForm.reset();
  say('');
  show('login');
}

onUnauthorized(leave);
initWorks(load);
initExperiments(load);
initTexts(load);
initSettings(load);

loginForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const data = new FormData(loginForm);
  const token = String(data.get('token')).trim();
  void act(async () => {
    await enter(token);
    (data.get('remember') ? localStorage : sessionStorage).setItem(KEY, token);
    loginForm.reset();
  });
});

// trocar de aba relê o repositório: assim a tela nunca salva por cima de algo mais novo
$$('[data-tab]').forEach((b) =>
  b.addEventListener('click', () => {
    if (!discard()) return;
    say('');
    void act(async () => {
      await load();
      show(b.dataset.tab!);
    });
  }),
);
$('[data-logout]').addEventListener('click', () => discard() && leave());
window.addEventListener('beforeunload', (e) => state.dirty && e.preventDefault());

const saved = localStorage.getItem(KEY) ?? sessionStorage.getItem(KEY);
if (saved) void act(() => enter(saved));

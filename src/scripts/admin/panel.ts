// Painel: entrada, abas e carga. Cada aba tem o seu arquivo.
import { $, $$, act, connect, discard, onUnauthorized, overlay, refresh, say, server, show, state, stopWatching, api } from './core';
import { fillShowreel, initShowreel } from './showreel';
import { fillSettings, initSettings, readConfig } from './settings';
import { initTexts, loadTexts } from './texts';
import { initWorks, loadWorks } from './works';

const KEY = 'dl-painel';
const passwordForm = $<HTMLFormElement>('[data-login-password]');

/** Confere a senha no servidor e devolve a sessão; o código do GitHub fica lá. */
async function serverLogin(password: string) {
  const res = await fetch(`${server}/entrar`, {
    method: 'POST',
    cache: 'no-store',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(res.status === 401 ? 'Senha incorreta.' : (body.message ?? `O servidor do painel respondeu com erro (${res.status}).`));
  return String(body.session);
}

/** Relê o repositório e atualiza todas as abas. */
async function load() {
  await refresh();
  await readConfig();
  await Promise.all([loadWorks(), loadTexts()]);
  fillSettings();
  fillShowreel();
}

async function enter(token: string) {
  overlay.wait('Entrando…', 'Carregando o painel');
  try {
    connect(token);
    await api.check();
    await load();
    show('works');
    say('');
  } finally {
    overlay.close();
  }
}

function leave() {
  localStorage.removeItem(KEY);
  sessionStorage.removeItem(KEY);
  stopWatching();
  state.dirty = false;
  passwordForm.reset();
  say('');
  show('login');
  }

onUnauthorized(leave);
initWorks(load);
initShowreel(load);
initTexts(load);
initSettings(load);

/** Guarda só a sessão do painel neste navegador: até fechar a aba, ou até sair, se marcado "lembrar". */
const keep = (form: FormData, token: string) => (form.get('remember') ? localStorage : sessionStorage).setItem(KEY, token);

passwordForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const data = new FormData(passwordForm);
  void act(async () => {
    if (!server) throw new Error('O servidor do painel não está ligado a este site.');
    overlay.wait('Entrando…', 'Conferindo a senha');
    let session: string;
    try {
      session = await serverLogin(String(data.get('password')));
    } catch (error) {
      overlay.close();
      throw error;
    }
    await enter(session);
    keep(data, session);
    passwordForm.reset();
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

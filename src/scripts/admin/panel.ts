// Painel: entrada, abas e carga. Cada aba tem o seu arquivo.
import { currentSeal, fillAccess, initAccess, unseal } from './access';
import { $, $$, act, connect, discard, onUnauthorized, refresh, say, server, show, state, stopWatching, api } from './core';
import { ApiError } from './github';
import { initExperiments, loadExperiments } from './experiments';
import { fillSettings, initSettings, readConfig } from './settings';
import { initTexts, loadTexts } from './texts';
import { initWorks, loadWorks } from './works';

const KEY = 'dl-painel';
const codeForm = $<HTMLFormElement>('[data-login]');
const passwordForm = $<HTMLFormElement>('[data-login-password]');
let hasPassword = false;

function loginWith(mode: 'code' | 'password') {
  codeForm.hidden = mode !== 'code';
  passwordForm.hidden = mode !== 'password';
  $('[data-use-password]').hidden = !hasPassword;
  $('[data-use-code]').hidden = Boolean(server);
}

/** Com servidor, só senha. Sem ele, a senha só existe se alguém a criou; senão a entrada pede o código. */
async function chooseLogin() {
  hasPassword = server ? true : Boolean(await currentSeal());
  loginWith(hasPassword ? 'password' : 'code');
}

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
  await Promise.all([loadWorks(), loadExperiments(), loadTexts()]);
  fillSettings();
  await fillAccess();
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
  codeForm.reset();
  passwordForm.reset();
  say('');
  show('login');
  void chooseLogin();
}

onUnauthorized(leave);
initWorks(load);
initExperiments(load);
initTexts(load);
initSettings(load);
initAccess(load);

/** Guarda o código só neste navegador: até fechar a aba, ou até sair, se marcado "lembrar". */
const keep = (form: FormData, token: string) => (form.get('remember') ? localStorage : sessionStorage).setItem(KEY, token);

codeForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const data = new FormData(codeForm);
  const token = String(data.get('token')).trim();
  void act(async () => {
    await enter(token);
    keep(data, token);
    codeForm.reset();
  });
});

passwordForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const data = new FormData(passwordForm);
  void act(async () => {
    say('Conferindo a senha…');
    if (server) {
      const session = await serverLogin(String(data.get('password')));
      await enter(session);
      keep(data, session);
      passwordForm.reset();
      return;
    }
    const box = await currentSeal();
    if (!box) throw new Error('A senha foi retirada. Entre com o código de acesso.');
    const token = await unseal(box, String(data.get('password')));
    await enter(token).catch((error) => {
      if (!(error instanceof ApiError) || error.status !== 401) throw error;
      throw new Error('A senha está certa, mas o código por trás dela venceu ou foi apagado. Quem cuida do site precisa criar outro.');
    });
    keep(data, token);
    passwordForm.reset();
  });
});

$('[data-use-code]').addEventListener('click', () => (say(''), loginWith('code')));
$('[data-use-password]').addEventListener('click', () => (say(''), loginWith('password')));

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
void chooseLogin();

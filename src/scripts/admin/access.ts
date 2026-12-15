// Senha do painel. O código de acesso do GitHub é cifrado com a senha, no navegador, e gravado em
// src/data/access.json. O arquivo é público: quem o baixar pode testar senhas sem limite, por isso
// só aceitamos senhas longas. Para cancelar um acesso de verdade, apague o código no GitHub.
import bundled from '../../data/access.json';
import { $, act, api, currentToken, jsonFile, publish, read, repo, say, server, touch } from './core';
import { WORDS } from './words';

const PATH = 'src/data/access.json';
const ITERATIONS = 1_000_000;

export type Sealed = { iterations: number; salt: string; iv: string; data: string };

const sealed = (value: any): Sealed | undefined => (value && typeof value.data === 'string' ? value : undefined);
const toText = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes));
const toBytes = (text: string) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));

async function key(password: string, salt: Uint8Array<ArrayBuffer>, iterations: number) {
  const secret = new TextEncoder().encode(password.normalize('NFC').trim());
  const base = await crypto.subtle.importKey('raw', secret, 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, base, { name: 'AES-GCM', length: 256 }, false, [
    'encrypt',
    'decrypt',
  ]);
}

async function seal(token: string, password: string): Promise<Sealed> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await key(password, salt, ITERATIONS), new TextEncoder().encode(token));
  return { iterations: ITERATIONS, salt: toText(salt), iv: toText(iv), data: toText(new Uint8Array(data)) };
}

/** Devolve o código de acesso, se a senha estiver certa. */
export async function unseal(box: Sealed, password: string) {
  const secret = await key(password, toBytes(box.salt), box.iterations);
  const data = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: toBytes(box.iv) }, secret, toBytes(box.data)).catch(() => {
    throw new Error('Senha incorreta.');
  });
  return new TextDecoder().decode(data);
}

/** A senha em vigor, lida do repositório; se o GitHub não responder, a que veio com a página. */
export async function currentSeal(): Promise<Sealed | undefined> {
  try {
    const res = await fetch(`https://api.github.com/repos/${repo}/contents/${PATH}?ref=main`, {
      cache: 'no-store',
      headers: { Accept: 'application/vnd.github.raw+json' },
    });
    if (res.ok) return sealed(await res.json());
    if (res.status === 404) return undefined;
  } catch {
    // sem conexão agora: segue com a cópia da página
  }
  return sealed(bundled);
}

// ---------- tela "Senha do painel", na aba Ajustes ----------
const form = $<HTMLFormElement>('[data-access]');
const password = form.elements.namedItem('password') as HTMLInputElement;
const noted = form.elements.namedItem('noted') as HTMLInputElement;

function suggest() {
  let words: string[];
  do words = [...crypto.getRandomValues(new Uint8Array(6))].map((n) => WORDS[n]!);
  while (new Set(words).size < words.length);
  password.value = words.join('-');
  noted.checked = false;
  touch();
}

export async function fillAccess() {
  form.hidden = Boolean(server); // com servidor, a senha mora na Cloudflare
  if (server) return;
  const on = Boolean(sealed(JSON.parse((await read(PATH)) ?? '{}')));
  form.reset();
  $('[data-access-state]').textContent = on
    ? 'Já existe uma senha. Salvar outra substitui a atual.'
    : 'Ainda não há senha: por enquanto só dá para entrar com o código.';
  $('[data-remove-password]').hidden = !on;
}

export function initAccess(after: () => Promise<void>) {
  $('[data-suggest]').addEventListener('click', suggest);
  form.addEventListener('input', touch);
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    void act(async () => {
      const text = password.value.trim();
      const words = new Set(text.toLowerCase().split(/[\s-]+/).filter(Boolean));
      if (text.length < 24 || words.size < 5) {
        throw new Error('A senha fica pública de forma cifrada e precisa ser longa: pelo menos 5 palavras diferentes e 24 letras. Use "Gerar senha".');
      }
      if (!noted.checked) throw new Error('Anote a senha num lugar seguro e marque a caixa para salvar.');
      await api.check();
      say('Protegendo o código com a senha…');
      await publish('Painel: define a senha de entrada', [await jsonFile(PATH, await seal(currentToken, text))], after);
    });
  });
  $('[data-remove-password]').addEventListener('click', () => {
    if (!confirm('Tirar a senha? O painel volta a pedir o código de acesso.')) return;
    void act(async () => publish('Painel: tira a senha de entrada', [await jsonFile(PATH, {})], after));
  });
}

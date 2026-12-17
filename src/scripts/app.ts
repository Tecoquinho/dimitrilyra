import { embedUrl, isVideoFile } from '../lib/video';
import { createStage, type Tex } from './gl';

type Frame = { src: string; small: string; title: string; scene: string; href: string };

const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) => root.querySelector<T>(sel);
const $$ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) => [...root.querySelectorAll<T>(sel)];

/** Roda o loop apenas enquanto o elemento está visível. */
function loop(el: Element, tick: (now: number, dt: number) => void, signal: AbortSignal) {
  let id = 0;
  let last = 0;
  const frame = (now: number) => {
    tick(now, last ? Math.min(now - last, 100) : 16);
    last = now;
    id = requestAnimationFrame(frame);
  };
  const io = new IntersectionObserver(([entry]) => {
    cancelAnimationFrame(id);
    last = 0;
    if (entry?.isIntersecting) id = requestAnimationFrame(frame);
  });
  io.observe(el);
  signal.addEventListener('abort', () => {
    cancelAnimationFrame(id);
    io.disconnect();
  });
}

function header(signal: AbortSignal) {
  const bar = $('.top')!;
  const button = $<HTMLButtonElement>('[data-menu]')!;
  const setMenu = (open: boolean) => {
    button.setAttribute('aria-expanded', String(open));
    document.body.classList.toggle('menu-open', open);
  };
  setMenu(false);
  button.addEventListener('click', () => setMenu(button.getAttribute('aria-expanded') !== 'true'), { signal });
  window.addEventListener('keydown', (e) => e.key === 'Escape' && setMenu(false), { signal });

  const scrolled = () => bar.classList.toggle('solid', window.scrollY > 40);
  window.addEventListener('scroll', scrolled, { signal, passive: true });
  scrolled();

  // Timecode: há quanto tempo a pessoa está "assistindo", a 24 quadros por segundo.
  const tc = $('[data-timecode]')!;
  const start = performance.now();
  const timer = setInterval(() => {
    const t = (performance.now() - start) / 1000;
    const p = (n: number) => String(Math.floor(n)).padStart(2, '0');
    tc.textContent = `${p(t / 3600)}:${p((t / 60) % 60)}:${p(t % 60)}:${p((t % 1) * 24)}`;
  }, 1000 / 12);
  signal.addEventListener('abort', () => clearInterval(timer));
}

/** Estalo de claquete sintetizado (só toca em resposta a um clique). */
let audio: AudioContext | undefined;

const soundOn = () => localStorage.getItem('dl-sound') !== 'off';

/** Chiado de TV fora do ar, sumindo quando o sinal "pega". */
function hiss(seconds: number, volume = 0.16) {
  if (!soundOn()) return;
  audio ??= new AudioContext();
  void audio.resume();
  const length = Math.floor(audio.sampleRate * seconds);
  const buffer = audio.createBuffer(1, length, audio.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
  const source = audio.createBufferSource();
  const filter = audio.createBiquadFilter();
  const gain = audio.createGain();
  const now = audio.currentTime;
  source.buffer = buffer;
  filter.type = 'highpass';
  filter.frequency.value = 900;
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(volume, now + 0.05);
  gain.gain.setValueAtTime(volume, now + seconds * 0.6);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
  source.connect(filter).connect(gain).connect(audio.destination);
  source.start(now);
}

/** Chuvisco: ruído em baixa resolução com uma faixa rolando. Devolve a função que o desliga. */
function snow(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')!;
  canvas.width = 320;
  canvas.height = Math.round((320 * window.innerHeight) / window.innerWidth);
  const frame = ctx.createImageData(canvas.width, canvas.height);
  const pixels = new Uint32Array(frame.data.buffer);
  let id = 0;
  let last = 0;
  const draw = (now: number) => {
    id = requestAnimationFrame(draw);
    if (now - last < 33) return;
    last = now;
    const band = ((now / 5) % (canvas.height * 1.6)) - canvas.height * 0.3;
    for (let y = 0; y < canvas.height; y++) {
      const dim = Math.abs(y - band) < canvas.height * 0.09 ? 0.45 : 1;
      const line = 0.82 + Math.random() * 0.18;
      for (let x = 0; x < canvas.width; x++) {
        const v = (20 + Math.random() * 190) * dim * line;
        pixels[y * canvas.width + x] = 0xff000000 | (v << 16) | (v << 8) | v;
      }
    }
    ctx.putImageData(frame, 0, 0);
  };
  id = requestAnimationFrame(draw);
  return () => cancelAnimationFrame(id);
}

function clack() {
  if (!soundOn()) return;
  audio ??= new AudioContext();
  const length = Math.floor(audio.sampleRate * 0.09);
  const buffer = audio.createBuffer(1, length, audio.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (length * 0.12));
  const source = audio.createBufferSource();
  const filter = audio.createBiquadFilter();
  const gain = audio.createGain();
  source.buffer = buffer;
  filter.type = 'bandpass';
  filter.frequency.value = 1800;
  filter.Q.value = 0.8;
  gain.gain.value = 0.7;
  source.connect(filter).connect(gain).connect(audio.destination);
  source.start(audio.currentTime + 0.3);
}

function clapper(signal: AbortSignal) {
  let take = 1;
  $$<HTMLButtonElement>('[data-clapper]').forEach((board) =>
    board.addEventListener(
      'click',
      () => {
        board.classList.remove('clapping');
        void board.offsetWidth; // reinicia a animação
        board.classList.add('clapping');
        $('[data-take]', board)!.textContent = String(++take).padStart(2, '0');
        clack();
      },
      { signal },
    ),
  );
}

/** Abertura: claquete, chiado de TV, o sinal pega e o site aparece. */
function intro(signal: AbortSignal) {
  const el = $('[data-intro]');
  if (!el) return;
  const root = document.documentElement;
  // quem decide se a abertura aparece (e o prazo de 30 s) é o script em Home.astro
  if (!root.classList.contains('intro-on')) {
    el.hidden = true;
    root.classList.add('intro-done');
    return;
  }

  const timers: number[] = [];
  const at = (ms: number, fn: () => void) => timers.push(window.setTimeout(fn, ms));
  let stopSnow: (() => void) | undefined;
  let started = false;

  const finish = () => {
    timers.forEach(clearTimeout);
    stopSnow?.();
    document.body.classList.remove('tuning');
    root.classList.add('intro-done');
    el.hidden = true;
  };
  // Navegadores só liberam áudio depois de um clique: sem ele a abertura segue muda.
  const start = (sound: boolean) => {
    if (started) return;
    started = true;
    el.classList.add('clap');
    if (sound) clack();
    at(600, () => {
      el.classList.add('static');
      stopSnow = snow($<HTMLCanvasElement>('canvas', el)!);
      if (sound) hiss(1.7);
    });
    at(1700, () => {
      el.classList.add('tune');
      root.classList.add('intro-done');
      document.body.classList.add('tuning');
    });
    at(2600, finish);
  };

  at(2800, () => start(false));
  $('[data-intro-clap]', el)!.addEventListener('click', () => start(true), { signal });
  $('[data-intro-skip]', el)!.addEventListener('click', finish, { signal });
  window.addEventListener('keydown', (e) => e.key === 'Escape' && finish(), { signal });
  signal.addEventListener('abort', () => {
    timers.forEach(clearTimeout);
    stopSnow?.();
    document.body.classList.remove('tuning');
  });
}

function reel(signal: AbortSignal) {
  const root = $('[data-reel]');
  const canvas = root && $<HTMLCanvasElement>('[data-reel-canvas]', root);
  if (!root || !canvas) return;
  const frames: Frame[] = JSON.parse(root.dataset.frames!);
  if (!frames.length) return;
  const stage = createStage(canvas);
  const buttons = $$<HTMLButtonElement>('[data-reel-go]', root);
  const toggle = $<HTMLButtonElement>('[data-reel-toggle]', root);
  const link = $<HTMLAnchorElement>('[data-reel-link]', root);
  const still = $<HTMLImageElement>('.reel-media img', root);

  const HOLD = 6000;
  const FADE = 1800;
  let index = 0;
  let next = -1;
  let held = 0;
  let fading = 0;
  let paused = calm();
  let lens = 0;
  let lensTarget = 0;
  const mouse: [number, number] = [0.5, 0.5];
  const target: [number, number] = [0.5, 0.5];
  const textures: (Tex | undefined)[] = [];
  const pending = new Set<number>();

  const load = (i: number) => {
    if (!stage || textures[i] || pending.has(i)) return;
    pending.add(i);
    const url = window.innerWidth < 900 ? frames[i]!.small : frames[i]!.src;
    stage.load(url).then((t) => (textures[i] = t)).catch(() => {});
  };

  const label = (i: number) => {
    const f = frames[i]!;
    $('[data-reel-scene]', root)!.textContent = f.scene;
    $('[data-reel-title]', root)!.textContent = `${f.title} →`;
    link!.href = f.href;
    buttons.forEach((b, n) => b.setAttribute('aria-current', String(n === i)));
  };

  const go = (i: number) => {
    if (i === index || next >= 0) return;
    load(i);
    next = i;
    fading = 0;
    label(i);
  };

  buttons.forEach((b) => b.addEventListener('click', () => go(Number(b.dataset.reelGo)), { signal }));
  const sync = () => toggle && (toggle.textContent = paused ? root.dataset.play! : root.dataset.pause!);
  toggle?.addEventListener('click', () => ((paused = !paused), sync()), { signal });
  sync();
  label(0);

  root.addEventListener(
    'pointermove',
    (e) => {
      const r = canvas.getBoundingClientRect();
      target[0] = (e.clientX - r.left) / r.width;
      target[1] = 1 - (e.clientY - r.top) / r.height;
      const overUi = (e.target as Element).closest('a, button, .name span, .role > *');
      lensTarget = e.pointerType === 'mouse' && !overUi ? 1 : 0;
    },
    { signal },
  );
  root.addEventListener('pointerleave', () => (lensTarget = 0), { signal });

  load(0);
  load(1);

  loop(
    root,
    (now, dt) => {
      const bar = buttons[next >= 0 ? next : index]?.firstElementChild as HTMLElement | null;
      if (!paused && next < 0) held += dt;
      buttons.forEach((b) => ((b.firstElementChild as HTMLElement).style.transform = 'scaleX(0)'));
      if (bar) bar.style.transform = `scaleX(${next >= 0 ? 0 : paused ? 1 : Math.min(held / HOLD, 1)})`;
      if (!paused && next < 0 && held >= HOLD) go((index + 1) % frames.length);

      // Sem WebGL: troca simples da imagem.
      if (!stage) {
        if (next >= 0 && still) {
          still.removeAttribute('srcset');
          still.src = frames[next]!.src;
          index = next;
          next = -1;
          held = 0;
        }
        return;
      }

      const a = textures[index];
      if (!a) return;
      let mix = 0;
      if (next >= 0 && textures[next]) {
        fading += dt;
        mix = calm() ? 1 : Math.min(fading / FADE, 1);
      }
      lens += (lensTarget - lens) * 0.12;
      mouse[0] += (target[0] - mouse[0]) * 0.14;
      mouse[1] += (target[1] - mouse[1]) * 0.14;
      const push = calm() ? 0 : Math.min((held + (next >= 0 ? FADE : 0)) / (HOLD + FADE), 1);
      stage.draw({
        a,
        b: next >= 0 ? textures[next] : undefined,
        mix,
        time: calm() ? 0 : now / 1000,
        mouse,
        lens,
        zoomA: 1.02 + push * 0.07,
        zoomB: 1.02,
      });
      if (mix >= 1) {
        index = next;
        next = -1;
        held = 0;
        load((index + 1) % frames.length);
      }
    },
    signal,
  );
  signal.addEventListener('abort', () => stage?.destroy());
}

function processSection(signal: AbortSignal) {
  const root = $('[data-process]');
  if (!root) return;
  const canvas = $<HTMLCanvasElement>('[data-process-canvas]', root)!;
  const items = $$('[data-stage]', root);
  const typed = $('[data-typed]', root)!;
  const script = $('.process-script', root)!;
  const step = $('[data-step]', root)!;
  const note = $('[data-note]', root)!;
  const line = typed.dataset.typed!;
  const stage = createStage(canvas);
  // em que ponto da imagem cada etapa se detém (a última termina o acabamento e fecha as faixas de cinema)
  const rest = [0.5, 1.5, 2.5, 3.95];
  let tex: Tex | undefined;
  let requested = false;
  let index = 0;
  let value = rest[0]!;
  let began = -1;
  if (stage) root.classList.add('live');

  const go = (to: number) => {
    index = (to + items.length) % items.length;
    items.forEach((li, i) => {
      li.classList.toggle('on', i === index);
      $('button', li)?.setAttribute('aria-current', String(i === index));
    });
    step.textContent = String(index + 1).padStart(2, '0');
    note.textContent = $('.desc', items[index]!)?.textContent ?? '';
  };

  items.forEach((li, i) => $('button', li)?.addEventListener('click', () => go(i), { signal }));
  $('[data-prev]', root)?.addEventListener('click', () => go(index - 1), { signal });
  $('[data-next]', root)?.addEventListener('click', () => go(index + 1), { signal });
  root.addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'ArrowLeft') go(index - 1);
      if (e.key === 'ArrowRight') go(index + 1);
    },
    { signal },
  );

  // arrastar para o lado troca de etapa
  const swipe = $('[data-swipe]', root)!;
  let from: number | undefined;
  swipe.addEventListener('pointerdown', (e) => (from = e.clientX), { signal });
  swipe.addEventListener(
    'pointerup',
    (e) => {
      if (from !== undefined && Math.abs(e.clientX - from) > 50) go(index + (e.clientX < from ? 1 : -1));
      from = undefined;
    },
    { signal },
  );
  swipe.addEventListener('pointercancel', () => (from = undefined), { signal });

  loop(
    root,
    (now) => {
      if (!requested && stage) {
        requested = true;
        stage.load(root.dataset.src!).then((t) => (tex = t)).catch(() => root.classList.remove('live'));
      }
      if (began < 0) began = now;
      value += (rest[Math.min(index, rest.length - 1)]! - value) * (calm() ? 1 : 0.09);
      typed.textContent = line.slice(0, calm() ? line.length : Math.ceil(line.length * Math.min((now - began) / 2400, 1)));
      script.style.opacity = String(Math.min(Math.max((1.15 - value) / 0.4, 0), 1));
      root.style.setProperty('--box', String(Math.min(Math.max((value - 3.3) / 0.6, 0), 1)));
      if (stage && tex) stage.draw({ a: tex, time: calm() ? 0 : now / 1000, stage: value });
    },
    signal,
  );
  signal.addEventListener('abort', () => stage?.destroy());
}

function portfolio(signal: AbortSignal) {
  const root = $('[data-portfolio]');
  if (!root) return;
  const entries = $$('[data-category]', root);
  const filters = $$<HTMLButtonElement>('[data-filter]', root);
  const views = $$<HTMLButtonElement>('[data-view-btn]', root);
  const bg = $<HTMLImageElement>('[data-index-bg]', root)!;

  const filter = (value: string) => {
    filters.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.filter === value)));
    entries.forEach((el) => (el.hidden = value !== 'all' && el.dataset.category !== value));
    $('[data-empty]', root)!.hidden = entries.some((el) => !el.hidden);
  };
  const view = (value: string) => {
    root.dataset.view = value;
    views.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.viewBtn === value)));
    sessionStorage.setItem('dl-view', value);
  };

  filters.forEach((b) => b.addEventListener('click', () => filter(b.dataset.filter!), { signal }));
  views.forEach((b) => b.addEventListener('click', () => view(b.dataset.viewBtn!), { signal }));
  view(sessionStorage.getItem('dl-view') ?? 'grid');

  $$<HTMLAnchorElement>('[data-preview]', root).forEach((a) => {
    const show = () => {
      bg.src = a.dataset.preview!;
      bg.classList.add('on');
    };
    const hide = () => bg.classList.remove('on');
    a.addEventListener('pointerenter', show, { signal });
    a.addEventListener('focus', show, { signal });
    a.addEventListener('pointerleave', hide, { signal });
    a.addEventListener('blur', hide, { signal });
  });
}

/** Imagens que "revelam" ao entrar na tela. */
function develop(signal: AbortSignal) {
  if (calm()) return;
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        e.target.classList.add('developed');
        io.unobserve(e.target);
      });
    },
    { threshold: 0.15 },
  );
  $$('[data-develop]').forEach((el) => {
    // O que já está na tela ao abrir não é escondido.
    if (el.getBoundingClientRect().top < window.innerHeight * 0.8) return;
    el.classList.add('develop');
    io.observe(el);
  });
  signal.addEventListener('abort', () => io.disconnect());
}

function compare(signal: AbortSignal) {
  $$('[data-compare]').forEach((box) => {
    const input = $<HTMLInputElement>('input', box)!;
    input.addEventListener('input', () => box.style.setProperty('--cut', `${input.value}%`), { signal });
  });
}

function modal(signal: AbortSignal) {
  const dialog = $<HTMLDialogElement>('[data-modal]')!;
  const stage = $('[data-modal-stage]', dialog)!;
  const nav = $('[data-modal-nav]', dialog)!;
  const images = $$<HTMLButtonElement>('[data-full]');
  let current = 0;

  const open = (node: Node, gallery: boolean) => {
    stage.replaceChildren(node);
    nav.hidden = !gallery || images.length < 2;
    if (!dialog.open) dialog.showModal();
  };
  const show = (i: number) => {
    current = (i + images.length) % images.length;
    const img = new Image();
    img.src = images[current]!.dataset.full!;
    img.alt = $<HTMLImageElement>('img', images[current]!)?.alt ?? '';
    $('[data-modal-count]', dialog)!.textContent = `${current + 1} / ${images.length}`;
    open(img, true);
  };

  images.forEach((b, i) => b.addEventListener('click', () => show(i), { signal }));
  $$<HTMLButtonElement>('[data-video]').forEach((b) =>
    b.addEventListener(
      'click',
      () => {
        const link = b.dataset.video ?? '';
        const src = embedUrl(link);
        const kind = src ? 'iframe' : isVideoFile(link) ? 'video' : 'p';
        // o vídeo só começa a carregar quando entra na janela
        const build = () => {
          const node = document.createElement(kind);
          if (node instanceof HTMLVideoElement) {
            node.src = link;
            node.controls = true;
            node.autoplay = true;
            node.playsInline = true;
            node.title = 'Showreel';
            // sem o botão de baixar e sem o menu do botão direito (não impede quem sabe, só tira o caminho fácil)
            node.setAttribute('controlslist', 'nodownload noremoteplayback');
            node.disablePictureInPicture = true;
            node.addEventListener('contextmenu', (e) => e.preventDefault());
          } else if (node instanceof HTMLIFrameElement) {
            node.src = src;
            node.allow = 'autoplay; fullscreen; picture-in-picture';
            node.title = 'Showreel';
          } else {
            node.className = 'serif';
            node.textContent = b.dataset.empty ?? '';
          }
          // enquanto o vídeo não chega, mostra o carregando em vez de um player vazio
          if (node instanceof HTMLVideoElement || node instanceof HTMLIFrameElement) {
            stage.classList.add('loading');
            const ready = () => stage.classList.remove('loading');
            node.addEventListener(node instanceof HTMLVideoElement ? 'loadeddata' : 'load', ready, { once: true });
            node.addEventListener('error', ready, { once: true });
          }
          return node;
        };
        if (kind !== 'p' && b.dataset.notice) {
          // aviso de direitos antes de começar
          const box = document.createElement('div');
          box.className = 'notice';
          const title = document.createElement('h2');
          title.textContent = b.dataset.noticeTitle ?? '';
          const text = document.createElement('p');
          text.textContent = b.dataset.notice;
          const ok = document.createElement('button');
          ok.type = 'button';
          ok.className = 'btn solid';
          ok.textContent = b.dataset.noticeOk ?? 'OK';
          ok.addEventListener('click', () => stage.replaceChildren(build()));
          box.append(title, text, ok);
          open(box, false);
          ok.focus();
          return;
        }
        open(build(), false);
      },
      { signal },
    ),
  );
  stage.addEventListener('contextmenu', (e) => e.target instanceof HTMLVideoElement && e.preventDefault(), { signal });

  $('[data-modal-close]', dialog)!.addEventListener('click', () => dialog.close(), { signal });
  $('[data-modal-prev]', dialog)!.addEventListener('click', () => show(current - 1), { signal });
  $('[data-modal-next]', dialog)!.addEventListener('click', () => show(current + 1), { signal });
  dialog.addEventListener('close', () => { stage.replaceChildren(); stage.classList.remove('loading'); }, { signal });
  dialog.addEventListener('click', (e) => (e.target === dialog || e.target === stage) && dialog.close(), { signal });
  dialog.addEventListener(
    'keydown',
    (e) => {
      if (nav.hidden) return;
      if (e.key === 'ArrowLeft') show(current - 1);
      if (e.key === 'ArrowRight') show(current + 1);
    },
    { signal },
  );
}

function brief(signal: AbortSignal) {
  const form = $<HTMLFormElement>('[data-brief]');
  if (!form) return;
  const labels = JSON.parse(form.dataset.labels!);
  const status = $('[data-status]', form)!;
  const text = () => {
    const d = new FormData(form);
    const get = (k: string) => String(d.get(k) ?? '').trim();
    const company = get('company') ? `, ${labels.from} ${get('company')}` : '';
    const scene = get('scene') ? `\n\n${labels.scene}\n${get('scene')}` : '';
    return `${labels.hello} ${get('name')}${company}. ${labels.need} ${get('type')} ${labels.when} ${get('when')}.${scene}`;
  };
  form.addEventListener('submit', (e) => e.preventDefault(), { signal });
  $$<HTMLButtonElement>('[data-send]', form).forEach((button) =>
    button.addEventListener(
      'click',
      async () => {
        const name = form.elements.namedItem('name') as HTMLInputElement;
        if (!name.value.trim()) {
          status.textContent = labels.needName;
          name.focus();
          return;
        }
        status.textContent = '';
        const message = encodeURIComponent(text());
        if (button.dataset.send === 'whatsapp') {
          window.open(`https://wa.me/${form.dataset.whatsapp}?text=${message}`, '_blank', 'noopener');
        } else if (button.dataset.send === 'email') {
          location.href = `mailto:${form.dataset.email}?subject=${encodeURIComponent(labels.subject)}&body=${message}`;
        } else {
          try {
            await navigator.clipboard.writeText(text());
            status.textContent = labels.copied;
          } catch {
            status.textContent = labels.copyFail;
          }
        }
      },
      { signal },
    ),
  );
}

function soundToggle(signal: AbortSignal) {
  const button = $<HTMLButtonElement>('[data-sound]');
  if (!button) return;
  button.setAttribute('aria-pressed', String(soundOn()));
  button.addEventListener(
    'click',
    () => {
      localStorage.setItem('dl-sound', soundOn() ? 'off' : 'on');
      button.setAttribute('aria-pressed', String(soundOn()));
      hiss(0.25, 0.025);
    },
    { signal },
  );
}

/*
 * Troca de canal: o chiado cobre a tela enquanto a próxima página entra.
 * A camada fica fora do <body>, que é substituído a cada navegação.
 */
let zap: { el: HTMLElement; stop: () => void; timers: number[] } | undefined;

function zapEnd() {
  if (!zap) return;
  zap.timers.forEach(clearTimeout);
  zap.stop();
  zap.el.remove();
  zap = undefined;
}

function zapStart() {
  zapEnd();
  const el = document.createElement('div');
  el.className = 'channel';
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = '<canvas></canvas><span class="mono">CH --</span>';
  document.documentElement.append(el);
  // se a página não chegar, a tela não fica presa no chiado
  zap = { el, stop: snow($<HTMLCanvasElement>('canvas', el)!), timers: [window.setTimeout(zapEnd, 6000)] };
  hiss(0.35, 0.025);
}

/** A página nova chegou: mostra o canal e deixa o sinal pegar. */
function zapTune() {
  if (!zap) return;
  const { el, timers } = zap;
  $('span', el)!.textContent = document.body.dataset.channel ?? '';
  timers.push(window.setTimeout(() => el.classList.add('tuned'), 200), window.setTimeout(zapEnd, 1100));
}

document.addEventListener('astro:before-preparation', (event) => {
  if (!document.body.classList.contains('tv') || calm()) return;
  const load = event.loader;
  event.loader = async () => {
    zapStart();
    await Promise.all([load(), new Promise((done) => setTimeout(done, 300))]);
  };
});

let controller: AbortController | undefined;

document.addEventListener('astro:page-load', () => {
  controller?.abort();
  controller = new AbortController();
  const { signal } = controller;
  [header, soundToggle, intro, clapper, reel, processSection, portfolio, develop, compare, modal, brief].forEach((init) => init(signal));
});
document.addEventListener('astro:page-load', zapTune);
document.addEventListener('astro:before-swap', () => controller?.abort());

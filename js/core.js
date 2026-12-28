"use strict";
const $ = id => document.getElementById(id);
const GAMES = [];
let dice = Math.random;
const rnd = n => Math.floor(dice() * n);
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// Corre fn con azar fijo: el mismo texto da siempre el mismo tablero.
function seeded(text, fn) {
  const before = dice; let h = 2166136261; for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  dice = () => { h = h + 0x6d2b79f5 | 0; let t = Math.imul(h ^ h >>> 15, 1 | h); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  try { return fn(); } finally { dice = before; }
}

// Todas las claves llevan prefijo: varias apps pueden compartir origen.
const store = {
  get(k, d) { try { const v = localStorage.getItem("offline-games:" + k); return v === null ? d : JSON.parse(v); } catch { return d; } }, // tells-ignore code.catch.empty -- en modo privado se juega sin guardar
  set(k, v) { try { localStorage.setItem("offline-games:" + k, JSON.stringify(v)); } catch { /* sin almacenamiento */ } },
};

// Sonidos grabados (js/sonidos.js). play() elige una variante y le cambia apenas el tono para que no se repita igual.
const sound = {
  ctx: null, out: null, muted: store.get("muted", false), clips: {},
  load() {
    try {
      const reader = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 1, 44100);
      for (const k in CLIPS) reader.decodeAudioData(Uint8Array.from(atob(CLIPS[k]), c => c.charCodeAt(0)).buffer, b => { this.clips[k] = b; }, e => console.info("Sin sonido:", k, e?.message))?.catch(() => { /* ya avisó la línea anterior */ });
    } catch (e) { console.info("Sin sonido:", e.message); }
  },
  // El modo silencio del iPhone y el iPad calla el audio web, salvo que la página se declare reproductor.
  loud() {
    if (navigator.audioSession) { navigator.audioSession.type = "playback"; return; }
    if (!/iP(hone|ad|od)/.test(navigator.userAgent) && !(navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)) return;
    // iOS anterior a audioSession: una etiqueta de audio muda en bucle logra lo mismo.
    if (!this.hush) {
      const rate = 8000, n = rate / 2, w = new DataView(new ArrayBuffer(44 + n)), text = (at, s) => [...s].forEach((c, i) => w.setUint8(at + i, c.charCodeAt(0)));
      text(0, "RIFF"); w.setUint32(4, 36 + n, true); text(8, "WAVEfmt "); w.setUint32(16, 16, true); w.setUint16(20, 1, true); w.setUint16(22, 1, true); w.setUint32(24, rate, true); w.setUint32(28, rate, true); w.setUint16(32, 1, true); w.setUint16(34, 8, true); text(36, "data"); w.setUint32(40, n, true);
      for (let i = 0; i < n; i++) w.setUint8(44 + i, 128);
      this.hush = new Audio(URL.createObjectURL(new Blob([w.buffer], { type: "audio/wav" }))); this.hush.loop = true; this.hush.disableRemotePlayback = true;
    }
    if (this.hush.paused) this.hush.play().catch(() => { /* aún no hubo un toque válido: se reintenta en el próximo */ });
  },
  // Al salir de la app se suelta el audio del sistema.
  rest() { this.hush?.pause(); if (this.ctx?.state === "running") this.ctx.suspend(); },
  wake() {
    this.loud();
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.out = this.ctx.createDynamicsCompressor(); this.out.threshold.value = -14; this.out.connect(this.ctx.destination);
    }
    if (this.ctx.state !== "running") this.ctx.resume()?.catch(() => { /* se reintenta en el próximo toque */ });
  },
  play(names, { v = .6, rate = 1, at = 0, drift = .04 } = {}) {
    if (this.muted) return; const list = names.split(" "), clip = this.clips[list[Math.floor(Math.random() * list.length)]]; if (!clip) return;
    try {
      this.wake(); const s = this.ctx.createBufferSource(), g = this.ctx.createGain();
      s.buffer = clip; s.playbackRate.value = rate * (1 + (Math.random() * 2 - 1) * drift); g.gain.value = v; s.connect(g).connect(this.out); s.start(this.ctx.currentTime + at);
    } catch (e) { this.muted = true; console.info("Sin sonido:", e.message); }
  },
  // Marimba: usa la grabación más cercana a la nota pedida (número MIDI).
  note(n, v = .5, at = 0) { const [k, base] = [["m53", 65], ["m60", 72.05], ["m67", 79], ["m77", 89], ["m84", 96.15]].reduce((a, b) => Math.abs(b[1] - n) < Math.abs(a[1] - n) ? b : a); this.play(k, { v, rate: 2 ** ((n - base) / 12), at, drift: 0 }); },
  bell(n, v = .3, at = 0) { this.play("g84", { v, rate: 2 ** ((n - 96.15) / 12), at, drift: 0 }); },
  // Escala pentatónica: cualquier escalón suena bien con el anterior.
  step(k, v = .5, at = 0) { this.note(67 + [0, 2, 4, 7, 9][k % 5] + 12 * Math.min(2, Math.floor(k / 5)), v, at); },
  tap() { this.play("tap1 tap2", { v: .55 }); },
  good() { this.note(79, .5); this.note(84, .55, .09); },
  bad() { this.play("wood1", { v: .6, rate: .75 }); this.play("wood3", { v: .5, rate: .6, at: .09 }); },
  over() { [72, 68, 65, 60].forEach((n, i) => this.note(n, .5, .25 + i * .15)); },
  win() { [72, 76, 79, 84].forEach((n, i) => this.note(n, .55, i * .1)); this.note(79, .35, .46); this.note(88, .5, .46); this.bell(96, .3, .46); this.bell(100, .22, .58); },
};
sound.load();

function el(tag, cls, parent, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  if (parent) parent.append(e);
  return e;
}
function board(host, cols, rows, cls) {
  const g = el("div", "grid " + cls, host);
  g.style.setProperty("--c", cols); g.style.setProperty("--r", rows);
  return g;
}

// Lienzo de 360x540 con bucle, puntero y teclado. frame(dt) corre hasta stop().
function canvasGame(host, { frame, move, press, release, key }) {
  const W = 360, H = 540, cv = el("canvas", "", host), g = cv.getContext("2d");
  cv.tabIndex = 0; cv.setAttribute("aria-label", "Área de juego");
  const keys = new Set();
  let raf, last = 0, stopped = false;
  const fit = () => {
    const r = host.getBoundingClientRect(), s = Math.min((r.width - 10) / W, (r.height - 10) / H), d = Math.min(devicePixelRatio || 1, 2);
    cv.style.width = W * s + "px"; cv.style.height = H * s + "px"; cv.style.boxSizing = "content-box";
    cv.width = W * s * d; cv.height = H * s * d; g.setTransform(s * d, 0, 0, s * d, 0, 0);
  };
  const x = e => { const r = cv.getBoundingClientRect(); return (e.clientX - r.left - 5) / (r.width - 10) * W; };
  const y = e => { const r = cv.getBoundingClientRect(); return (e.clientY - r.top - 5) / (r.height - 10) * H; };
  cv.onpointerdown = e => { cv.setPointerCapture(e.pointerId); move?.(x(e), y(e)); press?.(x(e), y(e)); };
  cv.onpointermove = e => { if (e.pointerType === "mouse" || e.buttons) move?.(x(e), y(e)); };
  cv.onpointerup = () => release?.();
  const kd = e => {
    if (e.target.closest?.("button,dialog")) return;
    if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", " "].includes(e.key)) e.preventDefault();
    if (e.key === " " && !e.repeat) { press?.(); release?.(); }
    if (!e.repeat) key?.(e.key);
    keys.add(e.key);
  };
  const ku = e => keys.delete(e.key), blur = () => keys.clear();
  addEventListener("keydown", kd); addEventListener("keyup", ku); addEventListener("blur", blur);
  const ro = new ResizeObserver(fit); ro.observe(host); fit(); cv.focus({ preventScroll: true });
  const tick = t => {
    if (stopped) return;
    const dt = last ? Math.min((t - last) / 1000, .034) : 0; last = t;
    frame(dt, g, (keys.has("ArrowRight") ? 1 : 0) - (keys.has("ArrowLeft") ? 1 : 0));
    if (!stopped) raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
  return () => { stopped = true; cancelAnimationFrame(raf); ro.disconnect(); removeEventListener("keydown", kd); removeEventListener("keyup", ku); removeEventListener("blur", blur); };
}

const calm = matchMedia("(prefers-reduced-motion: reduce)");
// Rebote corto desde una escala dada: respuesta de cualquier pieza al tocarla.
const pop = (e, from, delay = 0) => { if (!calm.matches) e.animate([{ transform: `scale(${from})` }, { transform: `scale(${1 + (1 - from) * .16})`, offset: .55 }, { transform: "scale(1)" }], { duration: 260, delay, easing: "ease-out", fill: "backwards" }); };

// Partículas con gravedad para los juegos de lienzo.
function particles() {
  const list = [];
  const rings = [];
  return {
    ring(x, y, r, c) { if (!calm.matches) rings.push({ x, y, r, c, t: 0 }); },
    burst(x, y, n, c, speed = 120, r = 3) { if (calm.matches) return; while (n--) { const a = -Math.PI * Math.random(), v = speed * (.4 + Math.random() * .6); list.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: .5, r: r * (.5 + Math.random() * .8), c }); } },
    draw(g, dt, dy = 0) { for (let i = rings.length; i--;) { const o = rings[i]; if ((o.t += dt * 3) >= 1) { rings.splice(i, 1); continue; } g.globalAlpha = 1 - o.t; g.strokeStyle = o.c; g.lineWidth = 9 * (1 - o.t); g.beginPath(); g.arc(o.x, o.y, o.r * (1 + o.t * .8), 0, 7); g.stroke(); } for (let i = list.length; i--;) { const p = list[i]; if ((p.life -= dt) <= 0) { list.splice(i, 1); continue; } p.vy += 520 * dt; p.x += p.vx * dt; p.y += p.vy * dt + dy; g.globalAlpha = Math.min(1, p.life * 4); g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.fill(); } g.globalAlpha = 1; },
  };
}

// Papelitos y estrellas que saltan desde abajo; se muestran sobre el cartel final.
function confetti(host = document.body) {
  if (calm.matches) return;
  const box = el("div", "confetti", host), colors = ["#ffc933", "#ef6f5a", "#5fc4a0", "#6f9cf0", "#b98be0"];
  for (let i = 0; i < 46; i++) {
    const p = el("i", i % 4 ? "" : "st", box), side = i % 2 ? 1 : -1, x = side * (30 + Math.random() * 200), up = 260 + Math.random() * 330, turn = (Math.random() - .5) * 1400; p.style.background = colors[i % 5];
    p.animate([{ transform: "translate(0,0) rotate(0)", easing: "cubic-bezier(.1,.6,.4,1)" }, { transform: `translate(${x * .7}px,${-up}px) rotate(${turn * .5}deg)`, offset: .38, easing: "cubic-bezier(.5,0,.9,.7)" }, { transform: `translate(${x}px,${innerHeight * .6}px) rotate(${turn}deg)` }], { duration: 1500 + Math.random() * 900, delay: Math.random() * 160, fill: "both" });
  }
  setTimeout(() => box.remove(), 2700);
}
// Contorno grueso común a todos los dibujos de lienzo.
const OUT = "#4a2410";
const inked = (g, fill, w = 3) => { g.fillStyle = fill; g.fill(); g.strokeStyle = OUT; g.lineWidth = w; g.lineJoin = g.lineCap = "round"; g.stroke(); };
const slabbed = (g, x, y, w, h, r, fill) => { g.beginPath(); g.roundRect(x, y, w, h, r); inked(g, fill); if (w > 14 && h > 12) { g.fillStyle = "#ffffff70"; g.beginPath(); g.roundRect(x + 5, y + 4, w - 10, Math.min(5, h * .18), 3); g.fill(); g.fillStyle = "#4a24101f"; g.fillRect(x + 2, y + h - Math.min(7, h * .2), w - 4, Math.min(5, h * .16)); } };
const sunny = (g, x, y, t) => { g.save(); g.translate(x, y); g.rotate(t * .15); g.strokeStyle = OUT; g.lineWidth = 4; g.lineCap = "round"; for (let i = 0; i < 8; i++) { g.rotate(Math.PI / 4); g.beginPath(); g.moveTo(0, -31); g.lineTo(0, -39); g.stroke(); } g.beginPath(); g.arc(0, 0, 23, 0, 7); inked(g, "#ffc933"); g.restore(); };

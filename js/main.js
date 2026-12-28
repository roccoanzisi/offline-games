"use strict";
let stop = null, current = null, run = 0, endTimer;
const isLit = g => store.get("best:" + g.id, 0) >= g.goal;

let fresh = null;
const COLORS = { reinos: "#ffc93c", sudoku: "#6fb1f7", palabra: "#ff8f7a", luna: "#9db4ee", terrenos: "#a8dc8e", termica: "#8ad9b4", canos: "#5cc4e8", frascos: "#c7a4f2", cucarachas: "#f7b267", cartas: "#86b6ff", timbres: "#f590b6", cuatro: "#7ccf8a", ovillos: "#ff9fb2", dosmil: "#9fd0ff", mosaico: "#ffd76a", barrilete: "#78c8fa", pelotazo: "#9ddb86", tren: "#ff9e80", gato: "#b9a5f5", mudanza: "#f7bd6d", goteras: "#7bdad2" };
const PLOT = `<span class="plot">${[..."002002114114133"].map((c, i) => `<i class="land t${c}">${{ 1: 4, 5: 3, 9: 2, 11: 4, 14: 2 }[i] || ""}</i>`).join("")}</span>`;
const NUMS = '<span class="nums"><i class="n0">2</i><i class="n10">0</i><i class="n5">4</i><i class="n2">8</i></span>';
// Dibujo repetido en el fondo de cada juego.
const PATTERN = { reinos: '<path d="M20 74 13 34l21 15 16-27 16 27 21-15-7 40z"/>', terrenos: '<path d="M16 16h68v68H16zM50 16v68M16 50h68"/>', dosmil: '<path d="M18 18h28v28H18zM54 54h28v28H54z"/>' };
const pattern = id => PATTERN[id] ? `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-20 -20 280 280" width="130" height="130"><g fill="none" stroke="#4a2410" stroke-width="7" stroke-linejoin="round"><g>${PATTERN[id]}</g><g transform="translate(140 140)">${PATTERN[id]}</g></g></svg>`)}")` : `url("img/${id}-f.webp")`;
const HEART = '<svg viewBox="0 0 100 100" aria-hidden="true"><path class="h" d="M50 88C20 66 8 50 8 33A21 21 0 0 1 50 26 21 21 0 0 1 92 33C92 50 80 66 50 88z"/><path class="g" d="M22 34a10 10 0 0 1 10-10"/></svg>';
// Al perder una vida, el corazón se parte y caen las mitades.
function lives(n) {
  const box = $("lives"), before = box.childElementCount; box.hidden = false; box.setAttribute("role", "img"); box.setAttribute("aria-label", n === 1 ? "Queda 1 vida" : `Quedan ${n} vidas`);
  if (!before) { box.innerHTML = `<span>${HEART}</span>`.repeat(n); return; }
  [...box.children].forEach((s, i) => {
    if (i < n || s.classList.contains("lost")) return; s.classList.add("lost"); if (calm.matches) return;
    for (const d of [-1, 1]) { const h = el("i", "", s); h.innerHTML = HEART; h.style.clipPath = d < 0 ? "polygon(0 0,50% 0,42% 30%,58% 52%,46% 74%,50% 100%,0 100%)" : "polygon(100% 0,50% 0,42% 30%,58% 52%,46% 74%,50% 100%,100% 100%)"; h.animate([{ transform: "scale(1.35)" }, { transform: `translate(${d * 5}px,-5px) rotate(${d * 12}deg) scale(1.35)`, offset: .3 }, { transform: `translate(${d * 24}px,52px) rotate(${d * 75}deg)`, opacity: 0 }], { duration: 750, easing: "ease-in" }).onfinish = () => h.remove(); }
    box.animate([0, -6, 6, -4, 0].map(x => ({ transform: `translateX(${x}px)` })), 300);
  });
}
const STAR = '<svg class="star" viewBox="0 0 100 100" role="img" aria-label="Objetivo cumplido"><path d="M50 10l12 26 28 3-21 19 6 28-25-14-25 14 6-28-21-19 28-3z"/></svg>';
const GROUPS = [["Para pensar", ["reinos", "terrenos", "luna", "sudoku", "palabra", "cuatro", "cucarachas", "canos", "frascos", "termica", "cartas", "timbres"]], ["Para juntar", ["ovillos", "dosmil", "mosaico"]], ["Para reaccionar", ["pelotazo", "barrilete", "tren", "gato", "mudanza", "goteras"]]];

// La ficha tocada se agranda hasta ser el juego, donde el navegador lo permite.
const go = fn => document.startViewTransition && !calm.matches ? document.startViewTransition(fn) : fn();

function drawHome() {
  const won = GAMES.filter(isLit).length;
  $("progress").textContent = won === GAMES.length ? "Tenés todas las estrellas" : `${won} de ${GAMES.length} estrellas`;
  $("games").replaceChildren(...GROUPS.map(([title, ids]) => {
    const s = el("section"); el("h2", "", s, title); const grid = el("div", "list", s);
    for (const id of ids) {
      const g = GAMES.find(x => x.id === id), best = store.get("best:" + id, 0), b = el("button", "game" + (isLit(g) ? " won" : ""), grid); b.dataset.id = id; b.style.setProperty("--g", COLORS[id]);
      b.innerHTML = `<span class="pane">${id === "reinos" ? CROWN : id === "terrenos" ? PLOT : id === "dosmil" ? NUMS : `<img src="img/${id}.webp" alt="">`}${isLit(g) ? STAR : ""}</span><b>${g.name}</b><small>${g.fixed ? (best >= g.goal ? `${best} de ${PER * 4}` : `Pasá ${g.goal === 1 ? "un nivel" : g.goal + " niveles"}`) : g.wins ? (best ? (best === 1 ? "1 ganada" : `${best} ganadas`) : "Ganá una partida") : g.levels ? (best >= g.goal ? `Nivel ${best + 1}` : `Pasá el nivel ${g.goal}`) : (best >= g.goal ? `Récord ${best}` : `Llegá a ${g.goal}`)}</small>`;
      const pane = b.firstChild; b.onclick = () => { sound.tap(); pane.style.viewTransitionName = "room"; go(() => { pane.style.viewTransitionName = ""; g.fixed || g.modes ? pick(g) : play(g); }); };
      if (fresh === id) { fresh = null; pop(pane.lastChild, .1, 350); }
    }
    return s;
  }));
}
function clear() { run++; clearTimeout(endTimer); stop?.(); stop = null; $("stage").replaceChildren(); $("tools").replaceChildren(); $("lives").replaceChildren(); $("lives").hidden = true; if ($("end").open) $("end").close(); }
function home() { const id = current?.id; clear(); current = null; document.body.classList.remove("in"); $("play").hidden = true; $("home").hidden = false; drawHome(); document.querySelector(`[data-id="${id}"]`)?.focus({ preventScroll: true }); }

// Cada dificultad tiene su lista y su progreso; "best:juego" guarda la suma de niveles pasados.
const LEVELS = ["Fácil", "Medio", "Difícil", "Ultra difícil"], PER = 500;
const passed = (g, d) => store.get(`best:${g.id}:${d}`, d ? 0 : Math.min(PER, store.get("best:" + g.id, 0)));
function pick(g, d = store.get("dif:" + g.id, 0)) {
  if (g.modes) return modes(g);
  clear(); current = g; inLevel = false; store.set("dif:" + g.id, d); const best = passed(g, d);
  dress(g); $("title").textContent = g.name; $("status").textContent = `${best}/${PER}`; $("help").textContent = "Elegí dificultad y nivel.";
  const page = el("div", "pick", $("stage")), tabs = el("div", "tabs", page), box = el("div", "levels", page); let now;
  LEVELS.forEach((name, k) => { const b = el("button", "k" + k, tabs, name); b.setAttribute("aria-pressed", k === d); b.onclick = () => { sound.tap(); pick(g, k); document.querySelectorAll(".tabs button")[k].focus({ preventScroll: true }); }; });
  for (let n = 1; n <= PER; n++) {
    const b = el("button", n <= best ? "done" : n === best + 1 ? "now" : "", box, n); b.setAttribute("aria-label", `Nivel ${n}${n <= best ? ", pasado" : n > best + 1 ? ", bloqueado" : ""}`);
    if (n <= best) b.insertAdjacentHTML("beforeend", STAR); if (n > best + 1) { b.disabled = true; b.insertAdjacentHTML("beforeend", LOCK); } else b.onclick = () => play(g, n, d);
    if (n === best + 1) now = b;
  }
  now?.scrollIntoView({ block: "center" });
}
// Juegos sin niveles pero con dificultad: el tamaño del tablero cambia y cada una guarda su récord.
const topOf = (g, d) => store.get(`best:${g.id}:${d}`, d === (g.wins ? 0 : 1) ? store.get("best:" + g.id, 0) : 0);
function modes(g) {
  clear(); current = g; inLevel = false; dress(g); $("title").textContent = g.name; $("status").textContent = ""; $("help").textContent = "Elegí la dificultad.";
  const box = el("div", "modes", $("stage"));
  LEVELS.forEach((name, d) => { const top = topOf(g, d), b = el("button", "k" + d, box); el("b", "", b, name); el("span", "", b, g.modes[d]); el("small", "", b, g.best ? g.best(d) : g.wins ? (top === 1 ? "1 ganada" : `${top} ganadas`) : top ? `Récord ${top}` : "Sin récord"); b.onclick = () => play(g, 1, d); });
}
const LOCK = '<svg class="lock" viewBox="0 0 100 100" aria-hidden="true"><path d="M30 46V32a20 20 0 0 1 40 0v14"/><path class="b" d="M20 46h60v40H20z"/></svg>';
let inLevel = false;
function dress(g) { document.body.style.setProperty("--g", g.paper || COLORS[g.id]); document.body.style.setProperty("--pat", pattern(g.id)); document.body.classList.add("in"); $("home").hidden = true; $("play").hidden = false; scrollTo(0, 0); }

function play(g, level = store.get("best:" + g.id, 0) + 1, d = 0) {
  clear(); current = g; const me = run, key = "best:" + g.id, best = store.get(key, 0); let next = () => play(g, level, d); inLevel = true; $("endBack").textContent = g.fixed ? "Ver los niveles" : g.modes ? "Cambiar dificultad" : "Ver los juegos";
  dress(g);
  $("title").textContent = g.name; if (g.modes) el("small", "", $("title"), LEVELS[d]); if (g.levels) el("small", "", $("title"), g.fixed ? `${LEVELS[d]}, nivel ${level}` : `Nivel ${level}`); $("help").textContent = g.help; $("status").textContent = "";
  let ended = false;
  const finish = (title, text, label, snd, delay) => {
    if (ended || me !== run) return; ended = true; sound[snd]();
    endTimer = setTimeout(() => { $("endTitle").textContent = title; $("endText").textContent = text; $("endNext").textContent = label; $("endNext").onclick = () => next(); $("end").classList.toggle("win", snd === "win"); $("end").showModal(); if (snd === "win") confetti($("end")); }, delay);
  };
  const tool = (text, fn) => { const b = el("button", "plain", $("tools"), text); b.onclick = () => { if (!ended) fn(); }; return b; };
  const lights = v => { if (best >= g.goal || v < g.goal) return ""; fresh = g.id; return " Ganaste una estrella."; };
  // Una sola pista por partida; se gasta sólo si mostró algo.
  const hint = fn => { const b = tool("Pista: 1", () => { if (fn()) { b.disabled = true; b.textContent = "Pista: 0"; } }); return b; };
  const start = () => g.start($("stage"), {
    level, by: v => Array.isArray(v[d]) ? v[d][level > PER / 2 ? 1 : 0] : v[d], tool, hint, lives: n => { if (me === run) lives(n); }, status: t => { if (me === run) $("status").textContent = t; },
    win: (t, wait = 600) => {
      if (ended || me !== run) return;
      if (g.wins) { const all = LEVELS.map((_, k) => topOf(g, k)); all[d]++; all.forEach((v, k) => store.set(`best:${g.id}:${k}`, v)); const sum = all.reduce((a, b) => a + b); store.set(key, sum); return finish("¡Ganaste!", t + lights(sum), "Jugar otra vez", "win", wait); }
      let sum = Math.max(best, level), label = `Jugar nivel ${level + 1}`; next = () => play(g, level + 1, d);
      if (g.fixed) {
        const done = LEVELS.map((_, k) => passed(g, k)); done[d] = Math.max(done[d], level); done.forEach((v, k) => store.set(`best:${g.id}:${k}`, v)); sum = done.reduce((a, b) => a + b);
        if (level === PER) { label = d < 3 ? `Pasar a ${LEVELS[d + 1]}` : "Ver los niveles"; next = () => pick(g, Math.min(3, d + 1)); }
      }
      store.set(key, sum); finish(`Nivel ${level} listo`, t + lights(sum), label, "win", wait);
    },
    lose: t => finish("Casi", t, "Probar de nuevo", "over", 900),
    over: (v, t) => { if (ended || me !== run) return; const top = g.modes ? topOf(g, d) : best; if (g.modes) LEVELS.forEach((_, k) => store.set(`best:${g.id}:${k}`, Math.max(topOf(g, k), k === d ? v : 0))); if (v > best) store.set(key, v); finish(v > top ? `Récord: ${v}` : `Puntaje: ${v}`, t + lights(v), "Jugar otra vez", v > top ? "win" : "over", 600); },
  });
  stop = (g.fixed ? seeded(`${g.id} ${d} ${level}`, start) : start()) || null;
  tool("Reiniciar", () => play(g, level, d));
}
const back = () => go(inLevel && (current.fixed || current.modes) ? () => pick(current) : home);
$("back").onclick = $("endBack").onclick = back;
$("end").addEventListener("cancel", e => { e.preventDefault(); back(); });
const mute = () => { $("mute").textContent = "Sonido: " + (sound.muted ? "no" : "sí"); $("mute").setAttribute("aria-pressed", sound.muted); };
$("mute").onclick = () => { sound.muted = !sound.muted; if (sound.muted) sound.rest(); store.set("muted", sound.muted); mute(); sound.tap(); };
// iOS sólo habilita el audio al levantar el dedo; se escuchan todos los gestos porque puede volver a cortarlo.
for (const type of ["pointerdown", "pointerup", "touchend", "click", "keydown"]) addEventListener(type, () => { if (sound.muted) return; try { sound.wake(); } catch (e) { sound.muted = true; console.info("Sin sonido:", e.message); } }, { capture: true, passive: true });
document.addEventListener("visibilitychange", () => { if (document.hidden) sound.rest(); });
mute(); drawHome();
if ("serviceWorker" in navigator && document.querySelector('link[rel="manifest"]')) navigator.serviceWorker.register("sw.js").catch(() => {});

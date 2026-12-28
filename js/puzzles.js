"use strict";
// Cada juego: start(host, api) devuelve una función que lo detiene.
// Toques que dan tableros distintos entre sí, con entre lo y hi lámparas tocadas.
const lampList = (() => {
  const made = {};
  return (n, lo, hi) => made[[n, lo, hi]] ||= seeded(`luces ${n} ${lo} ${hi}`, () => {
    const near = Array.from({ length: n * n }, (_, i) => { const x = i % n; return 1 << i | (x ? 1 << i - 1 : 0) | (x < n - 1 ? 1 << i + 1 : 0) | (i >= n ? 1 << i - n : 0) | (i + n < n * n ? 1 << i + n : 0); }), seen = new Set([0]), out = [];
    for (let m = 1; m < 1 << n * n; m++) { let c = 0, view = 0; for (let i = 0; i < n * n; i++) if (m >> i & 1) { c++; view ^= near[i]; } if (c >= lo && c <= hi && !seen.has(view)) { seen.add(view); out.push(m); } }
    return shuffle(out);
  });
})();
GAMES.push({
  id: "termica", name: "Luces", goal: 3, levels: true, fixed: true,
  help: "Cada lámpara cambia también a sus vecinas. Prendelas todas.",
  start(host, api) {
    const n = api.by([[3, 4], 4, 5, 6]), on = Array(n * n).fill(true), g = board(host, n, n, "");
    let moves = 0;
    const flip = i => {
      const x = i % n, y = Math.floor(i / n);
      for (const [a, b] of [[x, y], [x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) if (a >= 0 && b >= 0 && a < n && b < n) on[b * n + a] = !on[b * n + a];
    };
    // En tableros chicos el azar repite: se reparten de una lista sin repetidos.
    if (n < 5) { const list = lampList(n, ...api.by([[[2, 5], [4, 4]], [[5, 9], [5, 9]]])), m = list[(api.level - 1) % list.length]; for (let i = 0; i < n * n; i++) if (m >> i & 1) flip(i); }
    while (on.every(Boolean)) shuffle([...on.keys()]).slice(0, api.by([4, [5, 7], [8, 11], [12, 17]])).forEach(flip);
    const cells = on.map((_, i) => { const b = el("button", "lamp", g); b.onclick = () => { flip(i); moves++; sound.play("lamp", { v: .45 }); if (on[i]) sound.bell(88, .14, .03); draw(i); pop(b, .86); if (on.every(Boolean)) api.win(`Lo hiciste en ${moves} toques.`); }; return b; });
    const draw = (from = -1) => { cells.forEach((b, i) => { b.style.transitionDelay = from < 0 || from === i ? "0s" : "70ms"; b.classList.toggle("on", on[i]); b.setAttribute("aria-label", `Lámpara ${i + 1}, ${on[i] ? "prendida" : "apagada"}`); }); };
    draw();
  },
});

GAMES.push({
  id: "canos", name: "Tuberías", goal: 3, levels: true, fixed: true,
  help: "Girá los tubos hasta que el agua llegue a todos.",
  start(host, api) {
    const n = api.by([[4, 5], 6, 7, [8, 9]]), mask = Array(n * n).fill(0), src = Math.floor(n / 2) * n + Math.floor(n / 2);
    const step = (i, d) => { const x = i % n + [0, 1, 0, -1][d], y = Math.floor(i / n) + [-1, 0, 1, 0][d]; return x < 0 || y < 0 || x >= n || y >= n ? -1 : y * n + x; };
    // Árbol que cubre toda la grilla: siempre hay solución.
    const seen = new Set([src]), open = [src];
    while (open.length) {
      const k = dice() < .7 ? open.length - 1 : rnd(open.length), i = open[k];
      const d = shuffle([0, 1, 2, 3]).find(d => { const j = step(i, d); return j >= 0 && !seen.has(j); });
      if (d === undefined) { open.splice(k, 1); continue; }
      const j = step(i, d); mask[i] |= 1 << d; mask[j] |= 1 << (d + 2) % 4; seen.add(j); open.push(j);
    }
    const turn = m => (m << 1 | m >> 3) & 15;
    const wet = () => {
      const s = new Map([[src, 0]]), q = [src];
      while (q.length) { const i = q.shift(); for (let d = 0; d < 4; d++) { const j = step(i, d); if (mask[i] >> d & 1 && j >= 0 && mask[j] >> (d + 2) % 4 & 1 && !s.has(j)) { s.set(j, s.get(i) + 1); q.push(j); } } }
      return s;
    };
    const shape = [...mask], rot = mask.map(() => 0);
    do { mask.forEach((_, i) => { for (let k = rnd(4); k--;) { mask[i] = turn(mask[i]); rot[i]++; } }); } while (wet().size === n * n);
    const g = board(host, n, n, "pipes"), arms = ["M50 50V0", "M50 50H100", "M50 50V100", "M50 50H0"];
    const cells = mask.map((_, i) => {
      const b = el("button", "pipe", g);
      b.innerHTML = `<svg viewBox="0 0 100 100" aria-hidden="true">${[["copper", 34], ["shine", 24], ["bore", 16], ["water", 16]].map(([c, w]) => `<path class="${c}" d="${arms.filter((_, d) => shape[i] >> d & 1).join("")}" stroke-width="${w}"/>`).join("")}${i === src ? '<circle class="valve" cx="50" cy="50" r="27"/><circle class="hub" cx="50" cy="50" r="9"/>' : ""}</svg>`;
      b.onclick = () => { mask[i] = turn(mask[i]); rot[i]++; sound.play("pipe", { v: .5 }); draw(); };
      return b;
    });
    const draw = () => {
      const w = wet();
      cells.forEach((b, i) => { b.firstChild.style.transform = `rotate(${rot[i] * 90}deg)`; b.style.setProperty("--d", (w.get(i) ?? 0) * 45 + "ms"); b.classList.toggle("wet", w.has(i)); b.setAttribute("aria-label", `Caño fila ${Math.floor(i / n) + 1}, columna ${i % n + 1}, ${w.has(i) ? "con agua" : "seco"}`); });
      api.status(`${w.size}/${n * n}`);
      if (w.size === n * n) api.win("El agua llega a todo el edificio.");
    };
    draw();
  },
});

const LIQUIDS = [["#f0364f", "rojo"], ["#2f7fe8", "azul"], ["#ffc933", "amarillo"], ["#2fae5f", "verde"], ["#9250d8", "violeta"], ["#ff8a1f", "naranja"], ["#ff9fcf", "rosa"], ["#6fdcf0", "celeste"]];
const pour = (jars, a, b) => {
  const A = jars[a], B = jars[b], c = A.at(-1);
  if (a === b || !A.length || B.length === 4 || (B.length && B.at(-1) !== c)) return 0;
  let k = 0; while (A.at(-1) === c && B.length < 4) { B.push(A.pop()); k++; } return k;
};
const jarsDone = jars => jars.every(j => !j.length || (j.length === 4 && j.every(c => c === j[0])));
function jarsSolvable(start) {
  const seen = new Set(), stack = [start.map(j => [...j])];
  while (stack.length && seen.size < 20000) {
    const s = stack.pop(); if (jarsDone(s)) return true;
    const key = s.map(j => j.join("")).sort().join("|"); if (seen.has(key)) continue; seen.add(key);
    for (let a = 0; a < s.length; a++) for (let b = 0; b < s.length; b++) {
      if (!s[b].length && s[a].every(c => c === s[a][0])) continue;
      const t = s.map(j => [...j]); if (pour(t, a, b)) stack.push(t);
    }
  }
  return false;
}
GAMES.push({
  id: "frascos", name: "Ordenar colores", goal: 3, levels: true, fixed: true,
  help: "Pasá líquido de un frasco a otro hasta dejar un color en cada uno.",
  start(host, api) {
    const k = api.by([[3, 4], [5, 6], 7, 8]); let jars, sel = -1, busy = false, left = false; const past = [];
    do { const all = shuffle(Array.from({ length: k * 4 }, (_, i) => i % k)); jars = Array.from({ length: k + 2 }, (_, i) => all.slice(i * 4, i * 4 + 4)); } while (jarsDone(jars) || !jarsSolvable(jars));
    const box = el("div", "jars", host);
    const flow = async (a, b, k) => {
      const A = btns[a], B = btns[b], ra = A.getBoundingClientRect(), rb = B.getBoundingClientRect(), side = ra.left < rb.left || (ra.left === rb.left && rb.left < innerWidth / 2) ? 1 : -1;
      if (calm.matches) return;
      const color = LIQUIDS[jars[b].at(-1)][0], w = ra.width, tilt = `translate(${rb.left - ra.left - side * w * .95}px, ${rb.top - ra.top - ra.height * .42}px) rotate(${side * 68}deg)`;
      A.style.zIndex = 5; A.style.transformOrigin = "50% 30%";
      await A.animate([{ transform: "translateY(-14px)" }, { transform: tilt }], { duration: 300, easing: "cubic-bezier(.4,0,.2,1)", fill: "forwards" }).finished;
      const jet = el("span", "jet", B); jet.style.background = color;
      const t = 170 + k * 110, ease = { duration: t, easing: "linear", fill: "forwards" };
      jet.animate([{ transform: "scaleY(0)" }, { transform: "scaleY(1)", offset: .25 }, { transform: "scaleY(1)" }], ease);
      const gone = [...A.querySelectorAll("i")].slice(-k); gone.forEach(l => { l.animate([{ height: "25%" }, { height: "0%" }], ease); });
      const fill = el("i", "", null); fill.style.background = color; B.insertBefore(fill, jet);
      sound.play("pour", { v: .55, rate: .9 + jars[b].length * .08 });
      await fill.animate([{ height: "0%" }, { height: k * 25 + "%" }], ease).finished;
      jet.remove(); if (left) return; draw();
      const back = A.animate([{ transform: tilt }, { transform: "none" }], { duration: 260, easing: "cubic-bezier(.3,0,.2,1)" }); A.getAnimations().filter(x => x !== back).forEach(x => x.cancel());
      if (jars[b].length === 4 && jars[b].every(c => c === jars[b][0])) { sound.good(); pop(B, 1.08); }
      await back.finished; A.style.zIndex = "";
    };
    const undo = api.tool("Deshacer", () => { if (past.length && !busy) { jars = past.pop(); sel = -1; draw(); } });
    const btns = jars.map((_, i) => {
      const b = el("button", "jar", box);
      b.onclick = async () => {
        if (busy) return;
        if (sel < 0) { if (jars[i].length) sel = i; sound.tap(); }
        else {
          const before = jars.map(j => [...j]);
          const from = sel, k = pour(jars, sel, i);
          if (k) { past.push(before); sel = -1; busy = true; await flow(from, i, k); if (left) return; busy = false; }
          else { sel = sel === i || !jars[i].length ? -1 : i; sound.tap(); }
        }
        draw(); if (jarsDone(jars)) api.win(`Ordenaste ${k} colores en ${past.length} pasadas.`);
      };
      return b;
    });
    const draw = () => {
      undo.disabled = !past.length;
      btns.forEach((b, i) => {
        b.replaceChildren(...jars[i].map(c => { const s = el("i"); s.style.background = LIQUIDS[c][0]; return s; }));
        b.classList.toggle("sel", i === sel); b.setAttribute("aria-label", `Frasco ${i + 1}: ${jars[i].map(c => LIQUIDS[c][1]).join(", ") || "vacío"}`);
      });
    };
    draw(); return () => { left = true; };
  },
});

GAMES.push({
  id: "timbres", name: "Sonidos", goal: 7,
  help: "Escuchá qué timbres suenan y repetí el orden.",
  start(host, api) {
    const g = board(host, 3, 3, "bells"), seq = [], timers = new Set(); let at = 0, listening = false;
    const wait = (f, ms) => { const t = setTimeout(() => { timers.delete(t); f(); }, ms); timers.add(t); };
    const ring = i => { sound.note([60, 62, 64, 67, 69, 72, 74, 76, 79][i], .65); btns[i].classList.add("on"); wait(() => btns[i].classList.remove("on"), 260); };
    const next = () => {
      listening = false; at = 0; seq.push(rnd(9)); api.status("Escuchá");
      const gap = Math.max(330, 620 - seq.length * 25);
      seq.forEach((b, i) => wait(() => ring(b), 600 + i * gap));
      wait(() => { listening = true; api.status(`Te toca: ${seq.length}`); }, 600 + seq.length * gap);
    };
    const btns = Array.from({ length: 9 }, (_, i) => {
      const b = el("button", "bell", g, `${3 - Math.floor(i / 3)}${"ABC"[i % 3]}`);
      b.onclick = () => {
        if (!listening) return; pop(b, .88);
        if (i !== seq[at]) { listening = false; return api.over(seq.length - 1, `Era el ${btns[seq[at]].textContent}.`); }
        ring(i); if (++at === seq.length) next();
      };
      return b;
    });
    next();
    return () => timers.forEach(clearTimeout);
  },
});

GAMES.push({
  id: "cucarachas", name: "Buscaminas", goal: 1, wins: true, modes: ["8 × 8 con 8 minas", "8 × 10 con 13 minas", "10 × 13 con 24 minas", "11 × 15 con 36 minas"],
  help: "El número dice cuántas minas hay alrededor. Abrí todas las casillas sin mina.",
  start(host, api) {
    const [C, R, bugs] = api.by([[8, 8, 8], [8, 10, 13], [10, 13, 24], [11, 15, 36]].map(v => [v, v])), g = board(host, C, R, C > 8 ? "tight" : "");
    let bug = null, flagMode = false, done = false; const open = new Set(), flags = new Set(), holds = new Set();
    const near = i => { const o = []; for (let y = -1; y < 2; y++) for (let x = -1; x < 2; x++) { const a = i % C + x, b = Math.floor(i / C) + y; if ((x || y) && a >= 0 && b >= 0 && a < C && b < R) o.push(b * C + a); } return o; };
    const count = i => near(i).filter(j => bug.has(j)).length;
    const mode = api.tool("Marcar: no", () => { flagMode = !flagMode; mode.textContent = "Marcar: " + (flagMode ? "sí" : "no"); mode.setAttribute("aria-pressed", flagMode); });
    const mark = i => { if (done || open.has(i)) return; flags.has(i) ? flags.delete(i) : flags.add(i); sound.play("cloth", { v: .45 }); draw(); };
    const dig = i => {
      if (done || flags.has(i) || open.has(i)) return;
      if (!bug) { const safe = new Set([i, ...near(i)]); bug = new Set(shuffle([...Array(C * R).keys()].filter(j => !safe.has(j))).slice(0, bugs)); }
      if (bug.has(i)) { done = true; draw(); for (const j of bug) pop(cells[j], .2, rnd(350)); sound.play("boom", { v: 1, rate: .6 }); sound.play("wood1", { v: .8, rate: .5 }); sound.play("tumble", { v: .5, rate: .8, at: .08 }); return api.lose("Pisaste una mina."); }
      const was = new Set(open), q = [i]; while (q.length) { const j = q.pop(); if (open.has(j)) continue; open.add(j); flags.delete(j); if (!count(j)) q.push(...near(j)); }
      sound.tap(); draw();
      for (const j of open) if (!was.has(j)) pop(cells[j], .4, Math.hypot(j % C - i % C, Math.floor(j / C) - Math.floor(i / C)) * 35);
      if (open.size === C * R - bugs) { done = true; api.win("Campo despejado."); }
    };
    const cells = Array.from({ length: C * R }, (_, i) => {
      const b = el("button", "tile", g); let t, held = false;
      b.onpointerdown = e => { held = false; if (e.pointerType !== "mouse") holds.add(t = setTimeout(() => { held = true; mark(i); }, 400)); };
      b.onpointerup = b.onpointerleave = b.onpointercancel = () => clearTimeout(t);
      b.oncontextmenu = e => { e.preventDefault(); if (e.pointerType !== "touch" && !held) mark(i); };
      b.onclick = () => { if (held) { held = false; return; } flagMode ? mark(i) : dig(i); };
      return b;
    });
    const draw = () => {
      cells.forEach((b, i) => {
        const o = open.has(i), f = flags.has(i), x = done && bug?.has(i), n = o ? count(i) : 0;
        b.className = "tile" + (x ? " bug" : o ? " open" : f ? " flag" : ""); b.textContent = x ? "" : o ? n || "" : f ? "⚑" : "";
        b.setAttribute("aria-label", `Fila ${Math.floor(i / C) + 1}, columna ${i % C + 1}: ${x ? "mina" : o ? n : f ? "marcada" : "cerrada"}`);
      });
      api.status(`Quedan ${bugs - flags.size}`);
    };
    draw();
    return () => holds.forEach(clearTimeout);
  },
});

const F4 = (() => {
  const L = []; for (let y = 0; y < 6; y++) for (let x = 0; x < 7; x++) for (const [a, b] of [[1, 0], [0, 1], [1, 1], [1, -1]]) { const X = x + a * 3, Y = y + b * 3; if (X < 7 && Y < 6 && Y >= 0) L.push([0, 1, 2, 3].map(k => (y + b * k) * 7 + x + a * k)); }
  const drop = (b, c) => { for (let y = 5; y >= 0; y--) if (!b[y * 7 + c]) return y * 7 + c; return -1; };
  const line = b => L.find(l => b[l[0]] && l.every(i => b[i] === b[l[0]]));
  const rate = b => { let s = 0; for (const l of L) { let me = 0, you = 0; for (const i of l) b[i] === 2 ? me++ : b[i] === 1 && you++; if (!you) s += me * me * me; if (!me) s -= you * you * you; } return s; };
  const search = (b, d, who, lo, hi) => {
    if (line(b)) return who === 2 ? -10000 - d : 10000 + d;
    if (!d || b.every(Boolean)) return rate(b);
    for (const c of [3, 2, 4, 1, 5, 0, 6]) { const i = drop(b, c); if (i < 0) continue; b[i] = who; const v = search(b, d - 1, 3 - who, lo, hi); b[i] = 0; if (who === 2) lo = Math.max(lo, v); else hi = Math.min(hi, v); if (lo >= hi) break; }
    return who === 2 ? lo : hi;
  };
  const best = (b, depth) => { let top = -Infinity, pick = -1; for (const c of [3, 2, 4, 1, 5, 0, 6]) { const i = drop(b, c); if (i < 0) continue; b[i] = 2; const v = search(b, depth, 1, -Infinity, Infinity); b[i] = 0; if (v > top) { top = v; pick = i; } } return pick; };
  return { drop, line, best };
})();
GAMES.push({
  id: "cuatro", name: "Cuatro en línea", goal: 1, levels: true,
  help: "Soltá fichas y juntá cuatro en línea antes que la vecina.",
  start(host, api) {
    const b = Array(42).fill(0), g = board(host, 7, 6, "four"), depth = Math.min(api.level - 1, 5); let busy = false, timer;
    const chip = i => {
      const c = el("span", "chip p" + b[i], g), y = Math.floor(i / 7); c.style.gridArea = `${y + 1} / ${i % 7 + 1}`; chips[i] = c;
      const fall = (y + 1) * 108; if (calm.matches) return;
      c.animate([{ transform: `translateY(-${fall}%)`, easing: "cubic-bezier(.5,0,.9,.6)" }, { transform: "none", offset: .62, easing: "cubic-bezier(.1,.5,.5,1)" }, { transform: `translateY(-${fall * .1}%)`, offset: .78, easing: "cubic-bezier(.5,0,.9,.6)" }, { transform: "none" }], { duration: 230 + y * 65 });
    };
    const chips = [], cells = b.map((_, i) => { const c = el("button", "hole", g); c.style.gridArea = `${Math.floor(i / 7) + 1} / ${i % 7 + 1}`; c.onclick = () => play(i % 7); return c; });
    const draw = () => { const w = F4.line(b); cells.forEach((c, i) => { chips[i]?.classList.toggle("hit", !!w?.includes(i)); c.setAttribute("aria-label", `Columna ${i % 7 + 1}, fila ${Math.floor(i / 7) + 1}: ${["vacía", "tuya", "de la vecina"][b[i]]}`); }); return w; };
    const ended = () => { const w = draw(); if (w) { busy = true; b[w[0]] === 1 ? api.win("Le ganaste a la vecina.") : api.lose("La vecina hizo cuatro."); return true; } if (b.every(Boolean)) { busy = true; api.lose("Empate: tablero lleno."); return true; } };
    const play = c => {
      const i = F4.drop(b, c); if (busy || i < 0) return;
      b[i] = 1; chip(i); sound.play("tap1", { v: .6, at: .28 }); if (ended()) return;
      busy = true; api.status("Piensa…");
      timer = setTimeout(() => { const r = F4.best(b, depth); b[r] = 2; chip(r); sound.play("tap2", { v: .6, rate: .85, at: .28 }); busy = false; if (!ended()) api.status("Te toca"); }, 650);
    };
    draw(); api.status("Te toca");
    return () => clearTimeout(timer);
  },
});

// Memoria: tarjetas boca abajo, se destapan de a dos.
const FIGURES = ["Manzana", "Sandía", "Helado", "Velero", "Cohete", "Hongo", "Pez", "Mariposa", "Paraguas", "Cactus", "Globo", "Guitarra", "Tortuga", "Auto", "Pato"];
GAMES.push({
  id: "cartas", name: "Memoria", goal: 1, wins: true, modes: ["12 tarjetas", "16 tarjetas", "20 tarjetas", "30 tarjetas"],
  best: d => { const n = store.get("min:cartas:" + d, 0); return n ? `Mejor: ${n} jugadas` : "Sin récord"; },
  help: "Destapá dos tarjetas por jugada. Si son iguales, quedan. Encontrá todos los pares.",
  start(host, api) {
    const [C, R] = api.by([[3, 4], [4, 4], [4, 5], [5, 6]].map(v => [v, v])), key = "min:cartas:" + api.by([0, 1, 2, 3]), pairs = C * R / 2;
    const picks = shuffle([...FIGURES.keys()]).slice(0, pairs), deck = shuffle([...picks, ...picks]), g = board(host, C, R, "cards"), found = new Set();
    let open = [], moves = 0, timer = 0;
    const label = i => cards[i].setAttribute("aria-label", `Tarjeta ${i + 1}: ${found.has(i) || open.includes(i) ? FIGURES[deck[i]] : "tapada"}`);
    const hide = () => { clearTimeout(timer); const old = open; open = []; old.forEach(i => { cards[i].classList.remove("up"); label(i); }); };
    const show = i => {
      if (found.has(i) || found.size === deck.length) return;
      if (open.length === 2) hide(); else if (open[0] === i) return;
      open.push(i); cards[i].classList.add("up"); label(i); sound.play("card", { v: .5 });
      if (open.length < 2) return;
      api.status(++moves === 1 ? "1 jugada" : `${moves} jugadas`);
      if (deck[open[0]] !== deck[open[1]]) { timer = setTimeout(hide, 1000); return; }
      const pair = open; open = []; pair.forEach(k => { found.add(k); cards[k].classList.add("pair"); label(k); pop(cards[k], .86, 260); });
      if (found.size < deck.length) return void (timer = setTimeout(() => sound.good(), 200));
      const low = store.get(key, 0), record = !low || moves < low; if (record) store.set(key, moves);
      api.win(record ? `${moves} jugadas, tu mejor marca.` : `${moves} jugadas. Tu mejor marca es ${low}.`, 900);
    };
    const cards = deck.map((f, i) => {
      const b = el("button", "card", g); b.innerHTML = `<span><i></i><img src="img/carta-${f + 1}.webp" alt=""></span>`;
      b.onclick = () => show(i); pop(b, .5, i * 18); return b;
    });
    cards.forEach((_, i) => label(i)); api.status("0 jugadas");
    return () => clearTimeout(timer);
  },
});

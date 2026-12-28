"use strict";
const INK = "#4a2410";
const YARN_C = ["#ef6f5a", "#ffc933", "#5fc4a0", "#6f9cf0", "#b98be0", "#f59a4a", "#ee82ae", "#58c3dd", "#a9cf5a"];
const svgURL = s => "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="200" height="200">${s}</svg>`);
const YARN = YARN_C.map(c => sprite(svgURL(`<g fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"><circle cx="50" cy="50" r="47" fill="${c}" stroke-width="5"/><path d="M12 32Q48 22 84 24M6 50Q46 34 93 40M8 68Q34 46 62 37M35 93Q28 66 62 37M56 95Q46 66 74 39M78 84Q66 62 86 41"/></g>`)));
GAMES.push({
  id: "ovillos", name: "Juntar ovillos", goal: 300,
  help: "Soltá los ovillos. Dos iguales que se tocan se vuelven uno más grande.",
  start(host, api) {
    const R = [14, 19, 25, 32, 40, 49, 59, 71, 85], C = YARN_C, TOP = 96, STEP = 1 / 180, balls = [], fx = particles();
    let aim = 180, next = rnd(3), after = rnd(3), cool = 0, score = 0, acc = 0, over = 0, dead = false;
    const add = (x, y, k) => { const b = { x, y, px: x, py: y, k, r: R[k], a: Math.random() * 6, age: 0, s: 0 }; balls.push(b); return b; };
    const step = () => {
      for (const b of balls) { const vx = (b.x - b.px) * .999, vy = (b.y - b.py) * .999; b.px = b.x; b.py = b.y; b.x += vx; b.y += vy + 1500 * STEP * STEP; b.age += STEP; }
      for (let n = 0; n < 4; n++) {
        for (let i = 0; i < balls.length; i++) for (let j = i + 1; j < balls.length; j++) {
          const a = balls[i], b = balls[j], dx = b.x - a.x, dy = b.y - a.y, m = a.r + b.r, q = dx * dx + dy * dy; if (q >= m * m) continue;
          if (a.k === b.k && a.k < 8 && !a.out && !b.out) { a.out = b.out = true; continue; }
          const d = Math.sqrt(q) || .01, w = a.r * a.r / (a.r * a.r + b.r * b.r), o = (m - d) / d * .8; a.x -= dx * o * (1 - w); a.y -= dy * o * (1 - w); b.x += dx * o * w; b.y += dy * o * w;
        }
        for (const b of balls) { b.x = Math.max(b.r + 6, Math.min(354 - b.r, b.x)); if (b.y > 530 - b.r) { b.y = 530 - b.r; b.px += (b.x - b.px) * .05; } }
      }
      for (const b of balls) { const v = Math.hypot(b.x - b.px, b.y - b.py), max = 1100 * STEP; if (v > max) { b.px = b.x - (b.x - b.px) * max / v; b.py = b.y - (b.y - b.py) * max / v; } b.a += (b.x - b.px) / b.r; }
      const gone = balls.filter(b => b.out);
      while (gone.length) {
        const a = gone.shift(), i = gone.findIndex(b => b.k === a.k && Math.hypot(a.x - b.x, a.y - b.y) < a.r + b.r + 4); if (i < 0) { a.out = false; continue; }
        const b = gone.splice(i, 1)[0], x = (a.x + b.x) / 2, y = (a.y + b.y) / 2; balls.splice(balls.indexOf(a), 1); balls.splice(balls.indexOf(b), 1);
        add(x, y, a.k + 1).s = 1; score += (a.k + 1) * (a.k + 2) / 2; api.status(`${score}`); fx.burst(x, y, 12, C[a.k], 190, 4); fx.ring(x, y, R[a.k + 1], "#ffc933"); fx.burst(x, y, 7, "#fff3b8", 260, 3); sound.play("pop1 pop2", { v: .6, rate: 1.35 - a.k * .07 }); sound.play("cloth", { v: .4, rate: 1.2 }); if (a.k > 4) sound.step(a.k, .4, .05);
      }
    };
    api.status("0");
    return canvasGame(host, {
      move: x => { aim = x; },
      release: () => { if (cool > 0 || dead) return; const r = R[next]; add(Math.max(r + 6, Math.min(354 - r, aim)), 52, next); next = after; after = rnd(4); cool = .5; sound.play("cloth", { v: .3 }); },
      frame(dt, g, dir) {
        aim = Math.max(R[next] + 6, Math.min(354 - R[next], aim + dir * 260 * dt)); cool -= dt; acc += dt; while (acc > STEP && !dead) { step(); acc -= STEP; }
        g.fillStyle = "#ffd3dc"; g.fillRect(0, 0, 360, 540); g.fillStyle = "#fff4f1"; g.fillRect(0, TOP, 360, 444); g.fillStyle = "#ffe6e4"; for (let y = 0; y < 12; y++) for (let x = y % 2; x < 10; x += 2) g.fillRect(x * 38, TOP + y * 38, 38, 38);
        const high = balls.some(b => b.age > 1.2 && b.y - b.r < TOP); over = high ? over + dt : 0; g.strokeStyle = high ? "#d5405a" : "#e4b9c0"; g.lineWidth = 3; g.setLineDash([9, 8]); g.beginPath(); g.moveTo(0, TOP); g.lineTo(360, TOP); g.stroke(); g.setLineDash([]);
        const ball = (x, y, k, a, s = 1) => { const r = R[k] * s, im = YARN[k]; g.save(); g.translate(x, y); g.rotate(a); if (im.complete && im.naturalWidth) g.drawImage(im, -r, -r, r * 2, r * 2); else { g.fillStyle = C[k]; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); } g.restore(); };
        if (cool <= 0 && !dead) { g.strokeStyle = "#e4b9c0"; g.lineWidth = 2; g.beginPath(); g.moveTo(aim, 52); g.lineTo(aim, 530); g.stroke(); ball(aim, 52, next, 0); }
        g.globalAlpha = .7; ball(332, 24, after, 0, 14 / R[after]); g.globalAlpha = 1;
        for (const b of balls) { b.s = Math.max(0, b.s - dt * 5); ball(b.x, b.y, b.k, b.a, 1 + Math.sin(b.s * Math.PI) * .14); }
        fx.draw(g, dt); if (over > 1.6 && !dead) { dead = true; api.over(score, "La canasta se llenó."); }
      },
    });
  },
});

GAMES.push({
  id: "dosmil", name: "2048", goal: 2000,
  help: "Deslizá para mover todo. Dos números iguales se suman. Llegá al 2048.",
  start(host, api) {
    const g = el("div", "slide", host), at = Array(16).fill(null); let score = 0, sx, sy, dead = false, reached = false;
    for (let i = 0; i < 16; i++) el("span", "slot", g);
    const put = (t, i) => { t.e.style.setProperty("--x", i % 4); t.e.style.setProperty("--y", Math.floor(i / 4)); };
    const face = t => { const v = 2 ** (t.k + 1); t.e.firstChild.className = "n" + Math.min(t.k, 11) + (v > 999 ? " tiny" : v > 99 ? " mid" : ""); t.e.firstChild.textContent = v; };
    const spawn = () => { const free = at.flatMap((t, i) => t ? [] : [i]); if (!free.length) return; const i = free[rnd(free.length)], t = { k: Math.random() < .9 ? 0 : 1, e: el("div", "bld", g) }; el("div", "", t.e); at[i] = t; put(t, i); face(t); pop(t.e.firstChild, .2, 90); };
    const lines = { ArrowLeft: r => [0, 1, 2, 3].map(c => r * 4 + c), ArrowRight: r => [3, 2, 1, 0].map(c => r * 4 + c), ArrowUp: c => [0, 1, 2, 3].map(r => r * 4 + c), ArrowDown: c => [3, 2, 1, 0].map(r => r * 4 + c) };
    const stuck = () => at.every(Boolean) && !at.some((t, i) => t.k < 16 && ((i % 4 < 3 && at[i + 1].k === t.k) || (i < 12 && at[i + 4].k === t.k)));
    const slide = key => {
      if (dead) return; let moved = false, joined = 0;
      for (let n = 0; n < 4; n++) {
        const L = lines[key](n), tiles = L.map(i => at[i]).filter(Boolean), out = [];
        for (const t of tiles) { const p = out.at(-1); if (p && !p.with && p.k === t.k && t.k < 16) p.with = t; else out.push(t); }
        L.forEach((i, c) => { const t = out[c] || null; if (at[i] !== t) moved = true; at[i] = t; if (!t) return; put(t, i); if (t.with) { const w = t.with; delete t.with; moved = true; put(w, i); w.e.style.zIndex = 0; setTimeout(() => w.e.remove(), 130); t.k++; score += 2 ** (t.k + 1); joined = Math.max(joined, t.k); setTimeout(() => { face(t); pop(t.e.firstChild, 1.22); }, 110); } });
      }
      if (!moved) return; if (joined === 10 && !reached) { reached = true; sound.win(); confetti(); } joined ? (sound.play("block", { v: .35, rate: 1.2 }), sound.step(joined, .4)) : sound.play("card", { v: .3 }); api.status(`${score}`); spawn(); if (stuck()) { dead = true; api.over(score, "No quedan movimientos."); }
    };
    const kd = e => { if (lines[e.key] && !$("end").open) { e.preventDefault(); slide(e.key); } }; addEventListener("keydown", kd);
    g.onpointerdown = e => { g.setPointerCapture(e.pointerId); sx = e.clientX; sy = e.clientY; };
    g.onpointermove = e => { if (sx === undefined) return; const x = e.clientX - sx, y = e.clientY - sy; if (Math.max(Math.abs(x), Math.abs(y)) < 26) return; sx = undefined; slide(Math.abs(x) > Math.abs(y) ? x > 0 ? "ArrowRight" : "ArrowLeft" : y > 0 ? "ArrowDown" : "ArrowUp"); };
    g.onpointerup = g.onpointercancel = () => { sx = undefined; };
    spawn(); spawn(); api.status("0"); return () => removeEventListener("keydown", kd);
  },
});

const SHAPES = (() => {
  const base = ["1", "11", "111", "1111", "11111", "11/11", "111/111", "111/111/111", "10/11", "100/111", "001/111", "111/010", "110/011", "011/110", "100/100/111"], seen = new Map();
  for (const s of base) { let m = s.split("/").map(r => [...r].map(Number)); for (let k = 0; k < 4; k++) { seen.set(JSON.stringify(m), m); m = m[0].map((_, c) => m.map(r => r[c]).reverse()); } }
  return [...seen.values()].map(m => m.flatMap((r, y) => r.flatMap((v, x) => v ? [[x, y]] : [])));
})();
GAMES.push({
  id: "mosaico", name: "Bloques", goal: 200,
  help: "Arrastrá las piezas al tablero. Una fila o columna completa se limpia.",
  start(host, api) {
    const N = 8, box = el("div", "mosaic", host), g = board(box, N, N, "wall"), tray = el("div", "tray", box), at = Array(64).fill(-1), hand = [null, null, null]; let score = 0, combo = 0, pick = -1, drag = null, dead = false;
    const cells = at.map((_, i) => { const b = el("button", "cell", g); b.onclick = () => { if (pick >= 0) place(pick, i % N, Math.floor(i / N)); }; return b; });
    const fits = (p, x, y) => p.s.every(([a, b]) => x + a >= 0 && y + b >= 0 && x + a < N && y + b < N && at[(y + b) * N + x + a] < 0);
    const anywhere = p => at.some((_, i) => fits(p, i % N, Math.floor(i / N)));
    const size = p => [Math.max(...p.s.map(c => c[0])) + 1, Math.max(...p.s.map(c => c[1])) + 1];
    const draw = () => cells.forEach((b, i) => { b.className = "cell" + (at[i] < 0 ? "" : " z z" + at[i]); b.setAttribute("aria-label", `Fila ${Math.floor(i / N) + 1}, columna ${i % N + 1}, ${at[i] < 0 ? "libre" : "ocupada"}`); });
    const hint = (p, x, y) => { cells.forEach(b => b.classList.remove("aim")); if (p && fits(p, x, y)) for (const [a, b] of p.s) cells[(y + b) * N + x + a].classList.add("aim"); };
    const deal = () => { do { for (let i = 0; i < 3; i++) hand[i] = { s: SHAPES[rnd(SHAPES.length)], c: rnd(6) }; } while (!hand.some(anywhere)); show(); };
    const show = () => {
      tray.replaceChildren(...hand.map((p, i) => {
        const b = el("button", "piece" + (i === pick ? " sel" : "") + (p && !anywhere(p) ? " off" : "")); b.setAttribute("aria-label", p ? `Pieza ${i + 1}, ${p.s.length} baldosas` : "Lugar vacío"); if (!p) { b.disabled = true; return b; }
        const [w, h] = size(p), m = el("span", "bits", b); m.style.setProperty("--w", w); m.style.setProperty("--t", h); for (const [x, y] of p.s) { const q = el("i", "z z" + p.c, m); q.style.gridArea = `${y + 1}/${x + 1}`; }
        b.onclick = e => { if (e.detail === 0) { pick = pick === i ? -1 : i; show(); tray.children[i].focus(); } }; b.onpointerdown = e => lift(e, i, m); return b;
      }));
    };
    const lift = (e, i, m) => {
      if (dead || drag) return; e.preventDefault(); const p = hand[i], c = cells[0].getBoundingClientRect(), u = cells[1].getBoundingClientRect().left - c.left, [w, h] = size(p), ghost = m.cloneNode(true), rise = e.pointerType === "mouse" ? 0 : 70; let spot = null, moved = false; const x0 = e.clientX, y0 = e.clientY;
      ghost.classList.add("ghost"); ghost.style.setProperty("--u", u + "px"); document.body.append(ghost); m.style.opacity = 0;
      const go = v => { const x = v.clientX - w * u / 2, y = v.clientY - h * u / 2 - rise; if (Math.hypot(v.clientX - x0, v.clientY - y0) > 8) moved = true; ghost.style.transform = `translate(${x}px,${y}px)`; const X = Math.round((x - c.left) / u), Y = Math.round((y - c.top) / u); spot = fits(p, X, Y) ? [X, Y] : null; hint(p, X, Y); };
      const end = v => { drag(); hint(); if (v.type === "pointerup" && moved && spot) place(i, ...spot); else { m.style.opacity = ""; if (!moved && v.type === "pointerup") { pick = pick === i ? -1 : i; show(); } } };
      drag = () => { removeEventListener("pointermove", go); removeEventListener("pointerup", end); removeEventListener("pointercancel", end); ghost.remove(); drag = null; };
      addEventListener("pointermove", go); addEventListener("pointerup", end); addEventListener("pointercancel", end); go(e);
    };
    const place = (i, x, y) => {
      const p = hand[i]; if (dead || !p) return; if (!fits(p, x, y)) return sound.play("wood1", { v: .4, rate: .8 });
      for (const [a, b] of p.s) at[(y + b) * N + x + a] = p.c; hand[i] = null; pick = -1; score += p.s.length; draw(); p.s.forEach(([a, b]) => pop(cells[(y + b) * N + x + a], .75)); sound.play("wood2 block", { v: .5 });
      const full = []; for (let k = 0; k < N; k++) { const r = [...Array(N).keys()].map(j => k * N + j), c = [...Array(N).keys()].map(j => j * N + k); for (const L of [r, c]) if (L.every(j => at[j] >= 0)) full.push(L); }
      if (full.length) { combo++; score += full.length * full.length * 10 * combo; new Set(full.flat()).forEach(j => { const s = el("i", "z fly z" + at[j], cells[j]), d = Math.hypot(j % N - x, Math.floor(j / N) - y) * 28; at[j] = -1; s.animate([{ transform: "none", opacity: 1 }, { transform: "scale(1.2)", opacity: 1, offset: .3 }, { transform: "scale(0) rotate(90deg)", opacity: 0 }], { duration: calm.matches ? 1 : 380, delay: d, fill: "both" }).onfinish = () => s.remove(); }); draw(); full.forEach((_, n) => (n || sound.play("tumble", { v: .55, rate: 1.3 }), sound.bell(84 + [0, 4, 7, 12, 16, 19][Math.min(combo + n, 5)], .35, n * .1))); } else combo = 0;
      api.status(`${score}`); hand.some(Boolean) ? show() : deal(); if (!hand.some(p => p && anywhere(p))) { dead = true; api.over(score, "Ninguna pieza entra."); }
    };
    draw(); deal(); api.status("0"); return () => drag?.();
  },
});

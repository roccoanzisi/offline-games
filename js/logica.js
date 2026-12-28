"use strict";
// Sol despierto y luna dormida, del mismo mundo que la corona.
const SUN = '<svg class="sun" viewBox="0 0 100 100" aria-hidden="true"><path class="ray" d="M80.2 43.0L96.0 50.0 80.2 57.0ZM76.3 66.4L82.5 82.5 66.4 76.3ZM57.0 80.2L50.0 96.0 43.0 80.2ZM33.6 76.3L17.5 82.5 23.7 66.4ZM19.8 57.0L4.0 50.0 19.8 43.0ZM23.7 33.6L17.5 17.5 33.6 23.7ZM43.0 19.8L50.0 4.0 57.0 19.8ZM66.4 23.7L82.5 17.5 76.3 33.6Z"/><circle class="disc" cx="50" cy="50" r="31"/><path class="shine" d="M29 41Q33 31 42 27"/><g class="cheeks"><ellipse cx="31" cy="58" rx="5.500" ry="4"/><ellipse cx="69" cy="58" rx="5.500" ry="4"/></g><g class="eyes"><ellipse cx="39" cy="49" rx="4.500" ry="5.500"/><ellipse cx="61" cy="49" rx="4.500" ry="5.500"/><g fill="#fff"><circle cx="40.700" cy="46.800" r="1.900"/><circle cx="62.700" cy="46.800" r="1.900"/></g></g><path class="mouth" d="M43 58Q50 67 57 58"/></svg>';
const MOON = '<svg class="moon" viewBox="0 0 100 100" aria-hidden="true"><path class="disc" d="M66 12A40 40 0 1 0 88 66 31 31 0 0 1 66 12Z"/><path class="shine" d="M22 42Q27 28 39 21"/><g class="cheeks"><ellipse cx="27" cy="63" rx="5" ry="3.800"/><ellipse cx="54" cy="70" rx="5" ry="3.800"/></g><path class="mouth" d="M25 52Q29.500 57 34 53M45 57Q49.500 62 54 58M35 67Q38 71.500 42 68.500"/><path class="star" d="M78 22 81 30 89 33 81 36 78 44 75 36 67 33 75 30Z"/></svg>';
const LUNAR = (() => {
  const ok = (b, n, i) => {
    const x = i % n, y = Math.floor(i / n), v = b[i];
    for (const [s, d, p] of [[y * n, 1, x], [x, n, y]]) { let c = 0, run = 0; for (let k = 0; k < n; k++) { const same = b[s + k * d] === v; if (same) c++; run = same ? run + 1 : 0; if (run > 2) return false; } if (c > n / 2) return false; }
    return true;
  };
  // Primero lo que sólo admite un valor: así contar soluciones es rápido.
  const count = (b, n, limit, mix) => {
    let at = -1, opts; for (let i = 0; i < n * n; i++) if (!b[i]) { const f = [1, 2].filter(v => { b[i] = v; const r = ok(b, n, i); b[i] = 0; return r; }); if (!opts || f.length < opts.length) { at = i; opts = f; if (f.length < 2) break; } }
    if (at < 0) return 1; let c = 0; for (const v of mix ? shuffle(opts) : opts) { b[at] = v; c += count(b, n, limit - c, mix); if (mix && c) return c; if (c >= limit) break; } b[at] = 0; return c;
  };
  const make = (n, extra = 0) => { const sol = Array(n * n).fill(0); count(sol, n, 1, true); const b = [...sol]; for (const i of shuffle([...sol.keys()])) { const v = b[i]; b[i] = 0; if (count([...b], n, 2) > 1) b[i] = v; } shuffle([...b.keys()].filter(i => !b[i])).slice(0, extra).forEach(i => { b[i] = sol[i]; }); return { b, sol }; };
  return { ok, make, count };
})();
GAMES.push({
  id: "luna", name: "Binario", goal: 3, levels: true, fixed: true,
  help: "Misma cantidad de soles y lunas por fila y columna. Nunca tres iguales seguidos.",
  start(host, api) {
    const n = api.by([6, [6, 8], 8, 10]), { b, sol } = LUNAR.make(n, api.by([[8, 5], [0, 8], 0, 0])), given = b.map(Boolean), past = [], g = board(host, n, n, "realm sky"); let done = false;
    const cells = b.map((_, i) => { const c = el("button", "land" + (given[i] ? " fix" : ""), g); c.onclick = () => { if (done || given[i]) return; past.push([...b]); b[i] = (b[i] + 1) % 3; b[i] ? sound.play("pop1", { v: .5, rate: b[i] === 1 ? 1.25 : .9, drift: .01 }) : sound.play("mark", { v: .4, rate: .8 }); draw(); }; return c; }), shown = Array(n * n).fill(0);
    api.tool("Deshacer", () => { if (past.length) { b.splice(0, b.length, ...past.pop()); draw(); } });
    api.hint(() => { const i = shuffle([...b.keys()]).find(i => b[i] !== sol[i]); if (i === undefined) return; past.push([...b]); b[i] = sol[i]; draw(); return true; });
    const draw = () => {
      cells.forEach((c, i) => { if (b[i] !== shown[i]) { c.innerHTML = ["", SUN, MOON][b[i]]; c.style.setProperty("--blink", `${-(i * 7 % 43) / 10}s`); if (b[i]) pop(c.firstChild, .3); shown[i] = b[i]; } c.classList.toggle("s1", b[i] === 1); c.classList.toggle("s2", b[i] === 2); c.classList.toggle("clash", !!b[i] && !LUNAR.ok(b, n, i)); c.setAttribute("aria-label", `Fila ${Math.floor(i / n) + 1}, columna ${i % n + 1}: ${["vacía", "sol", "luna"][b[i]]}${given[i] ? ", fija" : ""}`); });
      api.status(`Faltan ${b.filter(v => !v).length}`); if (b.every((v, i) => v && LUNAR.ok(b, n, i))) { done = true; cells.forEach((c, i) => pop(c.firstChild, .5, (i % n + Math.floor(i / n)) * 45)); api.win("Cielo en equilibrio.", 900); }
    };
    draw();
  },
});

const LOTS = (() => {
  const cellsOf = (r, n) => { const o = []; for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) o.push(y * n + x); return o; };
  const count = (num, n, limit) => {
    const used = Array(n * n).fill(false);
    const go = () => { const i = used.indexOf(false); if (i < 0) return 1; const x = i % n, y = Math.floor(i / n); let c = 0; for (let h = 1; y + h <= n; h++) for (let w = 1; x + w <= n; w++) { const L = cellsOf({ x, y, w, h }, n); if (L.some(j => used[j])) break; const k = L.filter(j => num[j]); if (k.length > 1) break; if (k.length === 1 && num[k[0]] === w * h) { L.forEach(j => { used[j] = true; }); c += go(); L.forEach(j => { used[j] = false; }); if (c >= limit) return c; } } return c; };
    return go();
  };
  const make = n => {
    for (;;) {
      const rects = [], cut = r => { const a = r.w * r.h; if (a <= 3 || (a <= 9 && dice() < .45)) return rects.push(r); const wide = r.w === r.h ? dice() < .5 : r.w > r.h, k = 1 + rnd((wide ? r.w : r.h) - 1); if (wide) { cut({ ...r, w: k }); cut({ ...r, x: r.x + k, w: r.w - k }); } else { cut({ ...r, h: k }); cut({ ...r, y: r.y + k, h: r.h - k }); } };
      cut({ x: 0, y: 0, w: n, h: n }); if (rects.filter(r => r.w * r.h === 1).length > 1) continue;
      const num = Array(n * n).fill(0); for (const r of rects) { const L = cellsOf(r, n); num[L[rnd(L.length)]] = L.length; } if (count(num, n, 2) === 1) return { num, rects };
    }
  };
  return { make, count, cellsOf };
})();
GAMES.push({
  id: "terrenos", name: "Rectángulos", goal: 3, levels: true, fixed: true,
  help: "Arrastrá para marcar rectángulos. Cada uno lleva un solo número: su cantidad de casillas.",
  start(host, api) {
    const n = api.by([[5, 6], [6, 7], 8, [9, 10]]), { num, rects } = LOTS.make(n), g = board(host, n, n, "realm plots"), lots = [], past = []; let from = -1, to = -1, done = false, color = 0;
    const cells = num.map((v, i) => { const c = el("button", "land", g, v || ""); c.onclick = e => { if (e.detail === 0 && !done) { if (from < 0) { from = to = i; draw(); } else { to = i; close(); } } }; return c; });
    const area = () => { const a = from % n, b = to % n, c = Math.floor(from / n), d = Math.floor(to / n); return { x: Math.min(a, b), y: Math.min(c, d), w: Math.abs(a - b) + 1, h: Math.abs(c - d) + 1 }; };
    const good = r => { const k = LOTS.cellsOf(r, n).filter(j => num[j]); return k.length === 1 && num[k[0]] === r.w * r.h; };
    const lay = r => { past.push([...lots]); const L = new Set(LOTS.cellsOf(r, n)); for (let i = lots.length; i--;) if (LOTS.cellsOf(lots[i], n).some(j => L.has(j))) lots.splice(i, 1); lots.push({ ...r, c: color++ % 9 }); draw(); LOTS.cellsOf(r, n).forEach(j => pop(cells[j], .88)); good(r) ? sound.good() : sound.tap(); if (lots.every(good) && lots.reduce((s, r) => s + r.w * r.h, 0) === n * n) { done = true; cells.forEach((c, i) => pop(c, .7, (i % n + Math.floor(i / n)) * 45)); api.win(`Repartiste ${lots.length} terrenos.`, 900); } };
    const close = () => { const r = area(), one = from === to, hit = lots.findIndex(l => LOTS.cellsOf(l, n).includes(from)); from = to = -1; if (one && hit >= 0) { past.push([...lots]); lots.splice(hit, 1); sound.tap(); draw(); } else if (one && num[r.y * n + r.x] !== 1) draw(); else lay(r); };
    const under = e => cells.indexOf(document.elementFromPoint(e.clientX, e.clientY)?.closest("button"));
    g.onpointerdown = e => { if (done) return; from = to = under(e); draw(); };
    const mv = e => { if (from < 0 || !e.buttons) return; const i = under(e); if (i >= 0 && i !== to) { to = i; sound.play("mark", { v: .25, rate: 1.1 }); draw(); } }, up = e => { if (from >= 0 && e.type === "pointerup") close(); else { from = to = -1; draw(); } };
    addEventListener("pointermove", mv); addEventListener("pointerup", up); addEventListener("pointercancel", up);
    api.tool("Deshacer", () => { if (past.length) { lots.splice(0, lots.length, ...past.pop()); draw(); } });
    api.hint(() => { const r = shuffle([...rects]).find(r => !lots.some(l => l.x === r.x && l.y === r.y && l.w === r.w && l.h === r.h)); if (r) lay(r); return !!r; });
    const draw = () => {
      const own = Array(n * n).fill(-1); lots.forEach((r, k) => LOTS.cellsOf(r, n).forEach(j => { own[j] = k; })); const sel = new Set(from < 0 ? [] : LOTS.cellsOf(area(), n));
      cells.forEach((c, i) => { const o = own[i], x = i % n, y = Math.floor(i / n), edge = (out, j) => o >= 0 && (out || own[j] !== o); c.className = ["land", o >= 0 ? "t" + lots[o].c : "", o >= 0 && !good(lots[o]) ? "odd" : "", edge(!y, i - n) ? "wt" : "", edge(y === n - 1, i + n) ? "wb" : "", edge(!x, i - 1) ? "wl" : "", edge(x === n - 1, i + 1) ? "wr" : "", sel.has(i) ? "aim" : ""].join(" "); c.setAttribute("aria-label", `Fila ${y + 1}, columna ${x + 1}${num[i] ? ", número " + num[i] : ""}${o >= 0 ? ", con terreno" : ""}`); });
      api.status(sel.size ? `${sel.size}` : `${own.filter(v => v >= 0).length}/${n * n}`);
    };
    draw(); return () => { removeEventListener("pointermove", mv); removeEventListener("pointerup", up); removeEventListener("pointercancel", up); };
  },
});

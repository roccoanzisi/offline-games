"use strict";
// Coronas: una por fila, por columna y por color; dos coronas nunca se tocan.
const REINOS = (() => {
  const solve = (reg, n, limit) => {
    const found = [], cols = new Set(), used = new Set(), pick = [];
    const row = y => {
      if (y === n) { found.push([...pick]); return; }
      for (let x = 0; x < n && found.length < limit; x++) {
        const r = reg[y * n + x];
        if (cols.has(x) || used.has(r) || (y && Math.abs(pick[y - 1] - x) < 2)) continue;
        cols.add(x); used.add(r); pick[y] = x; row(y + 1); cols.delete(x); used.delete(r);
      }
    };
    row(0); return found;
  };
  const around = (i, n) => [i % n ? i - 1 : -1, i % n < n - 1 ? i + 1 : -1, i - n, i + n].filter(j => j >= 0 && j < n * n);
  const joined = (reg, n, r) => {
    const all = reg.flatMap((v, i) => v === r ? [i] : []), seen = new Set([all[0]]), q = [all[0]];
    while (q.length) for (const j of around(q.pop(), n)) if (reg[j] === r && !seen.has(j)) { seen.add(j); q.push(j); }
    return seen.size === all.length;
  };
  const place = n => { for (;;) { const p = shuffle([...Array(n).keys()]); if (p.every((x, y) => !y || Math.abs(x - p[y - 1]) > 1)) return p; } };
  const make = (n, singles = 1) => {
    for (;;) {
      const sol = place(n), reg = Array(n * n).fill(-1); sol.forEach((x, y) => { reg[y * n + x] = y; });
      const pull = sol.map(() => .25 + dice());
      for (let left = n * n - n; left;) {
        const i = rnd(n * n); if (reg[i] >= 0) continue;
        const near = around(i, n).map(j => reg[j]).filter(r => r >= 0 && dice() < pull[r]); if (near.length) { reg[i] = near[rnd(near.length)]; left--; }
      }
      // Mientras haya otra solución, se mueve una frontera que la rompe.
      for (let k = 0; k < 150; k++) {
        const other = solve(reg, n, 2).find(s => s.some((x, y) => x !== sol[y])); if (!other) { if (sol.filter((_, r) => reg.filter(v => v === r).length === 1).length > singles) break; return { n, reg, sol }; }
        const moves = shuffle(other.flatMap((x, y) => x === sol[y] ? [] : around(y * n + x, n).map(j => [y * n + x, reg[j]]).filter(([i, r]) => r !== reg[i])));
        const ok = moves.find(([i, r]) => { const old = reg[i]; reg[i] = r; if (joined(reg, n, old)) return true; reg[i] = old; return false; });
        if (!ok) break;
      }
    }
  };
  return { make, solve, joined };
})();

// La corona es un personaje: regordeta y con cachetes. Sólo aparece si está bien puesta.
const CROWN = `<svg class="crown" viewBox="0 0 100 100" aria-hidden="true"><path class="body" d="M21 87Q15 87 14 80L8 44Q8 36 15 39L31 51 45 25Q50 18 55 25L69 51 85 39Q92 36 92 44L86 80Q85 87 79 87Z"/><path class="shade" d="M14 75 14.500 80Q15 87 21 87H79Q85 87 85.500 80L86 75Q68 83 50 83T14 75Z"/><path class="shine" d="M17 50 19 62M46 34 42 41"/><g class="gems"><circle cx="11" cy="35" r="7.500" fill="#6cc8ff"/><circle cx="50" cy="16" r="9" fill="#ff6f8e"/><circle cx="89" cy="35" r="7.500" fill="#6cc8ff"/></g><g fill="#fff"><circle cx="8.500" cy="32" r="2.200"/><circle cx="47" cy="12.500" r="2.800"/><circle cx="86.500" cy="32" r="2.200"/></g><g class="cheeks"><ellipse cx="26" cy="72" rx="7" ry="4.800"/><ellipse cx="74" cy="72" rx="7" ry="4.800"/></g><g class="eyes"><ellipse cx="36" cy="63" rx="5.500" ry="6.500"/><ellipse cx="64" cy="63" rx="5.500" ry="6.500"/><g fill="#fff"><circle cx="38" cy="60.500" r="2.300"/><circle cx="66" cy="60.500" r="2.300"/></g></g><path class="mouth" d="M43 69Q46.500 75 50 70 53.500 75 57 69"/></svg>`;

const CROSS = '<svg class="cross" viewBox="0 0 100 100" aria-hidden="true"><path class="edge" d="M24 24 76 76M76 24 24 76"/><path d="M24 24 76 76M76 24 24 76"/></svg>';
// Estado de cada casilla: vacía, X puesta por quien juega, corona correcta, X roja de un error.
const FREE = 0, MARK = 1, KING = 2, MISS = 3;

GAMES.unshift({
  id: "reinos", name: "Coronas", goal: 3, levels: true, fixed: true, wide: true, paper: "#fff1c4",
  help: "Una corona por fila, columna y color. No se tocan ni en diagonal. Un toque: X. Doble toque o mantener: corona.",
  start(host, api) {
    const { n, reg, sol } = REINOS.make(api.by([[5, 6], [6, 7], 8, 9]), api.by([1, 1, 0, 0])), at = Array(n * n).fill(0), past = [];
    const g = board(host, n, n, "realm"), tint = shuffle([...Array(9).keys()]);
    let drag = null, erase = false, swiped = false, done = false, hearts = 3, tapped = -1, when = 0, hold = 0; api.lives(3);
    const locked = i => at[i] === KING || at[i] === MISS;
    // El primer toque responde al instante; si el segundo llega rápido, corona.
    const tap = i => {
      if (locked(i)) return; const now = performance.now(), twice = tapped === i && now - when < 360; tapped = twice ? -1 : i; when = now;
      if (twice) return crown(i);
      past.push([...at]); at[i] = at[i] ? FREE : MARK; sound.play("mark", { v: .5, rate: at[i] ? 1 : .8 }); draw();
    };
    const crown = i => {
      if (locked(i)) return; tapped = -1;
      if (sol[Math.floor(i / n)] === i % n) {
        at[i] = KING; sound.play("pop1", { v: .5 }); sound.good(); draw(); if (calm.matches) return;
        // La nueva cae y se aplasta; las demás festejan con un saltito.
        cells[i].firstChild.animate([{ transform: "translateY(-45%) scale(.7,1.2)", opacity: 0 }, { transform: "scale(1.25,.7) translateY(16%)", opacity: 1, offset: .4 }, { transform: "scale(.88,1.15) translateY(-12%)", offset: .62 }, { transform: "scale(1.07,.94)", offset: .82 }, { transform: "none" }], { duration: 480, easing: "ease-out" });
        if (at.filter(v => v === KING).length < n) cells.forEach((c, k) => { if (k !== i && at[k] === KING) c.firstChild.animate([{ transform: "none" }, { transform: "translateY(-18%) rotate(-7deg)" }, { transform: "scale(1.08,.92)" }, { transform: "none" }], { duration: 380, delay: 180 }); });
        return;
      }
      at[i] = MISS; hearts--; api.lives(hearts); sound.bad(); draw();
      if (!calm.matches) cells[i].animate([{ transform: "none" }, { transform: "translateX(-9%)" }, { transform: "translateX(9%)" }, { transform: "translateX(-6%)" }, { transform: "none" }], 340);
      if (!hearts) { done = true; api.lose("Te quedaste sin vidas. Probá el mismo nivel otra vez."); }
    };
    const cells = reg.map((r, i) => {
      const b = el("button", "land t" + tint[r], g);
      b.onclick = () => { if (swiped) { swiped = false; return; } if (done) return; tap(i); };
      return b;
    });
    g.oncontextmenu = e => e.preventDefault();
    g.onpointerdown = e => {
      swiped = false; clearTimeout(hold); drag = cells.indexOf(e.target.closest("button")); erase = at[drag] === MARK; const i = drag;
      if (i >= 0 && !done && !locked(i)) hold = setTimeout(() => { if (drag !== i || swiped) return; swiped = true; drag = null; store.get("buzz", true) && navigator.vibrate?.(15); crown(i); }, 480);
    };
    // Arrastrar marca varias; si se empieza sobre una X, las borra.
    g.onpointermove = e => {
      if (drag === null || !e.buttons || done) return;
      const i = cells.indexOf(document.elementFromPoint(e.clientX, e.clientY)?.closest("button")); if (i < 0 || i === drag) return;
      clearTimeout(hold); if (!swiped) { swiped = true; tapped = -1; past.push([...at]); }
      for (const j of [drag, i]) if (j >= 0 && at[j] === (erase ? MARK : FREE)) { at[j] = erase ? FREE : MARK; sound.play("mark", { v: .35, rate: erase ? .8 : 1 }); }
      drag = i; draw();
    };
    g.onpointerup = g.onpointercancel = () => { clearTimeout(hold); drag = null; if (swiped) setTimeout(() => { swiped = false; }); };
    // Deshacer sólo mueve las X: coronas y errores quedan. Saltea pasos que ya no cambian nada.
    api.tool("Deshacer", () => { tapped = -1; for (let moved = false; past.length && !moved;) past.pop().forEach((v, i) => { if (!locked(i) && v !== at[i]) { at[i] = v; moved = true; } }); draw(); });
    api.hint(() => { const y = sol.findIndex((x, r) => at[r * n + x] !== KING); if (y < 0) return false; at[y * n + sol[y]] = KING; sound.good(); draw(); return true; });
    const shown = Array(n * n).fill(0);
    const draw = () => {
      const kings = at.flatMap((v, i) => v === 2 ? [i] : []);
      cells.forEach((b, i) => {
        if (at[i] !== shown[i]) { b.innerHTML = ["", CROSS, CROWN, CROSS][at[i]]; b.classList.toggle("miss", at[i] === MISS); if (at[i] && at[i] !== KING) pop(b.firstChild, .2); if (at[i] === KING) b.style.setProperty("--blink", `${-(i * 7 % 43) / 10}s`); shown[i] = at[i]; }
        b.setAttribute("aria-label", `Fila ${Math.floor(i / n) + 1}, columna ${i % n + 1}, color ${reg[i] + 1}: ${["vacía", "con X", "corona", "error"][at[i]]}`);
      });
      api.status(`${kings.length}/${n}`);
      if (kings.length === n) {
        done = true;
        if (!calm.matches) kings.forEach((i, k) => cells[i].firstChild.animate([{ transform: "none" }, { transform: "translateY(-34%) rotate(-9deg)" }, { transform: "none" }, { transform: "translateY(-10%)" }, { transform: "none" }], { duration: 560, delay: 120 + k * 70, easing: "ease-in-out" }));
        api.win(`Las ${n} coronas están en su lugar.`, 900 + n * 70);
      }
    };
    draw(); return () => clearTimeout(hold);
  },
});

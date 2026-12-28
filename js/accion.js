"use strict";
const puffs = (g, off, y0 = 60) => { for (let i = 0; i < 4; i++) { const x = ((i * 137 - off * (.6 + i % 3 * .25)) % 520 + 520) % 520 - 90, y = y0 + i * 97 % 330; g.beginPath(); g.moveTo(x, y + 16); g.arc(x, y, 16, Math.PI / 2, Math.PI * 1.45); g.arc(x + 23, y - 11, 22, Math.PI * 1.1, Math.PI * 1.9); g.arc(x + 48, y, 16, Math.PI * 1.55, Math.PI / 2); g.closePath(); inked(g, "#fff", 2.5); } };
const KITE = ["#f2574b", "#ffc83d", "#3fb68b", "#4a86e8"];
GAMES.push({
  id: "barrilete", name: "Barrilete", goal: 10,
  help: "Tocá para que el viento levante el barrilete. Esquivá los postes.",
  start(host, api) {
    let y = 240, v = 0, x = 0, score = 0, live = false, dead = false, t = 0, boom = 0; const posts = [], fx = particles(), tail = Array.from({ length: 12 }, (_, i) => ({ x: 100 - i * 9, y: 240 }));
    const flap = () => { if (dead) return; live = true; v = -330; sound.play("flap", { v: .5, rate: 1.2 }); };
    api.status("0");
    return canvasGame(host, {
      press: flap,
      frame(dt, g) {
        t += dt; const sp = dead ? 0 : 135 + Math.min(score * 2, 60); x += sp * dt; boom = Math.max(0, boom - dt * 3);
        if (live) { v += 980 * dt; y += v * dt; } else y = 240 + Math.sin(t * 3) * 8;
        if (live && !dead) { if (!posts.length || posts.at(-1).x < x + 200) { const gap = Math.max(128, 178 - score * 1.6), last = posts.at(-1)?.c ?? 250; posts.push({ x: x + 400, c: Math.max(120, Math.min(400, last + (Math.random() - .5) * 230)), gap }); } }
        if (posts[0]?.x < x - 60) posts.shift();
        const die = () => { if (dead) return; dead = true; boom = 1; v = -260; fx.burst(110, y, 20, "#f2574b", 220, 4); api.over(score, `Pasaste ${score} postes.`); };
        for (const p of posts) { const X = p.x - x; if (!p.ok && X + 22 < 110) { p.ok = true; score++; api.status(`${score}`); sound.note(84, .45); } if (X < 124 && X + 44 > 96 && (y - 14 < p.c - p.gap / 2 || y + 14 > p.c + p.gap / 2)) die(); }
        if (y > 492) { y = 492; v = 0; die(); } if (y < 8) { y = 8; v = 0; }
        const s = g.createLinearGradient(0, 0, 0, 540); s.addColorStop(0, "#45b0fa"); s.addColorStop(1, "#c9f0ff"); g.fillStyle = s; g.fillRect(0, 0, 360, 540); g.save(); g.translate(0, boom * Math.sin(t * 80) * 6); puffs(g, x * .2);
        sunny(g, 300, 70, t);
        for (const [k, base, hues] of [[.25, 130, ["#c5b4f0", "#f3b6c8", "#a9d3f7"]], [.55, 78, ["#ffd166", "#ef9f86", "#8fd0b8"]]]) for (let n = Math.floor(x * k / 62) - 1; n < x * k / 62 + 7; n++) { const h = base + (n * 53 % 60 + 60) % 60, X = n * 62 - x * k, m = (n % 3 + 3) % 3; g.beginPath(); if (m === 1) { g.moveTo(X, 520); g.lineTo(X, 510 - h); g.lineTo(X + 29, 488 - h); g.lineTo(X + 58, 510 - h); g.lineTo(X + 58, 520); } else g.rect(X, 510 - h, 58, h + 10); inked(g, hues[m], 2.5); for (let r = 0; r < Math.floor(h / 24) - 1; r++) for (let c = 0; c < 3; c++) { g.fillStyle = (r * 5 + c * 3 + m + (n & 3)) % 4 ? "#ffffffa8" : "#ffc933"; g.fillRect(X + 9 + c * 15, 522 - h + r * 22, 9, 12); } }
        for (const p of posts) { const X = p.x - x, a = p.c - p.gap / 2, b = p.c + p.gap / 2; const post = (y0, y1, cap) => { slabbed(g, X + 5, y0, 34, y1 - y0, 3, "#f59a4a"); g.strokeStyle = "#ffffff80"; g.lineWidth = 3; g.beginPath(); g.moveTo(X + 13, y0 + 8); g.lineTo(X + 13, y1 - 6); g.stroke(); slabbed(g, X, cap, 44, 18, 6, "#ef6f5a"); }; post(-10, a - 8, a - 18); post(b + 8, 510, b); }
        g.beginPath(); g.rect(-6, 506, 372, 50); inked(g, "#7ed07a"); g.fillStyle = "#5fb45f"; for (let i = 0; i < 12; i++) g.fillRect((i * 36 - x % 36), 516, 16, 5);
        tail[0].x = 98; tail[0].y = y + 18; for (let i = 1; i < 12; i++) { const p = tail[i], q = tail[i - 1]; p.x -= sp * dt * .9; p.y += (22 + Math.sin(t * 9 - i) * 40) * dt; const dx = p.x - q.x, dy = p.y - q.y, d = Math.hypot(dx, dy) || 1; if (d > 8) { p.x = q.x + dx / d * 8; p.y = q.y + dy / d * 8; } }
        g.strokeStyle = "#7a4a2a"; g.lineWidth = 2; g.beginPath(); tail.forEach((p, i) => i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)); g.stroke(); tail.forEach((p, i) => { if (i % 3 !== 2) return; g.fillStyle = KITE[i % 4]; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - 6, p.y - 6); g.lineTo(p.x - 6, p.y + 6); g.lineTo(p.x + 6, p.y - 6); g.lineTo(p.x + 6, p.y + 6); g.fill(); });
        g.save(); g.translate(110, y); g.rotate(.5 + Math.max(-.5, Math.min(.7, v / 700))); [[0, -25, 18, 0], [18, 0, 0, 27], [0, 27, -18, 0], [-18, 0, 0, -25]].forEach((q, i) => { g.fillStyle = KITE[i]; g.beginPath(); g.moveTo(0, 0); g.lineTo(q[0], q[1]); g.lineTo(q[2], q[3]); g.fill(); }); g.strokeStyle = OUT; g.lineWidth = 3; g.lineJoin = "round"; g.beginPath(); g.moveTo(0, 27); g.lineTo(0, -25); g.lineTo(0, 0); g.lineTo(18, 0); g.lineTo(-18, 0); g.stroke(); g.beginPath(); g.moveTo(0, -25); g.lineTo(18, 0); g.lineTo(0, 27); g.lineTo(-18, 0); g.closePath(); g.stroke(); g.restore(); fx.draw(g, dt); g.restore();
      },
    });
  },
});

GAMES.push({
  id: "pelotazo", name: "Pelotazo", goal: 12,
  help: "Apuntá y soltá. Cada golpe resta uno al cajón. No dejes que lleguen abajo.",
  start(host, api) {
    const S = 48, X0 = 12, FLOOR = 520, crates = [], balls = [], fx = particles(), colors = ["#5fc4a0", "#6f9cf0", "#b98be0", "#ee82ae", "#f59a4a", "#ef6f5a"]; let count = 1, gain = 0, round = 1, from = 180, land = null, aim = null, queue = 0, wait = 0, fly = 0, drop = 0, dead = false, tx = 180, ty = 200;
    const row = () => { const free = shuffle([0, 1, 2, 3, 4, 5, 6]); crates.push({ c: free.pop(), r: 0, plus: true, hit: 0 }); for (let k = 2 + rnd(4); k--;) crates.push({ c: free.pop(), r: 0, n: Math.random() < .2 ? round * 2 : round, hit: 0 }); };
    const turn = () => { from = land ?? from; land = null; count += gain; gain = 0; round++; for (const c of crates) c.r++; for (let i = crates.length; i--;) if (crates[i].plus && crates[i].r > 7) crates.splice(i, 1); drop = 1; api.status(`${round - 1}`); if (crates.some(c => c.r > 7)) { dead = true; return api.over(round - 1, "Un cajón llegó abajo."); } row(); };
    const dirOf = () => { const a = Math.atan2(ty - FLOOR, tx - from); return Math.max(-Math.PI + .16, Math.min(-.16, a > 0 ? a > Math.PI / 2 ? -Math.PI : 0 : a)); };
    const shoot = () => { if (aim === null || dead) return; aim = null; if (balls.length || queue || drop > 0) return; const a = dirOf(); fly = 0; queue = count; wait = 0; land = null; shoot.a = a; shoot.x = from; };
    row(); api.status("0");
    return canvasGame(host, {
      move: (x, y) => { tx = x; if (y !== undefined) ty = y; }, press: () => { aim = 1; }, release: shoot,
      frame(dt, g, dir) {
        if (dir) { tx = Math.max(0, Math.min(360, tx + dir * 220 * dt)); ty = 200; aim = 1; }
        drop = Math.max(0, drop - dt * 4.5);
        if (queue && (wait -= dt) <= 0) { wait = .07; queue--; balls.push({ x: shoot.x, y: FLOOR - 7, vx: Math.cos(shoot.a), vy: Math.sin(shoot.a) }); }
        if (balls.length) fly += dt; const speed = fly > 9 ? 1500 : fly > 4 ? 950 : 620;
        for (let i = balls.length; i--;) {
          const b = balls[i]; let left = speed * dt;
          while (left > 0) {
            const s = Math.min(4, left); left -= s; b.x += b.vx * s; b.y += b.vy * s;
            if (b.x < 7) { b.x = 7; b.vx = Math.abs(b.vx); } if (b.x > 353) { b.x = 353; b.vx = -Math.abs(b.vx); } if (b.y < 7) { b.y = 7; b.vy = Math.abs(b.vy); }
            for (let k = crates.length; k--;) {
              const c = crates[k], l = X0 + c.c * S + 2, t = 54 + c.r * S + 2, w = S - 4;
              if (c.plus) { if (Math.hypot(b.x - l - w / 2, b.y - t - w / 2) < 20) { crates.splice(k, 1); gain++; sound.play("coins", { v: .4, rate: 1.3 }); fx.burst(l + w / 2, t + w / 2, 10, "#3fb68b", 150); } continue; }
              const nx = Math.max(l, Math.min(l + w, b.x)), ny = Math.max(t, Math.min(t + w, b.y)), dx = b.x - nx, dy = b.y - ny, d = Math.hypot(dx, dy); if (d >= 7) continue;
              if (Math.abs(dx) > Math.abs(dy)) { b.vx = Math.sign(dx) * Math.abs(b.vx); b.x = nx + Math.sign(dx) * 7; } else { const q = Math.sign(dy) || -Math.sign(b.vy); b.vy = q * Math.abs(b.vy); b.y = dy ? ny + q * 7 : b.y - b.vy; }
              if (Math.abs(b.vy) < .08) { b.vy = (Math.sign(b.vy) || 1) * .12; const h = Math.hypot(b.vx, b.vy); b.vx /= h; b.vy /= h; }
              c.hit = 1; if (--c.n < 1) { crates.splice(k, 1); fx.burst(l + w / 2, t + w / 2, 16, "#ffc933", 230, 5); fx.ring(l + w / 2, t + w / 2, 20, "#fff"); sound.play("wood2 wood3", { v: .55 }); } else sound.play("bounce", { v: .22, rate: 1.2 }); break;
            }
            if (b.y > FLOOR - 7 && b.vy > 0) { land ??= Math.max(12, Math.min(348, b.x)); balls.splice(i, 1); break; }
          }
        }
        if (fly && !balls.length && !queue && !dead) { fly = 0; turn(); }
        g.fillStyle = "#6a57c8"; g.fillRect(0, 0, 360, 540); g.fillStyle = "#7564d3"; for (let i = 0; i < 7; i += 2) g.fillRect(X0 + i * S, 0, S, FLOOR); g.beginPath(); g.rect(-6, FLOOR, 372, 40); inked(g, "#7ed07a"); g.fillStyle = "#4a241055"; for (let i = 0; i < 18; i++) g.fillRect(i * 21, 438, 11, 3);
        for (const c of crates) {
          c.hit = Math.max(0, c.hit - dt * 7); const x = X0 + c.c * S + S / 2, y = 54 + (c.r - drop * drop) * S + S / 2; g.save(); g.translate(x, y); g.textAlign = "center"; g.textBaseline = "middle";
          if (c.plus) { const p = 1 + Math.sin(performance.now() / 220) * .07; g.scale(p, p); g.fillStyle = "#fff"; g.beginPath(); g.arc(0, 0, 15, 0, 7); g.fill(); g.strokeStyle = "#3fb68b"; g.lineWidth = 4; g.stroke(); g.fillStyle = "#2b8f6a"; g.font = "900 16px Grandstander,sans-serif"; g.fillText("+1", 0, 2); }
          else { g.scale(1 - c.hit * .09, 1 - c.hit * .09); const f = colors[Math.min(5, Math.floor(c.n / Math.max(round, 6) * 5))]; slabbed(g, -21, -21, 42, 42, 9, f); g.strokeStyle = OUT; g.lineWidth = 5; g.font = "900 20px Grandstander,sans-serif"; g.strokeText(c.n, 0, 2); g.fillStyle = "#fff"; g.fillText(c.n, 0, 2); }
          g.restore();
        }
        const idle = !balls.length && !queue && !dead;
        if (idle && aim) { const a = dirOf(); let x = from, y = FLOOR - 7, vx = Math.cos(a), vy = Math.sin(a); g.fillStyle = "#fff"; for (let k = 0; k < 24; k++) { for (let q = 0; q < 16; q++) { x += vx; y += vy; if (x < 7 || x > 353) vx = -vx; if (y < 7) vy = -vy; } if (crates.some(c => !c.plus && Math.abs(x - X0 - c.c * S - 24) < 29 && Math.abs(y - 54 - c.r * S - 24) < 29)) break; g.globalAlpha = 1 - k / 26; g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); } g.globalAlpha = 1; }
        const ball = (x, y) => { g.beginPath(); g.arc(x, y, 7, 0, 7); inked(g, "#ffc933", 2.5); g.fillStyle = "#fff"; g.beginPath(); g.arc(x - 2, y - 2, 2, 0, 7); g.fill(); };
        for (const b of balls) ball(b.x, b.y); if (idle) { ball(from, FLOOR - 7); g.fillStyle = "#fff"; g.font = "800 17px Grandstander,sans-serif"; g.textAlign = "center"; if (!aim) g.fillText(`×${count}`, Math.max(20, Math.min(340, from)), FLOOR - 24); } else if (land !== null) ball(land, FLOOR - 7); fx.draw(g, dt);
      },
    });
  },
});

GAMES.push({
  id: "tren", name: "Snake", goal: 15, modes: ["Campo de 10 × 15, despacio", "Campo de 12 × 18", "Campo de 14 × 21, rápido", "Campo de 18 × 27, muy rápido"],
  help: "Deslizá para doblar. Cada manzana te alarga. No choques.",
  start(host, api) {
    const [W, H, slow, fast] = api.by([[[10, 15, .22, .12]], [[12, 18, .19, .095]], [[14, 21, .165, .085]], [[18, 27, .145, .075]]].map(v => [v[0], v[0]])), S = 324 / W, X0 = 18, Y0 = 27, Z = S / 27, mid0 = Math.floor(H / 2), D = { ArrowUp: [0, -1], ArrowRight: [1, 0], ArrowDown: [0, 1], ArrowLeft: [-1, 0] }, fx = particles(), turns = []; let body = [[3, mid0], [2, mid0], [1, mid0]], tailOld = [0, mid0], dir = [1, 0], k = 0, t = 0, dead = false, live = false, sx, sy, man;
    const seat = () => { const free = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!body.some(b => b[0] === x && b[1] === y)) free.push([x, y]); man = free[rnd(free.length)]; };
    const steer = d => { const last = turns.at(-1) || dir; live = true; if (d[0] === -last[0] && d[1] === -last[1] || d[0] === last[0] && d[1] === last[1]) return; if (turns.length < 3) turns.push(d); };
    seat(); api.status("0");
    return canvasGame(host, {
      key: n => { if (D[n]) steer(D[n]); }, press: (x, y) => { sx = x; sy = y; }, release: () => { sx = undefined; },
      move: (x, y) => { if (sx === undefined) return; const a = x - sx, b = y - sy; if (Math.max(Math.abs(a), Math.abs(b)) < 18) return; steer(Math.abs(a) > Math.abs(b) ? [Math.sign(a), 0] : [0, Math.sign(b)]); sx = x; sy = y; },
      frame(dt, g) {
        t += dt; const n = body.length - 3; if (live && !dead) k += dt / Math.max(fast, slow - n * .0028);
        if (k >= 1 && !dead) {
          k -= 1; if (turns.length) dir = turns.shift(); const h = [body[0][0] + dir[0], body[0][1] + dir[1]], eat = man && h[0] === man[0] && h[1] === man[1];
          if (h[0] < 0 || h[1] < 0 || h[0] >= W || h[1] >= H || body.slice(0, eat ? undefined : -1).some(b => b[0] === h[0] && b[1] === h[1])) { dead = true; k = 1; fx.burst(body[0][0] * S + X0 + S / 2, body[0][1] * S + Y0 + S / 2, 24, "#5fc4a0", 190, 5); api.over(n, n === 1 ? "Comiste 1 manzana." : `Comiste ${n} manzanas.`); }
          else { body.unshift(h); if (eat) { tailOld = body.at(-1); api.status(`${n + 1}`); sound.play("crunch1 crunch2", { v: .6 }); fx.burst(h[0] * S + X0 + S / 2, h[1] * S + Y0 + S / 2, 12, "#ffc83d", 150); seat(); if (!man) { dead = true; k = 1; api.over(n + 1, "¡Llenaste todo el campo!"); } } else tailOld = body.pop(); }
        }
        g.fillStyle = "#5fb45f"; g.fillRect(0, 0, 360, 540); g.beginPath(); g.roundRect(X0 - 2, Y0 - 2, W * S + 4, H * S + 4, 8); inked(g, "#a5e07f", 4); g.fillStyle = "#95d56f"; for (let y = 0; y < H; y++) for (let x = y % 2; x < W; x += 2) g.fillRect(X0 + x * S, Y0 + y * S, S, S);
        for (let i = 0; i < 15; i++) { const x = X0 + 10 + i * 89 % 300, y = Y0 + 12 + i * 131 % 460; g.fillStyle = ["#fff", "#ffd3dc", "#fff1a8"][i % 3]; for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(x + [3, -3, 0, 0][k], y + [0, 0, 3, -3][k], 2.4, 0, 7); g.fill(); } g.fillStyle = "#f59a4a"; g.beginPath(); g.arc(x, y, 1.8, 0, 7); g.fill(); }
        const tree = (x, y, r) => { const q = Math.sin(t * 1.6 + x) * 1.5; g.beginPath(); g.arc(x + q, y, r, 0, 7); inked(g, "#3f9d5a"); g.fillStyle = "#ffffff45"; g.beginPath(); g.arc(x + q - r * .3, y - r * .3, r * .3, 0, 7); g.fill(); }; for (let i = 0; i < 14; i++) { tree(i * 28, 9, 13); tree(i * 28, 535, 13); } for (let i = 1; i < 19; i++) { tree(3, i * 28 + 4, 11); tree(357, i * 28 + 4, 11); }
        const u = live ? Math.min(1, k) : 0, prev = i => body[i + 1] || tailOld, pos = i => { const a = body[i], b = i ? prev(i) : prev(0); return [(b[0] + (a[0] - b[0]) * u) * S + X0 + S / 2, (b[1] + (a[1] - b[1]) * u) * S + Y0 + S / 2]; }, P = body.map((_, i) => pos(i));
        if (man) { const x = man[0] * S + X0 + S / 2, y0 = 0, y = -Math.abs(Math.sin(t * 5)) * 4; g.save(); g.translate(x, man[1] * S + Y0 + S / 2); g.scale(Z, Z); g.translate(-x, 0); g.fillStyle = "#4a241030"; g.beginPath(); g.ellipse(x, y0 + 11, 9, 3, 0, 0, 7); g.fill(); g.strokeStyle = OUT; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y - 6); g.lineTo(x + 2, y - 12); g.stroke(); g.beginPath(); g.ellipse(x + 7, y - 11, 5, 3, -.5, 0, 7); inked(g, "#5fc4a0", 2); g.beginPath(); g.arc(x, y, 10, 0, 7); inked(g, "#f0364f"); g.fillStyle = "#ffffffb0"; g.beginPath(); g.arc(x - 4, y - 4, 2.6, 0, 7); g.fill(); g.restore(); }
        // El cuerpo es un tubo por el centro de las casillas; sólo cabeza y cola se interpolan.
        const mid = b => [b[0] * S + X0 + S / 2, b[1] * S + Y0 + S / 2], line = [P[0], ...body.slice(1).map(mid), P.at(-1)], tube = (w, c, dash) => { g.strokeStyle = c; g.lineWidth = w * Z; g.lineCap = g.lineJoin = "round"; g.setLineDash((dash || []).map(v => v * Z)); g.beginPath(); line.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.stroke(); g.setLineDash([]); };
        g.save(); g.translate(0, 4); tube(22, "#4a241030"); g.restore(); tube(24, OUT); tube(18, "#5fc4a0"); tube(8, "#ffc933", [.1, 18]);
        const back = prev(0), a = Math.atan2(body[0][1] - back[1], body[0][0] - back[0]), near = man && Math.hypot(man[0] - body[0][0], man[1] - body[0][1]) < 3;
        g.save(); g.translate(...P[0]); g.scale(Z, Z); g.rotate(a); if (Math.sin(t * 6) > .3 && !near) { g.strokeStyle = "#f0364f"; g.lineWidth = 3; g.beginPath(); g.moveTo(12, 0); g.lineTo(21, 0); g.lineTo(25, -4); g.moveTo(21, 0); g.lineTo(25, 4); g.stroke(); }
        g.beginPath(); g.ellipse(2, 0, 15, 13.5, 0, 0, 7); inked(g, "#5fc4a0"); if (near) { g.beginPath(); g.moveTo(5, 0); g.lineTo(17, -7); g.lineTo(17, 7); g.closePath(); inked(g, "#f0364f", 2.5); }
        for (const q of [-1, 1]) { g.beginPath(); g.arc(1, q * 8, 5.2, 0, 7); inked(g, "#fff", 2.5); g.fillStyle = OUT; g.beginPath(); g.arc(dead ? 0 : 2.8, q * 8, 2.4, 0, 7); g.fill(); } g.restore();
        fx.draw(g, dt);
      },
    });
  },
});

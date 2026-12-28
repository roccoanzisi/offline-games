"use strict";
const big = (g, t, s) => { g.save(); g.translate(180, 230); g.scale(s, s); g.fillStyle = "#ffffff9c"; g.font = "900 170px Grandstander,sans-serif"; g.textAlign = "center"; g.fillText(t, 0, 14); g.restore(); };
const sprite = src => { const i = new Image(); i.src = src; return i; };
// Acercamiento exponencial: igual de suave a 60 que a 200 Hz.
const ease = (a, b, k, dt) => b + (a - b) * Math.exp(-k * dt);

GAMES.push({
  id: "mudanza", name: "Torre", goal: 12,
  help: "Tocá para soltar cada cajón justo encima del anterior.",
  start(host, api) {
    const H = 34, colors = ["#ef9f86", "#f3cf73", "#8fd0b8", "#9db4ee", "#d3a6e2"], pile = [{ x: 90, w: 180 }], bits = [], fx = particles();
    let cur, cam = 0, t = 0, dead = false, hit = 1, shake = 0, beat = 1;
    const spawn = () => { const n = pile.length; cur = { w: pile.at(-1).w, x: 0, v: 130 + Math.min(n * 7, 190), from: n % 2 }; t = 0; };
    const chunk = (x, w, y, c, dir) => bits.push({ x, w, y, c, v: 40, vx: dir * 70, a: 0, va: dir * (1.5 + Math.random() * 2) });
    const drop = () => {
      if (dead) return; const p = pile.at(-1), l = Math.max(cur.x, p.x), r = Math.min(cur.x + cur.w, p.x + p.w), n = pile.length, y = n * H, dir = cur.x < p.x ? -1 : 1;
      if (r - l < 3) { dead = true; chunk(cur.x, cur.w, y, n, dir); return api.over(n - 1, "Se cayó el cajón."); }
      const top = 480 - y + cam + H;
      if (Math.abs(cur.x - p.x) < 5) { pile.push({ x: p.x, w: Math.min(p.w + 6, 180) }); sound.play("block", { v: .5 }); sound.note(84, .45, .03); sound.note(88, .4, .1); beat = 1.5; fx.burst(p.x, top, 8, "#ffd166", 170); fx.burst(p.x + p.w, top, 8, "#ffd166", 170); }
      else { chunk(dir < 0 ? cur.x : r, cur.w - (r - l), y, n, dir); pile.push({ x: l, w: r - l }); sound.play("block wood1", { v: .65 }); beat = 1.2; fx.burst(l, top, 5, "#d8c6a4", 80); fx.burst(r, top, 5, "#d8c6a4", 80); }
      hit = 0; shake = 4; fx.ring(l + (r - l) / 2, top - H / 2, (r - l) / 2, "#fff"); api.status(`${pile.length - 1}`); spawn();
    };
    spawn(); api.status("0");
    return canvasGame(host, {
      press: drop,
      frame(dt, g) {
        t += dt; hit = Math.min(1, hit + dt * 5); shake = ease(shake, 0, 14, dt); beat = ease(beat, 1, 9, dt);
        const span = 360 - cur.w, u = (t * cur.v / span + cur.from) % 2, k = u < 1 ? u : 2 - u; cur.x = span * (k * .6 + (.5 - Math.cos(k * Math.PI) / 2) * .4);
        cam = ease(cam, Math.max(0, pile.length - 7) * H, 6, dt);
        const sky = g.createLinearGradient(0, 0, 0, 540); sky.addColorStop(0, "#7cc4f7"); sky.addColorStop(1, "#e2f4ff"); g.fillStyle = sky; g.fillRect(0, 0, 360, 540);
        puffs(g, t * 14, 40 + cam * .2 % 90);
        g.fillStyle = "#9ad48f"; g.beginPath(); g.ellipse(80, 540 + cam * .5, 190, 70, 0, 0, 7); g.ellipse(310, 545 + cam * .5, 170, 95, 0, 0, 7); g.fill();
        big(g, pile.length - 1, 1 + (beat - 1) * .4);
        g.save(); g.translate(0, shake * Math.sin(t * 70));
        const crate = (w, h, c) => {
          g.fillStyle = colors[c % 5]; g.fillRect(0, 0, w, h); g.strokeStyle = "#4a2410"; g.lineWidth = 3; g.lineJoin = "round"; g.strokeRect(1.5, 1.5, Math.max(1, w - 3), h - 2); if (w > 34) { g.lineWidth = 2; g.beginPath(); g.moveTo(9, 2); g.lineTo(9, h); g.moveTo(w - 9, 2); g.lineTo(w - 9, h); g.stroke(); }
        };
        const at = (x, y, w, h, c) => { g.save(); g.translate(x, y); crate(w, h, c); g.restore(); };
        g.fillStyle = "#6fbf73"; g.fillRect(0, 514 + cam, 360, 60);
        pile.forEach((p, i) => { const Y = 480 - i * H + cam; if (Y > 560) return; const s = i === pile.length - 1 ? 1 - Math.sin(hit * Math.PI) * .16 : 1; at(p.x, Y + H * (1 - s), p.w, H * s - 1, i); });
        if (!dead) { const Y = 480 - pile.length * H + cam; g.strokeStyle = "#55607f"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(cur.x + cur.w / 2, -10); g.lineTo(cur.x + 6, Y); g.moveTo(cur.x + cur.w / 2, -10); g.lineTo(cur.x + cur.w - 6, Y); g.stroke(); at(cur.x, Y, cur.w, H - 1, pile.length); }
        for (let i = bits.length; i--;) { const b = bits[i]; b.v += 1100 * dt; b.y -= b.v * dt; b.x += b.vx * dt; b.a += b.va * dt; if (b.y - cam < -200) { bits.splice(i, 1); continue; } g.save(); g.translate(b.x + b.w / 2, 480 - b.y + cam + H / 2); g.rotate(b.a); g.translate(-b.w / 2, -H / 2); crate(b.w, H - 1, b.c); g.restore(); }
        fx.draw(g, dt); g.restore();
      },
    });
  },
});

const CAT = sprite("img/gato.webp");
GAMES.push({
  id: "gato", name: "Salto de gato", goal: 60,
  help: "Mové el dedo para guiar al gato de repisa en repisa.",
  start(host, api) {
    const cat = { x: 180, y: 60, v: 620 }, fx = particles(); let tx = 180, cam = 0, top = 0, dead = false, ledges = [{ x: 0, y: 20, w: 360, k: 0, dip: 0 }], last = 20, face = 1, squash = 0, lean = 0;
    const grow = () => { while (last < cam + 700) { const d = Math.min(last / 9000, 1); last += 62 + rnd(30) + d * 35; const w = 88 - d * 34; ledges.push({ x: rnd(360 - w), y: last, w, k: Math.random() < .12 + d * .3 ? 1 : Math.random() < d * .5 ? 2 : 0, d: 1, dip: 0 }); } };
    api.status("0 m");
    return canvasGame(host, {
      move: x => { tx = Math.max(12, Math.min(348, x)); },
      frame(dt, g, dir) {
        if (dir) tx = Math.max(12, Math.min(348, cat.x + dir * 60));
        const step = Math.max(-520 * dt, Math.min(520 * dt, (tx - cat.x) * Math.min(1, dt * 18))); cat.x += step; if (Math.abs(step) > 60 * dt) face = ease(face, Math.sign(step), 16, dt); lean = ease(lean, -cat.v / 620 * .42, 10, dt); squash = ease(squash, 0, 11, dt);
        const old = cat.y; cat.v -= 1250 * dt; cat.y += cat.v * dt; grow();
        for (const l of ledges) {
          l.dip = ease(l.dip, 0, 9, dt); if (l.gone) l.fall = (l.fall || 0) + dt;
          if (l.k === 2) { l.x += l.d * 70 * dt; if (l.x < 0 || l.x + l.w > 360) { l.d *= -1; l.x = Math.max(0, Math.min(360 - l.w, l.x)); } }
          if (cat.v < 0 && !l.gone && old >= l.y && cat.y <= l.y && cat.x > l.x - 12 && cat.x < l.x + l.w + 12) { cat.y = l.y; cat.v = 620; squash = 1; l.dip = 7; fx.burst(cat.x, 540 - (l.y - cam), 6, "#ffffff", 90, 2.5); if (l.k === 1) { l.gone = true; sound.play("wood2", { v: .5, rate: .8 }); } else sound.play("step", { v: .5, rate: 1.25 }); }
        }
        const was = cam; cam = Math.max(cam, ease(cam, cat.y - 260, 14, dt)); ledges = ledges.filter(l => l.y > cam - 60);
        const m = Math.floor(cam / 40); if (m !== top) { top = m; api.status(`${m} m`); }
        const h = Math.min(cam / 9000, 1), sky = g.createLinearGradient(0, 0, 0, 540); sky.addColorStop(0, `hsl(${205 + h * 45} 85% ${68 - h * 14}%)`); sky.addColorStop(1, `hsl(${200 + h * 40} 90% ${90 - h * 12}%)`); g.fillStyle = sky; g.fillRect(0, 0, 360, 540);
        g.save(); g.translate(0, cam * .3 % 540); puffs(g, 0, 40); g.translate(0, -540); puffs(g, 0, 40); g.restore();
        if (cam < 1500) sunny(g, 306, 74 + cam * .3, cam / 60);
        if (cam < 900) { g.fillStyle = "#9ad48f"; g.beginPath(); g.ellipse(90, 560 + cam * .6, 210, 120, 0, 0, 7); g.ellipse(320, 570 + cam * .6, 180, 160, 0, 0, 7); g.fill(); }
        for (const l of ledges) {
          if (l.fall > 1) continue; const Y = 540 - (l.y - cam) + l.dip;
          const slab = (x, w) => slabbed(g, x, Y, w, 14, 6, ["#b98be0", "#ef6f5a", "#5fc4a0"][l.k]);
          if (!l.gone && l.w < 200 && !l.k && Math.floor(l.y) % 2) { const X = l.x + (Math.floor(l.y) % 3 ? 13 : l.w - 13); g.beginPath(); g.arc(X - 5, Y - 17, 6, 0, 7); g.arc(X + 5, Y - 18, 6, 0, 7); g.arc(X, Y - 24, 6, 0, 7); g.fillStyle = "#3f9d5a"; g.fill(); g.beginPath(); g.moveTo(X - 7, Y - 13); g.lineTo(X + 7, Y - 13); g.lineTo(X + 5, Y - 2); g.lineTo(X - 5, Y - 2); g.closePath(); inked(g, "#f59a4a", 2.5); }
          if (!l.gone) { slab(l.x, l.w); if (l.k === 1) { g.strokeStyle = "#fff"; g.lineWidth = 2; g.beginPath(); g.moveTo(l.x + l.w / 2 - 4, Y); g.lineTo(l.x + l.w / 2 + 3, Y + 6); g.lineTo(l.x + l.w / 2 - 2, Y + 13); g.stroke(); } }
          else for (const s of [-1, 1]) { g.save(); g.translate(l.x + l.w / 2 + s * (l.w / 4 + l.fall * 30), Y + 500 * l.fall * l.fall); g.rotate(s * l.fall * 2.5); g.translate(-l.w / 4, -Y); slab(0, l.w / 2); g.restore(); }
        }
        fx.draw(g, dt, cam - was);
        const air = Math.min(Math.abs(cat.v) / 620, 1) * .1, sx = 1 + squash * .22 - air, sy = 1 - squash * .28 + air;
        if (CAT.complete && CAT.naturalWidth) { const w = 74, h = w * CAT.naturalHeight / CAT.naturalWidth; g.save(); g.translate(cat.x, 540 - (cat.y - cam)); g.scale((face < 0 ? -1 : 1) * Math.max(.35, Math.abs(face)) * sx, sy); g.translate(0, -h / 2); g.rotate(lean); g.drawImage(CAT, -w / 2, -h / 2, w, h); g.restore(); }
        if (cat.y < cam - 60 && !dead) { dead = true; sound.play("meow", { v: .6 }); api.over(top, `Subiste ${top} metros.`); }
      },
    });
  },
});

GAMES.push({
  id: "goteras", name: "Goteras", goal: 40,
  help: "Atajá las gotas, cada vez más rápidas. Vaciá el balde en la rejilla para sumar.",
  start(host, api) {
    const CAP = 8, drops = [], fx = particles(); let x = 160, tx = 160, load = 0, level = 0, score = 0, lives = 3, wait = .6, time = 0, dead = false, tilt = 0, slosh = 0, sv = 0, flood = 0, lastX = 146, stage = 0, faster = 0;
    const show = () => { api.status(`${score}`); api.lives(lives); }; show();
    return canvasGame(host, {
      move: v => { tx = v; },
      frame(dt, g, dir) {
        time += dt; if (dir) tx = x + dir * 950 * dt; tx = Math.max(30, Math.min(330, tx)); const px = x;
        // El balde va pegado al dedo; con teclas se mueve a velocidad pareja.
        x += dir ? tx - x : (tx - x) * (1 - Math.exp(-dt * 60));
        const vx = dt ? Math.max(-640, Math.min(640, (x - px) / dt)) : 0; tilt = ease(tilt, vx / 640 * .16, 12, dt); sv += (-slosh * 90 - sv * 3.2 - vx * .02 * 9) * dt; slosh = Math.max(-1, Math.min(1, slosh + sv * dt)); level = ease(level, load / CAP, 9, dt); flood = ease(flood, (3 - lives) * 7, 4, dt);
// Cada gota sale a una distancia alcanzable desde la anterior, por más rápido que vaya.
        if ((wait -= dt) <= 0 && !dead) { const gap = Math.max(.4, 1.2 - time * .008); wait = gap * (.88 + Math.random() * .24); const reach = 420 * gap; lastX = Math.max(24, Math.min(269, lastX + (Math.random() * 2 - 1) * reach)); drops.push({ x: lastX, y: 48, v: 0, hang: .6 }); }
        if (time > (stage + 1) * 20 && !dead) { stage++; faster = 1.6; sound.note(79, .45); sound.note(81, .45, .08); sound.note(86, .5, .16); }
        if (x > 300 && load) { score += load; fx.burst(330, 500, load * 3, "#3d9be9", 190); sound.play("drain", { v: .6 }); sound.step(load, .4, .15); load = 0; show(); }
        for (let i = drops.length; i--;) {
          const d = drops[i]; if ((d.hang -= dt) > 0) continue; const old = d.y; d.v = Math.min(d.v + (560 + time * 9) * dt, 230 + time * 3.5, 700); d.y += d.v * dt;
          if (old <= 456 && d.y >= 440 && Math.abs(d.x - x) < 36) { drops.splice(i, 1); if (load === CAP) { fx.burst(d.x, 446, 10, "#7cc0f5", 200, 3); sound.play("splash", { v: .4 }); continue; } load++; sv += .25 * 9; fx.burst(d.x, 450, 6, "#7cc0f5", 110, 2.5); sound.play("drip", { v: .6, rate: .85 + load * .06, drift: .01 }); }
          else if (d.y > 503) { drops.splice(i, 1); lives = Math.max(0, lives - 1); fx.burst(d.x, 502, 14, "#3d9be9", 170); sound.play("splash", { v: .7, rate: .8 }); show(); if (!lives && !dead) { dead = true; api.over(score, "Se inundó el piso. Sólo cuenta el agua que vaciaste."); } }
        }
        g.fillStyle = "#ffd98a"; g.fillRect(0, 0, 360, 540); g.fillStyle = "#ffe4a8"; for (let r = 0; r < 13; r++) for (let c = r % 2; c < 10; c += 2) g.fillRect(c * 38, 40 + r * 38, 36, 36);
        g.beginPath(); g.roundRect(36, 150, 96, 104, 8); inked(g, "#8fd4fb", 5); g.beginPath(); g.moveTo(84, 150); g.lineTo(84, 254); g.moveTo(36, 202); g.lineTo(132, 202); g.stroke(); slabbed(g, 200, 236, 130, 13, 5, "#f59a4a"); slabbed(g, 214, 200, 26, 35, 6, "#ef6f5a"); slabbed(g, 250, 208, 30, 27, 6, "#b98be0"); slabbed(g, 290, 194, 24, 41, 6, "#5fc4a0");
        g.beginPath(); g.rect(-6, -6, 372, 44); inked(g, "#fff", 4); for (let c = 0; c < 10; c++) for (let r = 0; r < 2; r++) { g.fillStyle = (r + c) % 2 ? "#ef6f5a" : "#fff4e0"; g.fillRect(c * 40, 505 + r * 20, 40, 20); } g.fillStyle = OUT; g.fillRect(0, 502, 360, 4);
        g.fillStyle = "#0d1935"; g.fillRect(300, 503, 56, 12); g.fillStyle = "#8a97b8"; for (let i = 0; i < 6; i++) g.fillRect(303 + i * 9, 503, 4, 12);
        for (const d of drops) {
          const s = d.hang > 0 ? 1 - d.hang / .6 : 1, long = d.hang > 0 ? .8 + s * .3 : 1 + Math.min(d.v / 900, .45); g.save(); g.translate(d.x, d.y); g.scale(s / Math.sqrt(long), s * long);
          g.fillStyle = "#3d9be9"; g.beginPath(); g.moveTo(0, -15); g.bezierCurveTo(3, -6, 9, -1, 9, 4); g.arc(0, 4, 9, 0, Math.PI); g.bezierCurveTo(-9, -1, -3, -6, 0, -15); inked(g, "#55b4f5", 2.5); g.fillStyle = "#ffffff90"; g.beginPath(); g.ellipse(-3.5, 3, 2, 3.5, .3, 0, 7); g.fill(); g.restore();
        }
        g.save(); g.translate(x, 503); g.rotate(tilt); g.fillStyle = "#0000002e"; g.beginPath(); g.ellipse(0, 1, 27, 4, 0, 0, 7); g.fill();
        g.fillStyle = "#5d4a2a"; g.beginPath(); g.ellipse(0, -53, 30, 7, 0, 0, 7); g.fill();
        const shell = () => { g.beginPath(); g.moveTo(-30, -53); g.ellipse(0, -53, 30, 7, 0, Math.PI, 0, true); g.lineTo(22, 0); g.ellipse(0, 0, 22, 4, 0, 0, Math.PI); g.closePath(); };
        shell(); inked(g, "#ffc933", 3.5); g.fillStyle = "#ffffff80"; g.beginPath(); g.roundRect(-23, -42, 5, 30, 3); g.fill();
        g.save(); g.beginPath(); g.roundRect(-13, -42, 26, 36, 5); g.fillStyle = "#17264c"; g.fill(); g.clip(); if (level > .01) { const y = -6 - 36 * level; g.fillStyle = "#3d9be9"; g.beginPath(); g.moveTo(-14, y + slosh * 7); g.quadraticCurveTo(0, y - Math.sin(time * 5), 14, y - slosh * 7); g.lineTo(14, 0); g.lineTo(-14, 0); g.fill(); } g.restore();
        g.strokeStyle = OUT; g.lineWidth = 2.5; g.beginPath(); g.roundRect(-13, -42, 26, 36, 5); g.stroke(); g.strokeStyle = OUT; g.lineWidth = 3.5; g.beginPath(); g.ellipse(0, -53, 30, 7, 0, 0, 7); g.stroke(); g.restore();
        fx.draw(g, dt);
        if (flood > .2) { g.fillStyle = "#3d9be9a0"; g.beginPath(); g.moveTo(0, 540); for (let i = 0; i <= 360; i += 12) g.lineTo(i, 528 - flood + Math.sin(i * .04 + time * 3) * 2); g.lineTo(360, 540); g.fill(); }
        if (faster > 0) { faster -= dt; g.globalAlpha = Math.min(1, faster * 2); g.font = "900 34px Grandstander,sans-serif"; g.textAlign = "center"; g.lineWidth = 8; g.lineJoin = "round"; g.strokeStyle = OUT; g.strokeText("¡Más rápido!", 180, 330); g.fillStyle = "#ffc933"; g.fillText("¡Más rápido!", 180, 330); g.globalAlpha = 1; }
        if (load === CAP) { g.fillStyle = "#a8322a"; g.font = "800 18px Grandstander,sans-serif"; g.textAlign = "center"; g.fillText("Lleno", x, 430 + Math.sin(time * 9) * 3); }
      },
    });
  },
});

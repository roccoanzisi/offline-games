"use strict";
// Ajustes: sonido, ayudas, copia del progreso y reinicio.
// El progreso vive en este dispositivo; borrar la app instalada lo borra, por eso existe la copia en archivo.
const PREFIX = "offline-games:", PROGRESS = /^(best|min|dif):([a-z]+)(?::([0-3]))?$/;
const progress = () => Object.fromEntries(Object.keys(localStorage).filter(k => k.startsWith(PREFIX) && PROGRESS.test(k.slice(PREFIX.length))).map(k => [k.slice(PREFIX.length), store.get(k.slice(PREFIX.length), 0)]));
// Une la copia con lo que ya hay y se queda con lo mejor de cada juego: recuperar nunca hace perder.
function restore(text) {
  const data = JSON.parse(text)?.offlineGames; if (!data || typeof data !== "object") throw new Error("no es una copia");
  const touched = new Set(); let count = 0;
  for (const [k, v] of Object.entries(data)) {
    const m = k.match(PROGRESS), g = m && GAMES.find(x => x.id === m[2]); if (!g || !Number.isInteger(v) || v < 0 || v > 1e7) continue;
    const now = store.get(k, 0);
    if (m[1] === "min") { if (v) store.set(k, now ? Math.min(now, v) : v); }
    else if (m[1] === "dif") { if (v < 4) store.set(k, v); }
    else { store.set(k, Math.max(now, g.fixed && m[3] ? Math.min(v, PER) : v)); if (m[3]) touched.add(g); }
    count++;
  }
  for (const g of touched) if (g.fixed || g.wins) store.set("best:" + g.id, [0, 1, 2, 3].reduce((s, d) => s + store.get(`best:${g.id}:${d}`, 0), 0));
  if (!count) throw new Error("copia vacía");
}
const settings = (() => {
  const box = $("settings"), body = $("settingsBody");
  const say = t => { const p = body.querySelector(".note"); if (p) p.textContent = t; };
  const flip = (text, on, fn) => {
    const l = el("label", "opt", body), i = document.createElement("input"); el("span", "", l, text); i.type = "checkbox"; i.setAttribute("role", "switch"); i.checked = on; l.append(i);
    i.onchange = () => { fn(i.checked); sound.tap(); };
  };
  const action = (text, cls, fn) => { const b = el("button", "act " + cls, body, text); b.onclick = () => { sound.tap(); fn(); }; return b; };
  const page = title => { body.replaceChildren(); $("settingsTitle").textContent = title; };
  const save = async () => {
    const file = new File([JSON.stringify({ offlineGames: progress() })], "progreso-offline-games.txt", { type: "text/plain" });
    if (navigator.canShare?.({ files: [file] }) && matchMedia("(pointer: coarse)").matches) {
      try { await navigator.share({ files: [file] }); say("Copia lista. En otro dispositivo o después de reinstalar, tocá Recuperar copia."); return; }
      catch (e) { if (e.name === "AbortError") return; }
    }
    const a = document.createElement("a"); a.href = URL.createObjectURL(file); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    say("La copia va a tu carpeta de descargas.");
  };
  const load = () => {
    const i = document.createElement("input"); i.type = "file";
    i.onchange = async () => { try { restore(await i.files[0].text()); drawHome(); say("Listo: recuperaste tu progreso."); sound.good(); } catch (e) { say("Ese archivo no es una copia de Offline Games."); console.info("Copia rechazada:", e.message); } };
    i.click();
  };
  const ask = () => {
    page("¿Borrar todo?"); el("p", "", body, "Se borran tus niveles, récords y estrellas de los 21 juegos en este dispositivo. No se puede deshacer.");
    action("No, volver", "main", main).focus();
    action("Sí, borrar mi progreso", "danger", () => { Object.keys(progress()).forEach(k => localStorage.removeItem(PREFIX + k)); drawHome(); main(); say("Progreso reiniciado."); });
  };
  const main = () => {
    page("Ajustes");
    flip("Sonido", !sound.muted, on => { sound.muted = !on; store.set("muted", !on); if (!on) sound.rest(); vol.disabled = !on; });
    const l = el("label", "opt", body), vol = document.createElement("input"); el("span", "", l, "Volumen"); vol.type = "range"; vol.min = 10; vol.max = 100; vol.step = 10; vol.value = Math.round(sound.volume * 100); vol.disabled = sound.muted; l.append(vol);
    vol.oninput = () => sound.setVolume(vol.value / 100); vol.onchange = () => { store.set("volume", vol.value / 100); sound.good(); };
    if (navigator.vibrate) flip("Vibración", store.get("buzz", true), on => store.set("buzz", on));
    flip("Mostrar las reglas al jugar", store.get("rules", true), on => { store.set("rules", on); rules(); });
    el("p", "small", body, "Tu progreso se guarda en este dispositivo. Si borrás la app, se pierde: guardá una copia antes.");
    action("Guardar copia", "", save); action("Recuperar copia", "", load);
    const note = el("p", "note", body); note.setAttribute("role", "status");
    action("Reiniciar progreso", "danger", ask);
  };
  const rules = () => document.body.classList.toggle("norules", !store.get("rules", true));
  rules(); $("gear").onclick = () => { sound.tap(); main(); box.showModal(); }; $("settingsClose").onclick = () => { sound.tap(); box.close(); };
  box.onclick = e => { if (e.target === box) box.close(); };
  // Pide al navegador que no limpie el guardado por falta de espacio.
  navigator.storage?.persist?.().catch(e => console.info("Guardado no garantizado:", e.message));
})();

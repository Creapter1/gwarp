/* 9 Dec 2026 (A3): G-Warp's own settings rows in Settings -> Advanced (each OFF by default, saved on this computer).
   - "Answer clicks and keys at once" (GAP B8, input-aware warp): see warpMs() in app.html. */
(() => {
  const KEY = 'gwarp-input-warp', GW = window.GW || (window.GW = {});
  let on = false; try { on = localStorage.getItem(KEY) === 'on'; } catch (e) {}
  GW.__inputWarp = on;
  const ROWS = [{ id: 'gwA3InputWarp', get: () => GW.__inputWarp === true, set: v => { GW.__inputWarp = !!v; try { localStorage.setItem(KEY, v ? 'on' : 'off'); } catch (e) {} },
    title: 'Answer clicks and keys at once', small: 'A "run without screen refresh" block that works a long time pauses after 0.15 s (not 0.5 s) when you click or press a key, so Stop works at once. A heavy 3D game can show a half-drawn picture more often. Off = like Scratch and TurboWarp.' }];
  const add = () => { const wrap = document.querySelector('.gw9-adv'); if (!wrap) return;
    for (const R of ROWS) { if (document.getElementById(R.id)) continue; const c = document.createElement('input'); c.type = 'checkbox'; c.id = R.id; c.checked = R.get(); c.onchange = () => R.set(c.checked);
      const row = document.createElement('label'); row.className = 'gw9-adv-row'; row.htmlFor = R.id; row.title = R.small;
      const sp = document.createElement('span'), b = document.createElement('b'), sm = document.createElement('small'); b.textContent = R.title; sm.textContent = R.small; sp.append(b, sm); row.append(c, sp); wrap.appendChild(row); } };
  // the Advanced dialog is built when it opens (a click): add the rows right after
  document.addEventListener('click', () => { setTimeout(add, 60); setTimeout(add, 400); }, true);
  window.GW_A3_SETTINGS = { add, rows: ROWS };
})();

// 3 Dec 2026 (Claude, owner: "use the whole screen"): an "On this page" list for the right side of wide screens (see wide.css)
(() => {
  const lay = document.querySelector('.layout'), main = lay && lay.querySelector('main'); if (!main) return;
  const hs = [...main.querySelectorAll('h2')]; if (hs.length < 2) return;
  const toc = document.createElement('aside'); toc.className = 'toc'; toc.setAttribute('aria-label', 'On this page');
  const t = document.createElement('b'); t.textContent = 'On this page'; toc.append(t);
  for (const h of hs) {
    if (!h.id) { const base = h.textContent.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'part'; let id = base, n = 2; while (document.getElementById(id)) id = base + '-' + n++; h.id = id; }
    const a = document.createElement('a'); a.href = '#' + h.id; a.textContent = h.textContent.trim(); toc.append(a);
  }
  main.after(toc); lay.classList.add('has-toc');
})();

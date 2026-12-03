#!/usr/bin/env python3
"""2 Dec 2026 (owner): Developer mode only in the admin app (his private desktop build); no Update G-Warp there.
usage: python3 admin_dev.py <folder with app.html + gw-book.js>"""
import sys
d = sys.argv[1]
def sub(f, pairs):
    p = f'{d}/{f}'; s = open(p, encoding='utf-8').read()
    for a, b in pairs:
        assert s.count(a) == 1, (f, a[:60], s.count(a)); s = s.replace(a, b)
    open(p, 'w', encoding='utf-8').write(s)
sub('app.html', [(
"""  /* Claude 4 Nov (owner): Developer mode is ALWAYS OFF on the website (add ?dev=1 to the address to test), and ON by default
     in the desktop app (the owner's own build) unless he turns it off in Settings. */
  const isDesktop = /Electron/i.test(navigator.userAgent);
  const isDev = () => { const v = store.get('gwarp-dev-mode'); if (!isDesktop) return /[?&]dev=1\\b/.test(location.search) && v !== 'off'; return v !== 'off'; };""",
"""  /* Claude 4 Nov (owner): Developer mode is ALWAYS OFF on the website, and ON by default in the desktop app (the owner's own
     build) unless he turns it off in Settings.
     Claude 2 Dec (owner): only the administrator has it. The admin app is the owner's private desktop build, the only one
     with the desktop window bridge (window.gwApp); the website and a downloaded file never have it. Everyone else is a
     regular user: no Developer mode switch and no ?dev=1. The admin app has no "Update G-Warp…" either: it IS the newest
     version (updates go from it to the website, never back). */
  const isAdmin = !!window.gwApp;
  const isDev = () => isAdmin && store.get('gwarp-dev-mode') !== 'off';"""), (
"""      act('gw8UpdateBtn', 'fa-cloud-arrow-up', 'Update G-Warp…', openUpdater),
      guard,
      dev,
""",
"""      ...(isAdmin ? [guard, dev] : [act('gw8UpdateBtn', 'fa-cloud-arrow-up', 'Update G-Warp…', openUpdater), guard]),
""")])
sub('gw-book.js', [(
"""const devOn = () => { try { const v = localStorage.getItem('gwarp-dev-mode'); const desk = !!(window.gwarpDesktop || window.electronAPI || /electron/i.test(navigator.userAgent)); return desk ? v !== 'off' : /[?&]dev=1\\b/.test(location.search) && v !== 'off'; } catch (e) { return false; } };""",
"""const devOn = () => { try { return !!(window.GW_DEV_MODE && window.GW_DEV_MODE.isOn()); } catch (e) { return false; } }; // 2 Dec (owner): the app's Developer mode, admin app only""")])
print('ok', d)

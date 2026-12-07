// Run before every WEBSITE release: the owner's private desktop add-ons must never reach the public site.
// usage: node private_guard.js <website folder>   (exit 1 = something private is in there: do NOT release)
const fs = require('fs'), path = require('path');
const root = process.argv[2]; if (!root) { console.log('usage: node private_guard.js <website folder>'); process.exit(2); }
const FILES = /^(gwarp-coders\.js|gw-coders-main\.js|gwarp-ollama\.js|preload\.js|main\.js|gw-exe-main\.js|gw-resedit\.cjs|gw-packager-main\.js|gw-packager-preload\.js|packager\.html|gw-pack-stub\.exe|lan-live-server\.js)$/i;   // desktop-only files (7 Dec: + the exe maker and G Packager)
const TEXT = /gwCoders|gwarp-coders|gw-coders-main|coders:(ask|status|cancel)|<script[^>]+gwarp-ollama\.js|gwpk:|GWPACK1/;      // their hooks (7 Dec: + G Packager's private channels and pack format)
let bad = 0; const walk = d => fs.readdirSync(d, { withFileTypes: true }).forEach(e => {
  const p = path.join(d, e.name); if (e.isDirectory()) { if (e.name !== '.git' && e.name !== 'node_modules') walk(p); return; }
  if (FILES.test(e.name)) { bad++; console.log('PRIVATE FILE  ' + path.relative(root, p)); return; }
  if (!/\.(html?|js|json|md|txt|css|svg|ps1|bat)$/i.test(e.name)) return;
  const m = fs.readFileSync(p, 'utf8').match(TEXT); if (m) { bad++; console.log('PRIVATE TEXT  ' + path.relative(root, p) + '  (' + m[0] + ')'); }
});
walk(root); console.log(bad ? bad + ' private thing(s) found - do NOT release' : 'clean: nothing private'); process.exit(bad ? 1 : 0);

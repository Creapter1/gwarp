// Episode 5.2: every inline <script> in app.html must parse (a single typo kills a whole feature silently)
const s = require('fs').readFileSync(process.argv[2], 'utf8'); const re = /<script(?![^>]*\bsrc=)(?![^>]*type="(?:application\/json|text\/plain|module)")[^>]*>([\s\S]*?)<\/script>/g; let m, n = 0, bad = 0;
while ((m = re.exec(s))) { n++; try { new Function(m[1]); } catch (e) { bad++; console.log('SYNTAX line', s.slice(0, m.index).split('\n').length, e.message, m[0].slice(0, 80).replace(/\n/g, ' ')); } }
console.log('inline scripts', n, 'bad', bad); process.exit(bad ? 1 : 0);

#!/usr/bin/env node
/* Bundle the course into ONE self-contained HTML file: dist/cappypasta-android.html
   (handy for sharing as a single file or hosting where only one file is allowed).
   The emulator engine (CappyCoder Android scripts from studio/js) is inlined too.
   The CappyCoder Android designer (🎨) opens studio/index.html in a frame, so it needs the studio/ folder next to
   the bundle – copy dist/cappypasta-android.html into the repository root (or copy studio/ next to it).
   Usage: node tools/build.js && node tools/bundle.js                                                              */
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..');
const read = rel => fs.readFileSync(path.join(ROOT, rel), 'utf8');
// kroje pisma trafiają do pliku jako data:, więc działa on bez sieci i bez folderu fonts
const kroje = c => c.replace(/url\((?:\.\.\/)?(fonts\/[\w.-]+\.woff2)\)/g, (_, f) => `url(data:font/woff2;base64,${fs.readFileSync(path.join(ROOT, f)).toString('base64')})`);
// Kod wstawiany do <script>: </script zamknąłby znacznik, a <!-- z późniejszym <script sprawia, że parser HTML
// pomija najbliższe </script> (stan "script data double escaped"). W napisach JS <\/ i <\! znaczą to samo co </ i <!
const inline = f => '<script>\n' + read(f).replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--') + '\n</script>';
// lista skryptów silnika z js/droid/scripts.js
const ctx = { window: {} }; vm.createContext(ctx); vm.runInContext(read('js/droid/scripts.js'), ctx);
const W = ctx.window;
const engine = (W.KD_FILES || []).map(f => 'studio/js/' + f + '.js').concat((W.KD_OWN || []).map(f => 'js/droid/' + f + '.js'));
let html = read('index.html');
html = html.replace(/<link rel="stylesheet" href="(?!https?:)([^"?]+)(?:\?[^"]*)?">/g, (_, f) => '<style>\n' + kroje(read(f)) + '\n</style>');
// zamiana przez funkcję: w zwykłym tekście $' $& $` z kodu silnika byłyby wzorcami i wklejały fragmenty strony
html = html.replace('<script>KD_SCRIPTS(\'\');</script>', () => engine.map(inline).join('\n'));
html = html.replace(/<script src="([^"?]+)(?:\?[^"]*)?"><\/script>/g, (_, f) => inline(f));
fs.mkdirSync(path.join(ROOT, 'dist'), { recursive: true });
const out = path.join(ROOT, 'dist', 'cappypasta-android.html');
fs.writeFileSync(out, html);
console.log('written', path.relative(ROOT, out), Math.round(html.length / 1024) + ' KB');

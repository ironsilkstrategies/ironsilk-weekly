/* v3.5.103 · desk/gamecast.css: the public app's Gamecast styles (desk/app.css), scoped under .gcx, for the machine's gamecast sheet,
   which mounts the same desk/gamecast.js (Dec 24, Chris: the 3D football gamecast "should also be on the machine"). Written from
   app.css every build (bash build.sh), so the machine's 3D field, court and rink always look the way the public app's do. */
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const R = path.dirname(fileURLToPath(import.meta.url)), css = fs.readFileSync(path.join(R, 'desk/app.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
/* top-level blocks: [prelude, body] by brace matching */
function blocks(s) { const out = []; let i = 0; while (i < s.length) { const o = s.indexOf('{', i); if (o < 0) break; let d = 1, j = o + 1; for (; j < s.length && d; j++) { if (s[j] === '{') d++; else if (s[j] === '}') d--; }
  out.push([s.slice(i, o).trim(), s.slice(o + 1, j - 1)]); i = j; } return out; }
const MINE = /^\.(?:gc-|gc3-|f3-|a3|gk)/;
const scope = sel => sel.split(',').map(x => x.trim()).filter(Boolean).map(x => `.gcx ${x}`).join(',');
const keep = sel => sel.split(',').every(x => MINE.test(x.trim()));
const out = ['/* written by gamecast-css.mjs from desk/app.css — do not edit by hand */'];
const root = (blocks(css).find(([p]) => p === ':root') || ['', ''])[1];
out.push(`.gcx{${root.trim()};color:var(--cream);font-family:var(--text);font-size:15px;line-height:1.45}`);
for (const [p, b] of blocks(css)) {
  if (p === '@font-face') { out.push(`@font-face{${b}}`); continue; }
  if (/^@keyframes\s+(?:gc|a3)/.test(p)) { out.push(`${p}{${b}}`); continue; }
  if (/^@media/.test(p)) { const inner = blocks(b).filter(([q]) => keep(q)).map(([q, c]) => `${scope(q)}{${c}}`); if (inner.length) out.push(`${p}{${inner.join('')}}`); continue; }
  if (p && keep(p)) out.push(`${scope(p)}{${b}}`);
}
/* the machine's sheet is 12 px in from its edge, not the public app's 16 */
out.push('.gcx .gc3-scene{margin:0 -12px}.gcx .gc3-strip{margin:0 -12px 10px;padding:2px 12px 6px}.gcx .gc-top{margin:0 0 6px}.gcx .gc-top:empty{display:none}.gcx button{font-family:inherit}.gcx .h2{font:800 26px/1 var(--display);text-transform:uppercase;letter-spacing:.012em;margin:22px 0 6px;color:var(--cream)}.gcx .note{color:var(--cream-3);font-size:13px}');
fs.writeFileSync(path.join(R, 'desk/gamecast.css'), out.join('\n') + '\n');
console.log('desk/gamecast.css:', out.length, 'blocks');

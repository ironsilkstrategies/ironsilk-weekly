/* TheDesk · everyday words. While the app is
   about games, characters and play money, it talks that way: this file turns the older words into plain ones as each piece of text lands on
   the page, in every room, sheet, button label and message. One list, so it can be read top to bottom, and one switch (gates.js, PLAIN), so
   the older words come back on their own the day the card and the lines do. Never touched: what a member typed, a member's name, a link, and
   the record itself in Receipts, which keeps the words it was written in. A test reads every room and fails on a word this list missed. */
import { PLAIN } from './gates.js?v=1';
import { WORDS, BIO } from './words.js?v=1';
export { PLAIN };

/* a call on a game that's over, the way anybody would say it. nameOf(sp, ab) → the team's name */
export function sayPick(sp, game, pick, nameOf = (s, t) => t) { const p = String(pick || '').trim().replace(/−/g, '-'), u = sp === 'nhl' ? 'goals' : sp === 'mlb' ? 'runs' : 'points'; let m;
  if ((m = p.match(/^(Over|Under)\s+([\d.]+)$/i))) { const n = +m[2], over = /over/i.test(m[1]); return n % 1 ? `${over ? Math.ceil(n) : Math.floor(n)} or ${over ? 'more' : 'fewer'} total ${u}` : `${over ? 'More' : 'Fewer'} than ${n} total ${u}`; }
  if ((m = p.match(/^(\S+)\s+ML$/i))) return `${nameOf(sp, m[1])} to win`;
  if ((m = p.match(/^(\S+)\s+([+-])(\d+(?:\.\d+)?)$/))) { const t = nameOf(sp, m[1]), n = +m[3]; return m[2] === '-' ? (n % 1 ? `${t} by ${Math.ceil(n)} or more` : `${t} by more than ${n}`) : n % 1 ? (n < 1 ? `${t} to win` : `${t} to win, or within ${Math.floor(n)}`) : `${t} to win, or lose by less than ${n}`; }
  return plain(p.replace(/\b1H |\bP1 /, '')); }

const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), W0 = /^\w/, W1 = /\w$/;
/* longest first, so a whole sentence wins over the words in it */
const LIST = WORDS.map(([a, b]) => [a instanceof RegExp ? a.source : (W0.test(a) ? '(?<![\\w’\'-])' : '') + esc(a).replace(/ /g, '\\s+') + (W1.test(a) ? '(?![\\w])' : ''), a, b, a instanceof RegExp ? 0 : String(a).length]);
const RX = LIST.filter(x => x[1] instanceof RegExp).map(x => [new RegExp(x[0], x[1].flags.includes('g') ? x[1].flags : x[1].flags + 'g'), x[2]]);
const FX = LIST.filter(x => !(x[1] instanceof RegExp)).sort((x, y) => y[3] - x[3]), MAP = new Map(FX.map(x => [x[1].replace(/\s+/g, ' '), x[2]]));
const BIG = FX.length ? new RegExp(FX.map(x => x[0]).join('|'), 'g') : null;
export function plain(t) { let s = String(t == null ? '' : t); if (!PLAIN || s.length < 2 || !/[A-Za-z]/.test(s)) return s; if (BIG) s = s.replace(BIG, m => { const b = MAP.get(m.replace(/\s+/g, ' ')); return b == null ? m : b; }); for (const [r, b] of RX) s = s.replace(r, b); return s; }

/* a character's own story, without the older words */
export const bio = c => { const o = BIO[(c || {}).v] || {}; return { creed: PLAIN && o.creed ? o.creed : '', bio: PLAIN && o.bio ? o.bio : plain((c || {}).bio || ''), origin: PLAIN && o.origin ? o.origin : plain((c || {}).origin || '') }; };

/* ── the page: every piece of text, as it lands ── */
const RAW = '[data-raw],#v-receipts > :not(.foot),#v-admin,.msg,.dm,textarea,input,script,style,code,[contenteditable]', ATTR = ['aria-label', 'title', 'placeholder', 'alt'];
function text(n) { const p = n.parentElement; if (!p || !n.data || n.data.length < 2 || p.closest(RAW)) return; const s = plain(n.data); if (s !== n.data) n.data = s; }
function attrs(e) { if (e.closest('[data-raw],#v-receipts > :not(.foot),#v-admin,.msg,.dm')) return; for (const k of ATTR) { const v = e.getAttribute(k); if (v) { const s = plain(v); if (s !== v) e.setAttribute(k, s); } } if (e.tagName === 'INPUT' && /^(button|submit)$/.test(e.type) && e.value) e.value = plain(e.value); }
export function sweep(root) { if (!root) return; if (root.nodeType === 3) return text(root); if (root.nodeType !== 1 && root.nodeType !== 11 && root.nodeType !== 9) return;
  if (root.nodeType === 1) attrs(root); const w = document.createTreeWalker(root, 5); let n; const T = []; while ((n = w.nextNode())) T.push(n); for (const x of T) x.nodeType === 3 ? text(x) : attrs(x); }
export function watch(doc = document) { if (!PLAIN || typeof MutationObserver !== 'function') return; sweep(doc.body);
  const o = new MutationObserver(L => { for (const m of L) { if (m.type === 'characterData') text(m.target); else if (m.type === 'attributes') attrs(m.target); else for (const n of m.addedNodes) sweep(n); } });
  o.observe(doc.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTR });
  const t = doc.querySelector('title'); if (t) new MutationObserver(() => { const s = plain(doc.title); if (s !== doc.title) doc.title = s; }).observe(t, { childList: true, characterData: true, subtree: true }); }

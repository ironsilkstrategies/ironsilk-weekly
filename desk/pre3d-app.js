/* TheDesk · the predicted sides of a game's room, for the public app (Dec 31). The drawings are pre3d.js, which the machine shares; this adds
   the character's own story under the final it called, and calls the third side what it is once a game is over. */
import * as P from './pre3d.js?v=2';
import { FROM } from './calls.js?v=1';
export * from './pre3d.js?v=2';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export function allHtml(d, pd, o = {}) { let h = P.allHtml(d, pd, o).replace('for its score and its bets', (pd.chars || []).some(x => x.say) ? 'for its score and its story' : 'for its score').replace(/\., the red one is the (final|score right now)/, '. The red wall is the $1.'); const c = (pd.chars || []).find(x => x.v === o.sel);
  if (c && c.say) h = h.replace('</div></article>', () => `<q>${esc(c.say)}</q></div></article>`); return (pd.chars || []).some(x => x.say) ? h + `<p class="gc-key">${esc(FROM)}</p>` : h; }
export const sideTabs = (sp, on, d) => (d && d.state === 'post' ? P.sideTabs(sp, on, d).replace('📺 Live', '📺 The game') : P.sideTabs(sp, on, d));
export const boxHtml = (d, pd, o) => { const h = P.boxHtml(d, pd, o); return d && d.state === 'post' ? h.replace('No box scores for this game yet', 'No box scores for this game').replace('The characters have called their finals, but there aren’t enough player numbers on file for both teams to fill a box.', 'The characters called their finals, but there weren’t enough player numbers on file for both teams to fill a box.') : h; };

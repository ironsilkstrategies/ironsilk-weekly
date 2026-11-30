/* TheDesk · Back a Character (v95, Nov 29). Chris: "a feature for paid subscriptions that let you give a character D$1000 and you get to watch
   his bankroll and how he spends it per day so you can tail characters that way as well".
   Every character runs one standard book: D$1,000 from the day it opens, staked on its official game picks only, sized by how sure it is
   (a quarter of the Kelly stake on its own confidence, at least 1% and at most 5% of the day's opening bankroll a bet, 15% a day in all:
   a big slate scales every stake down alike so each official pick still gets one), graded at the final. A stake is set the first time the bet is seen and never moves. A member's D$1,000 rides the same book from the
   day it joins: its value is the D$1,000 times every day's return since. Play money: D$ never cash out. Pure functions, no I/O.
   Size: a day keeps its bets for the latest 14 days with bets; older days keep only their open, close and count (about 60 bytes), for two
   years, so a member's value can always be worked out from the day it joined (a Durable Object value tops out at 128 KB). */
export const BANK_START = 1000, BANK_AMT = 1000, BANK_FRAC = 0.25, BANK_MIN = 0.01, BANK_MAX = 0.05, BANK_DAY = 0.15, BANK_BETS = 14, BANK_KEEP = 730, BANK_MAX_BACKS = 5;
export const decOf = p => (+p > 0 ? 1 + +p / 100 : 1 + 100 / Math.abs(+p || 110));
const r2 = x => Math.round(x * 100) / 100;
/* a stake as a share of the opening bankroll */
export function stakeFrac(p, price) { const b = decOf(price) - 1, q = +p; if (!(b > 0) || !(q > 0 && q < 1)) return BANK_MIN; const k = (q * b - (1 - q)) / b; return Math.min(BANK_MAX, Math.max(BANK_MIN, BANK_FRAC * k)); }
const keyOf = x => [x.sp, x.game || '', x.pick || ''].join('|');
/* one day of a character's official game picks into its book (picks: {sp, game, pick, price, p, start, hit, push}) */
export function bankDay(book, v, d, picks) { const B = book && Array.isArray(book.days) ? book : { v, from: d, days: [] };
  let day = B.days.find(x => x.d === d);
  if (!day) { const prev = B.days.filter(x => x.d < d).pop(); const open = prev ? prev.close : BANK_START; day = { d, open, close: open, n: 0, w: 0, l: 0, bets: [] }; B.days.push(day); B.days.sort((a, b) => (a.d < b.d ? -1 : 1)); if (!B.from || d < B.from) B.from = d; }
  if (!day.bets) return B;   /* a settled old day (its bets folded into its summary) */
  /* new bets first: each wants its own stake; if together they want more than the day's room (15% of the open, less what's already
     staked), every one of them is scaled down alike, surest first, so a big slate spreads the room over all of its official picks */
  const L = (picks || []).filter(x => x && x.pick && x.kind !== 'prop'), fresh = [];
  for (const x of L) { const k = keyOf(x); if (!day.bets.some(y => y.k === k) && !fresh.some(f => f.k === k)) fresh.push({ k, x, want: day.open * stakeFrac(x.p, x.price) }); }
  if (fresh.length) { let room = Math.max(0, Math.round(day.open * BANK_DAY) - day.bets.reduce((a, y) => a + y.stake, 0)); const sum = fresh.reduce((a, f) => a + f.want, 0), sc = sum > room ? room / sum : 1;
    for (const { k, x, want } of fresh.sort((a, b) => (+b.x.p || 0) - (+a.x.p || 0))) { const stake = Math.min(room, sc < 1 ? Math.floor(want * sc + 1e-9) : Math.round(want)); if (!(stake >= 1)) continue; room -= stake;
      day.bets.push({ k, sp: String(x.sp || ''), game: String(x.game || ''), pick: String(x.pick), price: Number.isFinite(+x.price) && +x.price ? +x.price : -110, p: Number.isFinite(+x.p) ? +x.p : null, start: String(x.start || ''), stake, res: null, pnl: 0 }); } }
  for (const x of L) { const bt = day.bets.find(y => y.k === keyOf(x)); if (!bt) continue;
    if (x.push) { bt.res = 'push'; bt.pnl = 0; } else if (x.hit === true) { bt.res = 'win'; bt.pnl = r2(bt.stake * (decOf(bt.price) - 1)); } else if (x.hit === false) { bt.res = 'loss'; bt.pnl = -bt.stake; } }
  /* the day's close, and every later day re-opens from the one before (a late grade carries forward; stakes already placed stay) */
  for (let i = B.days.indexOf(day); i < B.days.length; i++) { const D = B.days[i], g = D.open > 0 ? D.close / D.open : 1; if (i > 0) D.open = B.days[i - 1].close;
    if (!D.bets) { D.close = r2(D.open * g); continue; } D.close = r2(D.open + D.bets.reduce((a, y) => a + (y.res ? y.pnl : 0), 0)); D.n = D.bets.length; D.w = D.bets.filter(y => y.res === 'win').length; D.l = D.bets.filter(y => y.res === 'loss').length; }
  const full = B.days.filter(x => x.bets); for (const D of full.slice(0, Math.max(0, full.length - BANK_BETS))) delete D.bets;
  if (B.days.length > BANK_KEEP) { const cut = B.days.length - BANK_KEEP, gone = B.days.slice(0, cut); B.idx0 = Math.round((B.idx0 || 1) * gone.reduce((a, D) => a * (D.open > 0 ? D.close / D.open : 1), 1) * 1e6) / 1e6; B.days = B.days.slice(cut); }
  return B; }
/* the return from the open of day d0 to now: every day's close over its open, multiplied */
export function growth(book, d0) { let g = 1; for (const D of (book && book.days) || []) { if (D.d < d0) continue; if (D.open > 0) g *= D.close / D.open; } return g; }
export const valueOf = (bk, book) => r2(bk.amt * growth(book, bk.d0));
export const liveBets = (book, d) => { const D = ((book && book.days) || []).find(x => x.d === d); return D && D.bets ? D.bets.filter(y => !y.res) : []; };
/* the summary a member's screen draws: the book's days (the latest 30), its return since it opened, and today's bets.
   Today's open bets name their picks only to members, or once their games start (the public page's rule) */
export function bankView(book, d, now, member) { const days = ((book && book.days) || []).slice(-30), today = days.find(x => x.d === d) || null;
  const seal = y => member || y.res || (Date.parse(y.start || '') || Infinity) <= now ? { ...y } : { sp: y.sp, start: y.start, stake: y.stake, res: null, pnl: 0, sealed: 1 };
  return { v: book.v, from: book.from, bal: days.length ? days[days.length - 1].close : BANK_START, ret: r2((growth(book, '') * (book.idx0 || 1) - 1) * 100),
    days: days.map(D => ({ d: D.d, open: D.open, close: D.close, n: D.n || 0, w: D.w || 0, l: D.l || 0 })),
    today: today ? { d: today.d, open: today.open, close: today.close, bets: (today.bets || []).map(seal) } : null }; }

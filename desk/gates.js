/* TheDesk · what's in the app (one place). Seven switches, set by /switch.mjs, which writes the same answer into index.html, widget.html,
   sw.js, the chat server's settings and the robots' file, so they can't disagree:
     picks     the day's card, props, the characters' calls before a game, alerts and the widget's card
     plans     the paid plans: prices, checkout links, the Join room, the lounge
     founder   the founder's tickets
     lines     sportsbook numbers on a game, and Desk Dollars priced from them
     logos     team logos and court pictures in the gamecast
     copies    other sites' picks and scores
     early     a character's full prediction before its game starts (off: it opens at the final)
   A room that has nothing to show without one of them isn't in the app at all: no button, no tab, no search result, and an old link lands in
   the room that took its place. Browser tests on a .test address start with everything on; __DESK_PAUSE__ and __DESK_CLEAN__ set them. */
import { heldView } from './pause.js?v=1';
const G = typeof globalThis !== 'undefined' ? globalThis : {}, HOST = (typeof location !== 'undefined' && location.hostname) || '';
const T1 = G.__DESK_PAUSE__, T2 = G.__DESK_CLEAN__, SW = G.__DESK_SW__ || {}, OPEN = HOST === '' || /\.test$/.test(HOST);
const rd = k => { try { return JSON.parse(localStorage.getItem('tdp.' + k)); } catch (e) { return null; } };
/* a test's own answer first (true = off), then "a test address has everything", then the page's own switches (missing = off) */
const on = (T, k, name) => (T ? !T[k] : OPEN ? true : !!SW[name]);
/* the owner can look at his own full card: his phone only, and the server hands that card to his account only */
export const OWNVIEW = !!(rd('ownview') === 1 && (rd('acct') || {}).owner);
export const ON = { picks: on(T1, 'picks', 'picks') || OWNVIEW, plans: on(T1, 'join', 'plans'), founder: on(T1, 'founder', 'founder') || OWNVIEW, lines: on(T2, 'lines', 'lines'), logos: on(T2, 'logos', 'logos'), copies: on(T2, 'copies', 'copies'), early: T1 || T2 ? !!((T1 || {}).early || (T2 || {}).early) : OPEN ? false : !!SW.early };
export const PAUSED = !ON.picks, JOIN_OFF = !ON.plans, FOUNDER_OFF = !ON.founder;
/* everyday words in place of betting words, until both the card and the lines are back (plain.js) */
export const PLAIN = !(ON.picks && ON.lines) && !OWNVIEW;

/* the page as this account sees it. "paused" is the publisher's own mark: the app never shows it, so it comes off here */
export function gate(F) { if (!F) return F;
  if (PAUSED) F = heldView(F);
  if ('paused' in F) { F = { ...F, held: 1 }; delete F.paused; }
  if (FOUNDER_OFF && F.founder) { F = { ...F }; delete F.founder; }
  if (JOIN_OFF) { F = { ...F, closed: true }; for (const k of ['subscribe', 'plans', 'price']) delete F[k]; }
  return F; }
/* the checkout links come out of the app's own list, so no button anywhere can open one */
export function shut(CFG) { if (JOIN_OFF) { CFG.whop = { league: [] }; CFG.plans = []; } }

/* rooms that need a switch, and where an old link to one goes instead */
const NEED = { props: ['picks', 'slate'], bank: ['picks', 'cast'], leagues: ['picks', 'challenges'], shop: ['picks', 'today'], sweat: ['plans', 'tix'], longshots: ['founder', 'receipts'], join: ['plans', 'me'], lounge: ['plans', 'chat'] };
let HAVE = {};   /* a room this account is already part of stays open to it (a league it joined) */
export const keep = o => { HAVE = o || {}; };
/* the signed-in account, as it loads: a league it's in, a membership it holds */
export function mine(me, doc) { const A = (me && me.access) || {}, n = { leagues: !!((me && me.leagues) || []).some(g => g && (g.status === 'live' || g.status === 'open')), sweat: !!(me && (me.member || A.all || (A.sp || []).length || me.owner)), lounge: !!A.year }, was = JSON.stringify(HAVE); keep(n); if (JSON.stringify(n) !== was) hideDoors(doc); }
export const roomOff = k => !!(NEED[k] && !ON[NEED[k][0]] && !HAVE[k]);
export const roomFor = k => (roomOff(k) ? NEED[k][1] : k);
export function hideDoors(doc) { if (!doc || !doc.head) return; const q = Object.keys(NEED).filter(roomOff).map(k => `[data-go="${k}"]`).concat(FOUNDER_OFF ? '[data-act="tail"]' : []);
  let s = doc.getElementById('offdoors'); if (!q.length) { if (s) s.remove(); return; } if (!s) { s = doc.createElement('style'); s.id = 'offdoors'; doc.head.appendChild(s); } s.textContent = `${q.join(',')}{display:none!important}`; }
/* the dock starts on four rooms that are there */
export const DOCK0 = PAUSED ? ['today', 'slate', 'challenges', 'cast'] : ['today', 'slate', 'props', 'cast'];
/* a dock somebody built keeps its shape: a room that isn't there gives its place to one that is */
export function dockOf(d, ALL) { if (!Array.isArray(d) || !d.length || d.length > 4 || new Set(d).size !== d.length || !d.every(k => ALL.includes(k))) return DOCK0.slice(); const has = d.filter(k => !roomOff(k)), spare = DOCK0.filter(k => !has.includes(k)); return d.map(k => (roomOff(k) ? spare.shift() : k)).filter(Boolean); }
/* the name in the browser's own tab */
export const titleOf = (k, who) => ({ today: PAUSED ? 'TheDesk: finals, records and the characters' : 'TheDesk — today’s Best 3, locked before the games', slate: 'The sheet — TheDesk', props: 'Props — TheDesk', me: 'Your account — TheDesk', tix: 'My tickets — TheDesk', sweat: 'Sweat Board — TheDesk', gc: 'Gamecast — TheDesk', live: 'Live — TheDesk', longshots: 'Founder LongShot Parlays — TheDesk', challenges: 'Challenges — TheDesk', leagues: 'Leagues — TheDesk', admin: 'Admin — TheDesk', cast: 'The characters — TheDesk', bank: 'Back a Character — TheDesk', chat: 'Chat — TheDesk', lounge: 'VIP Lounge — TheDesk', receipts: 'Every result — TheDesk', join: 'Join — TheDesk', shop: 'Shop — TheDesk', u: `${who || 'A member'}: the record — TheDesk` }[k] || 'TheDesk');

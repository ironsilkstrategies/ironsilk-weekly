/* Dec 13 · a character's birth or evolution goes out as its own video (autopilot/birth.mjs), read off the public page's own
   characters now that the womb's news left the page (Dec 1). Fake Telegram, no network; one real frame drawn. */
let pass = 0, fail = 0; const T = (n, c, x) => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : '  — ' + String(x ?? '').slice(0, 400))); };
process.env.AUTOPILOT_KEY = 'k'; process.env.TG_BOT_TOKEN = 't'; for (const k of ['FB_PAGE_ID', 'FB_PAGE_TOKEN', 'IG_USER_ID', 'IG_TOKEN', 'THREADS_TOKEN', 'X_API_KEY', 'X_API_SECRET', 'X_ACCESS_TOKEN', 'X_ACCESS_SECRET', 'X_KINDS', 'IG_KINDS', 'FAMILY']) delete process.env[k];
const B = await import('/home/claude/work/autopilot/birth.mjs');
const Wk = await import('/home/claude/work/autopilot/worker.mjs');
const Gr = await import('/home/claude/work/autopilot/growth.mjs');
const ch = (v, name, color, extra = {}) => ({ v, name, color, chip: name.replace(/^The /, '').toUpperCase(), title: name, bio: `${name} reads the board.`, origin: '', ...extra });
const ARCH = ch('H_L5e2', 'The Architect', '#be7fbf', { title: 'The Steady Hand',
  bio: 'Born Dec 10 to the Commissioner and the Scout, their first child. It arrived in a quiet stretch and grew up patient: it hears its parents out, then checks them against the number on the board. It builds a game from both sides of the family: totals from one parent, sides from the other. It earned its seat at the desk by beating both of its parents before it ever made a pick in public.',
  origin: 'Child of the Commissioner and the Scout. It spent 15 days in the womb reading every game next to its parents before it was born.',
  retreat: { mem: { known: ['Lives on overs (73% of its totals; the cast 61%)'] } },
  kid: { a: 'The Commissioner', b: 'The Scout', ca: '#818cf8', cb: '#fb7185', born: '2026-12-10', st: 'rookie', arch: 'Steady Architect', creed: 'The market is the check. Totals from one parent, sides from the other.', gen: null, genAt: null, genBy: null, family: ["Picking up The Scout's CBB ML dogs"], lessons: [] } });
const OLD = ch('H_L2e1', 'The Grinder', '#c0b2ab', { kid: { a: 'The Simulator', b: 'The Commissioner', ca: '#FFD75E', cb: '#818cf8', born: '2026-11-19', st: 'rookie' } });
const GONE = ch('H_X', 'The Seer', '#999999', { kid: { a: 'The Coach', b: 'The Judge', born: '2026-12-11', st: 'retired' } });
const feed = () => ({ characters: [ch('Sim', 'The Simulator', '#FFD75E'), ch('Judge', 'The Judge', '#f5a524', { bio: 'Nobody talks over the Judge. She lets every voice in the room make its case, then rules.' }), ch('Power', 'The Commissioner', '#818cf8'), ch('Scout', 'The Scout', '#fb7185'), OLD, GONE, ARCH, ch('Banker', 'The Banker', '#d4af37')] });

/* ── the news, off the page ── */
let ev = B.eventsOf(feed(), '2026-12-13');
T('a birth is found on the page itself (an heir\'s kid.born), with the womb\'s own id, its parents and archetype', ev.length === 1 && ev[0].id === 'born-H_L5e2' && ev[0].t === 'born' && ev[0].a === 'The Commissioner' && ev[0].b === 'The Scout' && ev[0].arch === 'Steady Architect', JSON.stringify(ev));
T('…a birth older than 7 days (the Grinder, Nov 19) and a retired heir are never news', !ev.some(e => /H_L2e1|H_X/.test(e.id)));
T('…nothing on the 17th (the birth is a week old), and nothing from an empty page', B.eventsOf(feed(), '2026-12-17').length === 0 && B.eventsOf(null, '2026-12-13').length === 0 && B.eventsOf({}, '2026-12-13').length === 0);
const F2 = feed(); F2.characters[1].legacy = { n: 2, since: '2026-12-12', by: 'The Architect' }; Object.assign(F2.characters[6].kid, { gen: 2, genAt: '2026-12-12', genBy: 'The Judge' });
ev = B.eventsOf(F2, '2026-12-13'); const evo = ev.find(e => e.t === 'evolve');
T('an evolution is found from the character\'s Legacy (id evolve-<v>-<n>), with the child that outdid it and its Gen', evo && evo.id === 'evolve-Judge-2' && evo.by === 'The Architect' && evo.gen === 2 && evo.who === 'The Judge', JSON.stringify(ev));

/* ── the words: all from its own bio, creed and family lines ── */
const st = B.storyOf(B.eventsOf(feed(), '2026-12-13')[0], feed());
T('the story says what it was born to do, from its bio', st.slip === 'It builds a game from both sides of the family: totals from one parent, sides from the other.', st.slip);
T('…how it thinks: the creed in foil, then its temperament, its record and its parents, never the same thought twice', st.quote === 'The market is the check.' && st.think.map(x => x.tag).join() === 'THE TEMPERAMENT,WHAT THE RECORD SAYS,FROM ITS PARENTS' && /^It hears its parents out/.test(st.think[0].s), JSON.stringify(st.think));
T('…the bloodline tiles: 15 days in the womb, the first child, a rookie', st.tiles.map(x => x.v).join() === '15,1ST,ROOKIE', JSON.stringify(st.tiles));
T('…the cast counts the live characters (the retired heir left off) and ends on the new one', st.count === 7 && st.cast[st.cast.length - 1].name === 'The Architect' && !st.cast.some(c => c.name === 'The Seer'), st.cast.map(c => c.name).join());
const se = B.storyOf(evo, F2);
T('an evolution: the hook names it, the slip says the new standard, the Gen tile says who outdid it', se.hook.join(' ') === 'THE JUDGE HAD TO EVOLVE.' && /Its child The Architect outdid it/.test(se.slip) && se.tiles.map(x => x.v).join() === 'LEGACY 2,GEN 2,PUBLIC' && se.quote === 'Nobody talks over the Judge.', JSON.stringify([se.hook, se.tiles, se.quote]));
const P = B.plan(st);
T('the plan runs about 22 seconds in five parts, with the machine\'s cues inside it', P.total > 20 && P.total < 24 && B.cuesOf(P).every(c => c.t >= 0 && c.t < P.total) && B.cuesOf(P).length > 15, P.total);

/* ── one real frame: 1080×1920 ── */
const png = await B.still(B.eventsOf(feed(), '2026-12-13')[0], feed(), 6.6);
T('a frame draws at 1080×1920 (the Story keeps it all; the feed\'s 4:5 window holds the parts)', png && png.readUInt32BE(16) === 1080 && png.readUInt32BE(20) === 1920, png && [png.readUInt32BE(16), png.readUInt32BE(20)]);

/* ── the post's words ── */
const BAD = /\b(lock|locks|guarantee[sd]?|risk[- ]free|sure thing|can't lose|bonus code|sportsbook|bet now|deposit)\b|\d+(\.\d+)?u\b|claude|duet|anthropic/i;
const post = Gr.familyPost(B.eventsOf(feed(), '2026-12-13')[0], { app: 'https://ironsilkweekly.com/desk/', story: { born: st.slip, think: st.quote } });
T('the birth post now says what it was born to do and how it thinks, still with the record line and 21+', /<b>Born to:<\/b> It builds a game/.test(post.text) && /<b>How it thinks:<\/b> “The market is the check\.”/.test(post.text) && /21\+\. For entertainment only/.test(post.text) && !BAD.test(post.text), post.text);

/* ── the worker ── */
const PH = []; const tgPhoto = async (chat, im, cap) => { PH.push({ chat: String(chat), cap, im }); return true; }; const render = async card => ({ card, png: Buffer.from('x') });
const tg = async () => ({ ok: true, result: { message_id: 5 } });
const mkp = () => ({ d: '2026-12-13', chat: '-100555', legs: [], st: {}, sent: {}, cmd: { r: {}, menu: [] }, bc: { pub: '@TheDeskApp', pubLounge: '-100888' } });
const NOON = Date.parse('2026-12-13T18:00:00Z'); let calls = 0;
const birthClip = async (e, F) => { calls++; return { mp4: Buffer.from('mp4'), music: null, w: 1080, h: 1920 }; };
const D = { tg, tgPhoto, render, fb: {}, ig: { user: '' }, th: { tok: '' }, x: {}, feeds: null, pubFeed: feed(), birthClip };
const stt = { posts: { '2026-12-13': mkp() } };
let S = {}, a = await Wk.runFamily(stt, S, '2026-12-13', { ...D, family: 'off', now: NOON });
T('FAMILY "off": nothing sent', a === 0 && PH.length === 0 && !S.fam);
a = await Wk.runFamily(stt, S, '2026-12-13', { ...D, now: Date.parse('2026-12-13T14:00:00Z') });
T('8 AM Central: quiet (10 AM to 9 PM only)', a === 0 && PH.length === 0);
a = await Wk.runFamily(stt, S, '2026-12-13', { ...D, now: NOON });
T('FAMILY unset, noon: the Architect\'s birth goes out once, as its own 1080×1920 video, to the channel and the lounge', a === 1 && calls === 1 && PH.length === 2 && PH.every(x => x.im && x.im.mp4 && x.im.h === 1920 && /A new character on TheDesk: The Architect/.test(x.cap) && /Born to:/.test(x.cap)) && S.fam['born-H_L5e2'] === '2026-12-13', JSON.stringify(PH.map(x => [x.chat, x.im && x.im.h])));
a = await Wk.runFamily(stt, S, '2026-12-13', { ...D, now: NOON + 60e3 });
T('…and never twice', a === 0 && PH.length === 2 && calls === 1);
const PH0 = PH.length; a = await Wk.runFamily(stt, {}, '2026-12-13', { ...D, now: NOON, birthClip: async () => null });
T('no birth video: the post still goes out with its picture', a === 1 && PH.length === PH0 + 2 && PH.slice(-2).every(x => x.im && !x.im.mp4 && x.im.card));
const FB = { ...feed(), bloodlines: { womb: { events: [{ id: 'grad-H_L5e2', t: 'grad', d: '2026-12-13', who: 'The Architect', a: 'The Commissioner', b: 'The Scout' }] } } };
let S2 = { fam: { 'born-H_L5e2': '2026-12-12' } }; a = await Wk.runFamily(stt, S2, '2026-12-13', { ...D, pubFeed: FB, now: NOON });
T('a graduation still waits for FAMILY "on"', a === 0);
a = await Wk.runFamily(stt, S2, '2026-12-13', { ...D, pubFeed: FB, family: 'on', now: NOON });
T('…and goes out once it is on (as before, no birth video for it)', a === 1 && S2.fam['grad-H_L5e2'] === '2026-12-13' && /graduated/.test(PH[PH.length - 1].cap));
console.log(`\n${pass}/${pass + fail} passed`); process.exit(fail ? 1 : 0);

/* v3.5.96 · Dec 23, Chris: "certain features that don't make the teams or game times on over unders … Fix these throughout the ENTIRE app
   and the ENTIRE machine … I don't know why previous audits didn't catch these". The Rooms 8-leggers read "Over 148.5 -110 · Scorekeeper"
   with no game. Held here, on invented data: every list of legs names a total's game and start (8-leggers, Team Parlay, Forge, Command
   Deck, the hedge check, pkShow everywhere). And for the nightly audit, when a thedesk-data checkout sits at /home/claude/thedesk-data:
   the machine's screens on the real data carry no bare total, the day's half calls agree with themselves, and no pasted-ticket leg sits
   ungraded while its game's final is filed the night before. */
const __PIN = Date.parse(process.env.PIN || '2026-12-23T15:00:00Z'), __SHIFT = __PIN - Date.now();
const __pinDate = (D) => { class PD extends D { constructor(...a) { if (!a.length) super(D.now() + __SHIFT); else super(...a); } static now() { return D.now() + __SHIFT; } } return PD; };
global.Date = __pinDate(Date);
const { JSDOM } = require('jsdom'); const fs = require('fs'); const path = require('path'); const W = process.env.WORKDIR || '/home/claude/work';
const out = []; const T = (n, ok, d) => out.push(`${ok ? 'PASS' : 'FAIL'}  ${n}${d ? '  — ' + d : ''}`);
const page = f => fs.readFileSync(path.join(W, f), 'utf8').replace(/<script src="([^"?]+)\?v=[^"]+"><\/script>/g, (m, x) => `<script>${fs.readFileSync(path.join(W, x), 'utf8')}</script>`);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const boot = (f, store) => new JSDOM(page(f), { runScripts: 'dangerously', url: 'https://ironsilkweekly.com/' + f, pretendToBeVisual: true, storageQuota: 400e6, beforeParse(x) { x.Date = __pinDate(x.Date);
  x.__NO_GRADELOOP__ = true; x.__NO_REOPEN__ = true; x.__NO_BACKFILL__ = true; x.__NO_SYNC_LOOP__ = true;
  x.fetch = () => Promise.resolve({ ok: false, status: 404, json: () => Promise.resolve({}), text: () => Promise.resolve('') }); x.scrollTo = () => { }; x.alert = () => { }; x.confirm = () => true;
  x.console.warn = () => { }; x.console.log = () => { }; x.console.error = () => { }; x.localStorage.setItem('d4.setupDone', '1');
  Object.entries(store || {}).forEach(([k, v]) => { try { x.localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }); } }).window;
/* a bare total: "Over 148.5" with no matchup or start time anywhere in its own card */
const TOT = /(?:^|[^A-Za-z/])((?:1H |P1 |1Q |F5 )?(?:Over|Under) \d+(?:\.\d+)?)/, OK = /[A-Z][A-Z0-9&.]{1,5}\s?@\s?[A-Z][A-Z0-9&.]{1,5}|\b(?:at|vs\.?)\s+[A-Z]|\d{1,2}:\d{2}/;
function bare(w, h) { const host = w.document.createElement('div'); host.innerHTML = String(h).replace(/<(script|style)[\s\S]*?<\/\1>/gi, ''); const tw = w.document.createTreeWalker(host, 4); const bad = new Set(); let n;
  while ((n = tw.nextNode())) { if (!TOT.test(n.nodeValue)) continue; let el = n.parentNode, ok = false, hops = 0;
    while (el && el !== host && hops < 6) { const tx = el.textContent.replace(/\s+/g, ' '); if (tx.length > 900) break; if (OK.test(tx)) { ok = true; break; } el = el.parentNode; hops++; }
    /* v3.5.97 · a total inside a game's own card is named by that card's header ("NJIT @ WAG · 6:00 PM"): the 6-hop look stopped short
       of it in the long college hoops cards (Alt total, 1H lines, the bet grid, the EDGE chip), so the real-data check flagged them */
    if (!ok) { let c = n.parentNode; while (c && c !== host && !(c.id && /-card-/.test(c.id))) c = c.parentNode; if (c && c !== host && OK.test(c.textContent.replace(/\s+/g, ' ').slice(0, 300))) ok = true; }
    if (!ok) bad.add((n.parentNode.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 160)); } return [...bad]; }
(async () => { try {
  /* A · invented data */
  const d = '2026-12-23', st = '2026-12-24T02:00:00Z';
  const w = boot('ncaab.html', { 'd4.todaycard': { d, by: { ncaab: { games: [{ g: 'UTEP@UNM', s: st }, { g: 'SDSU@NEV', s: st }] } } } }); await sleep(2500);
  T('pkShow names a total\'s game and start', /Over 148\.5 \(UTEP@UNM .*\d:\d\d/.test(w.eval(`pkShow({sp:'ncaab',game:'UTEP@UNM',pick:'Over 148.5',start:'${st}'})`)), w.eval(`pkShow({sp:'ncaab',game:'UTEP@UNM',pick:'Over 148.5',start:'${st}'})`));
  T('pkShow leaves a side alone (the team names it)', w.eval(`pkShow({sp:'ncaab',game:'UTEP@UNM',pick:'UTEP ML'})`) === 'UTEP ML');
  T('pkShow(…, true) for a row that already prints the game', w.eval(`pkShow({sp:'ncaab',game:'UTEP@UNM',pick:'Over 148.5'},true)`) === 'Over 148.5');
  T('half and period totals count as bare too', w.eval(`[totNeedsGame('1H Over 64.5'),totNeedsGame('P1 Under 1.5'),totNeedsGame('Under 87.5'),totNeedsGame('APP -2.5'),totNeedsGame('Luka Doncic 30+ points')].join()`) === 'true,true,true,false,false');
  /* the Rooms 8-leggers card (desk-team.js), its legs exactly as the screenshot had them */
  w.eval(`set(TM_STR_KEY,{d:today(),ts:Date.now(),rule:TM_RULE,days:20,tried:1,top:[{tm:['Scorekeeper','Oracle','Commissioner','Scout'],n:14,cash:3,near:2,lr:0.71,pnl:10,big:30}]});
    tmStrToday=function(){return[{t:{tm:['Scorekeeper','Oracle','Commissioner','Scout'],n:14,cash:3,lr:0.71},dec:35.24,p:0.01,legs:[
      {v:'Scorekeeper',c:{sp:'ncaab',game:'UTEP@UNM',market:'total',side:'over',line:148.5,pick:'Over 148.5',price:-110,start:'${st}'},lane:{k:'ncaab|total',w:76,n:108}},
      {v:'Scorekeeper',c:{sp:'ncaab',game:'SDSU@NEV',market:'total',side:'over',line:141.5,pick:'Over 141.5',price:-110,start:'${st}'},lane:{k:'ncaab|total',w:76,n:108}},
      {v:'Commissioner',c:{sp:'ncaab',game:'UTEP@UNM',market:'ml',side:'away',pick:'UTEP ML',price:-330,start:'${st}'},lane:{k:'ncaab|ml',w:139,n:190}}]}];};`);
  const H8 = w.eval('tmStrHtml()'); const b8 = bare(w, H8);
  T('Rooms 8-leggers: both CBB overs name their game and start', /8-leggers/.test(H8) && !b8.length && /UTEP@UNM/.test(H8) && /SDSU@NEV/.test(H8), b8.join(' | ') || H8.slice(0, 300));
  const HF = w.eval(`forgeLegHtml({sp:'ncaab',game:'UTEP@UNM',pick:'Over 148.5',price:-110,cf:0.61,start:'${st}',who:['Scorekeeper']})`);
  T('Forge leg names the game and its start', !bare(w, HF).length && /\d:\d\d/.test(HF), HF);
  const HC = w.eval(`forgeCopyText({lab:'Balanced',am:250,legs:[{sp:'ncaab',game:'UTEP@UNM',pick:'Over 148.5',price:-110,start:'${st}'}]})`);
  T('Forge copy text names the game and its start', /UTEP.*UNM.*\d:\d\d/.test(HC), HC);
  const HD = w.eval(`deckRowHtml({sp:'ncaab',game:'UTEP@UNM',pick:'Over 148.5',price:-110,tier:'strong',mk:'total',cf:0.6,who:['Scorekeeper'],start:'${st}'})`);
  T('Command Deck row names the game and its start', /\d:\d\d/.test(HD) && !bare(w, HD).length, HD);
  w.close();
  /* B · the nightly audit on the real store, when there is one */
  const DATA = process.env.DESK_DATA || '/home/claude/thedesk-data';
  if (!fs.existsSync(path.join(DATA, 'meta.json'))) T('real-data checks skipped (no thedesk-data checkout)', true);
  else { const load = require('./audit_loadstore.js'); const S = load(DATA);
    const r = boot('ncaab.html', S); await sleep(6000); const chunks = [];
    for (const t of ['games', 'best', 'tickets', 'money', 'grades']) { try { r.eval(`(()=>{try{tab('${t}',document.querySelector('[data-tab="${t}"]'))}catch(e){}})()`); } catch (e) { } await sleep(600); chunks.push(r.eval(`(document.getElementById('v-${t}')||{}).innerHTML||''`)); }
    for (const f of ['deckOpen()', 'sweatOpen()']) { try { r.eval(f); } catch (e) { } await sleep(1200); }
    chunks.push(r.eval('document.body.innerHTML'));
    try { chunks.push(r.eval('(()=>{try{return tmStrHtml()+teamHtml()}catch(e){return ""}})()')); } catch (e) { }
    const B = [...new Set(chunks.flatMap(h => bare(r, h)))];
    T('real data: no machine screen shows a total without its game', !B.length, B.slice(0, 6).join(' | '));
    /* half calls under the v3.5.96 rule: a character's half ML team is never the team its half spread lays points against */
    const HC2 = Object.values(S['d4.halfcalls'] || {}).filter(x => x && x.hv === 2); const by = {}; HC2.forEach(x => { (by[[x.sp, x.game, String(x.date).slice(0, 10), x.voice].join('|')] = by[[x.sp, x.game, String(x.date).slice(0, 10), x.voice].join('|')] || {})[String(x.mk).slice(2)] = x; });
    const clash = Object.entries(by).filter(([k, o]) => o.ml && o.spread && o.ml.side !== 'draw' && o.ml.side !== o.spread.side && +o.spread.line < 0).map(([k, o]) => `${k}: ${o.ml.pick} / ${o.spread.pick}`);
    T(`real data: ${HC2.length} half calls on the new rule, none with its moneyline against its own spread`, !clash.length, clash.slice(0, 5).join(' | '));
    /* pasted-ticket legs past game day with no grade while ESPN's final for the same game is filed the night before */
    const F = S['d4.allfinals'] || {}; const stuck = [];
    (S['d4.locked'] || []).forEach(t => (t.legs || []).forEach(l => { if (!l || l.manual || l.isProp || l.book !== 'external' || !l.game) return; const day = String(l.gameDate || t.date).slice(0, 10); if (!(day < r.eval('today()'))) return;
      const f = F[(l.sport || 'mlb') + ':' + l.game]; if (!f || f.d !== r.eval(`dayShift('${day}',-1)`)) return; let g = null; try { r.__L = l; r.__D = t.date; g = r.eval('gradeLeg(__L,__D)'); } catch (e) { }
      if (!g || (g.hit == null && !g.push)) stuck.push(`${t.name || t.id} ${l.game} ${l.pick} (${day})`); }));
    T('real data: no pasted-ticket leg sits ungraded with its final filed the night before', !stuck.length, stuck.slice(0, 6).join(' | '));
    r.close(); }
} catch (e) { T('ran', false, e.stack); }
  console.log(out.join('\n')); console.log(`${out.filter(x => x.startsWith('PASS')).length} pass / ${out.filter(x => x.startsWith('FAIL')).length} fail`); process.exit(0); })();

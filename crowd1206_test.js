// v3.5.56 · the Crowd reads only a split from the game's day (or the night before), and its card says what feed it has
const fs=require('fs'),vm=require('vm');const sh=fs.readFileSync(__dirname+'/shared.js','utf8'),wb=fs.readFileSync(__dirname+'/desk-womb.js','utf8'),vc=fs.readFileSync(__dirname+'/desk-voice.js','utf8');
let ok=0,bad=0;const t=(n,c)=>{if(c)ok++;else{bad++;console.log('FAIL',n);}};
const i=sh.indexOf('const consFresh='),j=sh.indexOf('function consFeed');const ctx={dayShift:(d,n)=>{const x=new Date(d+'T12:00:00Z');x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10);}};
vm.createContext(ctx);vm.runInContext(sh.slice(i,j).replace('const consFresh','var consFresh'),ctx);const F=ctx.consFresh;
t('a split from the game day counts',F({date:'2026-12-06'},'2026-12-06'));
t('a split saved the night before counts',F({date:'2026-12-05'},'2026-12-06'));
t('a split from Sep 29 no longer speaks for a Nov 7 rematch',!F({date:'2026-09-29'},'2026-11-07'));
t('a split from the day after does not count',!F({date:'2026-12-07'},'2026-12-06'));
t('a row with no date does not count',!F({},'2026-12-06'));
t('a full timestamp on the game reads as its day',F({date:'2026-12-06'},'2026-12-06T19:00:00Z'));
const readers=(sh.match(/kind==='cons'&&[^;]*?game===(gl|x\.game)[^;]*/g)||[]);
t('every Crowd split reader in shared.js checks the day ('+readers.length+')',readers.length===4&&readers.every(r=>/consFresh\(/.test(r)));
t('the pick explainer checks the day too',/t\.kind==='cons'&&t\.game===x\.game&&\(typeof consFresh!=='function'\|\|consFresh\(t,d\)\)/.test(vc));
t('new split rows carry the time they came in',/graded:false,ts:Date\.now\(\)\}\);\}\);/.test(sh));
t('the Crowd card shows its feed',/v==='Consensus'\?wbCrowdFeed\(\):''/.test(wb)&&/Public splits today/.test(wb)&&/no automatic feed/.test(wb));
console.log(`crowd1206: ${ok} passed, ${bad} failed`);process.exit(bad?1:0);

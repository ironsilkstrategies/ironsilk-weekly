/* TheDesk · a character's story of a game, once it's over (Dec 31). The final it called before the game, told the way it talks, then how close
   it came. Every number comes from that call, from its own predicted box score or from the teams' public records going in; nothing is looked
   up afterwards but the final itself. The same game reads the same on every phone. No line, no price and no talk of betting: the words are
   this file's own (voice.js is the card's voice, and the machine shares it). Pure functions, so it tests in plain Node. */
const hash = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const pick = (seed, L) => L[hash(seed) % L.length];
const cap = s => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
/* how each one opens and signs off */
const V = {
  Sim: [['I played this one out more times than I can count.', 'Numbers first, story second.', 'I ran it from the opening whistle to the last second.', 'Same game, played out over and over.', 'Here’s what kept showing up.'], ['That’s the count, not a hunch.', 'The runs agreed with each other, which is rare.', 'No drama needed.', 'I just count what happens.']],
  Judge: [['I heard everyone out before I ruled on this one.', 'The evidence pointed one way.', 'Let the record show how I saw it.', 'I listened to the whole room first.', 'Here’s my ruling.'], ['So ordered.', 'That’s my ruling.', 'The verdict stands until the scoreboard overturns it.', 'Next case.']],
  Coach: [['I’ve been around enough locker rooms to know this kind of night.', 'Here’s how I drew it up from the sideline.', 'Watch the legs, that’s what I told the desk.', 'Forget the hype and look at who’s ready to play.', 'Film first, then feelings.'], ['Effort decides nights like this.', 'That’s the whole scouting report.', 'Bodies get tired. That’s every sport.', 'You win it in the spot, not on paper.']],
  'Most common': [['I built the final one piece at a time.', 'Pencil out, here’s the tally.', 'I add, I don’t guess.', 'Final score first, feelings never.', 'I put the parts together and this is what came out.'], ['Add it up yourself.', 'That’s the sum.', 'Write it down.', 'The math is boring, and that’s the point.']],
  Pred: [['I’d been listening all week.', 'Every voice I trust was saying the same thing.', 'I hear a lot of rooms, and this one was quiet.', 'Ask around and you’d have heard it too.', 'I sorted the noise from the signal.'], ['I trust the chorus.', 'That’s the room talking, not me.', 'When this many agree, I listen.', 'Quiet, and sure.']],
  Trends: [['I’ve seen this game before, more than once.', 'Pull up a chair, this one has a history.', 'The old box scores had an opinion.', 'Let me take you back a few seasons.', 'The past rhymes, and I could hear it.'], ['It keeps happening.', 'Same story, new season.', 'Look it up.', 'The past isn’t a promise, but it’s a good hint.']],
  Power: [['Put them side by side and the order was plain.', 'I rank teams for a living, and this one ranked itself.', 'Pecking order matters.', 'Stack them up by rating and you see it.', 'Every team has a true level.'], ['Order restored.', 'Class tells over a season.', 'The table usually gets its way.', 'The hierarchy holds more nights than not.']],
  Dog: [['I always look at the little guy first.', 'Everybody was looking at the other team. Not me.', 'I love a team nobody believes in.', 'I went in looking for the upset.', 'Somebody has to stand with the small team.'], ['The little guy only has to be good enough tonight.', 'Let them doubt.', 'Heart counts for something.', 'I’d root for them again tomorrow.']],
  Scout: [['I watch the players, not the logo.', 'This one came down to who was on the floor.', 'From the notebook, word for word.', 'I had my eyes on the matchup.', 'Look at the people, then look at the score.'], ['Talent shows up.', 'Games are won by people, not spreadsheets.', 'The matchup tells you.', 'Tape is honest.']],
  Banker: [['I keep the books, so I kept this simple.', 'Balance sheet first.', 'Discipline over excitement.', 'I went with the strongest accounts on the desk.', 'Business, not feelings.'], ['Bottom line.', 'Slow and careful wins a season.', 'I don’t chase.', 'The books have to balance.']],
  Brain: [['I noticed something the others didn’t.', 'Think about it for a second.', 'The obvious answer isn’t always the right one.', 'I waited for all the voices, then put it together.', 'Here’s the angle.'], ['Weigh it, don’t feel it.', 'The angle holds.', 'I don’t have one idea, I have all of them.', 'Strategy over noise.']] };
const KIND = {
  Steady: [['No rush on this one.', 'I checked it twice, then once more.', 'Same routine, same care.', 'Patience got me here.', 'Slow and sure.'], ['Steady hands.', 'One game at a time.', 'Nothing fancy.', 'That’s the grind.']],
  Prodigy: [['I learned this from the best.', 'I saw this before anyone told me.', 'Young, but not new to this.', 'It runs in the family.', 'I trusted what was working.'], ['Watch and learn.', 'Two minds in one.', 'I was made for nights like this.', 'My parents would sign off on it.']],
  Rebel: [['Everyone else zigged.', 'I didn’t ask the room.', 'Against the grain, again.'], ['Somebody has to.', 'Different is the point.']],
  Prodigal: [['I’ve been wrong before, so I looked twice.', 'Back with sharper eyes.', 'I learned this one the hard way.'], ['Lesson learned.', 'I learn from every miss.']],
  Heir: [['Here’s how I saw it.', 'Fresh eyes on this one.', 'New voice, my own read.'], ['Still learning, never guessing.', 'Mine, start to finish.']] };
const voice = (v, kid) => V[v] || KIND[(String((kid || {}).arch || '').match(/^(Steady|Prodigy|Rebel|Prodigal)/) || [])[1]] || KIND.Heir;

/* what a normal night looks like in each sport: a close game, a runaway, a quiet one and a loud one */
const S = { nba: { close: 4, big: 13, lo: 214, hi: 238, u: 'points' }, ncaab: { close: 4, big: 14, lo: 132, hi: 156, u: 'points' }, nfl: { close: 3, big: 11, lo: 38, hi: 52, u: 'points' }, ncaaf: { close: 4, big: 17, lo: 44, hi: 62, u: 'points' }, nhl: { close: 1, big: 3, lo: 5, hi: 7, u: 'goals' }, mlb: { close: 1, big: 4, lo: 7, hi: 11, u: 'runs' } };
const flow = (sp, seed, W, L, m) => { const k = S[sp] || S.nba;
  if (sp === 'nhl' || sp === 'mlb') return m >= k.big ? pick(seed, [`I had ${W} in front early and never looking back`, `I saw ${W} running away with it`]) : m > k.close ? pick(seed, [`I had ${W} getting the separation they needed`, `I saw ${W} a step ahead all night`]) : pick(seed, [`I had a one-${sp === 'nhl' ? 'goal' : 'run'} game, and ${W} finding the winner`, `I saw it tight to the end, with ${W} on top`]);
  return m >= k.big ? pick(seed, [`I had ${W} in control by halftime and pulling away`, `I saw ${W} running away with it`, `I had ${W} up big, with the bench closing it out`]) : m > k.close ? pick(seed, [`I had ${W} building a lead and holding it`, `I saw ${W} taking over ${sp === 'ncaab' ? 'in the second half' : 'in the last quarter'}`, `I had ${L} hanging around, then ${W} making the plays that count`]) : pick(seed, [`I had it going down to the last possession, with ${W} on top`, `I saw a one-possession game that ${W} just survive`, `I had ${L} right there until the end and ${W} closing it out`]); };
const pace = (sp, seed, t) => { const k = S[sp] || S.nba; return t >= k.hi ? pick(seed, ['a fast, loud one', 'plenty of scoring at both ends', 'both teams running']) : t <= k.lo ? pick(seed, ['a slow, stubborn one', 'defense doing the talking', 'every score earned']) : ''; };

/* the public facts the desk had going in: "avg A 83.1-70.1 H 72.2-78.8 · rec … · last5 …" */
export function facts(f, a, h) { const o = {}; for (const x of String(f || '').split(' · ')) { const m = x.match(/^(avg|rec|last5) \S+ ([\d.]+)-([\d.]+) \S+ ([\d.]+)-([\d.]+)$/); if (m) o[m[1]] = { a: [+m[2], +m[3]], h: [+m[4], +m[5]] }; } return o; }
const n1 = x => String(Math.round(x * 10) / 10);
function factLine(F, seed, w, W, L) { const l = w === 'a' ? 'h' : 'a', out = [], A = F.avg, R = F.rec, Z = F.last5;
  if (A && A[w][0] > A[w][1]) out.push(`${W} came in scoring ${n1(A[w][0])} a game and giving up ${n1(A[w][1])}`);
  if (A && A[l][1] > A[l][0]) out.push(`${L} had been giving up ${n1(A[l][1])} a game`);
  if (R && R[w][0] > R[w][1]) out.push(`${W} walked in at ${R[w][0]} and ${R[w][1]} on the season`);
  if (Z && Z[w][0] >= 3) out.push(`${W} had won ${Z[w][0]} of their last ${Z[w][0] + Z[w][1]}`);
  if (Z && Z[l][1] >= 3) out.push(`${L} had dropped ${Z[l][1]} of their last ${Z[l][0] + Z[l][1]}`);
  return out.length ? cap(pick(seed, out)) + '.' : ''; }

/* g: { sp, day, a: { nick, ab }, h: { nick, ab }, f } · c: { v, sc: [away, home], kid } · star: [{ n, team: 'a' | 'h', pts }], best first */
export function story(g, c, star = []) { const [a, h] = c.sc, m = Math.abs(a - h), w = a > h ? 'a' : 'h', T = x => (g[x].bare ? '' : 'the ') + g[x].nick, seed = [c.v, g.sp, g.a.ab, g.h.ab, g.day].join('|'), [op, cl] = voice(c.v, c.kid), out = [pick(seed + 'o', op)];
  const hi = Math.max(a, h), lo = Math.min(a, h), P = pace(g.sp, seed + 'p', a + h);
  if (!m) out.push(`I couldn’t split them: ${a} to ${h}, dead even.`);
  else out.push(`${flow(g.sp, seed + 'f', T(w), T(w === 'a' ? 'h' : 'a'), m)}, ${hi} to ${lo}${P ? `, ${P}` : ''}.`);
  const st = (star || []).filter(x => x && x.pts > 0), one = st[0], two = st.find(x => x.team !== (one || {}).team);
  if (one) out.push(two && hash(seed + 's') % 2 ? `${one.n} led my box score with ${one.pts}, and ${two.n} had ${two.pts} for the other side.` : pick(seed + 't', [`${one.n} led everybody in my box score with ${one.pts}.`, `I had ${one.n} going for ${one.pts}.`, `${one.n} was the one to watch: ${one.pts} in my box score.`]));
  const f = m ? factLine(facts(g.f), seed + 'x', w, T(w), T(w === 'a' ? 'h' : 'a')) : ''; if (f) out.push(f);
  const s = pick(seed + 'c', cl); if (s) out.push(s); return out.join(' '); }

/* how close the call came: { off, win: it had the winner, m: off on the margin } (null until there's a final) */
export function closeness(sc, fin) { if (!sc || !fin) return null; const s = x => Math.sign(x[1] - x[0]); return { off: Math.abs(sc[0] - fin[0]) + Math.abs(sc[1] - fin[1]), win: s(sc) === s(fin), m: Math.abs((sc[1] - sc[0]) - (fin[1] - fin[0])) }; }
export function verdict(sp, sc, fin) { const c = closeness(sc, fin); if (!c) return ''; const u = (S[sp] || S.nba).u, one = u.replace(/s$/, '');
  return !c.off ? 'Dead on.' : `${c.win ? 'Had the winner' : 'Missed the winner'}, ${c.off} ${c.off === 1 ? one : u} off across both teams.`; }

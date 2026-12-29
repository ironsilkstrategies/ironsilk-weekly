/* ══ machine v3.5.132 · THE FOUR SPOTS: WHO GETS A BEST 3 SEAT (desk-seat.js) ══
   Dec 27, 3:35 AM, Chris: "I want you to run it not as a test I want it live and yes turn off filler". 3:37 AM: "And while you at it
   adjust any characters ideology and confidence accordingly to the new system".
   Why: 1,000 Best 3 recipes replayed on Oct 30 to Dec 26 (confidence bars, price limits, lanes, Snipers, agreement, fill) all landed
   inside luck, a lane's past said nothing about its next month, and picks 8+ points above the market lost. Four spots held up in years
   of games this app never saw, graded at the real numbers:
     wind · the NFL under, outdoors, wind of 12 mph or more at kickoff            the Coach's          500-384 since 2006 (closing totals)
     road · the NFL road dog getting 0.5 to 6.5 in a division game                the Spotter's        436-339 since 2006 (closing spreads)
     rest · the rested NHL favorite against a team that played the day before     the Commissioner's   830-493, 2011 to 2022 (closing prices)
            (1 or 2 days off, or the whole league just had a break: longer layoffs went 64-64)
     open · the NBA or college total that the Simulator AND a second ratings      the Simulator's      967-699 at the opening number,
            forecast both have 15+ points of chance off the OPENING number                              2007 to 2022
     first · the same total when NO OPENING LINE is on file (v3.5.138, Dec 29, Chris: "modify it in some way that it's not taken off just because
            we don't have the opening lines"): both forecasts have 15+ points of chance off the FIRST number any of his books showed, 14+
            hours out. It isn't a fifth spot, it's the fourth one's stand-in, with its own record, switch and bench.
            What it goes by was tested four ways on the same old games: the number on the board now went 1,004-932 at the close (51.9%, under
            what -110 needs) and 53-66 this season at the desk's number, so that one is out. 74 numbers seen 14+ hours out this season had done
            38% of the open-to-close move; the old games aged by that much went 750-646 (53.7%, ahead of the price, inside luck). So its number is
            an ESTIMATE (est) and every line about it says so. Its rate is 54%, it ranks last, and the opener takes over when it's on file.
   WHEN MATTERS. The football and hockey spots are graded at closing numbers, so they hold whenever the card is run. The hoops spot is only
   worth it at the opening number: 58.0% there, 53.8% by the close, and this season the desk's own morning numbers had lost 93% of the
   move (53-39 at the opening number, 47-45 at the desk's). So it seats only 14+ hours before the tip with the number within a point of
   where it opened: the night-before run (from 9 PM Central, 3.5.127), never a late one.
   THE CARD. From SEAT_FROM a Best 3 seat goes only to one of these: -200 to +400, today, not started, one a game, each sport's best
   first, then the best of the rest. No spot, no pick: no filler, no near-miss, no Sniper seat, no lane ranking.
   THE CHARACTERS. Each spot belongs to the character whose school it is. It makes the call itself, tagged `seat`, official through this
   door at the spot's own number (how often that spot has won, never a price), and first in its three a day. The rest of the cast:
     · its own number stays (desk-own.js: no market in it), but it is held to what it has really hit. Nov 26 to Dec 26, calls at 62%+ on
       its own number: point spreads hit 38% (183 calls), moneylines in close games (-150 or longer, and every underdog) 42% (306), totals
       54% (370), so a spread and a close game keep 10% of their distance from a coin flip and a total 25% (seatHold). Clear favorites and
       puck lines were honest and don't move. Refit every day from the graded own numbers, so a kind of bet that earns it opens back up.
       Three a day each at 62%+ over those days: 523-246, +4.9u as the numbers were (said 72%, hit 68%); 470-172, +14.0u held and gated
       (said 71%, hit 73%). Each bet counted once: 237-147, -18.7u against 161-66, +1.1u. By the closing line neither beats the vig, so
       this is honest claims and fewer bad ones, not a proven edge
     · a blocked lane no longer caps a number (blocked lanes did no worse than proven ones going forward)
     · a call can't go official when the Simulator is 8+ points above the market on it, when the number has moved 1.5+ points of chance
       against it since the open (2,201-2,202, -7.6% a play this season, against 4,636-3,701, -1.3%), or on the other side of a live
       spot. The price never touches the number itself: these only decide what goes official.
   KEPT HONEST. Every spot the board shows is logged before its game and graded at the final, on the card or not (d4.seats). A spot 8 or
   more units down after 40 graded picks benches itself and comes back when it's above that again. College spreads off the opening number
   run beside it as a trial: logged, never on the card. ONE SWITCH BACK in the Engine Room puts the old Best 3 back from that day on. */
const SEAT_FROM='2026-12-27',SEAT_VER='3.5.132',SEAT_KEY='d4.seats',SEAT_OFF_KEY='d4.seatoff',SEAT_RES_K='d4.feedcache.seatres',SEAT_LO=-200,SEAT_HI=400;
const SEAT_BENCH_N=40,SEAT_BENCH_U=-8,SEAT_KEEP=900,SEAT_GAP=0.08,SEAT_MOVE=1.5,SEAT_WIND=12,SEAT_OFFP=15,SEAT_EARLY=14,SEAT_SEED_END='2027-08-01';
const SEATS={
  wind:{v:'Coach',ico:'💨',lab:'Windy under',rule:'NFL under, outdoors, wind 12+ mph at kickoff',rec:'500-384 since 2006',long:'Unders in this spot are 500-384 since 2006'},
  road:{v:'Dog',ico:'🐕',lab:'Division road dog',rule:'NFL road dog, +0.5 to +6.5, division game',rec:'436-339 since 2006',long:'Dogs in this spot are 436-339 against the spread since 2006'},
  rest:{v:'Power',ico:'🏒',lab:'Rested favorite',rule:'NHL favorite (-200 or lighter) with a day or two off, against a team that played the day before',rec:'830-493, 2011 to 2022',long:'Favorites in this spot went 830-493 from 2011 to 2022'},
  open:{v:'Sim',ico:'🏀',lab:'Off the opening total',rule:'NBA or college total that two separate forecasts both have well off the opening number, taken the night before',rec:'967-699, 2007 to 2022',long:'Totals in this spot went 967-699 at the opening number, 2007 to 2022',note:'It was taken the night before, so the number may have moved by now'},
  first:{v:'Sim',ico:'🏀',lab:'Off the first number',kin:'open',est:1,rule:'the same total when no opening line is on file: it goes by the first number any of your books showed, 14+ hours out',rec:'about 54%, an estimate on 2007 to 2022 games',long:'An estimate on 2007 to 2022 games puts totals in this spot at 750-646',note:'It was taken the night before, so the number may have moved by now'}};
/* SEAT_ORD: the four spots · SEAT_ALL: with the fourth one's stand-in, for the panel */
const SEAT_ORD=['wind','road','rest','open'],SEAT_ALL=[...SEAT_ORD,'first'];
/* a game played under a roof (or one that can close) has no wind in it, whatever the forecast outside says */
const SEAT_ROOF=new Set(['ARI','ATL','DAL','DET','HOU','IND','LAC','LAR','LV','MIN','NO']);
const seatMk=m=>m==='moneyline'?'ml':m==='runline'||m==='puckline'?'spread':m;
const seatPhi=z=>{const t=1/(1+0.2316419*Math.abs(z)),d=0.3989422804*Math.exp(-z*z/2),p=d*t*(0.31938153+t*(-0.356563782+t*(1.781477937+t*(-1.821255978+t*1.330274429))));return z>0?1-p:p;};
const seatImp=p=>+p>0?100/(+p+100):-p/(-p+100);
const seatFair=(a,b)=>{const x=seatImp(a),y=seatImp(b);return x/(x+y);};
const seatNum=x=>x!=null&&x!==''&&isFinite(+x)?+x:null;
const seatPr=x=>{const p=x&&seatNum(x.price);return p!=null&&Math.abs(p)>=100?p:null;};
const seatSg=n=>(n>0?'+':'')+n;

/* ---------- PURE: the second forecast (NBA and college points for and against, updated game by game) ----------
   A team's points for (o) and against (d) next to the league's, moved by each final: the miss, capped, times k, split between the two
   teams; half again and more while either team has under six games. The starting ratings are last season's, pulled back to the pack. */
const SEAT_RT={nba:{k:0.055,hfa:2.7,sd:12.5,tsd:18,msd:12.5,ssd:12.0,from:'2026-10-20',lg:228.01},ncaab:{k:0.10,hfa:3.6,sd:11,tsd:17,msd:11,ssd:10.8,from:'2026-11-01',lg:148.5}};
const SEAT_SEED={nba:'ATL:18:-9,BKN:-76:-12,BOS:-13:65,CHA:3:36,CHI:10:-56,CLE:17:10,DAL:2:-46,DEN:45:-8,DET:-3:54,GS:-8:-7,HOU:-16:47,IND:-2:-43,LAC:-4:17,LAL:-4:20,MEM:-4:-63,MIA:47:-34,MIL:-34:-24,MIN:4:16,NO:10:-36,NY:13:78,OKC:32:53,ORL:-13:23,PHI:-6:1,PHX:-17:24,POR:-12:20,SA:35:54,SAC:-21:-44,TOR:-6:29,UTAH:15:-81,WSH:-14:-81',
  ncaab:'AAMU:-19:-1,ABU:-31:-66,ACU:-7:27,ADSU:4:-5,AF:-64:-19,AFST:-10:-15,AKR:86:33,AL:-9:-34,ALA:139:2,ALCN:-56:-13,ALST:-21:-10,AMCC:2:53,AMER:-1:26,APP:-20:61,APPR:-6:-17,APSU:37:20,ARBA:-28:-21,ARIZ:109:76,ARK:130:2,ARMY:-14:-13,ARST:72:0,ASU:32:17,AUB:81:22,AUM:-19:-3,AVER:-31:-30,B&SA:-15:-11,B&SO:-5:-12,BALL:-28:54,BAP:-15:-15,BAY:65:24,BBU:-15:-4,BC:-23:42,BCKB:-18:-26,BCU:5:-3,BCWV:-16:-38,BEL:85:14,BELL:38:-28,BERE:-6:-4,BFC:15:-12,BGSU:28:39,BING:-24:-3,BLU:-9:-31,BMCU:-15:-20,BOBJ:-39:-51,BOIS:42:34,BOYC:-14:-22,BRAD:50:20,BRES:-50:-33,BRWN:-10:41,BRY:-30:9,BRYN:-52:-54,BTHS:-65:-123,BTLR:42:3,BU:13:15,BUCK:-29:-3,BUF:28:6,BVU:-7:-13,BYU:87:20,CAL:45:20,CAM:41:2,CAMR:-4:-9,CAN:-64:16,CAPH:-11:0,CAPU:-6:5,CARK:44:17,CBS:-88:-118,CBU:6:69,CBVU:-8:-22,CC:-15:-15,CCNY:-23:-30,CCSC:-12:-37,CCSU:-7:22,CCU:-6:24,CHAP:-8:-3,CHCC:-48:-131,CHEY:-31:-55,CHSO:59:-16,CHST:-36:5,CIN:15:80,CIT:-13:-4,CIU:-31:-40,CLE:38:-39,CLEM:17:80,CLRY:-64:-37,CLT:4:21,CMBL:-7:5,CMU:12:14,CNSU:-20:-32,COCU:-24:-32,COFC:20:29,COGA:-34:-37,COLC:-14:-7,COLG:25:0,COLO:53:2,COLU:23:33,CONN:40:101,COPP:-46:-20,COR:108:-29,CORB:-3:-10,CP:73:-46,CPC:-32:-61,CRC:-11:-8,CREI:28:20,CSJ:-29:-40,CSU:20:44,CSUB:-2:-38,CSUF:45:-18,CSUN:60:-18,CTDM:-22:-19,CTLA:-7:-10,CTON:-15:-11,CU:-61:-55,DALL:-30:-39,DART:24:4,DAV:3:58,DAY:17:74,DCC:-66:-58,DEL:-6:10,DEN:57:-18,DEP:-18:54,DETM:21:13,DFC:-52:-51,DLRD:-6:-18,DOAN:-2:0,DREX:-31:58,DRKE:22:24,DSLU:-4:-14,DSSU:-8:-5,DSU:-80:24,DUKE:80:107,DUQ:32:23,EARL:-21:-21,EAWE:-57:-96,ECCL:-68:-80,ECMA:-4:-14,ECU:8:-6,EIU:-22:41,EKU:34:-32,ELMR:-10:-15,ELON:20:1,EMRS:-26:-22,EMU:-14:32,EOU:-9:-21,ERAZ:-13:-27,ERKA:-36:-46,ERSK:-26:-28,ESC:-20:-38,ETAM:-20:12,ETSU:24:46,EVAN:-16:3,EWU:41:5,FAIR:0:18,FAMU:-27:7,FAU:37:20,FC:-6:-10,FDU:-33:27,FGCU:3:23,FISH:-4:-26,FISK:-39:-58,FIU:47:1,FLA:112:69,FMU:-14:8,FOR:-15:62,FP:0:-8,FPU:-15:-8,FRES:6:19,FRKL:-20:-10,FRSU:-4:-3,FRU:0:-4,FSTU:2:-6,FSU:63:18,FUR:25:43,FVSU:-11:-18,GASO:54:-19,GAST:-8:1,GB:6:25,GCU:29:55,GFU:-12:-9,GMU:-3:69,GONZ:68:86,GRAM:-43:32,GT:18:-4,GTWN:15:40,GW:57:24,GWEB:-21:-27,HALL:-14:83,HAMP:-12:25,HARV:-12:72,HAW:30:32,HAWH:-18:-20,HC:-29:12,HCU:-36:33,HOF:16:70,HOU:41:128,HOW:39:26,HPU:95:38,HSKL:-26:-20,HSU:-4:-7,HTU:-25:-14,HWPU:-2:-52,IDHO:28:40,IDST:11:6,ILL:89:72,ILST:21:60,IMCU:-11:-11,INST:24:19,IONA:0:4,IOWA:33:77,ISU:72:95,IU:40:42,IUC:-13:-26,IUIN:52:-58,JAX:-17:30,JCSU:0:-9,JKST:-18:-45,JMU:20:18,JOES:19:49,JSP:0:-14,JUDU:-11:-11,JUS:-42:-24,JVCU:-15:-21,JWU:-28:-51,JXST:4:55,KC:-31:-28,KCC:-26:-25,KCU:-40:-56,KEAN:-6:0,KENN:65:12,KENT:62:5,KSU:48:-16,KU:36:73,KWC:0:-5,KYSU:-15:-16,L-MD:14:-17,LAF:-24:0,LAM:-21:44,LANE:4:-17,LAS:-14:21,LAW:-13:-4,LBC:-29:-7,LBSU:10:-1,LC:5:-18,LCHR:-26:-12,LEH:-2:7,LEM:6:-6,LESL:-8:-11,LETU:-8:-26,LGC:-33:-43,LIB:38:37,LIN:28:20,LIP:24:17,LIU:4:27,LIV:-4:-5,LMU:-4:30,LNCA:-24:-100,LNMO:-10:7,LNO:-6:-19,LONG:35:16,LOR:-1:-9,LOU:77:49,LR:-1:20,LSIU:-67:-25,LSU:52:7,LT:-8:74,LUC:-21:25,LWU:0:-7,LYON:-15:-10,M-OH:91:12,MAMC:-10:-6,MAN:1:-32,MARQ:28:32,MASS:46:-2,MATC:-64:-76,MBAL:-40:-41,MBOS:-27:-20,MCM:-19:-30,MCN:43:68,MD:0:33,ME:-60:42,MEC:-9:-11,MEM:30:7,MER:57:11,MERC:-12:34,MHAM:-18:-22,MIA:58:44,MICH:117:82,MIDW:-21:-63,MILG:-6:-37,MILW:12:3,MINN:-20:69,MISE:-22:-18,MISS:34:39,MIT:-13:-3,MITC:-8:-17,MIZ:49:36,MLSP:4:-15,MMID:-7:-15,MMU:-34:-16,MNCR:-6:-8,MNFD:-17:-4,MNIL:-11:-1,MNLO:-4:-24,MNTT:0:-20,MOBU:-8:-9,MONM:12:32,MONT:26:19,MORE:16:20,MORG:15:-35,MOST:20:29,MRCY:-8:-13,MRMK:-22:59,MRRS:-26:-26,MRSH:53:-13,MRST:-30:59,MSK:-10:-11,MSM:-29:32,MSMC:-26:-26,MSST:40:-7,MSU:63:76,MTAL:-11:-11,MTST:27:42,MTSU:35:27,MUR:65:-17,MUW:-30:-20,MVSU:-77:-41,MYSU:-12:-15,NAU:-11:13,NAVY:7:59,NBRY:-19:-3,NCAT:11:-13,NCCC:-11:-11,NCCU:-10:-11,NCF:-15:-34,NCSU:70:12,NCU:-6:-23,NCW:-8:-20,ND:26:6,NDMD:-23:-61,NDSU:44:51,NE:22:-28,NEB:38:83,NEU:-2:-5,NEV:25:44,NHVN:-46:48,NIA:-55:21,NICH:5:13,NIU:-31:3,NJIT:-33:13,NKU:53:1,NMSU:22:38,NNMC:-30:-20,NOLA:27:-4,NORF:17:-8,NU:14:51,NWIC:-59:-79,NWOK:-8:-15,NWST:-29:40,NWWA:-20:-18,NYCA:-14:-23,OAK:54:-11,OAKW:-14:-60,ODU:24:-5,OHIO:38:-5,OKST:81:-34,OLDW:-19:-15,OLLU:-20:-20,OMA:17:22,ORE:4:39,ORST:3:26,ORU:4:7,OSU:57:54,OU:75:25,PAC:-2:52,PANE:-15:-15,PCC:-8:-15,PDMT:0:-27,PENN:27:21,PEPP:10:-26,PFEI:-29:-39,PFW:14:11,PITT:-1:46,PLAT:-8:-18,PONT:-12:-23,PORT:4:-5,PQC:-17:-23,PRES:-1:40,PRIN:-23:42,PROV:81:-25,PRST:15:52,PSAB:-18:-28,PSAL:-8:-2,PSBH:-6:-8,PSBW:-30:-9,PSC:-15:-9,PSSC:-11:-11,PSSH:-55:-73,PSU:17:-6,PSUS:-7:-29,PSUY:-17:-4,PUC:-13:-15,PUG:-14:-12,PUR:78:70,PV:-2:-1,QUC:70:-34,QUIN:15:8,RAD:48:-2,RDLL:-20:-21,RDPH:-13:-14,REGU:-5:-12,RGIS:-24:-1,RGV:33:36,RHDS:-23:-46,RHDT:-29:-16,RICE:6:15,RICH:19:20,RID:-50:-14,RIP:-10:-4,RIT:-16:2,RIVI:-15:-26,RMU:18:49,RUTG:14:15,RWC:-4:-14,SAC:26:-17,SAM:50:15,SBU:32:19,SC:11:28,SCHR:-28:-32,SCIA:-9:-8,SCST:-35:-4,SCU:88:26,SDAK:31:-10,SDST:18:33,SDSU:38:55,SEA:-8:74,SEAP:-4:-1,SELA:-34:37,SEMO:14:47,SF:21:23,SFA:24:57,SFIL:-27:-18,SFST:-27:-31,SHEN:-15:-3,SHSU:63:13,SHU:16:-22,SIE:-5:47,SIU:7:59,SIUE:-15:70,SJBK:-10:-15,SJLI:-35:-34,SJSU:9:-14,SJU:67:73,SKC:-15:-12,SLU:90:37,SMC:31:101,SMMD:-24:-21,SMU:71:18,SMWC:-15:-13,SNYF:2:-4,SNYO:-26:-21,SOU:20:-13,SOVA:-37:-32,SPRH:-15:-22,SPU:-24:36,STAM:-18:-28,STAN:36:34,STBK:-3:21,STET:2:-12,STMN:55:45,STN:-5:-10,STO:-40:39,STX:-12:-13,SUNO:-17:-39,SUU:29:-16,SWA:-42:-54,SWCU:-24:-48,SWES:-16:-46,SYR:30:14,TA&M:75:18,TAMK:-2:-2,TAR:6:20,TCJ:-34:-68,TCU:33:52,TEM:11:35,TENN:45:91,TEX:67:39,THMC:-11:-26,TLSA:79:22,TNST:65:11,TNTC:6:17,TOCC:-33:-81,TOL:57:22,TOUG:-11:-13,TOW:-10:73,TROY:18:42,TTU:60:59,TULN:4:9,TUSC:-15:-8,TWU:-13:-33,TXCL:-2:-7,TXLU:-43:-38,TXSO:-5:-12,TXST:5:29,UAB:43:20,UALB:-6:18,UAPB:3:-36,UCCS:16:-24,UCD:18:22,UCF:63:3,UCI:20:55,UCLA:44:62,UCME:-12:-9,UCR:8:0,UCSB:19:30,UCSD:2:57,UFTL:-12:-37,UGA:94:1,UIC:34:45,UIW:12:13,UK:68:45,UL:-44:32,ULM:2:-50,ULV:-13:-33,UMA:-10:-26,UMBC:30:38,UMES:-56:19,UML:17:-10,UMO:12:-46,UNA:-28:5,UNC:65:42,UNCA:3:35,UNCG:34:-11,UNCO:58:13,UNCW:21:53,UND:23:14,UNF:35:-62,UNH:-23:-8,UNI:-2:103,UNKY:-24:-12,UNLV:48:8,UNM:69:40,UNT:-8:64,UNTD:-21:-12,UNTN:2:-9,UPST:-3:18,URI:-12:53,USA:10:41,USC:44:2,USD:10:-14,USF:91:33,USI:-18:18,USM:22:14,USU:72:46,USW:-23:-19,UTA:-14:62,UTAH:13:12,UTC:32:5,UTD:-3:-3,UTEP:-8:33,UTM:-27:80,UTPB:-14:-14,UTSA:-10:-24,UTSO:-8:-8,UTU:32:5,UVA:53:71,UVM:-8:46,UVU:49:42,UWST:-3:-6,VAL:12:37,VAN:92:41,VC:-4:-12,VCU:57:49,VILL:36:45,VMI:-18:-20,VRHS:-26:-18,VT:44:26,VTSL:-22:-26,VTSR:-8:-11,VUL:-74:-212,W&M:62:-10,WAG:-13:27,WAKE:49:14,WASH:36:34,WAU:1:-28,WCBC:-39:-46,WCMD:-34:-42,WCMO:-21:-13,WCOL:-2:-17,WCU:37:12,WEB:42:1,WEBS:-24:-18,WGA:1:-4,WHTR:-16:-29,WICH:40:54,WILC:-33:-6,WIN:67:17,WIS:93:29,WIU:-43:-9,WKU:51:12,WLDF:-7:-9,WLMT:3:-26,WLSN:-4:-15,WMU:15:-2,WNMU:-2:-36,WNWL:-8:-15,WOF:38:3,WORC:-20:-15,WORU:-5:-8,WPEA:-26:-18,WRNR:-3:-10,WRST:45:23,WSU:33:-3,WVU:-6:84,WVUT:-13:-13,WYO:19:28,XAV:60:-23,YALE:50:52,YSU:20:30,YUNE:-19:-23,YUNY:-8:-11'};
/* games: [[day, away, home, away points, home points, neutral]] in day order → the ratings after them */
function seatRatings(sp,games){const C=SEAT_RT[sp];if(!C)return null;const O={},D={},N={};let lg=C.lg;
  String(SEAT_SEED[sp]||'').split(',').forEach(s=>{const[t,o,d]=s.split(':');if(t){O[t]=+o/10;D[t]=+d/10;}});
  const G=(games||[]).slice().sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0);const cap=2.2*C.sd;
  for(let i=0;i<G.length;){let j=i;while(j<G.length&&G[j][0]===G[i][0])j++;
    /* a day's games are all forecast before any of them counts */
    const E=G.slice(i,j).map(g=>seatExp({O,D,N,lg},C,g[1],g[2],g[5]));
    for(let k=i;k<j;k++){const g=G[k],e=E[k-i],a=g[1],h=g[2],kk=C.k*(Math.min(N[a]||0,N[h]||0)<6?1.8:1);
      const da=Math.max(-cap,Math.min(cap,g[3]-e.a)),dh=Math.max(-cap,Math.min(cap,g[4]-e.h));
      O[a]=(O[a]||0)+kk*da/2;D[h]=(D[h]||0)-kk*da/2;O[h]=(O[h]||0)+kk*dh/2;D[a]=(D[a]||0)-kk*dh/2;lg+=0.002*(g[3]+g[4]-lg);N[a]=(N[a]||0)+1;N[h]=(N[h]||0)+1;}
    i=j;}
  return{sp,O,D,N,lg,n:G.length};}
function seatExp(R,C,a,h,neutral){const H=neutral?0:C.hfa;return{a:R.lg/2+(R.O[a]||0)-(R.D[h]||0)-H/2,h:R.lg/2+(R.O[h]||0)-(R.D[a]||0)+H/2,n:Math.min(R.N[a]||0,R.N[h]||0)};}
function seatForecast(R,a,h,neutral){const C=R&&SEAT_RT[R.sp];if(!C)return null;const e=seatExp(R,C,a,h,neutral);return{a:e.a,h:e.h,tot:e.a+e.h,mg:e.h-e.a,n:e.n};}

/* ---------- PURE: how far a number has moved toward (+) or against (-) a side since it opened, in points of chance ---------- */
const SEAT_SD={nba:{spread:12.5,total:18},ncaab:{spread:11,total:17},nfl:{spread:13,total:13.5},ncaaf:{spread:16,total:17},nhl:{total:2.35}};
/* c: {m, side, line} · op: the opening numbers {spH, mlA, mlH, tot} · q: the market's no-vig chance now (a moneyline) */
function seatMoved(sp,c,op,q){if(!op)return null;const m=seatMk(c.m);
  if(m==='ml'){const a=seatNum(op.mlA),h=seatNum(op.mlH);if(a==null||h==null||Math.abs(a)<100||Math.abs(h)<100||q==null)return null;return(q-(c.side==='home'?seatFair(h,a):seatFair(a,h)))*100;}
  const sd=(SEAT_SD[sp]||{})[m],l=seatNum(c.line);if(!sd||l==null)return null;let d;
  if(m==='spread'){const s=seatNum(op.spH);if(s==null)return null;d=(c.side==='home'?s:-s)-l;}else{const t=seatNum(op.tot);if(t==null)return null;d=c.side==='over'?l-t:t-l;}
  return Math.abs(d)>15?null:(seatPhi(d/sd)-0.5)*100;}

/* ---------- PURE: the spots on one game ----------
   o: {sp, a, h, neutral, L:{mlA,mlH,spA,spH,ov,un} the board's {line, price}, op / ln: the opening and latest numbers off the feed,
       wind (mph, null when under a roof or no forecast yet), div, yest:{a,h} played the day before, off:{a,h} days since the last game
       on file, brk: the whole league was off the two days before yesterday, hrs: hours to the start, sim:{over(L), mg}, fc:{tot, mg, n}}
   (hoops) fst:{line, h} the first number any of his books showed and how many hours before the start, only when no opening total is on file
   → {seats, near, trial, noop}: {r, m, sd, line, price, p, ev, x} · p: how often the spot has won · ev: what it has paid a unit over the years, pulled
   toward zero, which only orders the seats · x: the facts the card says out loud */
function seatSpots(o){const seats=[],near=[],trial=[],L=o.L||{};
  const put=(r,m,sd,B,p,ev,x)=>{const price=seatPr(B);if(price==null)return;const e={r,m,sd,line:m==='ml'?null:seatNum(B.line),price,p,ev,x};
    if(price<SEAT_LO||price>SEAT_HI)near.push({...e,miss:`priced ${seatSg(price)}: the card lays ${SEAT_LO} at most`});else seats.push(e);};
  const miss=(r,m,sd,B,why,x)=>{const price=seatPr(B);if(price!=null)near.push({r,m,sd,line:m==='ml'?null:seatNum(B.line),price,p:null,ev:0,x:x||{},miss:why});};
  const off=(a,b,by)=>a!=null&&b!=null&&Math.abs(a-b)>by;   /* the board's number next to the feed's: this far apart, one of them is wrong */
  if(o.sp==='nfl'){
    const w=seatNum(o.wind),un=L.un&&seatNum(L.un.line);
    if(w!=null&&un!=null){const x={w:Math.round(w)};
      if(w>=SEAT_WIND){if(off(un,seatNum((o.ln||{}).tot),4))miss('wind','total','under',L.un,`your book has ${un}, the feed has ${o.ln.tot}: one of them is wrong`,x);else put('wind','total','under',L.un,0.56,5.5,x);}
      else if(w>=SEAT_WIND-3)miss('wind','total','under',L.un,`wind ${Math.round(w)} mph at kickoff: the spot starts at ${SEAT_WIND}`,x);}
    const l=L.spA&&seatNum(L.spA.line);
    if(o.div&&!o.neutral&&l!=null){const x={},s=seatNum((o.ln||{}).spH),op=seatNum((o.op||{}).spH);
      if(l>=0.5&&l<=6.5){if(op!=null&&op>0)miss('road','spread','away',L.spA,`opened as the favorite (${seatSg(-op)}) and the number flipped: that's news, not this spot`,x);   /* 15-14 in that corner */
        else if(off(l,s==null?null:-s,3))miss('road','spread','away',L.spA,`your book has ${seatSg(l)}, the feed has ${seatSg(-s)}: one of them is wrong`,x);else put('road','spread','away',L.spA,0.55,4.5,x);}
      else if(l>6.5&&l<=8.5)miss('road','spread','away',L.spA,`getting ${seatSg(l)}: the spot stops at +6.5`,x);}}
  if(o.sp==='nhl'){const a=seatPr(L.mlA),h=seatPr(L.mlH);const Y=o.yest||{},K=o.off||{};
    const f=a!=null&&h!=null&&a!==h?(a<h?'a':'h'):null,p=f==='a'?a:h;
    if(f&&p<0){const u=f==='a'?'h':'a';
      if(Y[u]&&!Y[f]){const x={tm:f==='a'?o.a:o.h,opp:f==='a'?o.h:o.a},B=f==='a'?L.mlA:L.mlH,sd=f==='a'?'away':'home';
        const fa=seatNum((o.ln||{}).mlA),fh=seatNum((o.ln||{}).mlH);
        if(K[f]==null)miss('rest','ml',sd,B,`no last game on file for ${x.tm}, so its rest isn't confirmed`,x);
        else if(K[f]>3&&!o.brk)miss('rest','ml',sd,B,`${x.tm} hasn't played in ${K[f]} days: layoffs that long go stale`,x);
        else if(fa!=null&&fh!=null&&Math.abs(seatFair(a,h)-seatFair(fa,fh))>0.08)miss('rest','ml',sd,B,'your book and the feed are far apart on this price: one of them is wrong',x);
        else{const mv=seatMoved('nhl',{m:'ml',side:sd},o.op,f==='a'?seatFair(a,h):seatFair(h,a));
          /* slight (to -120), small (to -150) and clear favorites have won 57, 61 and 66 in 100 in this spot */
          const T=p>=-120?[0.56,3.5]:p>=-150?[0.60,4]:[0.65,3];
          if(mv!=null&&mv>=5)miss('rest','ml',sd,B,`${seatSg(p)} now, ${seatSg(sd==='away'?o.op.mlA:o.op.mlH)} at the open: that value is gone`,x);
          else put('rest','ml',sd,B,T[0],T[1],{...x,k:p>=-120?'slight':p>=-150?'small':'clear'});}}}}
  let noop=null;
  if(o.sp==='nba'||o.sp==='ncaab'){const C=SEAT_RT[o.sp],op=seatNum((o.op||{}).tot),F=o.fc,S=o.sim;
    /* no opening total: the first number out stands in for it (r 'first'), and the audit gets a word on the game either way (noop) */
    const T0=op!=null?op:o.fst?seatNum(o.fst.line):null,r=op!=null?'open':'first',st=op!=null;
    if(!st&&L.ov&&L.un&&seatNum(L.ov.line)!=null)noop=T0==null?'none':!(F&&F.n>=3)?'thin':!(S&&typeof S.over==='function')?'none':'far';
    if(T0!=null&&F&&F.n>=3&&S&&typeof S.over==='function'&&L.ov&&L.un&&seatNum(L.ov.line)!=null){
      const gS=(S.over(T0)-0.5)*100,gF=(seatPhi((F.tot-T0)/C.tsd)-0.5)*100,g=gS*gF>0?Math.min(Math.abs(gS),Math.abs(gF)):0,sd=gS>0?'over':'under',B=sd==='over'?L.ov:L.un;
      const cur=seatNum(L.ov.line),mv=(cur-T0)*(sd==='over'?1:-1),x={o:T0,g:Math.round(g),mv:+mv.toFixed(1)};
      if(g>=SEAT_OFFP){
        if(off(cur,seatNum((o.ln||{}).tot),4))miss(r,'total',sd,B,`your book has ${cur}, the feed has ${o.ln.tot}: one of them is wrong`,x);
        else if(mv>1)miss(r,'total',sd,B,st?`opened ${T0}, now ${cur}: this one only counts at the opening number`:`first number out ${T0}, now ${cur}: this one only counts at that first number`,x);
        else if(!(o.hrs>=SEAT_EARLY))miss(r,'total',sd,B,st?`too late for this one: it only counts ${SEAT_EARLY}+ hours out, run the night before`:`no opening line, so it goes by the first number out (${T0}): too late for this one, it only counts ${SEAT_EARLY}+ hours out, run the night before`,x);
        else if(st)put('open','total',sd,B,0.57,6,x);else put('first','total',sd,B,0.54,1.5,x);}
      else if(g>=SEAT_OFFP-3)miss(r,'total',sd,B,st?`both forecasts are ${Math.round(g)} points off the opening ${T0}: the spot starts at ${SEAT_OFFP}`:`no opening line, and both forecasts are ${Math.round(g)} points off the first number out (${T0}): the spot starts at ${SEAT_OFFP}`,x);
      if(!st)noop=seats.some(q=>q.r==='first')?'seat':near.some(q=>q.r==='first')?'near':'far';}
    /* the trial: a college spread both forecasts have 15+ off the opening number (tracked, never on the card) */
    const s0=seatNum((o.op||{}).spH);
    if(o.sp==='ncaab'&&s0!=null&&F&&F.n>=3&&S&&S.mg!=null&&L.spH&&L.spA){const a=(seatPhi((S.mg+s0)/C.ssd)-0.5)*100,b=(seatPhi((F.mg+s0)/C.msd)-0.5)*100;
      if(a*b>0&&Math.min(Math.abs(a),Math.abs(b))>=SEAT_OFFP){const sd=a>0?'home':'away',B=sd==='home'?L.spH:L.spA,price=seatPr(B);
        if(price!=null&&seatNum(B.line)!=null)trial.push({r:'trial',m:'spread',sd,line:seatNum(B.line),price,p:null,ev:0,x:{o:sd==='home'?s0:-s0}});}}}
  return noop?{seats,near,trial,noop}:{seats,near,trial};}

/* ---------- PURE: the card ---------- best return first, a tie to the side more of the cast is on, then the better price */
const seatRank=(a,b)=>(b.ev-a.ev)||((b.on||0)-(a.on||0))||(+b.price-+a.price)||String(a.sp+a.game).localeCompare(String(b.sp+b.game));
function seatPick(pool,n){n=n||3;const S=(pool||[]).slice().sort(seatRank),u=new Set(),per=new Set(),out=[];
  for(const one of[true,false])for(const x of S){if(out.length>=n)break;const k=x.sp+'|'+x.game;if(u.has(k)||(one&&per.has(x.sp)))continue;u.add(k);per.add(x.sp);out.push(x);}
  return out.sort(seatRank);}

/* ---------- PURE: an own number held to its record ---------- how much of its distance from 50% a kind of bet keeps: 1 = all of it.
   A close game is a moneyline at -149 or longer, and every underdog's.
   Prior from the Nov 26 to Dec 26 replay (15,653 calls); each day's graded own numbers (d4.own) move it, one graded call at a time. */
const SEAT_HOLD0={spread:0.10,close:0.10,total:0.25},SEAT_HOLD_TAU=0.07;
const seatCls=(sp,m,price)=>{m=seatMk(m);return m==='total'?'total':m==='spread'&&sp!=='nhl'&&sp!=='mlb'?'spread':m==='ml'&&price!=null&&price!==''&&+price>-150?'close':null;};
function seatFitHold(rows){const out={};Object.keys(SEAT_HOLD0).forEach(c=>{const k0=SEAT_HOLD0[c],R=(rows||[]).filter(r=>r&&r.o>0&&r.o<1&&(r.y===0||r.y===1)&&seatCls(r.sp,String(r.id||'').split('|').pop(),r.pr)===c).map(r=>[Math.log(r.o/(1-r.o)),r.y]);let k=k0;
    for(let i=0;i<25;i++){let g=(k-k0)/(SEAT_HOLD_TAU*SEAT_HOLD_TAU),h=1/(SEAT_HOLD_TAU*SEAT_HOLD_TAU);R.forEach(([z,y])=>{const p=1/(1+Math.exp(-k*z));g+=(p-y)*z;h+=p*(1-p)*z*z;});const s=g/h;k-=s;if(Math.abs(s)<1e-7)break;}
    out[c]={k:+Math.max(0,Math.min(1,k)).toFixed(3),n:R.length};});return out;}
const seatHeld=(o,k)=>1/(1+Math.exp(-k*Math.log(o/(1-o))));

/* ---------- PURE: the record of the spots ---------- rows: {k, d, sp, g, id, r, m, s, l, pr, p, o, c, st, f, h, u, i}
   c: it's on the locked card, as it was locked · f: its game started, the row is closed to changes · i: tracked while its spot was benched or off */
const seatU=(pr,hit)=>hit?(+pr>0?+pr/100:100/-pr):-1;
function seatStep(S0,d,by,o){const S={v:1,ver:SEAT_VER,d,at:o.now||0,rows:(S0&&S0.rows||[]).map(r=>({...r}))};
  if(!o.locked)S.rows.forEach(r=>{if(r.d===d&&!r.f&&r.h==null)delete r.c;});   /* a day reopened before its games: the old card's marks go with it */
  const ix=new Map(S.rows.map(r=>[r.k,r])),row=(sp,x,more)=>({k:[d,sp,x.game,x.r].join('|'),d,sp,g:x.game,id:x.gid!=null?String(x.gid):null,r:x.r,m:x.m,s:x.sd,l:x.line,pr:x.price,p:x.p,pk:x.pick,st:x.start||'',...(x.x&&x.x.o!=null?{o:x.x.o}:{}),...more});
  /* the locked card is the truth: each of its picks is on the record at the number and price it locked at, whatever the board says later */
  if(o.locked)(o.card||[]).forEach(x=>{const r=row(x.sp,x,{c:1}),was=ix.get(r.k);if(was){if(was.h==null)Object.assign(was,r);}else{S.rows.push(r);ix.set(r.k,r);}});
  Object.entries(by||{}).forEach(([sp,B])=>{if(!B||!Array.isArray(B.seats))return;const live=new Set();
    [...B.seats,...(B.trial||[])].forEach(x=>{const k=[d,sp,x.game,x.r].join('|');live.add(k);const was=ix.get(k);if(was&&(was.f||was.h!=null||was.c))return;
      if(o.started&&o.started(x)){if(was)was.f=1;return;}
      const r=row(sp,x,o.live&&x.r!=='trial'&&!o.live(x.r)?{i:1}:{});
      if(was)Object.assign(was,{c:undefined,i:undefined},r);else{S.rows.push(r);ix.set(k,r);}});
    /* a spot that left the board before its game (the wind died, the line moved out of it) was never a pick */
    S.rows=S.rows.filter(r=>!(r.d===d&&r.sp===sp&&!r.f&&!r.c&&r.h==null&&!live.has(r.k)&&!(o.started&&o.started({sp,game:r.g,start:r.st}))));});
  S.rows.forEach(r=>{if(r.h!=null)return;if(!r.f&&(r.d<d||(o.started&&o.started({sp:r.sp,game:r.g,start:r.st}))))r.f=1;if(!r.f||!o.grade)return;
    const g=o.grade(r);if(!g||g.live)return;if(g.push){r.h='p';r.u=0;}else if(g.hit===true||g.hit===false){r.h=g.hit?1:0;r.u=+seatU(r.pr,g.hit).toFixed(3);}});
  S.rows=S.rows.filter(r=>r.h!=null||!o.old||r.d>=o.old);
  S.rows.sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:0);if(S.rows.length>SEAT_KEEP)S.rows=S.rows.slice(-SEAT_KEEP);return S;}
function seatRec(rows,f){const a={w:0,l:0,p:0,u:0,open:0,n:0};(rows||[]).forEach(r=>{if(f&&!f(r))return;if(r.h==null){a.open++;return;}if(r.h==='p'){a.p++;return;}a.n++;if(r.h)a.w++;else a.l++;a.u+=+r.u||0;});a.u=+a.u.toFixed(2);return a;}
/* a spot sits when its own graded picks before day d are 40 or more and 8+ units down */
function seatBenched(rows,r,d){const a=seatRec(rows,x=>x.r===r&&x.d<d);return a.n>=SEAT_BENCH_N&&a.u<=SEAT_BENCH_U;}

/* ══════════ ON THE PHONE ══════════ */
function seatFrom(){try{return(typeof window!=='undefined'&&window.__SEAT_FROM__)||SEAT_FROM;}catch(e){return SEAT_FROM;}}
/* the switches: {all: day, wind: day, …} = off from that day on (every earlier day keeps the rules it was played under) */
function seatOffs(){try{return(typeof roGet==='function'?roGet(SEAT_OFF_KEY,null,5e3):get(SEAT_OFF_KEY,null))||{};}catch(e){return{};}}
function seatOn(d){try{d=String(d||today()).slice(0,10);if(!d||d<seatFrom())return false;if(typeof window!=='undefined'&&window.__SEAT_OFF__)return false;const o=seatOffs().all;return!(o&&d>=o);}catch(e){return false;}}
function seatStore(){try{return(typeof roGet==='function'?roGet(SEAT_KEY,null,30e3):get(SEAT_KEY,null))||null;}catch(e){return null;}}
let SEAT_BN=null;
/* is this spot playing today: not switched off, not benched by its own record */
function seatLive(r,d){d=String(d||today()).slice(0,10);if(r==='trial'||!SEATS[r])return false;const o=seatOffs()[r];if(o&&d>=o)return false;if(SEATS[r].kin&&!seatLive(SEATS[r].kin,d))return false;   /* the stand-in sits when the spot it stands in for does */
  const S=seatStore(),k=d+'|'+(S?(S.rows||[]).length+'|'+S.at:'');if(!SEAT_BN||SEAT_BN.k!==k)SEAT_BN={k,m:{}};if(SEAT_BN.m[r]==null)SEAT_BN.m[r]=!seatBenched(S&&S.rows,r,d);return SEAT_BN.m[r];}
function seatSet(r,on){try{const o={...seatOffs()};if(on)delete o[r];else o[r]=today();set(SEAT_OFF_KEY,o);SEAT_BN=null;try{Object.keys(CHAR_CACHE).forEach(k=>delete CHAR_CACHE[k]);}catch(e){}
    try{if(typeof healLog==='function')healLog('The four spots',r==='all'?(on?'back in charge of the Best 3':'switched off: the old Best 3 rules from '+today()):`${SEATS[r].lab} ${on?'back on':'switched off'}`);}catch(e){}
    try{const el=document.getElementById('seatLog');if(el)el.outerHTML=seatLogHtml();}catch(e){}try{if(typeof renderBest==='function')renderBest();}catch(e){}}catch(e){}}

/* ---------- what the rules read ---------- */
/* every day each team is known to have played (or to be playing) before day d: the finals on file, the feed's finals, tonight's schedule
   (a card built the night before), and each team's last game in the Coach's file */
let SEAT_PL=null;
function seatPlayed(sp,d){const k=sp+'|'+d;if(SEAT_PL&&SEAT_PL.k===k&&Date.now()-SEAT_PL.t<60e3)return SEAT_PL.v;const T={},D=new Set(),ab=x=>typeof mgAb==='function'?mgAb(sp,x):x;
  const put=(t,x)=>{const s=String(x||''),z=/^\d{4}-\d\d-\d\d$/.test(s)?s:(s?tdDay(s):'');if(!t||!z||z>=d)return;t=ab(t);(T[t]=T[t]||new Set()).add(z);D.add(z);};
  try{const S=facIndex()[sp];Object.entries((S&&S.day)||{}).forEach(([z,s])=>s.forEach(t=>put(t,z)));}catch(e){}
  const split=(k2,f)=>{const[a,h]=k2.split('@');if(a&&h){f(a);f(h);}};
  try{Object.entries(feedFinIdx()).forEach(([k2,L])=>{if(k2.startsWith(sp+'|'))split(k2.slice(sp.length+1),t=>L.forEach(r=>put(t,r.st)));});}catch(e){}
  try{const O=oracleIdx();Object.keys((O&&O.g)||{}).forEach(k2=>{const p=k2.split('|');if(p[0]===sp)split(p[1],t=>put(t,p[2]));});}catch(e){}
  try{const C=coachIdx();Object.entries((C&&C.g)||{}).forEach(([k2,G])=>{if(!k2.startsWith(sp+'|'))return;const[a,h]=k2.slice(sp.length+1).split('@');if(G.a&&G.a.last)put(a,G.a.last.d);if(G.h&&G.h.last)put(h,G.h.last.d);});}catch(e){}
  SEAT_PL={k,t:Date.now(),v:{T,D}};return SEAT_PL.v;}
function seatRest(sp,team,d){const P=seatPlayed(sp,d),L=P.T[typeof mgAb==='function'?mgAb(sp,team):team];if(!L||!L.size)return{y:false,off:null};const last=[...L].sort().pop();return{y:L.has(dayShift(d,-1)),off:Math.round((Date.parse(d+'T12:00:00Z')-Date.parse(last+'T12:00:00Z'))/864e5)};}
/* the league had nobody on the ice the two days before yesterday (Christmas, the All-Star break), and the file is current */
function seatBreak(sp,d){const D=seatPlayed(sp,d).D;return D.has(dayShift(d,-1))&&!D.has(dayShift(d,-2))&&!D.has(dayShift(d,-3))&&[4,5,6,7,8,9,10,11,12].some(n=>D.has(dayShift(d,-n)));}
/* this season's finals for the second forecast: the phone's own, and the feed's for the ones it never saw */
const seatDn=d=>Date.parse(d+'T12:00:00Z')/864e5;
let SEAT_GC={};
function seatGames(sp){const C=SEAT_RT[sp],R=roGet(sp==='nba'?'d4.nbares':'d4.ncaabres',null,60e3)||{},F=roGet(SEAT_RES_K,null,60e3),c=SEAT_GC[sp];if(c&&c.R===R&&c.F===F)return c.v;const M=new Map(),at=k=>M.get(k)||M.set(k,[]).get(k);
  Object.values(R).forEach(r=>{if(!r||r[8]||!r[0]||r[0]<C.from||r[3]==null||r[4]==null||!isFinite(+r[3])||!isFinite(+r[4]))return;at(r[1]+'@'+r[2]).push([r[0],r[1],r[2],+r[3],+r[4],r[5]?1:0]);});
  ((F&&F[sp])||[]).forEach(r=>{const L=at(r[1]+'@'+r[2]);if(!L.some(x=>Math.abs(seatDn(x[0])-seatDn(r[0]))<=1))L.push(r);});
  const v=[];M.forEach(L=>v.push(...L));v.sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:a[1]+a[2]<b[1]+b[2]?-1:1);SEAT_GC[sp]={R,F,v};return v;}
let SEAT_RC={};
function seatRate(sp,d){if(d>=SEAT_SEED_END)return null;   /* the starting ratings are for 2026-27: a new season needs new ones */const G=seatGames(sp),c=SEAT_RC[sp];if(c&&c.G===G&&c.d===d)return c.v;const v=seatRatings(sp,G.filter(r=>r[0]<d));SEAT_RC[sp]={G,d,v};return v;}
/* the feed's season file fills the finals this phone never loaded (about 1 in 11 college games): the basketball pages ask for it every six
   hours, and only what's missing is kept */
async function seatFeedTick(force){try{const pg=typeof window!=='undefined'&&window.__PAGE_SPORT__;if(pg!=='nba'&&pg!=='ncaab')return null;if(typeof DESK_BG_EVAL!=='undefined'&&DESK_BG_EVAL||typeof feedFetch!=='function')return null;
    const c=get(SEAT_RES_K,null);if(!force&&c&&Date.now()-(+c.ts||0)<6*36e5)return 0;const J=await feedFetch('season',force);if(!J||!J.g)return null;const out={ts:Date.now(),nba:[],ncaab:[]},have={};
    ['nba','ncaab'].forEach(sp=>{const H=have[sp]=new Map();Object.values(get(sp==='nba'?'d4.nbares':'d4.ncaabres',{})||{}).forEach(r=>{if(r&&!r[8]){const k=r[1]+'@'+r[2];(H.get(k)||H.set(k,[]).get(k)).push(r[0]);}});});
    Object.values(J.g).forEach(r=>{const sp=r&&r[0];if(!out[sp]||r[1]<SEAT_RT[sp].from||r[4]==null||r[5]==null)return;const a=feedAb(sp,r[2]),h=feedAb(sp,r[3]);if((have[sp].get(a+'@'+h)||[]).some(x=>Math.abs(seatDn(x)-seatDn(r[1]))<=1))return;out[sp].push([r[1],a,h,+r[4],+r[5],r[11]?1:0]);});
    set(SEAT_RES_K,out);return out.nba.length+out.ncaab.length;}catch(e){return null;}}
/* no opening total on the feed: ESPN's own listing on this phone may already carry it (op). If not, the first number out: the earliest total any
   of his books or ESPN showed for this game, from the lines on file (l0/t0, bball-engine.js) and the first number the machine saw (d4.clv) */
function seatFirst(sp,game,d){let op=null,b=null;const put=(l,t)=>{l=seatNum(l);t=+t||0;if(l!=null&&l>50&&t&&t<=Date.now()+6e4&&(!b||t<b.ts))b={line:l,ts:t};};
  try{if(typeof bbC==='function'&&typeof bbLinesOn==='function')bbLinesOn(bbC(sp),d).forEach(x=>{if(!x||x.game!==game||x.market!=='total'||x.player)return;if(op==null&&x.op!=null)op=seatNum(x.op);
    if(x.l0!=null)put(x.l0,x.t0);else put(x.line,x.capturedAt);});}catch(e){}
  try{const c=typeof clvEntry==='function'?clvEntry(sp,game,'total','over',d):null;if(c&&c.open)put(c.open.line,c.open.ts);}catch(e){}
  return{op,first:b};}
/* one board game, as the rules want it */
function seatRead(sp,g,s,Ln,d){const A=g.away.abbr,H=g.home.abbr,B=x=>x?{line:seatNum(x.line),price:amerOk(x.price)}:null;
  const o={sp,a:A,h:H,neutral:!!g.neutral,L:{mlA:B(Ln.mlA),mlH:B(Ln.mlH),spA:B(Ln.spA),spH:B(Ln.spH),ov:B(Ln.ov),un:B(Ln.un)}};
  try{const F=oracleFile(sp,A,H,d);if(F){o.op=F.op||null;o.ln=F.ln||null;}}catch(e){}
  if(sp==='nfl'){o.div=!!NFL_DIV[A]&&NFL_DIV[A]===NFL_DIV[H];o.wind=null;try{const C=coachGameFile('nfl',A,H);if(C&&!C.indoor&&C.wx&&!SEAT_ROOF.has(H)&&tdDay(C.st)===d)o.wind=seatNum(C.wx.wind);}catch(e){}}
  else if(sp==='nhl'){const a=seatRest('nhl',A,d),h=seatRest('nhl',H,d);o.yest={a:a.y,h:h.y};o.off={a:a.off,h:h.off};o.brk=seatBreak('nhl',d);}
  else if(sp==='nba'||sp==='ncaab'){if(s&&typeof s.over==='function')o.sim={over:L=>s.over(L),mg:s.margin};const R=seatRate(sp,d);if(R)o.fc=seatForecast(R,A,H,o.neutral);
    const t=Date.parse(g.start||g.date||g.gameDate||'');o.hrs=isFinite(t)?(t-Date.now())/36e5:null;
    if(seatNum((o.op||{}).tot)==null){const Z=seatFirst(sp,A+'@'+H,d);if(Z.op!=null)o.op={...(o.op||{}),tot:Z.op};else if(Z.first)o.fst={line:Z.first.line,h:isFinite(t)?+((t-Z.first.ts)/36e5).toFixed(1):null};}}
  return o;}
const seatPickTxt=(q,g)=>q.m==='ml'?(q.sd==='home'?g.home.abbr:g.away.abbr)+' ML':q.m==='spread'?(q.sd==='home'?g.home.abbr:g.away.abbr)+' '+seatSg(q.line):(q.sd==='over'?'Over ':'Under ')+q.line;

/* ---------- the characters ---------- */
/* characterCalls hands its board here before the meta voices read it: the owner of each live spot makes that call, tagged */
function seatCalls(sp,g,s,calls,Ln,d,add){if(!seatOn(d)||(sp!=='nfl'&&sp!=='nhl'&&sp!=='nba'&&sp!=='ncaab'))return 0;let n=0;
  seatSpots(seatRead(sp,g,s,Ln,d)).seats.forEach(q=>{if(!seatLive(q.r,d))return;const v=SEATS[q.r].v,i=calls.findIndex(c=>c.voice===v&&c.market===q.m),was=i>=0?calls[i]:null;
    const old=was&&was.side===q.sd&&Array.isArray(was.why)?was.why:[];const ex={seat:q.r,seatp:q.p,seatx:q.x,why:[seatFact({sp,game:g.away.abbr+'@'+g.home.abbr,seat:{r:q.r,x:q.x}}),SEATS[q.r].long,...old].slice(0,5)};
    if(was&&was.side===q.sd){Object.assign(was,ex);delete was.lean;}
    else{if(i>=0)calls.splice(i,1);if(v==='Power'){try{const p=pwrSideP(sp,g,q.m,q.sd,q.line);if(p!=null)ex.pP=+p.toFixed(4);}catch(e){}}add(v,q.m,q.sd,ex);}
    n++;});
  return n;}
/* the gates: why a call can't go official today, stamped on it with its number and frozen with it at the start ('gap', 'move', 'spot') */
function seatMark(calls){const L=(calls||[]).filter(c=>c&&seatOn(c.date)&&!c.graded);if(!L.length)return;const G={};L.forEach(c=>{(G[c.sp+'|'+c.game+'|'+String(c.date).slice(0,10)]=G[c.sp+'|'+c.game+'|'+String(c.date).slice(0,10)]||[]).push(c);});
  Object.values(G).forEach(C=>{const f=C[0],[A,H]=String(f.game).split('@');let op=null;try{const F=oracleFile(f.sp,A,H,String(f.date).slice(0,10));op=F&&F.op||null;}catch(e){}
    const sim={},spot={};C.forEach(c=>{const m=seatMk(c.market);if(c.voice==='Sim')sim[m]=c;if(c.seat)spot[m]=c.side;});
    C.forEach(c=>{delete c.sb;if(c.seat||c.voice==='Lab'||!CHARS[c.voice])return;const m=seatMk(c.market);if(m!=='ml'&&m!=='spread'&&m!=='total')return;if(spot[m]&&spot[m]!==c.side){c.sb='spot';return;}
      if(m==='ml'&&c.price!=null&&+c.price<=-500)return;   /* the heavy lane is the Simulator's own */
      const z=sim[m],q=z&&z.simP!=null&&z.mktP!=null?(z.side===c.side?[z.simP,z.mktP]:[1-z.simP,1-z.mktP]):null;if(q&&q[0]-q[1]>=SEAT_GAP-1e-9){c.sb='gap';return;}
      const mv=seatMoved(c.sp,{m,side:c.side,line:c.line},op,m==='ml'?(q?q[1]:typeof confMktOf==='function'?confMktOf(c):null):null);if(mv!=null&&mv<=-SEAT_MOVE)c.sb='move';});});}
const SEAT_SB={gap:'the Simulator is 8+ points above the market on it (that gap has been a miss)',move:'the number has moved against it since it opened',spot:'one of the four spots is on the other side'};
/* isOfficial asks here first · true: a spot's own call stands · false: kept off · null: the usual bar decides */
function seatGate(x){if(!x.seat)return x.sb&&seatOn(x.date)?false:null;if(!seatOn(x.date))return null;const p=+x.price;return confPriced(x)&&!confPre(x)&&p>=SEAT_LO&&p<=SEAT_HI;}
/* the hold: today's own number, held to what that bet type has really hit */
let SEAT_HC=null;
/* v3.5.135 · from the accord's first card it learns from the days before today only, like the own numbers it holds: a game that ends at noon
   can't move a number on tonight's card */
function seatHolds(){const S=typeof ownState==='function'?ownState():null,t=today(),A=typeof accordOn==='function'&&accordOn(),R=((S&&S.rows)||[]).filter(r=>!A||r.d<t),k=t+'|'+R.length+(A?'|a':'');if(SEAT_HC&&SEAT_HC.k===k)return SEAT_HC.v;const v=seatFitHold(R);SEAT_HC={k,v};return v;}
/* the characters' own panels show a gut gauge (how strong the read is); from the first day they also say the number the call is judged on */
function seatSaid(x){try{if(typeof ownNow!=='function'||!ownNow(x))return'';let off=false;try{off=isOfficial(x);}catch(e){}return` · ${x.seat?'his spot':'says'} <b>${Math.round(confOf(x)*100)}%</b>${off?' <b style="color:var(--win)">✓ official</b>':''}`;}catch(e){return'';}}
const SEAT_BAR=()=>`official at ${typeof floorPct==='function'?floorPct():62}%+ on his own number: what his reads like it have really hit`;
function seatHold(x,o){try{if(o==null||!(o>0&&o<1)||!x||!seatOn(x.date))return o;const c=seatCls(x.sp,x.market,x.price);if(!c)return o;return seatHeld(o,seatHolds()[c].k);}catch(e){return o;}}

/* ---------- the board's slice, the pool, the near misses ---------- */
/* todaySnapshot saves this with each sport's slice of today's card, so the Best 3 can be built from any page. B0 is the slice already saved: a
   game this page hasn't loaded (or has no line for yet), and a game under way, keeps what the last read found, the way the card's picks do */
function seatSnap(sp,B0){const d=today(),out={seats:[],near:[],trial:[],g:[],no:[]};if(sp!=='nfl'&&sp!=='nhl'&&sp!=='nba'&&sp!=='ncaab')return out;const S=sportSims(sp)||{},read=new Set(),old=B0||{};
  (sportGames(sp)||[]).forEach(g=>{try{if(gameDayOf(g)!==d)return;const start=g.start||g.date||g.gameDate||'',game=g.away.abbr+'@'+g.home.abbr;if(best5Started({start}))return;
      if((g.abstract||'pre')!=='pre'||g.pre||g.preseason){read.add(game);return;}const none=()=>{if(sp!=='nba'&&sp!=='ncaab')return;try{const o=seatRead(sp,g,null,{},d);if(seatNum((o.op||{}).tot)==null&&!o.fst)out.no.push([game,'noline']);}catch(e){}};   /* no opener and no number on any book: said in the audit too */
      if(sp==='ncaab'&&!ncaabWorks(g))return none();
      let s=S[g.id];if(!s&&sp==='nhl'&&typeof nhlSimFor==='function'){try{s=nhlSimFor(g);}catch(e){}}if(!s&&(sp==='nba'||sp==='ncaab'))return none();
      const Ln=voicesLines(sp,g)||{};if(!['mlA','mlH','spA','spH','ov','un'].some(k=>Ln[k]&&Ln[k].price!=null))return none();read.add(game);const R=seatSpots(seatRead(sp,g,s,Ln,d));if(R.noop)out.no.push([game,R.noop]);if(!R.seats.length&&!R.near.length&&!R.trial.length)return;
      let calls=[];if(s&&s.aw!=null){try{calls=characterCalls(sp,g,s);}catch(e){}}
      ['seats','near','trial'].forEach(k=>R[k].forEach(q=>out[k].push({sp,gid:g.id,game,start,...q,pick:seatPickTxt(q,g),chars:calls.filter(c=>c.market===q.m&&c.side===q.sd&&isVoter(c.voice)).map(c=>c.voice)})));}catch(e){console.warn('spots',e);}});
  [['seats','seats'],['near','seatNear'],['trial','seatTrial']].forEach(([k,o])=>(old[o]||[]).forEach(x=>{if(x&&x.game&&!read.has(x.game)&&tcIsToday(x))out[k].push(x);}));
  (old.seatNo||[]).forEach(x=>{if(x&&!read.has(x[0]))out.no.push(x);});
  out.near=out.near.slice(0,16);out.g=[...new Set([...(old.seatg||[]),...read])];return out;}
/* best3Pool from SEAT_FROM: the live spots on today's card, three at most */
function seatPool(by,sp){const d=today(),why={seat:1,total:0,off:0,day:0,started:0,held:0,near:0},L=[];let I=null;try{I=pickConfIdx(d);}catch(e){}
  Object.entries(by||{}).forEach(([s0,B])=>{if(!B||(sp&&s0!==sp))return;why.total+=(B.seatg||[]).length;why.near+=(B.seatNear||[]).length;
    (B.seats||[]).forEach(q=>{const x={...q,sp:q.sp||s0};if(!seatLive(x.r,d)){why.off++;return;}if(!tcIsToday(x)){why.day++;return;}if(best5Started(x)){why.started++;return;}if(!(+x.price>=SEAT_LO&&+x.price<=SEAT_HI))return;
      try{if(typeof bookIsQuarantined==='function'&&bookIsQuarantined(x.sp,d,x.m)){why.held++;return;}}catch(e){}
      const o=I&&I.get(x.sp+'|'+x.game+'|'+x.m+'|'+x.sd),bp=(B.picks||[]).find(y=>y.game===x.game&&mkNorm(y.m)===x.m&&y.sd===x.sd)||{};const by1=[...new Set([SEATS[x.r].v,...((o&&o.who)||[])])];
      L.push({sp:x.sp,gid:x.gid,game:x.game,start:x.start,m:x.m,sd:x.sd,pick:x.pick,price:+x.price,line:x.line,p:x.p,cf:x.p,ev:x.ev,fit:x.ev,seat:{r:x.r,x:x.x||{}},chars:x.chars||[],on:(x.chars||[]).length,confBy:by1,conf:by1.length,color:bp.color||'',unan:!!bp.unan,mp:bp.mp!=null?bp.mp:null,mkt:bp.mkt!=null?bp.mkt:null});});});
  if(!sp)why.unread=seatUnread(by);const out=seatPick(L);out.why=why;out.rank='seat';return out;}
/* boards with games left today that the four spots haven't read yet: a card saved before they existed, or a board that never opened. The
   Best 3 doesn't lock, and the review button doesn't offer to freeze, on part of the day */
function seatUnread(by){const d=today(),out=[];if(!seatOn(d))return out;Object.entries(by||((get(TC_KEY,{})||{}).d===d&&(get(TC_KEY,{})||{}).by)||{}).forEach(([sp,B])=>{if(!B||Array.isArray(B.seats)||(sp!=='nfl'&&sp!=='nhl'&&sp!=='nba'&&sp!=='ncaab'))return;try{if(typeof sportOn==='function'&&!sportOn(sp))return;}catch(e){}
    if([...(B.picks||[]).map(x=>x&&x.start),...(B.games||[]).map(g=>g&&g.s)].some(s=>{const t=Date.parse(s||'');return isFinite(t)&&t>Date.now()&&tdDay(s)===d;}))out.push(sp);});return out;}
/* what came close, and the word that kept it off (the Best tab, the audit, an empty day's recap) */
function seatNearList(n){const T=get(TC_KEY,{})||{};if(T.d!==today())return[];const d=today(),out=[],key=x=>x.sp+'|'+x.game+'|'+x.pick;let S=null;try{S=best5State();}catch(e){}if(S&&S.d!==d)S=null;
  const card=new Set(((S&&S.top3)||[]).map(key)),pool=new Set(seatPool(T.by||{}).map(key));Object.entries(T.by||{}).forEach(([sp,B])=>{if(typeof sportOn==='function'&&!sportOn(sp))return;
    const row=(x,why)=>{if(tcIsToday(x)&&!best5Started(x))out.push({sp,game:x.game,pick:x.pick,price:x.price,p:x.p!=null?x.p:null,ev:x.ev||0,why:`${SEATS[x.r].lab}: ${why}`,tier:0,start:x.start});};
    (B.seats||[]).forEach(x=>{const k=key({...x,sp});if(!SEATS[x.r]||card.has(k))return;const O=seatOffs(),o=[O[x.r],O[SEATS[x.r].kin]].filter(Boolean).sort()[0];if(o&&d>=o)row(x,'switched off');else if(!seatLive(x.r,d))row(x,'benched by its own record');else if(S&&S.locked)row(x,'on the board, but the card was already locked');else if(!pool.has(k))row(x,'on the board, but better ones have the seats');});
    (B.seatNear||[]).forEach(x=>{if(SEATS[x.r])row(x,x.miss||'just short');});});return out.slice(0,n||8);}

/* ---------- the words ---------- */
const seatNm=(sp,t)=>{try{return vxName(sp,t)||t;}catch(e){return t;}};
/* today's fact, then the spot's record. Plain words only, and never the rule itself (its limits live in SEATS.rule, shown on the machine's own
   panel): these lines go on the public card, the feed and Telegram, and the public never reads a method */
function seatFact(x){const S=x&&x.seat;if(!S||!SEATS[S.r])return'';const z=S.x||{},[A,H]=String(x.game||'').split('@');
  return S.r==='wind'?`Wind around ${z.w} mph at kickoff`:S.r==='road'?`${seatNm(x.sp,A)} is a road dog against a division rival`:S.r==='rest'?`${seatNm(x.sp,z.opp||H)} played the day before and ${seatNm(x.sp,z.tm||A)} didn't`:S.r==='first'?`The first number out on this total was ${z.o}, and the desk had it well off that number two different ways`:`This total opened at ${z.o}, and the desk had it well off that number two different ways`;}
const seatLong=r=>SEATS[r].long+(SEATS[r].note?'. '+SEATS[r].note:'');
function seatSay(x){const f=seatFact(x);return f?`${f}. ${seatLong(x.seat.r)}.`:'';}
function seatTag(x){const S=x&&x.seat&&SEATS[x.seat.r];return S?`${S.ico} ${S.lab}`:'';}
/* for the public feed: the label, today's fact and the long record */
function seatPub(x){const S=x&&x.seat&&SEATS[x.seat.r];return S?{k:x.seat.r,lab:S.lab,ico:S.ico,txt:seatFact(x),rec:seatLong(x.seat.r),...(S.est?{est:true}:{})}:undefined;}
/* the owner speaks for its own spot, in its own voice */
const SEAT_TAKE={
  Coach:[()=>'Wind does what a defense can\'t. Give me the under.',()=>'I\'ve stood on that sideline in a wind like this. The deep ball goes first, then the points.',()=>'You can draw up anything you want in this wind. You still have to throw it.'],
  Dog:[x=>`Points on the road in a rivalry game. That's my whole job. ${seatNm(x.sp,String(x.game).split('@')[0])} and the points.`,x=>`These two know each other too well for this one to get away. I'll take ${seatNm(x.sp,String(x.game).split('@')[0])} and the points.`,()=>'Everybody pays extra for the home favorite in a rivalry. I take the points and let them.'],
  Power:[x=>`${seatNm(x.sp,x.seat.x.tm)} is the better team, and it's the one with fresh legs.`,x=>`Tired legs lose the last ten minutes, and ${seatNm(x.sp,x.seat.x.opp)} brought them.`,x=>`Good team, rested, against a team on no sleep. ${seatNm(x.sp,x.seat.x.tm)}.`],
  Sim:[x=>`${x.seat.r==='first'?'The first number out on this one was':'The book opened this one at'} ${x.seat.x.o}. That number was wrong, and I want it before anyone else does.`,x=>`Two different ways of looking at this game land on the same side of ${x.seat.x.o}. I'm taking it early.`,()=>'The first number out is the softest one you\'ll see. This is why you look the night before.']};
function seatTakeOf(v,x){const T=SEAT_TAKE[v];if(!T)return null;let h=0;for(const ch of String(x.game)+String(x.pick||''))h=(h*31+ch.charCodeAt(0))>>>0;try{return T[h%T.length](x);}catch(e){return null;}}
function seatNeed(x){const p=seatPr(x),q=x.p!=null?+x.p:null,S=x.seat&&SEATS[x.seat.r];return p==null||q==null?'':`At ${seatSg(p)} it has to hit ${Math.round(seatImp(p)*100)}% of the time. ${S&&S.est?`The estimate for this spot is ${Math.round(q*100)}%.`:`This spot has hit ${Math.round(q*100)}%.`}`;}

/* ---------- the panel ---------- */
const seatRecTxt=a=>a.n||a.p?`${a.w}-${a.l}${a.p?'-'+a.p:''} · ${a.u>=0?'+':''}${a.u.toFixed(1)}u`:'none graded yet';
function seatStatus(r,d){const o=seatOffs();if(!seatOn(d))return['the old Best 3 is in charge','var(--mute)'];const K=o[SEATS[r].kin];if((o[r]&&d>=o[r])||(K&&d>=K))return['off','var(--mute)'];return seatLive(r,d)?['live','var(--win)']:['benched by its record','var(--rust)'];}
function seatTableHtml(){const S=seatStore(),R=(S&&S.rows)||[],d=today(),T=roGet(TC_KEY,{},5e3)||{},by=T.d===d?T.by||{}:{};
  return SEAT_ALL.map(r=>{const Q=SEATS[r],a=seatRec(R,x=>x.r===r),c=seatRec(R,x=>x.r===r&&x.c),st=seatStatus(r,d),n=Object.values(by).reduce((q,B)=>q+((B&&B.seats)||[]).filter(x=>x.r===r).length,0);
    return`<div class="seat-r"${Q.kin?' style="padding-left:14px"':''}><div><b>${Q.kin?'↳':Q.ico} ${txtEsc(Q.lab)}</b> <span class="mono" style="font-size:9.5px;color:${st[1]}">${st[0]}</span><div class="mono" style="font-size:9.5px;color:var(--mute)">${txtEsc(charName(Q.v))}'s · ${txtEsc(Q.rule)} · ${txtEsc(Q.rec)}</div>
      <div class="mono" style="font-size:10px">since ${SEAT_FROM.slice(5).replace('-','/')}: ${seatRecTxt(a)}${c.n||c.p?` · on the card ${seatRecTxt(c)}`:''} · today: ${n||'none'}</div></div></div>`;}).join('');}
function seatLogHtml(){try{const S=seatStore(),R=(S&&S.rows)||[],d=today(),on=seatOn(d),o=seatOffs(),tr=seatRec(R,x=>x.r==='trial'),H=seatHolds();
    const b=(r,lab)=>`<button class="mini" onclick="seatSet('${r}',${o[r]&&d>=o[r]?'true':'false'})">${o[r]&&d>=o[r]?'Turn '+lab+' on':'Turn '+lab+' off'}</button>`;
    return`<div class="tkt" id="seatLog" style="border-left:3px solid var(--gold)"><h3 style="margin:0 0 4px">🪑 The four spots</h3>
      <div class="sub" style="font-size:10.5px">${on?'In charge of the Best 3: a seat goes only to one of these, no filler. A spot 8+ units down after 40 graded picks benches itself.':'Switched off: the old Best 3 rules are in charge.'}</div>${seatTableHtml()}
      <div class="mono" style="font-size:10px;margin-top:6px;color:var(--mute)">Trial, never on the card: college spreads off the opening number · ${seatRecTxt(tr)}</div>
      <div class="mono" style="font-size:10px;margin-top:3px;color:var(--mute)">Own numbers held to their record: a point spread keeps ${Math.round(H.spread.k*100)}% of its distance from a coin flip, a close-game moneyline (-149 or longer) ${Math.round(H.close.k*100)}%, a total ${Math.round(H.total.k*100)}%, clear favorites and puck lines all of it (refit daily from ${H.spread.n+H.close.n+H.total.n} graded).</div>
      <div class="seat-sw">${SEAT_ORD.map(r=>b(r,SEATS[r].ico)).join('')}${b('first','the first-number stand-in').replace('class="mini"','class="mini wide"')}<button class="mini wide" onclick="seatSet('all',${on?'false':'true'})">${on?'Switch back to the old Best 3':'Put the four spots back in charge'}</button></div></div>`;}catch(e){return'';}}

/* ---------- the record ---------- */
let SEAT_BUSY=false,SEAT_T=null;
function seatLogNow(){try{const d=today();if(!seatOn(d)&&!seatStore())return null;const T=get(TC_KEY,{})||{},by=T.d===d?T.by||{}:{},B=get(BEST5_KEY,{})||{},lock=B.d===d&&B.locked;
    const conv={};Object.entries(by).forEach(([sp,X])=>{if(X&&Array.isArray(X.seats))conv[sp]={seats:X.seats,trial:X.seatTrial||[]};});
    const card=lock?(B.top3||[]).filter(x=>x.seat).map(x=>({...x,r:x.seat.r,x:x.seat.x||{}})):[];
    const S=seatStep(get(SEAT_KEY,null),d,conv,{now:Date.now(),started:x=>best5Started(x),live:r=>seatLive(r,d),card,locked:!!lock,old:dayShift(d,-10),grade:r=>gradeLeg({sport:r.sp,game:r.g,pick:r.pk,gameDate:r.d,gid:r.id},r.d)});
    set(SEAT_KEY,S);return S;}catch(e){console.warn('the spots',e);return null;}}
function seatLogSoon(){clearTimeout(SEAT_T);SEAT_T=setTimeout(seatLogNow,1500);}
async function seatTick(){if(SEAT_BUSY)return null;if(typeof location!=='undefined'&&/[?&]bg=1/.test(location.search||''))return null;if(typeof DESK_EVAL_BUSY!=='undefined'&&DESK_EVAL_BUSY)return null;SEAT_BUSY=true;
  try{try{if(typeof deskIdle==='function')await deskIdle(600);}catch(e){}return seatLogNow();}finally{SEAT_BUSY=false;}}

/* "Our projected final is CLE 17, BAL 23." belongs in the story of a pick only when that final wins it */
function seatProjOk(x,z){const q=/projected final is \S+ (\d+(?:\.\d+)?), \S+ (\d+(?:\.\d+)?)/.exec(z);if(!q)return true;const a=+q[1],h=+q[2],m=mkNorm(x.m||x.market),sd=x.sd||x.side,l=+x.line||0;
  return m==='total'?(sd==='over'?a+h>l:a+h<l):(sd==='home'?h-a:a-h)+(m==='spread'?l:0)>0;}

/* ---------- wiring ---------- */
if(typeof window!=='undefined'&&!window.__SEAT_WIRED__){window.__SEAT_WIRED__=1;
  /* the gates go on after every other stamp has set the calls' numbers */
  if(typeof confStamp==='function'){const CS0=confStamp;confStamp=function(calls){const r=CS0(calls);try{(calls||[]).forEach(c=>{if(c&&c.seat&&c.seatp!=null&&seatOn(c.date)){c.cf=c.seatp;c.cfw=['its spot: '+SEATS[c.seat].rec];delete c.cff;delete c.kof;}});seatMark(calls);}catch(e){console.warn('spot gates',e);}return r;};}
  /* a pick from a spot leads its reasons with the spot; the Simulator's final stays out of its story when that final loses the pick (the rail
     already shows who's against it) */
  if(typeof pickWhy==='function'){const PW1=pickWhy;pickWhy=function(x0){const W=PW1(x0);try{if(x0&&x0.seat&&SEATS[x0.seat.r]){const t=seatSay(x0),n=seatNeed(x0);W.bullets=[t,n,...(W.bullets||[]).filter(b=>!/^(Desk number after|Expected value|Against: |\d+ of \d+ characters on it)/.test(b))].filter(Boolean);   /* (the rail counts who's with it and who's against) */
        const old=String(W.script||'').split(/(?<=[.!?])\s+/).slice(1).filter(z=>!/10,000|close to fair/.test(z)&&seatProjOk(x0,z)).slice(0,3).join(' ');
        W.script=`${String(x0.game).replace('@',' at ')}: I'm on ${x0.pick}${x0.price!=null?' ('+seatSg(+x0.price)+')':''}. ${t}${old?' '+old:''}`;}}catch(e){}return W;};}
  if(typeof charRead==='function'){const CR9=charRead;charRead=function(v,x,c){const R=CR9(v,x,c);try{if(!R||!x)return R;const m=mkNorm(x.m||x.market),sd=x.sd||x.side,d=String(x.date||x.d||today()).slice(0,10);
        const k=c&&c.seat?c:(roGet(VOICES_KEY,[],30e3)||[]).find(z=>z.seat&&z.voice===v&&z.sp===x.sp&&z.game===x.game&&z.market===m&&z.side===sd&&String(z.date).slice(0,10)===d);if(!k||k.voice!==v||k.side!==sd)return R;
        const y={...x,seat:{r:k.seat,x:k.seatx||{}},p:k.seatp,price:x.price!=null?x.price:k.price},T=seatTakeOf(v,y);return{...R,take:T||R.take,story:[seatSay(y),...(R.story||[]).slice(0,1)],proof:(R.proof||[]).slice(0,1),priceLine:seatNeed(y),cf:k.seatp,under:false};}catch(e){return R;}};}
  if(typeof engineRoomHtml==='function'){const ER7=engineRoomHtml;engineRoomHtml=function(){let h='',H=ER7();try{h=seatLogHtml();}catch(e){}if(!h)return H;   /* right under the health board, which always opens the room */
      let i=-1;if(/^<div class="tkt" id="healthBoard"/.test(H)){let n=0;const re=/<\/?div\b/g;for(let m;(m=re.exec(H));){n+=m[0]==='<div'?1:-1;if(!n){i=H.indexOf('>',m.index)+1;break;}}}return i>0?H.slice(0,i)+h+H.slice(i):h+H;};}
  try{const st=document.createElement('style');st.textContent='.seat-r{padding:7px 0;border-top:1px solid var(--rule)}.seat-sw{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-top:8px}.seat-sw button{font-size:11px;padding:8px 4px;min-height:40px}.seat-sw .wide{grid-column:1/-1}.b3-seat{color:var(--gold)}.b3-say{font-size:11px;line-height:1.4;color:var(--mute);margin-top:3px}';(document.head||document.documentElement).appendChild(st);}catch(e){}
  if(!window.__NO_BACKFILL__&&!window.__NO_GATE__){window.addEventListener('load',()=>{setTimeout(()=>{seatFeedTick().catch(()=>{});},20e3);setTimeout(()=>{seatTick().catch(()=>{});},45e3);});setInterval(()=>{seatTick().catch(()=>{});seatFeedTick().catch(()=>{});},30*60e3);}}
if(typeof module!=='undefined'&&module.exports)module.exports={SEATS,SEAT_ALL,SEAT_SEED,SEAT_RT,seatRatings,seatForecast,seatMoved,seatSpots,seatPick,seatFitHold,seatHeld,seatStep,seatRec,seatBenched,seatCls};

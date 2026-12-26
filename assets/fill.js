/* Fill my time (Jacob, 9 Dec 2026; one of the three choices in the player since 20 Dec 2026): pick how many minutes you
   have and Strivium fills them with a finite list of articles, puzzles, poems and paintings that fits. Moved here from the old
   Explore tab (index.html) when the whole site became the player. Needs assets/session.js and assets/explore-pick.js first.
   FILL.items(mins, lengths) resolves to the list of items, with articles only of the lengths given (Short, Medium, Long: Jacob, 26 Dec 2026).
   The player shows what's in it (FILL.describe) before it starts, so building one changes nothing; FILL.keep(items) is called for the one that's used. */
(function(){
const S=window.SESSION,SESSION=S;if(!S)return;
const ymd=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const key=ymd(new Date());
const todays=S.todaysGame();
const {get}=S;
const median=a=>{if(!a.length)return null;const s=[...a].sort((x,y)=>x-y),m=s.length>>1;return s.length%2?s[m]:(s[m-1]+s[m])/2};
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const readDone=SESSION.wasRead,affinity=SESSION.affinity;   /* assets/session.js */
/* puzzle minutes: the player's own active solve times at the level they'll get, else the typical time for that game
   and level (assets/session.js puzzleMins). Today's puzzle may already have a level of its own; new puzzles use the one picked. */
const puzzleMins=(g,daily)=>toMin(SESSION.puzzleMins(g,SESSION.puzzleLevel(g,daily)));
/* estimates are rounded to the nearest minute (7.4 → 7, 7.5 → 8), never below 1 (Jacob, 11 Dec 2026) */
const toMin=m=>Math.max(1,Math.round(m));
/* an article's minutes: its words at this reader's own reading speed, plus their usual time on the questions */
const artMins=(a,m)=>toMin(SESSION.articleMins(a,m));
const puzzleSolvedToday=g=>(get(g+'-solved')||[]).includes(key);

/* a list may run a little over the time picked – 2 min, or a tenth of it for longer sessions – and the session
   isn't cut off until that's used too; it doesn't need to be exact (Jacob, 11 Dec 2026) */
const overFor=mins=>Math.max(2,Math.round(mins/10));
/* ---- build the list ---- */
function build(mins,lengths,list,bank,poemData,artData){
  const ok=a=>PICK.offerable(a)&&lengths.includes(PICK.lengthOf(a));   /* today's article too: with only Short on, a long one waits in Today */
  /* topics switched off in Settings are left out of Explore altogether – reads and the quick quiz (Daily still shows today's) */
  /* articles left part-way stay out too, today's included: they wait in Settings → My data (Jacob, 22 Dec 2026) */
  /* nor is anything already finished or skipped in this sitting */
  const had=new Set(((SESSION.session()||{}).items||[]).filter(x=>x.type==='article'&&(x.done||x.skipped)).map(x=>x.slug));
  const p=SESSION.model(),aff=affinity(list),live=list.filter(a=>ok(a)&&a.date<=key&&SESSION.topicOn(a.cat_slug)&&!SESSION.partRead(a)&&!had.has(a.slug));
  const daily=live.find(a=>a.date===key);
  /* Explore's library (articles/library.json): older pieces that are never in Daily. Favourite topics first, then a shuffle that changes each day so two
     sessions don't serve the same order. The short modern essays (Aeon, The Public Domain Review) come first, then Today's back issues, then the rest of the library (Jacob, 23 Dec 2026) */
  const lib=(LIBRARY||[]).filter(a=>ok(a)&&SESSION.topicOn(a.cat_slug)&&!SESSION.partRead(a)&&!had.has(a.slug)),mix=a=>{let h=0;for(const c of a.slug+key)h=(h*31+c.charCodeAt(0))|0;return h};
  const fresh=lib.filter(a=>!readDone(a)).sort((a,b)=>(aff[b.cat_slug]||0)-(aff[a.cat_slug]||0)||mix(a)-mix(b));
  const unread=SESSION.byOffered([...fresh.filter(a=>a.source),...live.filter(a=>a!==daily&&!readDone(a)).sort((a,b)=>(aff[b.cat_slug]||0)-(aff[a.cat_slug]||0)||(b.date>a.date?1:-1)),
    ...fresh.filter(a=>!a.source)]);
  /* the light steps – poems, painters' galleries and a quick quiz – are picked first so their minutes are kept free, then slotted in
     between rounds once the articles and puzzles are in place (Jacob, 12 Dec 2026). A quick quiz only asks about
     articles they've already read, from earlier weeks; none until they've read an older article. */
  let lights=SESSION.pickLights(poemData,artData,mins,(get('af-fill-lights')||[]).slice(-1)[0]),quiz=SESSION.quizOn()?SESSION.pickQuiz(live,bank,Date.now()):null;  /* quizOn is always false now: no quizzes in Explore (Jacob, 18 Dec 2026) */
  if(quiz)lights.splice(Math.min(1,lights.length),0,quiz);  /* poem, quiz, poem, … */
  let reserve=lights.reduce((t,x)=>t+x.est,0);
  /* someone who picked particular lengths gets one of them if it fits at all: its minutes are held first, before the puzzle's, and the
     light steps give way if they must (Jacob, 26 Dec 2026). With all three on, nothing is held and the mix is as it always was. */
  const cap=mins+overFor(mins);let lead=null,hold=0;
  if(lengths.length<PICK.LENGTHS.length){const pool=[...(daily&&!readDone(daily)?[daily]:[]),...unread];
    lead=pool.find(a=>artMins(a,p)+reserve<=cap);
    if(!lead&&(lead=pool.find(a=>artMins(a,p)<=cap))){lights=[];reserve=0}
    if(lead)hold=artMins(lead,p)}
  const items=[];let used=0;const room=m=>used+m+hold+reserve<=cap;
  const addArt=(a,kind)=>{const m=artMins(a,p);items.push({type:'article',slug:a.slug,kind,title:a.title,questions:a.questions,cat:a.category,cat_slug:a.cat_slug,est:m,read_mins:a.read_mins,len:PICK.lengthOf(a)});used+=m};
  const addPuz=(g,daily)=>{const m=puzzleMins(g,daily);items.push({type:'puzzle',game:g,practice:!daily,est:m});used+=m};
  /* 1. whatever's left of today's Daily comes first */
  /* today's puzzle leads if it's unsolved, then today's read – each only if it fits the time picked */
  if(!puzzleSolvedToday(todays)&&room(puzzleMins(todays,true)))addPuz(todays,true);
  if(lead){hold=0;addArt(lead,lead===daily?'today':'new');if(lead!==daily)unread.splice(unread.indexOf(lead),1)}
  else if(daily&&!readDone(daily)&&room(artMins(daily,p)))addArt(daily,'today');
  /* 2. then unread articles and new puzzles take turns. Readers aren't sent back to articles they've read (Jacob,
     12 Dec 2026): once the unread ones run out, puzzles fill the rest. Where neither fits what's left, the list ends a little
     short: an article they've read is never put in to fill a gap (Jacob, 22 Dec 2026). */
  /* new puzzles take turns, starting with the game you've had least recently in Fill my time, so someone who always asks
     for 5 minutes doesn't always get the same puzzle (Jacob, 21 Dec 2026: "it always gives me a city to build"). The order
     is kept in af-fill-games (most recent last). Where the next game doesn't fit the time left, the next one that does. */
  const recent=get('af-fill-games')||[],GAMES=['woodcut','lamplight','skyline'].filter(x=>x!==todays).concat(todays)
    .sort((a,b)=>recent.lastIndexOf(a)-recent.lastIndexOf(b));
  const nextG=x=>GAMES[(GAMES.indexOf(x)+1)%GAMES.length];
  const fitG=x=>{for(let k=0;k<GAMES.length;k++){if(room(puzzleMins(x)))return x;x=nextG(x)}return null};
  let g=GAMES[0],wantArt=!items.length||items[items.length-1].type==='puzzle',guard=0;
  const rounds=()=>{while(mins-reserve-used>=2&&guard++<40){
    const a=unread.find(x=>room(artMins(x,p))),fg=fitG(g);
    if(wantArt&&a){addArt(a,'new');unread.splice(unread.indexOf(a),1)}
    else if(fg){addPuz(fg,false);g=nextG(fg)}
    else if(a){addArt(a,'new');unread.splice(unread.indexOf(a),1)}
    else break;
    wantArt=!wantArt}};
  rounds();
  /* one step and time to spare, because minutes were kept for a poem or paintings that a one-step list can't hold: use them (26 Dec 2026) */
  if(items.length<2&&lights.length){lights=[];reserve=0;rounds()}
  /* nothing fits? give the shortest thing there is */
  if(!items.length){const a=[...unread].sort((x,y)=>x.read_mins-y.read_mins)[0];
    if(a&&artMins(a,p)<puzzleMins(g))addArt(a,'new');else addPuz(g,false)}
  /* a list too short for a gap (one step) can end on the quiz, if there's time for it */
  if(items.length<2){if(quiz&&used+quiz.est<=mins+overFor(mins))items.push(quiz);return items}
  return withLights(items,lights)}
function remember(items){const r=(get('af-fill-games')||[]).concat(items.filter(x=>x.type==='puzzle'&&x.practice).map(x=>x.game));
  try{localStorage.setItem('af-fill-games',JSON.stringify(r.slice(-9)))}catch(e){}}
/* which light step was placed last, so poems and paintings take turns from one session to the next */
function rememberLights(items){const r=items.filter(x=>x.type==='poem'||x.type==='painting').map(x=>x.type);
  if(r.length)try{localStorage.setItem('af-fill-lights',JSON.stringify(r.slice(-1)))}catch(e){}}
/* light steps (poems, paintings, the quick quiz) are breathers between rounds (Jacob, 12 Dec 2026): each goes straight after an
   article-and-puzzle pair, at least one full round apart, spread through the list. Never first, never last, never two
   light steps together. When the reader has run out of unread articles, two puzzles make a round instead; a short list
   without a round takes one in its middle. If there aren't enough
   places, the quiz is kept and poems are dropped from the end. */
function withLights(items,lights){
  const L=items.length,pair=g=>g>=2&&items[g-1].type!==items[g-2].type;
  const pick=(cands,gap,have)=>{const out=[...have];for(const g of cands)if(out.every(h=>Math.abs(h-g)>=gap))out.push(g);return out.sort((x,y)=>x-y)};
  let gaps=[];for(let g=2;g<L;g++)if(pair(g))gaps.push(g);
  gaps=pick(gaps,2,[]);
  if(gaps.length<lights.length){const any=[];for(let g=2;g<L;g++)any.push(g);gaps=pick(any,2,gaps)}
  if(gaps.length<lights.length){const rest=[];for(let g=1;g<L;g++)rest.push(g);
    rest.sort((x,y)=>Math.abs(x-L/2)-Math.abs(y-L/2));gaps=pick(rest,2,gaps)}
  /* more places than light steps: spread them out */
  const k=Math.min(lights.length,gaps.length);if(k<1)return items;
  const keep=[];for(let j=0;j<k;j++)keep.push(gaps[Math.round((j+.5)*gaps.length/k-.5)]);
  const use=lights.length>k?[...lights.filter(x=>x.type==='quiz'),...lights.filter(x=>x.type!=='quiz')].slice(0,k):lights;
  const order=lights.filter(x=>use.includes(x));
  const out=[];items.forEach((it,i)=>{const j=keep.indexOf(i);if(j>=0)out.push(order[j]);out.push(it)});
  return out}

const j=u=>fetch(u,{cache:'no-cache'}).then(x=>x.ok?x.json():null).catch(()=>null);
let LIBRARY=null,ready=null;
function load(){return ready||(ready=Promise.all([j('/articles/index.json'),j('/articles/library.json'),j('/quiz/bank.json'),j('/poems/poems.json'),j('/paintings/paintings.json')]))}
async function items(mins,lengths){const [list,lib,bank,poems,art]=await load();LIBRARY=lib||[];return build(mins,lengths||PICK.LENGTHS.map(l=>l[0]),list||[],bank,poems,art)}
function keep(items){remember(items);rememberLights(items)}
/* what's in a list, in words: "One long article, two puzzles and a poem" */
const WORDS=['No','One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten'],num=n=>WORDS[n]||String(n);
const andList=xs=>xs.length<2?xs.join(''):xs.slice(0,-1).join(', ')+' and '+xs[xs.length-1];
function describe(items){
  const n=f=>items.filter(f).length,parts=[];
  const arts=PICK.LENGTHS.map(l=>[l[1].toLowerCase(),n(x=>x.type==='article'&&x.len===l[0])]).filter(x=>x[1]);
  if(arts.length)parts.push(andList(arts.map(([name,k])=>num(k)+' '+name))+' article'+(arts[arts.length-1][1]>1?'s':''));   /* "two short and one long article" */
  const count=(k,one,many)=>{if(k)parts.push(k===1?one:num(k)+' '+many)};
  count(n(x=>x.type==='puzzle'),'a puzzle','puzzles');count(n(x=>x.type==='poem'),'a poem','poems');
  if(n(x=>x.type==='painting'))parts.push('paintings');
  const s=andList(parts.map(x=>x.toLowerCase()));return s.charAt(0).toUpperCase()+s.slice(1)}
/* why there's no article when particular lengths were picked: all read, or none short enough for the time ('' when there is one) */
async function missing(items,mins,lengths){
  if(lengths.length===PICK.LENGTHS.length||items.some(x=>x.type==='article'))return '';
  const [list,lib]=await load(),had=new Set(((SESSION.session()||{}).items||[]).filter(x=>x.type==='article').map(x=>x.slug));
  const left=[...(list||[]).filter(a=>a.date<=key),...(lib||[])].some(a=>PICK.offerable(a)&&lengths.includes(PICK.lengthOf(a))&&SESSION.topicOn(a.cat_slug)&&!readDone(a)&&!SESSION.partRead(a)&&!had.has(a.slug));
  const names=andList(lengths),cap=names.charAt(0).toUpperCase()+names.slice(1);
  return left?cap+' articles won’t fit in '+mins+' minutes.':'You’ve read every '+lengths.join(' and ')+' article.'}
window.FILL={items,load,overFor,keep,describe,missing};
})();

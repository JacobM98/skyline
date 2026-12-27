/* Fill my time (Jacob, 9 Dec 2026; one of the three choices in the player since 20 Dec 2026): pick how many minutes you
   have and Strivium fills them with a finite list of articles, puzzles, poems and paintings that fits. Moved here from the old
   Explore tab (index.html) when the whole site became the player. Needs assets/session.js and assets/explore-pick.js first.
   FILL.items(mins) resolves to the list of items; the player adds them to the running session. Articles are only of the lengths
   switched on in Settings (Short, Medium, Long: Jacob, 26 Dec 2026, "something decided in your settings"): af-prefs lengths, all three if unset.
   Where it can, a session has a theme running through it (Jacob, 27 Dec 2026): see "themes" below. Needs assets/woodcut-words.js too. */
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
function build(mins,lengths,list,bank,poemData,artData,tags){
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
  const unread=PICK.mixFavourites(SESSION.byOffered([...fresh.filter(a=>a.source),...live.filter(a=>a!==daily&&!readDone(a)).sort((a,b)=>(aff[b.cat_slug]||0)-(aff[a.cat_slug]||0)||(b.date>a.date?1:-1)),
    ...fresh.filter(a=>!a.source)]));
  const quiz=SESSION.quizOn()?SESSION.pickQuiz(live,bank,Date.now()):null;  /* quizOn is always false now: no quizzes in Explore (Jacob, 18 Dec 2026) */
  /* one list, not saved anywhere yet. Without a theme (T) it draws on everything; with one, only on what belongs to it. */
  const compose=T=>{
  const queue=T?T.articles.slice():unread.slice();
  /* the light steps – poems, painters' galleries and a quick quiz – are picked first so their minutes are kept free, then slotted in
     between rounds once the articles and puzzles are in place (Jacob, 12 Dec 2026). A quick quiz only asks about
     articles they've already read, from earlier weeks; none until they've read an older article. */
  let lights=SESSION.pickLights(T?T.poems:poemData,T?T.art:artData,mins,(get('af-fill-lights')||[]).slice(-1)[0]);
  if(quiz)lights.splice(Math.min(1,lights.length),0,quiz);  /* poem, quiz, poem, … */
  let reserve=lights.reduce((t,x)=>t+x.est,0);
  /* someone who switched a length off in Settings gets one of them if it fits at all: its minutes are held first, before the puzzle's, and the
     light steps give way if they must (Jacob, 26 Dec 2026). With all three on, nothing is held and the mix is as it always was. */
  const cap=mins+overFor(mins);let lead=null,hold=0;
  if(lengths.length<PICK.LENGTHS.length){const pool=[...(daily&&!readDone(daily)?[daily]:[]),...queue];
    lead=pool.find(a=>artMins(a,p)+reserve<=cap);
    if(!lead&&(lead=pool.find(a=>artMins(a,p)<=cap))){lights=[];reserve=0}
    if(lead)hold=artMins(lead,p)}
  const items=[];let used=0;const room=m=>used+m+hold+reserve<=cap;
  const addArt=(a,kind)=>{const m=artMins(a,p);items.push({type:'article',slug:a.slug,kind,title:a.title,questions:a.questions,cat:a.category,cat_slug:a.cat_slug,est:m,read_mins:a.read_mins});used+=m};
  /* a new Woodcut block in a themed session hides a word that suits the theme */
  const words=T?T.words.slice():[];
  const addPuz=(g,daily)=>{const m=puzzleMins(g,daily);items.push({type:'puzzle',game:g,practice:!daily,est:m,...(T&&g==='woodcut'&&!daily?{word:words.shift()}:{})});used+=m};
  /* 1. whatever's left of today's Daily comes first */
  /* today's puzzle leads if it's unsolved, then today's read – each only if it fits the time picked */
  if(!puzzleSolvedToday(todays)&&room(puzzleMins(todays,true)))addPuz(todays,true);
  if(lead){hold=0;addArt(lead,lead===daily?'today':'new');if(lead!==daily)queue.splice(queue.indexOf(lead),1)}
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
  const fitG=x=>{for(let k=0;k<GAMES.length;k++){if(room(puzzleMins(x))&&(!T||x!=='woodcut'||words.length))return x;x=nextG(x)}return null};   /* no word for the theme: another puzzle takes the turn */
  let g=GAMES[0],wantArt=!items.length||items[items.length-1].type==='puzzle',guard=0;
  const rounds=()=>{while(mins-reserve-used>=2&&guard++<40){
    const a=queue.find(x=>room(artMins(x,p))),fg=fitG(g);
    if(wantArt&&a){addArt(a,'new');queue.splice(queue.indexOf(a),1)}
    else if(fg){addPuz(fg,false);g=nextG(fg)}
    else if(a){addArt(a,'new');queue.splice(queue.indexOf(a),1)}
    else break;
    wantArt=!wantArt}};
  rounds();
  /* one step and time to spare, because minutes were kept for a poem or paintings that a one-step list can't hold: use them (26 Dec 2026) */
  if(items.length<2&&lights.length){lights=[];reserve=0;rounds()}
  /* nothing fits? give the shortest thing there is */
  if(!items.length){if(T)return null;const a=[...queue].sort((x,y)=>x.read_mins-y.read_mins)[0];
    if(a&&artMins(a,p)<puzzleMins(g))addArt(a,'new');else addPuz(g,false)}
  /* a list too short for a gap (one step) can end on the quiz, if there's time for it */
  if(items.length<2){if(quiz&&used+quiz.est<=mins+overFor(mins))items.push(quiz);return {items,used}}
  return {items:withLights(items,lights),used}};
  const plain=compose(null),out=themed(plain,compose,{unread,daily,poemData,artData,tags,mins,p})||plain.items;
  remember(out);rememberLights(out);return out}

/* ---- themes (Jacob, 27 Dec 2026: "thematically cohesive sessions", but never an article they've had before "in order to make themes work",
   and "it might be that not every session can be a theme") ----
   articles/tags.json has the general themes of every essay, poem and painter's gallery (built from content/tags). The ordinary list is made
   first; then a theme is looked for among those of the essays at the front of this reader's own queue, so favourites, topics, lengths and
   what they've had before all still count. In a themed session every essay, poem and painting belongs to the theme, and so does the Woodcut
   word if Woodcut comes up. Nothing they've read, been offered or seen is used to complete one: if no theme can fill the time that way, they get
   the ordinary list. Today's read and puzzle keep their place at the front, so when they're in the list the theme has to suit them. */
const THEMES_KEPT=4,WORDS_KEPT=40,ANCHORS=12;
function themed(plain,compose,{unread,daily,poemData,artData,tags,mins,p}){
  if(!tags||!tags.themes)return null;
  const of=(k,x)=>(tags[k]||{})[x]||[],arts=l=>l.filter(x=>x.type==='article'),light=l=>l.filter(x=>x.type==='poem'||x.type==='painting');
  const want=arts(plain.items).length,wantLight=light(plain.items).length;
  if(!want)return null;
  const o=get('af-offered')||{},seenP=SESSION.poemSeen(),seenG=SESSION.gallerySeen(),recent=get('af-fill-themes')||[],used=get('af-fill-words')||[];
  const never=unread.filter(a=>!o[a.slug]&&of('articles',a.slug).length),n=never.reduce((c,a)=>{for(const t of of('articles',a.slug))c[t]=(c[t]||0)+1;return c},{});
  const favs=t=>never.filter(a=>a.favourite&&of('articles',a.slug).includes(t)).length;
  const todayIn=daily&&plain.items.some(x=>x.type==='article'&&x.slug===daily.slug);
  const now=window.WOODCUT?WOODCUT.wordFor(Math.round((Date.UTC(...key.split('-').map((v,i)=>i===1?v-1:+v))-Date.UTC(2026,10,29))/864e5)+1,new Date()):'';
  const wordsOf=t=>((tags.words||{})[t]||[]),shuffled=a=>a.map(x=>[Math.random(),x]).sort((x,y)=>x[0]-y[0]).map(x=>x[1]);
  /* does everything in the list belong to theme t? And is there enough of it: at least two things that do, and as much as an ordinary session has */
  const fits=(items,t)=>{const A=arts(items),L=light(items),W=items.filter(x=>x.game==='woodcut');
    return A.every(x=>of('articles',x.slug).includes(t))&&L.every(x=>of(x.type==='poem'?'poems':'galleries',x.slug).includes(t))&&
      W.every(x=>x.practice?!!x.word:wordsOf(t).includes(now))&&A.length+L.length+W.length>=2&&A.length>=want-(want>3?1:0)&&L.length>=wantLight};
  /* when today's Woodcut leads the list its word is already set (everyone has the same one), so only themes that suit it will do */
  const wood=plain.items.some(x=>x.game==='woodcut'&&!x.practice),could=t=>!recent.includes(tags.themes[t])&&(!wood||wordsOf(t).includes(now));
  const fitting=a=>artMins(a,p)<=mins+overFor(mins)&&of('articles',a.slug).some(could),tried=new Set();
  for(const a of todayIn?[daily]:never.filter(fitting).slice(0,ANCHORS)){
    /* the more particular themes first: the sea says more than philosophy does. In a long session (four articles or more) the theme with
       most of the favourites they haven't met comes first, or those would hardly come up */
    for(const t of [...of('articles',a.slug)].sort((x,y)=>(want>3?favs(y)-favs(x):0)||(n[x]||0)-(n[y]||0))){
      const name=tags.themes[t];if(!could(t)||tried.has(t))continue;tried.add(t);
      const T={articles:never.filter(x=>of('articles',x.slug).includes(t)),
        poems:{poems:((poemData||{}).poems||[]).filter(x=>!seenP[x.slug]&&of('poems',x.slug).includes(t))},
        art:{galleries:((artData||{}).galleries||[]).filter(x=>!seenG[x.slug]&&of('galleries',x.slug).includes(t))},
        words:shuffled(wordsOf(t).filter(w=>w!==now&&!used.includes(w)))};
      const r=compose(T);
      if(r&&r.used>=plain.used-overFor(mins)&&fits(r.items,t)){
        const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
        save('af-fill-themes',recent.concat(name).slice(-THEMES_KEPT));
        save('af-fill-words',used.concat(r.items.filter(x=>x.word).map(x=>x.word)).slice(-WORDS_KEPT));
        r.items.forEach(x=>{x.theme=name});
        return r.items}}}
  return null}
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
function load(){return ready||(ready=Promise.all([j('/articles/index.json'),j('/articles/library.json'),j('/quiz/bank.json'),j('/poems/poems.json'),j('/paintings/paintings.json'),j('/articles/tags.json'),PICK.load()]))}
async function items(mins){
  const ALL=PICK.LENGTHS.map(l=>l[0]),on=ALL.filter(x=>(SESSION.prefs().lengths||ALL).includes(x)),lengths=on.length?on:ALL;
  const [list,lib,bank,poems,art,tags]=await load();LIBRARY=lib||[];return build(mins,lengths,list||[],bank,poems,art,tags)}
window.FILL={items,load,overFor};
})();

/* Bump ?v=N on every <script src=".../session.js?v=N"> (index, lamplight, woodcut, explore, templates/article.html) when this file changes: browsers cache it.
   Strivium Explore sessions (strivium.app/explore/): a finite list of articles and puzzles that fits the time someone has.
   This small script is shared by the time page, the articles, Skyline, Lamplight and Woodcut. Everything stays in this browser's
   localStorage – nothing personal is sent anywhere (GoatCounter only gets anonymous, rounded counts):
     af-session  the running session: {v, mins, start, ended, items:[{type:'article'|'puzzle'|'quiz'|'poem', slug|game|qs, practice, est, done, secs}]}
     af-log      solved puzzles and how long they took: {articles:{slug:{secs,est,at}}, puzzles:[{game,secs,act,at}]}
     af-diary    the reading diary (Explore data plan, 9 Dec 2026): {v, device, lines:[…]}. One line per thing that happened,
                 each with its own id and time, only ever added to – so a future account can sync devices by swapping the
                 lines the other hasn't got. Scores (reading speed, puzzle times, topics) are worked out from it, never stored.
                   article  {slug, cat, words, readSecs, qSecs, depth, end:'finished'|'left'|'reread', est?, sess?}
                   puzzle   {game, daily, secs, act, moves, hints, level, end:'solved'|'left', est?, sess?}
                   rate     {slug, cat, v: 1 | -1 | 0}
                   quiz     {n, right, secs, est?, sess?}
                   riddle   {riddle, level, tries, hints}
                   poem     {slug, secs, est?, sess?}   (and rate {poem, v} for a poem's thumbs)
                   session  {mins, hour, dow, used, why, items:[{type, slug|game, cat, est, secs, state}]}
     af-quiz     quick-quiz questions answered, so they aren't asked again: {id: {at, ok}}
     read:<slug> 1 once an article has been read to its end, whether or not its questions were answered (see wasRead)
     af-offered  when each article last came up in the player: {slug: at}, so one that was skipped goes to the back of the queue
     af-poems    poems read and how they went down: {slug: {at, v?}} (v = thumbs, 1 | -1)
     points      what each finished thing earned: {id: {n, c?}} – see "points" below
     af-ratings  thumbs up/down per article: {slug: 1|-1}
     af-prefs    {learn:false} when the reader has switched learning off (Settings → My data, /settings/?data), and the reader's settings
                 (/settings/): {hide:[topic slugs left out of Explore], poems:false, paintings:false, quiz:false}
   Pages tell it something is finished with SESSION.done(...). When that page is a step of a running session, it shows a
   "Next" link back to /explore/ (at the end of an article, and on the puzzle finish card in #winNext). */
(function(){
  const S='af-session',L='af-log';
  const get=k=>{try{return JSON.parse(localStorage.getItem(k)||'null')}catch(e){return null}};
  const put=(k,v)=>{if(k===S&&v&&typeof v==='object'&&!v.ended)v.seen=Date.now();try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};   /* seen: the session's last activity */
  /* a session is over once it's been left alone: three hours after its last activity, or the next day, whichever is later.
     Counted from its last activity, not its start, so a list picked up again in the afternoon still carries on (Jacob,
     15 Dec 2026: a puzzle solved after a few hours away left the player stuck). */
  const MAX_AGE=3*36e5;
  function stale(s){const last=Math.max(s.start||0,s.seen||0),now=Date.now();
    return now-last>MAX_AGE&&new Date(last).toDateString()!==new Date(now).toDateString()}
  /* quick quizzes are gone from Explore (Jacob, 18 Dec 2026): a session built before then drops any quiz step it hasn't opened yet */
  function session(){const s=get(S);if(!s||s.v!==1||s.ended||stale(s))return null;
    if(s.items&&s.items.some(it=>it.type==='quiz'&&!it.opened&&!it.done)){s.items=s.items.filter(it=>!(it.type==='quiz'&&!it.opened&&!it.done));
      try{localStorage.setItem(S,JSON.stringify(s))}catch(e){}}
    return s}
  function log(){const l=get(L)||{};l.articles=l.articles||{};l.puzzles=l.puzzles||[];return l}
  function minsLeft(s){return Math.max(0,s.mins-(Date.now()-s.start)/6e4)}
  /* a list may run a little over the time picked (s.over minutes, set when it's built), so the session only
     ends for time once that's used too (Jacob, 11 Dec 2026: it doesn't need to be exact) */
  /* Jacob, 12 Dec 2026: it's not a race. A session never ends or stops anyone because the time has gone: if steps take
     longer than we guessed, the list carries on to the end, and it's our job to guess better. timeUp is only information now. */
  function timeUp(s){return (Date.now()-s.start)/6e4>=s.mins+(s.over||0)}

  /* ---- points (Jacob, 22 Dec 2026) ----
     Finishing something earns points, which only ever add up to a level (assets/points.js); skipping earns nothing.
       article  1 for every 230 words, by its length and never by the time taken, once its questions are answered
       puzzle   a tenth of its score, half as much again on Hard, double on Hardest
       poem     1 for every 115 words, so 1 to 4: poetry is read at about half the speed of prose, which makes a minute with a poem
                worth the same as a minute with an article (Jacob, 22 Dec 2026)
       paintings  3
       riddle   1, 2 or 3: easy, medium or hard. None for one whose answer was shown
       today    5 more for finishing both the article and the puzzle on the day
     'points' = {id: {n, c?}}: n = points, c:1 = collected (the reader taps to collect them). Each id names the thing itself, so nothing
     can count twice, and two devices' tables join key by key (account.js):
       a:<slug>   p:<game>:<date> a day's puzzle   x:<diary line> any other puzzle   v:<slug>:<date> poem   g:<slug>:<date> paintings   r:<id> riddle   d:<date> today's bonus */
  const PT_KEY='points',EACH=3,BONUS=5;
  const pointsFor={article:words=>Math.max(1,Math.ceil((words||0)/230)),puzzle:(score,lv)=>{lv=clamp(lv|0,0,2);return Math.round((score??[60,68,75][lv])/10*[1,1.5,2][lv])},poem:words=>clamp(Math.ceil((words||0)/115),1,4),riddle:lv=>clamp(lv|0,0,2)+1,each:EACH,bonus:BONUS};
  function earn(list){const t=get(PT_KEY)||{};let n=0;for(const [id,pts] of list)if(!t[id]&&pts>0){t[id]={n:pts};n++}if(n)put(PT_KEY,t);return n}
  /* both of today's done: the bonus. a = today's article (the home page's saved list has it when a page is open on its own) */
  function dayBonus(a){a=a||(get('strivium-index')||[]).find(x=>x.date===todayKey());
    if(a&&a.date===todayKey()&&dailyDone(a))earn([['d:'+todayKey(),BONUS]])}

  /* ---- the reading diary ---- */
  const D='af-diary',R='af-ratings',PR='af-prefs',MAXL=4000;  /* about a year of daily use; oldest lines go first */
  const uid=()=>{try{return crypto.randomUUID()}catch(e){return Date.now().toString(36)+Math.random().toString(36).slice(2,10)}};
  const learning=()=>(get(PR)||{}).learn!==false;
  /* settings (/settings/, Jacob 13 Dec 2026) live in af-prefs beside the learning switch, so they're never cleared with the data:
       hide    topic slugs left out of Explore (Daily always shows today's article)
       poems   false when poems are switched off in Explore
     Change one key at a time with setPref, which keeps the others. */
  const prefs=()=>get(PR)||{};
  function setPref(k,v){const p=prefs();if(v===undefined)delete p[k];else p[k]=v;put(PR,p)}
  const topicOn=slug=>!(prefs().hide||[]).includes(slug);
  const poemsOn=()=>prefs().poems!==false;
  const paintingsOn=()=>prefs().paintings!==false;
  /* Jacob, 18 Dec 2026: no general-knowledge quizzes in Explore at all, so this is always off (the Settings switch is gone).
     The Saturday weekly quiz at /quiz/ is separate and stays. */
  const quizOn=()=>false;
  /* puzzle level: one saved level for both games, in Today and Explore (skyline-level and lamplight-level, plus af-level for
     the Explore picker). The games can still change their own level on the board; if they differ, the one last picked
     in Explore or Settings wins. A puzzle already begun keeps the level it started at. */
  function level(){const s=get('skyline-level'),l=get('lamplight-level'),w=get('woodcut-level');return s!=null&&s===l&&(w==null||w===s)?s:get('af-level')??s??l??w??0}
  function setLevel(lv){put('af-level',lv);put('skyline-level',lv);put('lamplight-level',lv);put('woodcut-level',lv)}
  function diary(){const d=get(D);return d&&d.v===1&&Array.isArray(d.lines)?d:{v:1,device:uid(),lines:[]}}
  function lines(){return learning()?diary().lines:[]}
  function note(kind,data){if(!learning())return null;
    const d=diary(),line=Object.assign({id:uid(),at:Date.now(),kind},data);d.lines.push(line);
    if(d.lines.length>MAXL)d.lines=d.lines.slice(-MAXL);put(D,d);return line}
  /* anonymous, rounded counts for GoatCounter – how Explore is doing across everyone, never who */
  function track(name){try{if(window.goatcounter&&window.goatcounter.count)window.goatcounter.count({path:name,title:name,event:true})}catch(e){}}
  const to5=m=>Math.max(5,Math.round(m/5)*5);
  const median=a=>{if(!a.length)return null;const s=[...a].sort((x,y)=>x-y),m=s.length>>1;return s.length%2?s[m]:(s[m-1]+s[m])/2};
  const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
  /* what the diary says about this reader. Reading speed = words ÷ active reading minutes over recent finished reads;
     skims too fast to be real reading (over 700 a minute) and stalls (under 60) don't count. */
  const WPM=230,QMINS=1.5;
  function model(){
    const reads=lines().filter(l=>l.kind==='article'&&l.end==='finished'&&l.words>0&&l.readSecs>=20).slice(-15);
    const wpms=reads.map(l=>l.words/(l.readSecs/60)).filter(w=>w>=60&&w<=700);
    const qs=reads.map(l=>l.qSecs/60).filter(m=>m>=.2&&m<=10);
    return {wpm:wpms.length?Math.round(clamp(median(wpms),100,550)):WPM,reads:wpms.length,
            qMins:qs.length?clamp(median(qs),.5,6):QMINS}}
  /* minutes an article should take this reader: its words at their speed, plus their usual time on the questions */
  /* one in progress only counts what's left of it (Jacob, 22 Dec 2026) */
  function articleMins(a,m){m=m||model();const words=a.words||(a.read_mins||3)*WPM,p=a.slug&&placeOf(a.slug),d=p&&p.d>=PART?p.d:0;return words*(1-clamp(d,0,1))/m.wpm+m.qMins}

  /* ---- puzzle times (Jacob, 12 Dec 2026: Explore should get very good at how long things take) ----
     The games' own clocks run while the page is on screen, even when nobody's playing, so a board left open on a
     computer could log half an hour. For estimates we keep a second, active clock: the time between one input and
     the next counts up to GAP (thinking time), longer gaps and time with the tab hidden or another window in front
     don't. Each solve stores it as act (seconds) beside the game's secs. */
  const GAP=90000;
  function playClock(running){let ms=0,last=0;
    const tick=()=>{const n=performance.now(),on=running();if(on&&last)ms+=Math.min(n-last,GAP);last=on?n:0};
    let lastMove=0;
    ['pointerdown','pointerup','keydown','wheel','touchstart'].forEach(e=>addEventListener(e,tick,{passive:true,capture:true}));
    addEventListener('pointermove',()=>{const n=performance.now();if(n-lastMove>1000){lastMove=n;tick()}},{passive:true,capture:true});
    const pause=()=>{last=0};
    document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});addEventListener('blur',pause);
    return {set(v){ms=v||0;last=0},tick,get ms(){return ms}}}
  /* typical minutes before we know this player: Normal, Hard, Hardest (a first guess, replaced by their own times) */
  const PUZ_DEF={skyline:[4,6,9],lamplight:[3,6,10],woodcut:[6,9,12],riddles:[5,5,5]};  /* Lamplight: one lamp per block from 19 Dec 2026, Hardest is 10×10 */
  /* minutes a puzzle should take this player at a level: their recent active solve times there (the median of the
     last 10), weighed against the typical time as if it were two extra solves, so one odd day can't swing it.
     Solves at other levels count too, scaled by how much harder or easier that level usually is. Only solves with
     an active time count: older ones were timed on the game clock and can include time the board sat open. */
  function puzzleMins(g,lv){
    const def=PUZ_DEF[g]||PUZ_DEF.lamplight;lv=Math.min(def.length-1,Math.max(0,lv|0));const d=def[lv];
    const solves=lines().filter(l=>l.kind==='puzzle'&&l.game===g&&l.end==='solved'&&l.act>=20).slice(-30);
    let s=solves.filter(l=>(l.level|0)===lv).slice(-10).map(l=>l.act/60);
    if(s.length<3)s=s.concat(solves.filter(l=>(l.level|0)!==lv).slice(-10).map(l=>l.act/60*d/def[Math.min(def.length-1,l.level|0)])).slice(-10);
    if(!s.length)return d;
    const n=s.length;return clamp((n*median(s)+2*d)/(n+2),1,45)}
  /* the level the player will get: today's own level once begun, otherwise the one they've picked */
  function puzzleLevel(g,daily){
    if(daily){const k=new Date(),ymd=k.getFullYear()+'-'+String(k.getMonth()+1).padStart(2,'0')+'-'+String(k.getDate()).padStart(2,'0');
      const sv=g==='skyline'?get('skyline-day-'+ymd):get(g+'-lv-'+ymd);
      if(g==='skyline'&&sv&&sv.lv!=null&&(sv.moves||sv.hints||sv.solved))return sv.lv;if(g!=='skyline'&&sv!=null)return sv}
    return get(g+'-level')??0}

  /* how a step is shown and where it goes – shared with /explore/ */
  const NAMES={skyline:'Skyline',lamplight:'Lamplight',woodcut:'Woodcut',riddles:'Riddles'};
  function stepHref(it){
    if(it.type==='article')return '/articles/'+it.slug+'/';
    if(it.type==='quiz')return '/explore/quiz/';
    if(it.type==='poem')return '/explore/poem/?p='+it.slug;
    if(it.type==='painting')return '/explore/painting/?g='+it.slug;
    if(it.game==='riddles')return '/riddles/?mode=practice';
    if(it.game==='skyline'||it.game==='woodcut')return it.practice?'/'+it.game+'/?mode=practice':'/'+it.game+'/';
    return it.practice?'/lamplight/?mode=practice':'/lamplight/'}
  function stepKicker(it){
    if(it.type==='article')return ({today:'Today’s read',new:'Read',again:'Read again'})[it.kind]+' · '+it.cat;
    if(it.type==='quiz')return 'Quick quiz · '+it.qs.length+' questions';
    if(it.type==='poem')return 'Poem · '+it.poet;
    if(it.type==='painting')return 'Paintings · '+it.title;
    return (it.practice?'Puzzle':'Today’s puzzle')+' · '+NAMES[it.game]}
  function stepTitle(it){
    if(it.type==='article')return it.title;
    if(it.type==='quiz'||it.type==='poem'||it.type==='painting')return it.title;
    return it.game==='riddles'?'Solve a riddle':it.game==='skyline'?(it.practice?'Build a new city':'Build today’s city'):it.game==='woodcut'?(it.practice?'Carve a new block':'Carve today’s block'):(it.practice?'Light a new street':'Light today’s street')}

  /* which page is this? */
  const path=location.pathname;
  const art=(path.match(/\/articles\/([^/]+)\/?$/)||[])[1]||null;
  const game=art?null:/^\/lamplight\/?/.test(path)?'lamplight':/^\/skyline\/?/.test(path)?'skyline':/^\/woodcut\/?/.test(path)?'woodcut':/^\/riddles\/?/.test(path)?'riddles':null;
  const quizPage=/^\/explore\/quiz\/?/.test(path);
  const poemPage=/^\/explore\/poem\/?/.test(path)?new URLSearchParams(location.search).get('p'):null;
  const galleryPage=/^\/explore\/painting\/?/.test(path)?new URLSearchParams(location.search).get('g'):null;
  /* puzzles and paintings fill the screen exactly; everything else is a page as long as it needs to be */
  const fills=!!game||!!galleryPage;

  /* ---- one fluid session (Jacob, 14 Dec 2026: the items felt stitched together; he wants one experience) ----
     A running session plays in the home page's player (/; it was /explore/play/ until 20 Dec 2026), which shows each step in a frame of its own under one fixed bar.
     A page shown there (window.name 'af-step') hides its own header, footer and finish card, its "what next" becomes
     a quiet "Carry on", and it tells the player what's happening: ready (with its background colour, so the bar
     can match it), how far down the page the reader is, and when to move on. Links leave the frame: our own pages open
     in the whole window, other sites in a new tab. Opened on its own, every page works exactly as before. */
  const EMBED=(()=>{try{return window.name==='af-step'&&window.parent!==window&&window.parent.location.origin===location.origin}catch(e){return false}})();
  function tell(m){if(EMBED)try{window.parent.postMessage(Object.assign({af:1},m),location.origin)}catch(e){}}
  if(EMBED){
    window.goatcounter=Object.assign(window.goatcounter||{},{allow_frame:true});  /* GoatCounter skips pages in frames unless told */
    const h=document.documentElement;h.classList.add('af-embed');if(!fills)h.classList.add('af-flow');
    const st=document.createElement('style');st.textContent=
      'html.af-embed header.bar,html.af-embed #backBtn,html.af-embed footer,html.af-embed .sitefoot,html.af-embed .suggest,html.af-embed #back,html.af-embed #winRead,html.af-embed #winUp{display:none!important}'+
      'html.af-embed #win .afcarry{margin:18px auto 0;background:var(--coral,#ff5a36);border-color:var(--coral,#ff5a36);color:#fff}html.af-embed #win .afcarry span{color:#fff}'+
      /* reading pages (articles, poems, the quiz) sit in the player's one long scroll (Jacob, 14 Dec 2026: "all on one player",
         like the preview): the frame is as tall as the page, so the page never scrolls itself, and it's see-through, so the
         player's colour and contour lines show behind it */
      'html.af-flow,html.af-flow body{overflow:hidden!important;background:transparent!important}'+
      /* a puzzle fits its frame exactly, and a swipe that reaches its edge carries on scrolling the player's page. It's see-through too, so its night (or day) is the player's own colour fading in,
         not a navy box sliding up over a white page (Jacob, 15 Dec 2026) */
      'html.af-embed:not(.af-flow),html.af-embed:not(.af-flow) body{overscroll-behavior:auto!important;background:transparent!important}'+
      /* on phones the games pin Stats, Level and How to play beside the Strivium wordmark; the player hides that wordmark,
         so the buttons join the game's own title row instead of floating over the board (Jacob, 15 Dec 2026) */
      '@media(max-width:860px){html.af-embed:not(.af-flow) .top{display:flex!important;flex-wrap:nowrap!important;align-items:center!important;min-height:44px}'+
      'html.af-embed:not(.af-flow) .topr{display:flex!important;align-items:center;flex:1;min-width:0;gap:6px}'+
      'html.af-embed:not(.af-flow) .topr .sub{flex:1 1 auto!important;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'+
      'html.af-embed:not(.af-flow) .tbtns{position:static!important;margin-left:auto;flex:none}}'+
      'html.af-embed section.next{background:none;border:0;padding:0;margin-top:30px;text-align:center}'+
      '.afcarry{display:flex!important;align-items:center;justify-content:center;gap:8px;width:max-content;margin:34px auto 8px;min-height:48px;padding:0 26px;border-radius:999px;border:1.5px solid var(--line);background:transparent;color:var(--ink);font:700 16px/1 Figtree,system-ui,sans-serif;text-decoration:none;cursor:pointer}'+
      '.afskip{display:block;width:max-content;margin:6px auto 0;color:var(--soft);font-size:14px;text-underline-offset:3px;min-height:40px;line-height:40px}'+
      '.afcarry:hover{border-color:var(--coral,#ff5a36)}.afcarry:focus-visible{outline:3px solid var(--coral,#ff5a36);outline-offset:2px}.afcarry span{color:var(--coral,#ff5a36)}';
    (document.head||h).appendChild(st);
    document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a[href]');if(!a||'carry' in a.dataset)return;
      const href=a.getAttribute('href');if(!href||href[0]==='#'||/^(mailto|tel):/i.test(href))return;
      if(new URL(a.href,location.href).origin===location.origin)a.target='_top';else{a.target='_blank';a.rel='noopener'}},true);
    const tall=()=>Math.ceil(document.body.getBoundingClientRect().height);
    const ready=()=>setTimeout(()=>tell({ready:1,bg:getComputedStyle(document.body).backgroundColor,h:fills?0:tall(),place:placeY()}),80);
    if(document.readyState==='complete')ready();else addEventListener('load',ready,{once:true});
    if(!fills){let last=0;const ro=new ResizeObserver(()=>{const t=tall();if(t!==last){last=t;tell({h:t,place:placeY()})}});
      const watch=()=>ro.observe(document.body);if(document.body)watch();else document.addEventListener('DOMContentLoaded',watch)}
    /* the player tells a reading page which part of it is on screen (it can't scroll itself): that counts as the reader
       scrolling, for the active clock, and it's what "how far down" and "reached the end" are measured against */
    addEventListener('message',e=>{if(e.origin!==location.origin||!e.data||!e.data.afView)return;
      VIEW=e.data.afView;lastInput=performance.now();viewers.forEach(f=>f())})}
  /* the quiet way on from a page in the player: this step counts as finished, and the player moves to the next */
  /* the part of a reading page on screen, in page coordinates: the window's, or in the player the part it says is showing */
  let VIEW=null;const viewers=[];
  function view(){return EMBED&&!fills&&VIEW?{top:VIEW.t,bottom:VIEW.b}:{top:scrollY,bottom:scrollY+innerHeight}}
  /* call cb once el has come on screen (an article with no questions counts as read when its end is reached) */
  function whenSeen(el,cb){if(!el)return;let fired=false;
    const check=()=>{if(fired)return;const r=el.getBoundingClientRect(),top=r.top+scrollY;if(top<view().bottom){fired=true;cb()}};
    if(EMBED&&!fills){viewers.push(check);return}
    if('IntersectionObserver' in window){const io=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting)){fired=true;cb();io.disconnect()}});io.observe(el)}}
  function carry(el,me){
    el.textContent='';el.className='afcarry';el.hidden=false;el.href='#';el.dataset.carry='';el.removeAttribute('style');
    el.append('Carry on ');const ar=document.createElement('span');ar.setAttribute('aria-hidden','true');ar.textContent='↓';el.appendChild(ar);
    el.onclick=e=>{if(e)e.preventDefault();const s=session();if(s)leave(me,nextFrom(s,me),onScreen());tell({next:1})}}
  /* a page is a session step only when the reader came to it from the session (the step was opened from the list or a
     "Next" link) and, for a puzzle, it's the same kind (today's or a new one). A session left running doesn't take over
     Daily: today's article or puzzle opened from the Daily tab keeps Daily's own "what next" (Jacob, 12 Dec 2026). */
  const isPractice=()=>new URLSearchParams(location.search).get('mode')==='practice';
  function mine(it){return it.opened&&(art?it.type==='article'&&it.slug===art:game?it.type==='puzzle'&&it.game===game&&!!it.practice===isPractice():quizPage?it.type==='quiz':poemPage?it.type==='poem'&&it.slug===poemPage:galleryPage?it.type==='painting'&&it.slug===galleryPage:false)}
  function myStep(s){if(!s)return -1;return s.items.findIndex(it=>!it.done&&!it.skipped&&mine(it))}   /* a skipped step stays skipped, even if the same kind of puzzle is solved somewhere else */
  /* which session step this puzzle page is (the session's start + the step's place), or null outside a session. Once the
     step is done it's the last done step of this kind, so a refresh after solving still names the same step. The games
     keep a finished new puzzle with this tag, and bring it back only for the same step (Jacob, 13 Dec 2026). */
  function stepTag(){const s=session();if(!s||!game)return null;let i=myStep(s);
    if(i<0)for(let j=s.items.length-1;j>=0;j--)if(s.items[j].done&&mine(s.items[j])){i=j;break}
    return i<0?null:s.start+':'+i}

  /* active time: counted only while the page is on screen AND the reader has scrolled, tapped or typed recently,
     so a phone left on the table stops counting. Articles split it into reading and the questions. */
  const IDLE=60000;  /* a minute without a scroll, tap or key and the clock stops */
  let lastInput=performance.now(),act=0,actRead=0,inQs=false,depth=0;
  const before={act:0,read:0};   /* the time already spent on this article on earlier visits (see "your place") */
  ['scroll','pointerdown','keydown','touchstart','wheel','mousemove'].forEach(e=>addEventListener(e,()=>{lastInput=performance.now()},{passive:true,capture:true}));
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)lastInput=performance.now()});
  setInterval(()=>{if(!document.hidden&&performance.now()-lastInput<IDLE){act++;if(!inQs)actRead++;if(art&&depth>=.95&&onScreen()>=15)markRead()}},1000);
  /* read to the end, or the way on pressed at the end ('Skip the questions'): it isn't offered again. Saved there and then and
     without the diary, which is only written when the page closes and not at all with learning off (22 Dec 2026). Just a 1, so
     two devices' copies never differ. */
  function markRead(){if(get('read:'+art)!==1)put('read:'+art,1)}
  const onScreen=()=>act+before.act;
  /* how far down the article they got (0–1), and whether they've reached the questions */
  function watchArticle(){
    const body=document.querySelector('.body'),recall=document.getElementById('recall');
    const measure=()=>{const v=view();if(body){const r=body.getBoundingClientRect();depth=Math.max(depth,clamp((v.bottom-(r.top+scrollY))/Math.max(1,r.height),0,1))}
      if(recall&&recall.getBoundingClientRect().top+scrollY<v.top+(v.bottom-v.top)*.6)inQs=true};
    addEventListener('scroll',measure,{passive:true});viewers.push(measure);measure();
    const box=document.getElementById('rate');if(box)mountRating(box);mountSave()}

  /* ---- your place in an article (Jacob, 22 Dec 2026: leave part-way, come back, and it opens where you were) ----
     af-place:<slug> = {i, f, d, at, act, read}: which paragraph (or question) was at the top of the screen and how far through
     it, not a number of pixels, so it holds on another screen size. d is how much of the article is behind you (0–1). act and read are the seconds spent so far, so reading
     speed is still right when an article is read in two sittings. Forgotten once the article is finished, or when you go
     back to its top; a finished article opens at the top. In the player the page can't scroll itself, so it tells the
     player where to go (place). Until the page has got there nothing is saved over it. */
  const PL='af-place:';
  const placeOf=slug=>{const p=get(PL+slug);return p&&p.i>=0?p:null};
  /* started but not finished (index.json entry): kept out of Choose and Fill my time, and listed under Settings → My data, to pick up
     again when the reader wants (Jacob, 22 Dec 2026). Only from a fifth of the way in: less than that is
     quickly covered again, or was just a scroll, so the article still counts as unread (Jacob). */
  const PART=.2;
  function partRead(a){const p=placeOf(a.slug);return !!p&&(p.d||0)>=PART&&!answered(a)}
  /* a new session starts an article from the beginning unless it's in progress; only Carry on (or a refresh) goes back to a
     place earlier than that (Jacob, 22 Dec 2026: people don't expect to continue unless they pressed Carry on) */
  function freshStart(slug){const p=placeOf(slug);if(p&&(p.d||0)<PART)try{localStorage.removeItem(PL+slug)}catch(e){}}
  let placeOn=false,back=null,placeT=0;
  const marks=()=>[...document.querySelectorAll('.body>*,.q')];
  function placeY(){const el=back&&marks()[back.i];if(!el)return null;const r=el.getBoundingClientRect();return Math.round(r.top+scrollY+r.height*(back.f||0))}
  function dropPlace(){try{if(localStorage.getItem(PL+art)!=null)localStorage.removeItem(PL+art)}catch(e){}}
  function forgetPlace(){placeOn=false;back=null;clearTimeout(placeT);dropPlace()}
  function savePlace(){clearTimeout(placeT);placeT=0;
    if(!placeOn||back||(EMBED&&!VIEW))return;
    const top=view().top+1,m=marks().map(el=>el.getBoundingClientRect());let i=-1;
    m.forEach((r,j)=>{if(r.top+scrollY<=top)i=j});
    if(i<0){dropPlace();return}
    const b=document.querySelector('.body').getBoundingClientRect(),d=+clamp((top-b.top-scrollY)/Math.max(1,b.height),0,1).toFixed(3);
    put(PL+art,{i,d,f:+clamp((top-m[i].top-scrollY)/Math.max(1,m[i].height),0,1).toFixed(3),at:Date.now(),act:onScreen(),read:actRead+before.read})}
  function watchPlace(){
    const n=document.querySelectorAll('.q').length,r=get('recall:'+art);
    if(r&&Object.keys(r).length>=n){dropPlace();return}   /* finished already */
    placeOn=true;back=placeOf(art);
    if(back&&!marks()[back.i])back=null;
    if(back){before.act=back.act||0;before.read=back.read||0;
      /* pictures above the place load first, so they don't push it down the page once you're there */
      const el=marks()[back.i];document.querySelectorAll('img[loading=lazy]').forEach(im=>{if(im.compareDocumentPosition(el)&4)im.loading='eager'});
      const go=()=>{if(back&&!EMBED&&!location.hash)scrollTo({top:placeY(),behavior:'instant'})};
      const there=()=>{go();
        /* it's held there while the page settles, until the reader moves */
        const free=()=>{back=null};['touchstart','pointerdown','wheel','keydown'].forEach(e=>addEventListener(e,free,{once:true,passive:true,capture:true}));setTimeout(free,8000)};
      go();if(document.readyState==='complete')there();else addEventListener('load',()=>setTimeout(there,150),{once:true})}
    const soon=()=>{if(!placeT)placeT=setTimeout(savePlace,500)};
    addEventListener('scroll',soon,{passive:true});viewers.push(soon);
    addEventListener('pagehide',savePlace);document.addEventListener('visibilitychange',()=>{if(document.hidden)savePlace()})}

  function finishStep(secs,extra){
    const s=session(),i=myStep(s);if(i<0)return false;
    Object.assign(s.items[i],extra||{});s.items[i].done=true;s.items[i].secs=secs;put(S,s);return true}
  /* the step after this page's one, or null when the list is done */
  function nextFrom(s,me){if(!s)return null;
    const i=s.items.findIndex((it,j)=>j!==me&&!it.done&&!it.skipped);return i<0?null:{i,it:s.items[i]}}
  /* what the next step is called on a button: "Play Lamplight →", "Next read: History →" */
  function goLabel(n){if(!n)return 'Finish →';return n.it.type==='article'?'Next read: '+n.it.cat+' →':n.it.type==='quiz'?'Take the quiz →':n.it.type==='poem'?'Read the poem →':n.it.type==='painting'?'See the paintings →':'Play '+NAMES[n.it.game]+' →'}
  /* quizzes and poems have their own Explore icons, in /assets/icons/antifeed/ */
  const RIDDLE_ICON='/assets/icons/antifeed/quiz-256.webp?v=2';   /* the question mark, made for the quick quizzes that are gone */
  function stepIcon(it){return it.type==='painting'?'/assets/icons/antifeed/painting-256.webp':it.type==='quiz'||it.type==='poem'?'/assets/icons/antifeed/'+it.type+'-256.webp?v=2':it.type==='article'?'/assets/icons/categories/'+it.cat_slug+'-256.webp':it.game==='riddles'?RIDDLE_ICON:'/assets/icons/games/'+it.game+'-256.webp'}
  /* what a step is called in a heading: the article's topic, "Quick quiz", or the game */
  function stepName(it){return it.type==='article'?it.cat:it.type==='quiz'?'Quick quiz':it.type==='poem'?'A poem':it.type==='painting'?'Paintings':NAMES[it.game]}
  function stepLede(it){
    if(it.type==='article')return stepTitle(it);
    if(it.type==='quiz')return it.qs.length+' questions on things you’ve read: '+it.title+'.';
    if(it.type==='painting')return it.title;
    if(it.type==='poem')return it.title+', by '+it.poet;  /* just the title and poet (Jacob, 12 Dec 2026) */
    if(it.game==='riddles')return 'One at a time, easiest first.';
    if(it.game==='skyline')return (it.practice?'A new city to build.':'Today’s city is ready to build.')+' No luck, just logic.';
    if(it.game==='woodcut')return (it.practice?'A new block to carve.':'Today’s block is ready to carve.')+' No luck, just logic.';
    return (it.practice?'A new street to light.':'Today’s street is waiting to be lit.')+' No luck, just logic.'}
  function goHref(n){return n?stepHref(n.it):'/'}
  /* leaving for the next step: this one counts as finished, the next one as opened */
  function leave(me,n,secs){if(art){markRead();forgetPlace()}const s=session();if(!s)return;
    if(me>=0&&!s.items[me].done){s.items[me].done=true;s.items[me].secs=secs}if(n&&s.items[n.i])s.items[n.i].opened=true;put(S,s)}

  /* the running session's step for this page, for the diary: its estimate and the session it belongs to */
  function stepInfo(){const s=session(),i=myStep(s);return i<0?{}:{est:s.items[i].est,sess:s.start}}
  function trackAccuracy(est,secs){if(est&&secs>0)track('af-est-'+est+'-took-'+to5(secs/60))}
  const artInfo=()=>({slug:art,cat:document.body.dataset.cat||'',words:+document.body.dataset.words||0});
  let artNoted=false;
  /* an article was finished (all three questions answered) */
  function articleDone(est){
    if(!art)return;const secs=onScreen(),read=actRead+before.read,l=log(),info=stepInfo();forgetPlace();
    if(info.est&&before.act)info.est=Math.max(1,Math.round(articleMins({words:artInfo().words})));   /* read in two sittings: the whole time against the whole article */
    if(secs>=20&&learning()){l.articles[art]={secs,est:est||0,at:Date.now()};put(L,l)}  /* skip accidental instant finishes */
    if(secs>=20){note('article',Object.assign(artInfo(),{readSecs:read,qSecs:secs-read,depth:+depth.toFixed(2),end:'finished'},info));artNoted=true}
    if(info.est)trackAccuracy(info.est,secs);
    const pid='a:'+art;earn([[pid,pointsFor.article(artInfo().words)]]);dayBonus();
    finishStep(secs,{pid});
    /* in the player: the last answer opens the way on. An essay with no questions just lets the next step follow below. */
    if(EMBED){const box=document.querySelector('section.next');if(box)box.textContent='';tell({next:1,wait:900,soft:!document.querySelectorAll('.q').length})}}
  /* puzzles solved from Choose or Fill my time, for each game's Stats (Jacob, 22 Dec 2026: Stats only counted the day's puzzle).
     '<game>-extra' = {id: {t ms, h hints, m moves, p fewest possible, l level, at when (since 24 Dec 2026),
     s score, sv the scoring rules it's by (assets/score.js; since 30 Dec 2026)}}, the same fields as '<game>-results', which holds the
     days' puzzles. Kept apart from the diary, so it doesn't depend on the learning switch; solves from before it existed are
     filled in from the diary, whose line ids it shares. Those lines have no fewest possible, so it's given only where the level
     fixes it: Woodcut on Normal (always 15 letters given) and Lamplight since one lamp per block (19 Dec 2026). */
  const oldPar=l=>l.game==='woodcut'&&!l.level?21:l.game==='lamplight'&&l.at>=Date.UTC(2026,11,20)?(l.level===2?20:8):undefined;
  function extraSolves(g){
    const x=get(g+'-extra')||{};let added=false;
    for(const l of diary().lines)if(l.kind==='puzzle'&&l.game===g&&!l.daily&&l.end==='solved'&&!x[l.id]){
      x[l.id]={t:(l.secs||0)*1000,h:l.hints||0,m:l.moves,p:l.par??oldPar(l),l:l.level||0};added=true}
    if(added)put(g+'-extra',x);
    return x}
  /* a puzzle was solved (daily or practice); secs is the game's own play time */
  function puzzleDone(g,secs,o){
    o=o||{};const l=log();const act=o.act>0?Math.round(o.act):undefined;if(secs>0&&learning()){l.puzzles.push({game:g,secs:Math.round(secs),act,at:Date.now()});l.puzzles=l.puzzles.slice(-40);put(L,l)}
    const info=stepInfo();
    const line=secs>0?note('puzzle',Object.assign({game:g,daily:!!o.daily,secs:Math.round(secs),act,moves:o.moves||0,hints:o.hints||0,level:o.level||0,end:'solved',score:o.score,sv:o.sv,par:o.par},info)):null;
    if(!o.daily){const x=extraSolves(g);x[line?line.id:uid()]={t:Math.round((secs||0)*1000),h:o.hints||0,m:o.moves||0,p:o.par,l:o.level||0,s:o.score,sv:o.sv,at:Date.now()};put(g+'-extra',x)}
    /* the game has just added its own day to its solved list, which is right even if midnight has passed since it was opened */
    const pid=o.daily?'p:'+g+':'+((get(g+'-solved')||[]).slice(-1)[0]||todayKey()):'x:'+(line?line.id:uid());
    earn([[pid,pointsFor.puzzle(o.score,o.level)]]);if(o.daily)dayBonus();
    if(info.est)trackAccuracy(info.est,act||secs);
    leftSig='';
    const s=session(),me=myStep(s);
    if(me>=0)finishStep(Math.round(secs),o.score!=null?{pid,score:o.score,cap:o.cap,lv:o.level||0}:{pid,lv:o.level||0});
    /* in the player the finish card stays up with its score (Jacob, 20 Dec 2026: "your puzzle score should be shown to you once
       you've finished a puzzle before moving on"); its Carry on button moves the player on */
    if(EMBED){showGameNext(me);tell({solved:1});return me>=0}
    mountJoin('puzzle');
    if(me<0)return false;
    showGameNext(me);return true}
  /* ---- riddles (Jacob, 1 Jan 2027) ---- the fourth puzzle, in Choose only: a collection to work through, not a puzzle a day.
     A step in the player is a sitting: it counts as done at the first riddle solved, and each one after adds to it (n, and the points in
     pids), until the reader carries on. What's been solved is in 'riddles' (see riddles/index.html). */
  function riddleDone(id,lv,tries,hints){
    const pid='r:'+id,secs=onScreen();earn([[pid,pointsFor.riddle(lv)]]);note('riddle',{riddle:id,level:lv,tries,hints});track('riddle-'+id+'-'+(tries>5?'6plus':tries));
    const r=poemStep();if(!r)return false;
    Object.assign(r.it,{done:true,secs,n:(r.it.n||0)+1,pids:(r.it.pids||[]).concat(pid)});put(S,r.s);return true}
  /* the player's page takes the colour of the riddle on screen */
  function tone(name){tell({tone:name})}
  /* a puzzle left unsolved: the game page is closed, or a new puzzle started, with moves made. Games expose
     SESSION.gameState = () => ({daily, moves, secs, hints, level, solved}). */
  let leftSig='';
  function puzzleLeft(){
    if(!game||typeof window.SESSION.gameState!=='function')return;let st;try{st=window.SESSION.gameState()}catch(e){return}
    if(!st||st.solved||!(st.moves>0))return;
    /* once per state, however often the page hides – and a saved daily puzzle reopened without a move isn't left again */
    const sig=game+(st.daily?'-d'+new Date().toDateString():'-p')+'-'+st.moves;if(sig===leftSig||sig===get('af-left-last'))return;leftSig=sig;put('af-left-last',sig);
    note('puzzle',Object.assign({game,daily:!!st.daily,secs:Math.round(st.secs||0),act:st.act>0?Math.round(st.act):undefined,moves:st.moves,hints:st.hints||0,level:st.level||0,end:'left'},stepInfo()));
    if(!st.daily)track('af-left-puzzle-'+game)}
  /* leaving an article without finishing it this visit: given up part-way, or a re-read */
  function articleLeft(){
    if(!art||artNoted||act<15)return;artNoted=true;
    const again=!!get('recall-score:'+art);
    note('article',Object.assign(artInfo(),{readSecs:actRead,qSecs:act-actRead,depth:+depth.toFixed(2),end:again?'reread':'left'},stepInfo()));
    if(!again)track('af-left-'+(document.body.dataset.cat||'article'))}
  addEventListener('pagehide',()=>{articleLeft();puzzleLeft()});
  /* coming back to the same page (from the back/forward cache) starts a fresh visit */
  addEventListener('pageshow',e=>{if(e.persisted){artNoted=false;before.act+=act;before.read+=actRead;act=actRead=0}});

  /* thumbs up or down under an article's questions: stored per article, changeable, tapping again clears it */
  function mountRating(box){
    const btns=[...box.querySelectorAll('button[data-v]')];
    const show=()=>{const v=(get(R)||{})[art]||0;btns.forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.v===v)))};
    btns.forEach(b=>b.addEventListener('click',()=>{
      const r=get(R)||{},v=r[art]===+b.dataset.v?0:+b.dataset.v;if(v)r[art]=v;else delete r[art];put(R,r);show();
      note('rate',{slug:art,cat:document.body.dataset.cat||'',v});track('rate-'+(v>0?'up':v<0?'down':'clear')+'-'+art)}));
    show()}

  /* the heart that keeps an article in Saved Articles & Poems (/saved/), looking as it does on a poem (Jacob, 25 Dec 2026):
     beside the author's name, and again under the article */
  function mountSave(){
    const by=document.querySelector('article .byline'),end=document.querySelector('article');if(!end)return;
    const st=document.createElement('style');st.textContent='.keep{display:inline-flex;align-items:center;justify-content:center;gap:9px;min-height:44px;padding:0 20px;border:1.5px solid var(--line);border-radius:999px;background:none;color:var(--ink);font:inherit;font-size:15px;font-weight:700;cursor:pointer}.keep:hover{border-color:var(--coral)}.keep svg{width:20px;height:20px;fill:none;color:var(--soft);transition:transform .25s cubic-bezier(.3,1.8,.5,1)}.keep[aria-pressed=true] svg{color:var(--coral);fill:currentColor;transform:scale(1.08)}.keep:focus-visible{outline:3px solid var(--coral);outline-offset:2px}.byline .keep{width:44px;padding:0;margin:-12px -6px -12px 2px;border:0;vertical-align:middle}.keepline{text-align:center;margin:28px 0}@media(prefers-reduced-motion:reduce){.keep svg{transition:none}}';document.head.append(st);
    const make=()=>{const b=document.createElement('button');b.type='button';b.className='keep';
      b.innerHTML='<svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M12 20.300S3.500 15.200 3.500 9.100A4.600 4.600 0 0 1 12 6.700a4.600 4.600 0 0 1 8.500 2.400c0 6.100-8.500 11.200-8.500 11.200Z"/></svg>';
      b.addEventListener('click',()=>{saveArticle(art,!articleSaved(art));show()});return b};
    const top=make(),foot=make(),t=document.createElement('span'),line=document.createElement('p');foot.append(t);line.className='keepline';line.append(foot);
    const show=()=>{const on=String(articleSaved(art));t.textContent=on==='true'?'Saved':'Save this article';for(const b of [top,foot])b.setAttribute('aria-pressed',on)};
    top.setAttribute('aria-label','Save this article');if(by)by.append(' ',top);end.after(line);
    show();addEventListener('strivium:synced',show)}

  /* in a session, the article's closing "Now for the puzzle" box points to the next step instead.
     Following it counts as finishing this article (a re-read's questions are already answered). */
  function mountArticleNext(){
    const s=session(),me=myStep(s);if(me<0)return;
    const box=document.querySelector('section.next');if(!box)return;
    if(EMBED){box.textContent='';const a=document.createElement('a');box.appendChild(a);carry(a,me);
      /* with questions still to answer, the way on is answering them ("once I've finished the questions it unlocks the next
         stage", Jacob, 14 Dec 2026); a quiet link lets a reader skip them */
      const qs=document.querySelectorAll('.q').length;
      if(qs&&!s.items[me].done&&!(Object.keys(get('recall:'+art)||{}).length>=qs)){a.lastChild.textContent='';a.firstChild.textContent='Skip the questions';a.className='afskip'}
      return}
    const n=nextFrom(s,me),h=box.querySelector('h2'),p=box.querySelector('.lede'),a=box.querySelector('a.btn');
    /* a single pick: the way on is back to Explore, to pick the next thing */
    if(s.pick){if(h)h.textContent='Got more time?';if(p)p.textContent=PICK_LINE;
      if(a){a.href='/';a.textContent='Choose what’s next →';a.addEventListener('click',()=>leave(me,null,onScreen()))}return}
    /* the box becomes whatever's next: its icon, its name, its button */
    if(h)h.textContent=n?stepName(n.it):'That’s your list';
    if(p){p.textContent=n?stepLede(n.it):'Nothing left – see how your '+s.mins+' minutes went.';if(n&&(n.it.type==='article'||n.it.type==='poem'))p.style.fontWeight='700'}
    if(n){const img=document.createElement('img');img.src=stepIcon(n.it);img.alt='';img.width=img.height=120;
      img.style.cssText='display:block;width:120px;height:120px;margin:-6px auto 6px';box.prepend(img)}
    if(a){a.href=goHref(n);a.textContent=n&&n.it.type==='article'?'Read →':goLabel(n);a.addEventListener('click',()=>leave(me,nextFrom(session(),me),onScreen()))}}
  /* the offer to join (assets/join.js; Jacob, 26 Dec 2026): at the end of an article, and on a puzzle's finish card. In the player
     the home page shows it instead, between steps. Bump join.js's ?v=N here and in index.html when it changes. */
  function mountJoin(place){
    if(EMBED||get('strivium-account')||document.querySelector('.jn'))return;
    const put=()=>{if(!window.JOIN||!JOIN.wanted()||document.querySelector('.jn'))return;
      const box=place==='puzzle'?document.querySelector('#win .card'):document.querySelector('section.next');if(!box)return;
      const el=JOIN.card(place,place==='puzzle'?{inside:true,dark:game==='lamplight',title:'Keep your scores'}:{});if(place==='puzzle')box.append(el);else box.before(el)};
    if(window.JOIN){put();return}
    const s=document.createElement('script');s.src='/assets/join.js?v=2';s.async=true;s.onload=put;document.head.appendChild(s)}
  /* on a puzzle's finish card, #winNext does the same */
  function showGameNext(me){
    const el=document.getElementById('winNext');if(!el)return;
    const s=session();if(!s&&!EMBED){el.hidden=true;return}
    if(EMBED){carry(el,me);return}  /* in the player: just the way on, under the puzzle's score */
    /* the finish card shows the next step as a small card of its own: icon, what it is, its button */
    const n=nextFrom(s,me);el.href=goHref(n);el.className='afnext';el.hidden=false;
    if(!document.getElementById('afNextCss')){const st=document.createElement('style');st.id='afNextCss';st.textContent=
      '.afnext{display:grid;grid-template-columns:64px minmax(0,1fr);gap:2px 14px;align-items:center;text-align:left;margin:16px auto 0;max-width:380px;padding:10px 16px 10px 10px;border-radius:18px;border:1px solid var(--line);background:var(--bg);color:inherit;text-decoration:none}'+
      '.afnext[hidden]{display:none}.afnext img{grid-row:1/4;width:64px;height:64px}'+
      '.afnext .k{font-size:11px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:var(--soft)}'+
      '.afnext .t{font-weight:700;font-size:16px;line-height:1.3;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}'+
      '.afnext .g{font-weight:700;color:light-dark(#d93d1b,#ff7a5c)}'+
      'body.af-on #winRead{display:none!important}'+
      /* the full-size box on poem and quiz pages, matching the article's "Up next" box */
      '.afnext.big{display:block;text-align:center;max-width:none;margin:40px 0 0;padding:26px 24px 22px;background:var(--panel)}'+
      '.afnext.big img{display:block;width:120px;height:120px;margin:-6px auto 6px}'+
      '.afnext.big .h{display:block;font-family:var(--display);font-weight:800;font-size:28px;line-height:1.1;text-transform:uppercase;letter-spacing:.01em;margin:0 0 6px}'+
      '.afnext.big .p{display:block;color:var(--soft);font-size:15px;margin:0 0 20px}.afnext.big .p.strong{font-weight:700}'+
      '.afnext.big .b{display:inline-block;background:var(--coral,#ff5a36);color:#fff;font-weight:700;font-size:17px;padding:13px 26px;border-radius:999px}'+
      '@media (max-width:520px){.afnext.big{padding:22px 16px 18px;margin-left:-6px;margin-right:-6px}}';  /* one way on from the finish card, not two */
      document.head.appendChild(st)}
    document.body.classList.add('af-on');el.textContent='';
    if(s.pick){el.href='/';el.onclick=()=>leave(me,null,0);
      if(!game){el.classList.add('big');const h=document.createElement('span'),p=document.createElement('span'),b=document.createElement('span');h.className='h';p.className='p';b.className='b';
        h.textContent='Got more time?';p.textContent=PICK_LINE;b.textContent='Choose what’s next →';el.append(h,p,b);return}
      const k=document.createElement('span'),t=document.createElement('span'),g=document.createElement('span');k.className='k';t.className='t';g.className='g';
      k.textContent='Got more time?';t.textContent='Pick what’s next';g.textContent='Choose →';el.append(k,t,g);el.style.gridTemplateColumns='1fr';return}
    /* on a page of its own (a poem, a quick quiz) "Up next" is the same box as at the end of an article: icon centred
       above, what it is, then the button. Only a puzzle's finish card, a smaller box, keeps the compact card with the
       icon on the left (Jacob, 12 Dec 2026). */
    if(!game){el.classList.add('big');
      if(n){const img=document.createElement('img');img.src=stepIcon(n.it);img.alt='';img.width=img.height=120;el.appendChild(img)}
      const h=document.createElement('span'),p=document.createElement('span'),b=document.createElement('span');h.className='h';p.className='p';b.className='b';
      h.textContent=n?stepName(n.it):'That’s your list';
      p.textContent=n?stepLede(n.it):'Nothing left – see how your '+s.mins+' minutes went.';if(n&&(n.it.type==='article'||n.it.type==='poem'))p.classList.add('strong');
      b.textContent=n&&n.it.type==='article'?'Read →':goLabel(n);
      el.append(h,p,b);el.onclick=()=>leave(me,nextFrom(session(),me),0);return}
    if(n){const img=document.createElement('img');img.src=stepIcon(n.it);img.alt='';el.appendChild(img)}
    const k=document.createElement('span'),t=document.createElement('span'),g=document.createElement('span');k.className='k';t.className='t';g.className='g';
    k.textContent=n?'Up next · '+stepName(n.it):'Your list is done';
    t.textContent=n?(n.it.type==='poem'&&n.it.poet?n.it.title+', by '+n.it.poet:stepTitle(n.it)):'See how your '+s.mins+' minutes went';  /* a poem names its poet too (Jacob, 13 Dec 2026) */
    g.textContent=n?(n.it.type==='article'?'Read →':n.it.type==='quiz'?'Start →':n.it.type==='poem'?'Read →':'Play →'):'Finish →';
    el.append(k,t,g);if(!n)el.style.gridTemplateColumns='1fr';
    el.onclick=()=>leave(me,nextFrom(session(),me),0)}

  /* where a session has got to, in items rather than minutes ("Item", not "Step": they aren't steps, Jacob, 14 Dec 2026): no countdown, it's not a race (Jacob, 12 Dec 2026) */
  function stepOf(s,i){return 'Item '+(i+1)+' of '+s.items.length}
  /* in a session, an article's header "Today's puzzle →" becomes the step it is, linking back to the list (Jacob, 11 Dec 2026;
     steps instead of "About N min left" since 12 Dec). The wordmark goes back to the list too (mountSessionStay). */
  function mountJourneyHeader(){
    const s=session(),i=myStep(s);if(!s||!(art||quizPage||poemPage||galleryPage)||i<0)return;
    const top=document.querySelector('.bar .to-puzzle');if(!top)return;
    top.hidden=false;top.href='/';top.classList.add('af-left');
    /* one thing picked in Explore (Jacob, 20 Dec 2026): no "Item 1 of 1", just the way back to pick the next */
    if(s.pick){top.textContent='What’s next →';top.setAttribute('aria-label','Back to Strivium, to choose what’s next');return}
    top.textContent=stepOf(s,i);top.setAttribute('aria-label',stepOf(s,i)+' – back to your list')}

  /* once a session is running, its pages keep you in it (Jacob, 13 Dec 2026, replacing the 11 Dec "wordmark always goes to
     Daily"): on a page that's a session step, the Strivium wordmark goes back to the list */
  function mountSessionStay(){
    const s=session();if(!s)return;
    if(game?myStep(s)<0&&!s.items.some(mine):!(art||quizPage||poemPage||galleryPage)||myStep(s)<0)return;
    /* a thing picked for yourself (Choose) keeps the level slider (Jacob, 20 Dec 2026); today's puzzle
       and a Fill my time puzzle are part of a run, so they don't */
    {const i=myStep(s),it=i>=0?s.items[i]:null;if(!s.pick||(it&&it.from!=='pick'))document.body.classList.add('af-step')}
    const wm=document.querySelector(game?'#backBtn':'a.brand');if(!wm)return;
    wm.href='/';const sr=wm.querySelector('.sr'),lb='Back to Strivium';if(sr)sr.textContent=lb;
    else wm.setAttribute('aria-label','Strivium – '+lb.toLowerCase())}

  /* Strivium Daily, outside a session (Jacob, 11 Dec 2026): the "what next" after an article or a puzzle points to the
     other Daily item until both are done, in either order, and then to Explore instead.
     Today's game: keep ROTATION in step with the home page, the games, send_daily_email.py and build_articles.py. */
  const ROTATION=['skyline','lamplight'],WOOD_FROM=22;  /* from No. 22 (Sun 20 Dec 2026): Woodcut, Lamplight, Skyline, … (Jacob, 19 Dec) */
  function todayKey(){const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
  function gameFor(no){return no>=WOOD_FROM?['woodcut','lamplight','skyline'][(no-WOOD_FROM)%3]:ROTATION[((no-1)%2+2)%2]}
  function todaysGame(){const d=new Date(),n=Math.round((Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())-Date.UTC(2026,10,29))/864e5);
    return gameFor(n+1)}
  function puzzleSolvedToday(){return (get(todaysGame()+'-solved')||[]).includes(todayKey())}
  /* a = today's entry from /articles/index.json; read = all its questions answered */
  function articleRead(a){if(!a)return false;const r=get('recall:'+a.slug);return !!r&&Object.keys(r).length>=(a.questions??3)}
  function dailyDone(a){return !!a&&puzzleSolvedToday()&&articleRead(a)}
  const AF_LINE='Got more time? Choose what’s next →';
  const PICK_LINE='Pick an article, a puzzle or a poem – whatever suits the time you have.';
  const PLAY={skyline:['Today’s city is ready to build. No luck, just logic.','Play Skyline →'],
    lamplight:['Today’s street is waiting to be lit. No luck, just logic.','Play Lamplight →'],
    woodcut:['Today’s block is ready to carve. No luck, just logic.','Play Woodcut →']};   /* as in build_articles.py */
  /* on an article, outside a session: "Now for the puzzle" is built with the puzzle of the day the article ran, so on an
     older article it's pointed at today's instead. Once today's puzzle is solved, the closing "Now for the puzzle" box points on instead –
     to Explore on today's article (or on an older one once today's is read), else to today's article */
  function mountDailyNext(){
    if(session()&&myStep(session())>=0)return;
    const box=document.querySelector('section.next');if(!box)return;
    const play=box.querySelector('a.btn[href*="utm_source=article"]'),g=todaysGame();
    if(play){play.href='/'+g+'/?utm_source=article';play.textContent=PLAY[g][1];
      const p=box.querySelector('.lede');if(p)p.textContent=PLAY[g][0]}
    if(!puzzleSolvedToday())return;
    fetch('/articles/index.json',{cache:'no-cache'}).then(r=>r.ok?r.json():[]).then(list=>{
      const a=list.find(x=>x.date===todayKey());if(!a)return;
      const h=box.querySelector('h2'),p=box.querySelector('.lede'),btn=box.querySelector('a.btn');
      if(a.slug===art||articleRead(a)){
        if(h)h.textContent='Got more time?';
        if(p)p.textContent=PICK_LINE;
        if(btn){btn.href='/';btn.textContent='Choose what’s next →';btn.addEventListener('click',()=>track('antifeed-after-daily'))}
      }else{
        if(h)h.textContent='Now for today’s read';
        if(p){p.textContent=a.title;p.style.fontWeight='700'}
        if(btn){btn.href='/articles/'+a.slug+'/';btn.textContent='Read →'}
      }}).catch(()=>{})}

  /* games open straight into a practice puzzle with ?mode=practice */
  const practice=new URLSearchParams(location.search).get('mode')==='practice';

  /* ---- quick quizzes in Explore (Jacob, 12 Dec 2026) ----
     Every article has a small bank of fun general-knowledge questions in /quiz/bank.json, the same ones the weekly quiz
     is written from. A quiz step only asks about articles this reader has read on this device, and never about this
     week's articles (weeks run Monday to Sunday), so the Saturday quiz is still new to them. Questions answered right
     aren't asked again; ones answered wrong can come back a day later. */
  const QZ='af-quiz',QUIZ_MAX=5,QUIZ_MIN=3;
  /* an article's three questions are all answered on this device (index.json entry) */
  function answered(a){const s=get('recall:'+a.slug);return !!s&&Object.keys(s).length>=(a.questions??3)}
  /* thumbs per article, or nothing when learning is off */
  const ratings=()=>learning()?get(R)||{}:{};
  /* topic scores from the reading diary: +1 for each article finished, +2 for a thumbs up, −3 for a thumbs down,
     −1 for each one left before halfway. Higher scores come first among unread articles. Nothing when learning is off.
     Used by Explore's list and the My data tab in Settings. */
  function affinity(list){const c={};if(!learning())return c;
    const add=(k,v)=>{if(k)c[k]=(c[k]||0)+v},r=ratings();
    for(const a of list){if(answered(a))add(a.cat_slug,1);if(r[a.slug])add(a.cat_slug,r[a.slug]>0?2:-3)}
    for(const l of lines())if(l.kind==='article'&&l.end==='left'&&l.depth<.5)add(l.cat,-1);
    return c}
  /* read = its questions answered, its end reached, or most of it read (the diary, for reads from before read:<slug>). An empty
     answer sheet is an article finished while it had no questions (Woolf's got them later). Opening it again and leaving
     near the top doesn't make it unread. */
  function wasRead(a){
    if(answered(a)||get('read:'+a.slug)===1)return true;
    const r=get('recall:'+a.slug);if(r&&!Object.keys(r).length)return true;
    return diary().lines.some(l=>l.kind==='article'&&l.slug===a.slug&&(l.end==='finished'||l.depth>=.6))}
  /* an article that has come up and wasn't read (skipped, say) stays unread, but waits behind the ones that haven't come up yet,
     longest ago first (Jacob, 22 Dec 2026: every ~5 min in Choose was the same article) */
  const OF='af-offered';
  function offered(slug){const o=get(OF)||{};o[slug]=Date.now();put(OF,o)}
  function byOffered(list){const o=get(OF)||{};return [...list].sort((a,b)=>(o[a.slug]||0)-(o[b.slug]||0))}
  function weekStart(){const d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()-((d.getDay()+6)%7));
    return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
  const quizSeen=()=>get(QZ)||{};
  /* up to five questions for a quiz step, or null when there aren't at least three to ask.
     list = /articles/index.json, bank = /quiz/bank.json. Fresh questions first, then ones got wrong over a day ago;
     at most two from any one article while others have some left, then shown grouped by article, oldest first,
     so a follow-up stays beside the question it builds on. */
  function pickQuiz(list,bank,seed){
    if(!bank||!bank.articles)return null;
    const ws=weekStart(),seen=quizSeen(),now=Date.now();
    const arts=list.filter(a=>a.date<ws&&bank.articles[a.slug]&&wasRead(a)).sort((a,b)=>a.date<b.date?-1:1);
    const avail=a=>bank.articles[a.slug].qs.filter(q=>!seen[q.id]),retry=a=>bank.articles[a.slug].qs.filter(q=>seen[q.id]&&!seen[q.id].ok&&now-seen[q.id].at>864e5);
    let rnd=(seed||now)%2147483647||1;const rand=()=>(rnd=rnd*16807%2147483647)/2147483647;
    const pool=arts.map(a=>({a,qs:avail(a).concat(retry(a))})).filter(x=>x.qs.length);
    for(let i=pool.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]]}
    const pick=new Map();let n=0;
    for(const cap of [2,99])for(const x of pool){const have=pick.get(x.a)||[];
      while(n<QUIZ_MAX&&have.length<Math.min(cap,x.qs.length)){have.push(x.qs[have.length]);n++}if(have.length)pick.set(x.a,have)}
    if(n<QUIZ_MIN)return null;
    const used=arts.filter(a=>pick.has(a)),order=a=>bank.articles[a.slug].qs.map(q=>q.id);
    const qs=used.flatMap(a=>pick.get(a).sort((p,q)=>order(a).indexOf(p.id)-order(a).indexOf(q.id)).map(q=>q.id));
    const names=used.map(a=>bank.articles[a.slug].topic);
    const title=names.length>3?names.slice(0,3).join(' · ')+' and more':names.join(' · ');  /* topic names as written: some are proper nouns */
    return {type:'quiz',qs,arts:used.map(a=>a.slug),title,cat_slug:used[0].cat_slug,est:Math.max(1,Math.round(qs.length*.4))}}
  /* the quiz page: one question answered (kept with the step, so a refresh carries on), and the quiz finished */
  function quizAnswer(id,ok){const s=quizSeen();s[id]={at:Date.now(),ok:!!ok};put(QZ,s)}
  function quizDone(right,n){
    const secs=onScreen(),info=stepInfo();
    note('quiz',Object.assign({n,right,secs},info));track('af-quiz-'+right+'-of-'+n);
    if(info.est)trackAccuracy(info.est,secs);
    const s=session(),me=myStep(s);if(me<0)return false;s.items[me].right=right;put(S,s);finishStep(secs);
    if(EMBED){tell({next:1,wait:1500});return true}
    showGameNext(me);return true}
  function quizStep(){const s=session();if(!s)return null;let i=myStep(s);if(i<0)for(let j=s.items.length-1;j>=0;j--)if(mine(s.items[j])){i=j;break}
    return i<0?null:{s,i,it:s.items[i]}}
  function quizSave(ans){const s=session(),i=myStep(s);if(i<0)return;s.items[i].ans=ans;put(S,s)}

  /* ---- poems in Explore (Jacob, 12 Dec 2026) ----
     Public-domain poems from /poems/poems.json, as a short breather between other steps: never in Daily, never quizzed.
     None in sessions under 10 minutes, one in most, two from 30 minutes and three from an hour. A poem is never the
     first or last step. Unread poems first (oldest-read next, once all are read); seasonal ones only in season. A reader
     who skips or thumbs down poems more often than they like them gets at most one per session. */
  const PM='af-poems';
  const poemSeen=()=>get(PM)||{};
  /* a poem's minutes: its words at this reader's speed, doubled because poetry is read slower */
  function poemMins(p,m){m=m||model();return Math.max(1,Math.round(p.words*2/m.wpm))}
  function inSeason(p,d){d=d||new Date();const mo=d.getMonth(),day=d.getDate();
    if(p.season==='christmas')return (mo===11)||(mo===0&&day<=6);
    if(p.season==='winter')return mo>=10||mo<=1;return true}
  const lightPlaces=mins=>mins<10?0:mins<30?1:mins<60?2:3;
  function poemsWanted(mins){
    if(!poemsOn())return 0;  /* switched off in Settings */
    let n=lightPlaces(mins);
    const seen=poemSeen(),v=Object.values(seen),up=v.filter(x=>x.v>0).length,down=v.filter(x=>x.v<0).length;
    const skips=lines().filter(l=>l.kind==='session').reduce((k,l)=>k+(l.items||[]).filter(i=>i.type==='poem'&&i.state==='skipped').length,0);
    if(down+skips>up+1)n=Math.min(n,1);return n}
  /* up to n poems for a session (data = /poems/poems.json), as session steps */
  function pickPoems(data,n,seed){
    if(!data||!data.poems||!n)return [];
    const seen=poemSeen(),m=model();
    let rnd=(seed||Date.now())%2147483647||1;const rand=()=>(rnd=rnd*16807%2147483647)/2147483647;
    const ok=data.poems.filter(p=>inSeason(p)&&!((seen[p.slug]||{}).v<0));
    const fresh=ok.filter(p=>!seen[p.slug]).map(p=>[rand(),p]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]);
    const old=ok.filter(p=>seen[p.slug]).sort((a,b)=>seen[a.slug].at-seen[b.slug].at);
    return fresh.concat(old).slice(0,n).map(p=>({type:'poem',slug:p.slug,title:p.title,poet:p.poet,est:poemMins(p,m)}))}
  /* the poem page: the poem was read (the reader pressed on), or rated */
  function poemDone(slug,words){
    const secs=onScreen(),info=stepInfo(),seen=poemSeen();
    seen[slug]=Object.assign(seen[slug]||{},{at:Date.now()});put(PM,seen);
    note('poem',Object.assign({slug,secs},info));track('af-poem-'+slug);
    const pid='v:'+slug+':'+todayKey();earn([[pid,pointsFor.poem(words)]]);return finishStep(secs,{pid})}
  function poemRate(slug,v){const seen=poemSeen(),p=seen[slug]||{at:Date.now()};if(v)p.v=v;else delete p.v;seen[slug]=p;put(PM,seen);
    note('rate',{poem:slug,v});track('rate-'+(v>0?'up':v<0?'down':'clear')+'-poem-'+slug)}
  function poemStep(){const s=session();if(!s)return null;let i=myStep(s);if(i<0)for(let j=s.items.length-1;j>=0;j--)if(mine(s.items[j])){i=j;break}
    return i<0?null:{s,i,it:s.items[i]}}
  /* ---- paintings (Jacob, 22 Dec 2026) ----
     Four works by one painter on one wall, from /paintings/paintings.json. Picked in Choose, or placed between steps by Fill my
     time (never in Today). A painter not seen yet comes first, then the one seen longest ago. */
  const PT='af-paintings';
  const gallerySeen=()=>get(PT)||{};
  function pickGallery(data,had){
    const all=((data||{}).galleries||[]).filter(g=>!had||!had.has(g.slug)),seen=gallerySeen();if(!all.length)return null;
    const fresh=all.filter(g=>!seen[g.slug]);
    const g=fresh.length?fresh[Math.floor(Math.random()*fresh.length)]:[...all].sort((a,b)=>seen[a.slug].at-seen[b.slug].at)[0];
    return {type:'painting',slug:g.slug,title:g.painter,est:3}}
  /* the light steps for a Fill my time session (Jacob, 22 Dec 2026: "make sure that paintings will come up"): poems and paintings
     share the places poems had, taking turns, starting with whichever kind wasn't the last one placed (last). At most one
     painter under an hour and two from an hour. With one kind switched off in Settings the other takes its turns. */
  function pickLights(poemData,artData,mins,last){
    const poems=pickPoems(poemData,poemsWanted(mins),Date.now()),had=new Set(),out=[];
    let pics=paintingsOn()?(mins<60?1:2):0,pic=last!=='painting';
    for(let n=lightPlaces(mins);n>0;n--){
      const g=pics&&(pic||!poems.length)?pickGallery(artData,had):null;
      if(g){out.push(g);had.add(g.slug);pics--;pic=false}
      else if(poems.length){out.push(poems.shift());pic=true}
      else break}
    return out}
  function galleryDone(slug){
    const secs=onScreen(),info=stepInfo(),seen=gallerySeen();seen[slug]={at:Date.now()};put(PT,seen);
    note('painting',Object.assign({slug,secs},info));track('af-painting-'+slug);
    const pid='g:'+slug+':'+todayKey();earn([[pid,EACH]]);return finishStep(secs,{pid})}
  /* a reader's own gallery (Jacob, 22 Dec 2026): each painting they save is a key of its own, saved-painting:<gallery>/<work> =
     {at, on}. Taking one down keeps the key with on:0, so the newest choice reaches their other devices (account.js, NEWEST). */
  const SP='saved-painting:';
  const paintingSaved=id=>!!(get(SP+id)||{}).on;
  function savePainting(id,on){put(SP+id,{at:Date.now(),on:on?1:0});track('painting-'+(on?'saved':'unsaved'))}
  /* poems kept the same way (Jacob, 24 Dec 2026): saved-poem:<slug> = {at,on}, listed at /saved/ */
  const SM='saved-poem:';
  const poemSaved=slug=>!!(get(SM+slug)||{}).on;
  function savePoem(slug,on){put(SM+slug,{at:Date.now(),on:on?1:0});track('poem-'+(on?'saved':'unsaved'))}
  /* and articles: saved-article:<slug> = {at,on}, listed there too */
  const SA='saved-article:';
  const articleSaved=slug=>!!(get(SA+slug)||{}).on;
  function saveArticle(slug,on){put(SA+slug,{at:Date.now(),on:on?1:0});track('article-'+(on?'saved':'unsaved'))}
  /* both, latest first: [{kind: 'article' or 'poem', slug}] */
  function savedReading(){const out=[];
    for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i),p=k.startsWith(SA)?SA:k.startsWith(SM)?SM:0,v=p&&get(k);if(v&&v.on)out.push({kind:p===SA?'article':'poem',slug:k.slice(p.length),at:v.at||0})}
    return out.sort((a,b)=>b.at-a.at)}
  /* the ids of the saved ones, latest first */
  function savedPaintings(){const out=[];
    for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k.startsWith(SP)){const v=get(k);if(v&&v.on)out.push([v.at||0,k.slice(SP.length)])}}
    return out.sort((a,b)=>b[0]-a[0]).map(x=>x[1])}
  /* "Next" on the poem page counts as having read it */
  function poemNext(me,slug,words){poemDone(slug,words);const n=nextFrom(session(),me);leave(me,n,0);return goHref(n)}

  /* ---- the end of a session: shared by the list (/explore/) and the player (/explore/play/) ----
     endSession marks it ended once and writes it to the reading diary: what was picked, when, how much was used, and how
     each step went. endLine is the sentence under "That's your N minutes." */
  function endSession(s,why){
    if(s.ended)return s;s.ended=Date.now();s.why=why;put(S,s);if(!s.pick)track('time-end-'+why+'-'+s.mins);
    const d=new Date(s.start);
    note('session',{sess:s.start,...(s.pick?{pick:1}:{}),mins:s.mins,hour:d.getHours(),dow:d.getDay(),used:Math.round(Math.min(s.mins,(s.ended-s.start)/6e4)*10)/10,why,
      items:s.items.map(it=>({type:it.type,...(it.type==='quiz'?{n:it.qs.length,right:it.right}:it.slug?{slug:it.slug,cat:it.cat_slug}:{game:it.game,daily:!it.practice}),est:it.est,
        secs:it.secs||0,state:it.done?'done':it.skipped?'skipped':it.opened?'opened':'not reached'}))});
    if(!s.pick)s.items.forEach(it=>{if(it.skipped)track('af-skip-'+(it.type==='poem'||it.type==='painting'?it.type:it.cat_slug||it.game))});
    return s}
  function endLine(s){
    const arts=s.items.filter(i=>i.done&&i.type==='article').length,puz=s.items.filter(i=>i.done&&i.type==='puzzle').length,qz=s.items.filter(i=>i.done&&i.type==='quiz'),pm=s.items.filter(i=>i.done&&i.type==='poem').length;
    const bits=[];if(arts)bits.push(arts+(arts>1?' articles':' article')+' read');if(puz)bits.push(puz+(puz>1?' puzzles':' puzzle')+' solved');
    if(qz.length)bits.push(qz.length>1?qz.length+' quizzes done':'a quiz'+(qz[0].right!=null?' ('+qz[0].right+' out of '+qz[0].qs.length+')':''));
    if(pm)bits.push(pm>1?pm+' poems':'a poem');
    const pt=s.items.filter(i=>i.done&&i.type==='painting').length;if(pt)bits.push(pt>1?pt+' painters':'a painter');
    return bits.length?bits.join(', ').replace(/^./,c=>c.toUpperCase())+'. Go and enjoy the rest of your day.':'Go and enjoy the rest of your day.'}

  window.SESSION={riddleDone,tone,RIDDLE_ICON,offered,byOffered,extraSolves,pointsFor,earn,dayBonus,POINTS:PT_KEY,pickLights,paintingsOn,paintingSaved,savePainting,savedPaintings,poemSaved,savePoem,articleSaved,saveArticle,savedReading,pickGallery,gallerySeen,galleryDone,galleryStep:poemStep,placeOf,partRead,freshStart,gameFor,todaysGame,EMBED,whenSeen,endSession,endLine,stepOf,stepTag,pickPoems,poemsWanted,poemMins,poemDone,poemRate,poemStep,poemSeen,poemNext,nextFrom,goLabel,pickQuiz,quizAnswer,quizDone,wasRead,quizStep,quizSave,wasRead,weekStart,stepName,session,log,minsLeft,timeUp,stepHref,stepIcon,stepKicker,stepTitle,articleDone,puzzleDone,puzzleLeft,practice,showGameNext,get,put,dailyDone,AF_LINE,
    note,lines,diary,model,articleMins,playClock,puzzleMins,puzzleLevel,PUZ_DEF,learning,prefs,setPref,topicOn,poemsOn,quizOn,answered,ratings,affinity,level,setLevel,track,to5,median,clamp,KEY:S,LOG:L,DIARY:D,RATINGS:R,PREFS:PR,gameState:null};
  /* on Skyline and Lamplight, the finish card's next-step card is set up as soon as the page loads, so it is still there
     after a refresh (or when the day's puzzle was already solved), not only straight after a solve */
  function mountGameNext(){const s=session();if(!s||!game||EMBED)return;const me=myStep(s);if(me<0&&!s.items.some(mine))return;showGameNext(me)}
  {const go=mountSessionStay;if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',go);else go()}
  if(game){const go=mountGameNext;if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',go);else go()}
  if(quizPage||poemPage||galleryPage){const go=mountJourneyHeader;if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',go);else go()}
  if(art){const go=()=>{mountArticleNext();mountDailyNext();mountJourneyHeader();watchArticle();watchPlace();mountJoin('article')};if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',go);else go()}
})();
/* Accounts (20 Dec 2026): a signed-in reader's progress syncs across devices. Only readers who have signed in load assets/account.js,
   so everyone else's pages stay exactly as light as before. Bump its ?v=N here (and on /settings/ and /reading/) when it changes. */
(function(){try{if(!window.ACCOUNT&&localStorage.getItem('strivium-account')){const s=document.createElement('script');s.src='/assets/account.js?v=15';s.async=true;document.head.appendChild(s)}}catch(e){}})();

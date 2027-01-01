/* Explore, pick it yourself (Jacob, 20 Dec 2026): Article | Puzzle | Glimpse (was Vignette until 22 Dec), then a second row (Short/Medium/Long, a game, or
   Poem/Painting). Short is under 900 words, Medium 900 to 1,199, Long 1,200 and over (Jacob, 26 Dec 2026, replacing Shorter/Longer). Poems and paintings share one button, as the short things (Jacob, 22 Dec 2026). Shared by the Explore tab (index.html, the first choice) and the player (/explore/play/), where the same
   choice comes back underneath each finished thing ("once you've completed that, it scrolls down again and asks what you
   want to do next"). Needs assets/session.js first. Bump ?v=N wherever it's loaded when this file changes.

   A run of picks is one session in af-session with pick:1: each pick is added to its items, so the reading diary, time
   estimates and the player's recap work as they do for a timed list. */
(function(){
  const S=window.SESSION;if(!S)return;
  const {get,put,KEY}=S;
  const ymd=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  const toMin=m=>Math.max(1,Math.round(m));
  const artMins=(a,m)=>toMin(S.articleMins(a,m));
  const puzzleMins=(g,daily)=>toMin(S.puzzleMins(g,S.puzzleLevel(g,daily)));

  let LIST=null,LIBRARY=null,POEMS=null,ART=null;
  const j=u=>fetch(u,{cache:'no-cache'}).then(x=>x.ok?x.json():null).catch(()=>null);
  let ready=null;
  function load(){return ready||(ready=Promise.all([j('/articles/index.json').then(l=>LIST=l||[]),j('/articles/library.json').then(l=>LIBRARY=l||[]),j('/poems/poems.json').then(d=>POEMS=d),j('/paintings/paintings.json').then(d=>ART=d)]))}

  /* the three lengths, shared with Fill my time (assets/fill.js): [name, label, from this many words] */
  const LENGTHS=[['short','Short',0],['medium','Medium',900],['long','Long',1200]];
  const lengthOf=a=>LENGTHS.filter(l=>(a.words||0)>=l[2]).pop()[0];
  /* what may be offered at all: not "unoffered" (over the word limit or taken out by hand, set by build_articles.py), and Christmas pieces
     only from 1 December to 6 January, as with poems */
  const offerable=a=>{if(a.unoffered)return false;if(a.season!=='christmas')return true;const d=new Date(),m=d.getMonth();return m===11||(m===0&&d.getDate()<=6)};
  /* about 20 favourites ("favourite: true" in an essay's front matter) come up more often: mixed in with the rest, not one after another, so
     someone who has done 35 to 40 articles has met most of them (Jacob, 26 Dec 2026). After any other article a favourite comes next; after a
     favourite, another only one time in three, and never three in a row. list is unread articles in the order they'd be offered. A favourite that has already come up and
     was skipped keeps its place at the back. Today's article, if it leads the list, still does. */
  const AGAIN=1/3;
  function mixFavourites(list,daily){
    const o=get('af-offered')||{},isFav=a=>!!a.favourite&&!o[a.slug],lead=daily&&list[0]===daily?[daily]:[];
    const pool=list.slice(lead.length),favs=pool.filter(isFav),rest=pool.filter(a=>!isFav(a)),out=[];
    /* how many favourites in a row have just come up */
    const all=new Set((LIBRARY||[]).filter(a=>a.favourite).map(a=>a.slug)),latest=Object.keys(o).sort((a,b)=>o[b]-o[a]);
    let run=lead.length?0:latest.findIndex(x=>!all.has(x));if(run<0)run=latest.length;
    while(favs.length&&rest.length){const f=!run||(run<2&&Math.random()<AGAIN);run=f?run+1:0;out.push((f?favs:rest).shift())}
    return [...lead,...out,...favs,...rest]}
  const OPTS={
    article:LENGTHS.map(l=>[l[0],l[1]]),
    puzzle:[['skyline','Skyline'],['lamplight','Lamplight'],['woodcut','Woodcut'],['riddles','Riddles'],['random','Random']],
    short:[['poem','Poem'],['painting','Painting']]};
  const ROW={article:'Short, medium or long',puzzle:'Which puzzle',short:'A poem or a painting'};
  const ICON={skyline:'games/skyline-256.webp',lamplight:'games/lamplight-256.webp',woodcut:'games/woodcut-256.webp',riddles:'antifeed/quiz-256.webp?v=2',poem:'antifeed/poem-256.webp?v=2',painting:'antifeed/painting-256.webp'};
  const KINDS=[['article','Article','/assets/icons/antifeed/article-256.webp'],['puzzle','Puzzle','/assets/icons/games/woodcut-256.webp'],['short','Glimpse','/assets/icons/antifeed/poem-painting-256.webp']];

  /* things already in this run of picks aren't offered again */
  function taken(){const s=S.session();return s&&s.pick?s.items:[]}

  /* an article of the length picked: today's if it's unread, then unread ones: Aeon's essays, back issues, then the rest of the library, favourite
     topics first in each, the ones never offered before those that were. Never one they've read: with none left unread there's nothing to give (Jacob, 22 Dec 2026) */
  function pickArticle(b){
    const key=ymd(new Date()),p=S.model(),list=LIST||[],aff=S.affinity(list),readDone=S.wasRead;
    const had=new Set(taken().filter(x=>x.type==='article').map(x=>x.slug)),ok=a=>offerable(a)&&lengthOf(a)===b&&!had.has(a.slug)&&!S.partRead(a);   /* articles in progress wait in Settings → My data (Jacob, 22 Dec 2026) */
    const live=list.filter(a=>a.date<=key&&S.topicOn(a.cat_slug)&&ok(a)),daily=live.find(a=>a.date===key);
    const lib=(LIBRARY||[]).filter(a=>S.topicOn(a.cat_slug)&&ok(a)),mix=a=>{let h=0;for(const c of a.slug+key)h=(h*31+c.charCodeAt(0))|0;return h};
    /* The short modern essays (Aeon, The Public Domain Review) come first, then Today's back issues, then the rest of the library (Jacob, 23 Dec 2026) */
    const fresh=lib.filter(a=>!readDone(a)).sort((a,b)=>(aff[b.cat_slug]||0)-(aff[a.cat_slug]||0)||mix(a)-mix(b));
    const a=mixFavourites(S.byOffered([...(daily&&!readDone(daily)?[daily]:[]),...fresh.filter(a=>a.source),
      ...live.filter(a=>a!==daily&&!readDone(a)).sort((a,b)=>(aff[b.cat_slug]||0)-(aff[a.cat_slug]||0)||(b.date>a.date?1:-1)),
      ...fresh.filter(a=>!a.source)]),daily)[0];
    if(!a)return null;
    return {type:'article',slug:a.slug,kind:a===daily?'today':'new',title:a.title,questions:a.questions,cat:a.category,cat_slug:a.cat_slug,est:artMins(a,p),read_mins:a.read_mins}}
  /* the game picked, or a random one (not the last one picked, if it can help it). Today's puzzle if it's that game, still
     unsolved and not already played in this run, so it counts for the streak; otherwise a new one at the reader's level */
  function pickPuzzle(g){
    /* riddles can come up at random until they've all been solved or shown */
    if(g==='random'){const last=get('af-last-game'),all=['skyline','lamplight','woodcut',...((get('riddles-place')||{}).left===0?[]:['riddles'])].filter(x=>x!==last);g=all[Math.floor(Math.random()*all.length)]}
    const todays=S.todaysGame(),solved=(get(g+'-solved')||[]).includes(ymd(new Date()));
    const daily=g===todays&&!solved&&!taken().some(x=>x.type==='puzzle'&&x.game===g&&!x.practice);put('af-last-game',g);
    return {type:'puzzle',game:g,practice:!daily,est:puzzleMins(g,daily)}}
  /* a poem: unread first (then the longest-unread), in season, none thumbed down, none already in this run if there's another */
  function pickPoem(){
    const had=new Set(taken().filter(x=>x.type==='poem').map(x=>x.slug)),all=S.pickPoems(POEMS,99,Date.now());
    return all.find(x=>!had.has(x.slug))||all[0]||null}
  /* a painter: one not in this run if there is one */
  function pickPainting(){return S.pickGallery(ART,new Set(taken().filter(x=>x.type==='painting').map(x=>x.slug)))||S.pickGallery(ART)}
  async function pick(k,v){await load();return k==='article'?pickArticle(v):k==='puzzle'?pickPuzzle(v):v==='painting'?pickPainting():pickPoem()}

  /* add a pick to the running run of picks (or start one): anything left unfinished before it counts as skipped.
     Returns the session and the new item's place in it. */
  function add(it){
    let s=S.session();
    if(s&&!s.pick){S.endSession(s,'stop');s=null}
    if(!s)s={v:1,pick:1,mins:0,over:0,start:Date.now(),items:[]};
    s.items.forEach(x=>{if(!x.done&&!x.skipped)x.skipped=true});
    s.items.push(it);s.mins=Math.round(s.items.reduce((t,x)=>t+(x.est||0),0));put(KEY,s);
    S.track('explore-pick-'+it.type+'-'+(it.game||''));
    return {s,i:s.items.length-1}}

  /* the buttons, in el. onPick(item, k, v) is called once with what was chosen. */
  const CSS='.xp-kinds{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;max-width:560px}'+
    '.xp-kinds button{display:flex;flex-direction:column;align-items:center;gap:4px;min-height:0;padding:14px 8px 12px;border-radius:20px;border:1px solid var(--line);background:light-dark(#ffffff,#1a1c22);color:inherit;font:700 17px/1.2 Figtree,system-ui,sans-serif;cursor:pointer}'+
    '.xp-kinds button:hover{border-color:color-mix(in srgb,#ff5a36 50%,var(--line))}'+
    '.xp-kinds img{width:84px;height:84px;object-fit:contain;filter:drop-shadow(0 6px 8px rgba(20,16,30,.14))}'+
    '.xp-kinds button[aria-checked=true]{border:2px solid #ff5a36;padding:13px 7px 11px}'+
    '.xp-opts{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;max-width:560px;margin-top:14px;animation:xpIn .35s cubic-bezier(.2,.7,.2,1) both}'+
    '.xp-opts[hidden]{display:none}.xp-opts.two{grid-template-columns:repeat(2,minmax(0,1fr))}.xp-opts.three{grid-template-columns:repeat(3,minmax(0,1fr))}'+
    '.xp-opts.five{grid-template-columns:repeat(6,minmax(0,1fr))}.xp-opts.five button{grid-column:span 2}.xp-opts.five button:nth-child(n+4){grid-column:span 3}'+
    '.xp-opts button{display:flex;align-items:center;justify-content:center;gap:6px;min-height:50px;padding:6px 10px;border-radius:999px;border:1px solid var(--line);background:light-dark(#ffffff,#1a1c22);color:inherit;font:700 16px/1.1 Figtree,system-ui,sans-serif;cursor:pointer;white-space:nowrap}'+
    '.xp-opts button:hover:not(:disabled){border-color:#ff5a36;color:light-dark(#d93d1b,#ff7a5c)}'+
    '.xp-opts button img{width:28px;height:28px;object-fit:contain;margin:-4px 0}'+
    '.xp-opts button[aria-pressed=true]{border:2px solid #ff5a36;color:light-dark(#d93d1b,#ff7a5c)}'+
    '.xp.used button:disabled{cursor:default}.xp.used .xp-kinds button:not([aria-checked=true]),.xp.used .xp-opts button:not([aria-pressed=true]){opacity:.45}'+
    '@keyframes xpIn{from{opacity:0;transform:translateY(-6px)}to{opacity:1;transform:none}}'+
    '@media(max-width:480px){.xp-kinds img{width:64px;height:64px}.xp-kinds button{font-size:16px}.xp-opts:not(.three){grid-template-columns:repeat(2,minmax(0,1fr))}.xp-opts.five button:nth-child(n){grid-column:auto}.xp-opts.five button:last-child{grid-column:span 2}}'+
    '@media(prefers-reduced-motion:reduce){.xp-opts{animation:none}}';
  function mount(el,onPick){
    if(!document.getElementById('xpCss')){const st=document.createElement('style');st.id='xpCss';st.textContent=CSS;document.head.appendChild(st)}
    el.classList.add('xp');el.textContent='';
    const kinds=document.createElement('div');kinds.className='xp-kinds';kinds.setAttribute('role','radiogroup');kinds.setAttribute('aria-label','What to do next');
    const opts=document.createElement('div');opts.className='xp-opts';opts.hidden=true;
    let kind=null,done=false;
    function show(k){kind=k;
      [...kinds.children].forEach(b=>b.setAttribute('aria-checked',String(b.dataset.kind===k)));
      opts.textContent='';opts.hidden=!k;if(!k)return;opts.classList.toggle('two',OPTS[k].length===2);opts.classList.toggle('three',OPTS[k].length===3);opts.classList.toggle('five',OPTS[k].length===5);
      opts.setAttribute('aria-label',ROW[k]);
      for(const [v,label] of OPTS[k]){const b=document.createElement('button');b.type='button';b.dataset.v=v;
        if(ICON[v]){const i=document.createElement('img');i.src='/assets/icons/'+ICON[v];i.alt='';b.appendChild(i)}
        b.append(label);b.addEventListener('click',()=>go(k,v,b));opts.appendChild(b)}}
    for(const [k,label,src] of KINDS){const b=document.createElement('button');b.type='button';b.setAttribute('role','radio');b.dataset.kind=k;
      const i=document.createElement('img');i.src=src;i.alt='';i.width=i.height=96;const sp=document.createElement('span');sp.textContent=label;b.append(i,sp);
      b.addEventListener('click',()=>{if(done)return;show(kind===k?null:k);if(kind)put('af-last-kind',kind)});kinds.appendChild(b)}
    async function go(k,v,btn){if(done)return;done=true;
      const all=[...el.querySelectorAll('button')];all.forEach(b=>b.disabled=true);
      const it=await pick(k,v);
      if(!it){done=false;all.forEach(b=>b.disabled=false);btn.textContent=k==='article'?'All read':'Nothing yet';return}
      btn.setAttribute('aria-pressed','true');el.classList.add('used');
      onPick(it,k,v)}
    el.append(kinds,opts);
    {let k=get('af-last-kind');if(k==='poem'||k==='painting')k='short';if(OPTS[k])show(k)}
    load();
    return {reset(){done=false;el.classList.remove('used');el.querySelectorAll('button').forEach(b=>{b.disabled=false;b.removeAttribute('aria-pressed')})}}}

  window.PICK={mount,pick,add,load,LENGTHS,lengthOf,offerable,mixFavourites};
})();

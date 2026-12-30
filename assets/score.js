/* Puzzle scores (Jacob, 18 Dec 2026). Shared by Skyline, Lamplight and Woodcut; loaded before each game's own script.

   A solved puzzle scores out of its level's cap: Normal 80, Hard 90, Hardest 100.
   - Half the cap is for finishing, so nobody who solves it gets a low score.
   - A quarter is for moves, scored against that puzzle's own par (the fewest possible: one per empty square, or one per
     lamp in Lamplight). It falls off gently and never reaches nothing: twice par keeps about 90% of it, 9x par about half.
     Lamplight's marks are free, so a lamp too many is a guess and costs more there: twice par keeps 75%.
   - A quarter is for time, scored against that puzzle's own target time, worked out from its size and how hard it is
     (Skyline's solving rounds, Lamplight's "what if" steps). At or under the target keeps all of it; twice the target
     keeps about 70%, five times about 40%.
   - Each hint takes off HINT points, but never below the finishing half.
   Moves are the games' own count: every square changed counts, removing something too, and a hint is one move;
   notes, Lamplight's marks and undo don't count. Time is the puzzle's clock, which stops while the page is hidden.

   Rules 2 (Jacob, 30 Dec 2026): Lamplight was too easy to get full marks on and Skyline a little too hard, so Skyline's
   target times are longer, Lamplight's shorter, and a wrong lamp costs more. Woodcut is unchanged. A score saved under
   the new rules carries sv:2. An older Skyline or Lamplight score is worked out again from its moves and time whenever
   it's shown; nothing saved is rewritten, and points already earned stay as they are.

   Best scores, per game and level, are in localStorage 'puzzle-best-2': {skyline:{0:normal,1:hard,2:hardest},...}, by level
   rather than in a list because syncing joins lists with gaps in the wrong order. The older 'puzzle-best' is only used for a
   level with no solve on record that can be scored. The score is on the picture a puzzle shares (assets/share-card.js). */
(function(){
  const CAPS=[80,90,100],HINT=5,V=2;  /* V = which rules a saved score was worked out by */
  const MOVE_EASE={skyline:8,lamplight:3,woodcut:8}; /* bigger = gentler on extra moves */
  const TIME_EASE=2.5; /* bigger = gentler on extra time */
  /* target time in seconds for one puzzle, from its par and difficulty rating; first guesses, to tune with real solves */
  const TARGET={
    skyline:(lv,par,r)=>par*[8,13,17][lv]+(r||5)*6,          /* r = solving rounds; Normal ~3:00, Hard ~5:15, Hardest ~7:35 */
    lamplight:(lv,par,r)=>[70,140,310][lv]+(r||[5,14,24][lv])*[4,3,2][lv], /* r = weighted hard steps; Normal ~1:30, Hard ~3:00, Hardest (10×10) ~6:00 */
    woodcut:(lv,par)=>par*[6,9,12][lv]                        /* Normal ~2:05, Hard ~3:45, Hardest ~5:10 */
  };
  let store=null;try{store=window.localStorage;store.getItem('x')}catch(e){store=null}
  const load=k=>{try{return store?JSON.parse(store.getItem(k)||'null'):null}catch(e){return null}};
  const save=(k,v)=>{try{if(store)store.setItem(k,JSON.stringify(v))}catch(e){}};

  /* o = {game, lv, moves, par, ms, hints, rating} */
  function calc(o){
    const lv=Math.max(0,Math.min(2,o.lv|0)),cap=CAPS[lv],half=cap/2,q=cap/4;
    const par=Math.max(1,o.par||1),target=TARGET[o.game](lv,par,o.rating);
    const r=Math.max(1,(o.moves||par)/par),t=Math.max(0,(o.ms||0)/1000)/target;
    const mv=1/(1+(r-1)/MOVE_EASE[o.game]),tm=t<=1?1:1/(1+(t-1)/TIME_EASE);
    const raw=half+q*mv+q*tm,s=Math.round(Math.max(half,raw-HINT*(o.hints||0)));
    return{score:Math.min(cap,s),cap,lv,target:Math.round(target)}}
  /* a finished solve's score by today's rules. o as for calc, plus s = the score saved with it and sv = the rules that made it.
     Null when it has no score and too little on record to work one out */
  function saved(o){
    if(o.s!=null&&(o.sv===V||o.game==='woodcut'))return o.s;
    return o.moves!=null&&o.ms&&o.par?calc(o).score:o.s??null}
  /* every solve of a game, latest first: the days' puzzles and all the others */
  const ymd=t=>{const d=new Date(t);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')},noon=d=>new Date(d+'T12:00').getTime();
  function solves(g){const S=window.SESSION;if(!S)return[];
    const out=[],res=load(g+'-results')||{},lines=S.diary().lines.filter(l=>l.kind==='puzzle'&&l.game===g&&l.end==='solved');
    const add=(at,r,lv,...from)=>{const f=from.find(x=>x&&x.sv===V&&x.s!=null)||from.find(x=>x&&x.s!=null)||{};
      out.push({at,s:saved({game:g,lv,moves:r.m,par:r.p,ms:r.t,hints:r.h,s:f.s,sv:f.sv}),lv,g})};
    const day={},at={};for(const l of lines){if(l.daily)day[ymd(l.at)]=day[ymd(l.at)]||l;else at[l.id]=l}
    const kept=l=>l&&{s:l.score,sv:l.sv};
    for(const d of load(g+'-solved')||[]){const t=load(g+'-time-'+d)||{},r=res[d]||{t:t.t,h:t.hints,m:t.moves,p:t.min},l=day[d];
      add(l?l.at:noon(d),r,t.lv??r.l??0,t,kept(l))}
    for(const [id,r] of Object.entries(S.extraSolves(g)))add(at[id]?at[id].at:r.at||0,r,r.l||0,r,kept(at[id]));
    return out.sort((a,b)=>b.at-a.at)}
  /* the best on each level: the higher of the kept best and every solve on record; with neither, the best kept before the new rules */
  function bests(game){
    const now=(load('puzzle-best-2')||{})[game]||{},old=(load('puzzle-best')||{})[game]||[],row=[0,1,2].map(i=>now[i]??null);
    for(const x of solves(game))if(x.s!=null&&(row[x.lv]==null||x.s>row[x.lv]))row[x.lv]=x.s;
    return row.map((s,i)=>s??(old.length===3&&old[i]<=CAPS[i]?old[i]:null))}
  const best=(game,lv)=>bests(game)[lv];
  /* a fresh solve: record it, and say what the best was before it */
  function finish(o){const r=calc(o),prev=best(o.game,r.lv),b=load('puzzle-best-2')||{},row=b[o.game]||{};
    if(prev==null||r.score>prev){row[r.lv]=r.score;b[o.game]=row;save('puzzle-best-2',b)}
    return Object.assign(r,{prev,fresh:true})}
  const LV=['Normal','Hard','Hardest'];
  /* the line under the score: how far it is from the best on this level */
  function bestLine(r,game){const name=LV[r.lv];
    if(r.fresh){if(r.prev==null)return'<span class="wok">Your first '+name+' score</span>';
      if(r.score>r.prev)return'<span class="wok">✓ A new best on '+name+' (was '+r.prev+')</span>';
      if(r.score===r.prev)return'<span class="wok">Level with your best on '+name+'</span>'}
    const b=r.fresh?r.prev:best(game,r.lv);
    if(b==null||r.score>=b)return'<span class="wok">Your best on '+name+'</span>';
    return'<span class="wmeh">'+(b-r.score)+' below your best of '+b+'</span>'}
  const clock=ms=>{const s=Math.round(ms/1000);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
  /* the finish card's body: score, how it compares, then moves and time, then the game's own small print */
  function card(r,game,o,meta){
    const m=o.moves,mn=o.par,mvs=m+' move'+(m===1?'':'s')+(m<=mn?' (the fewest possible)':' (fewest possible '+mn+')');
    return'<span class="wbig">'+r.score+'</span><span class="wunit">out of '+r.cap+'</span>'+bestLine(r,game)+
      '<span class="wline">'+mvs+' · '+clock(o.ms||0)+'</span><span class="wmeta">'+meta+'</span>'}
  window.PSCORE={V,calc,saved,solves,finish,best,bests,card,CAPS,HINT,TARGET};
})();

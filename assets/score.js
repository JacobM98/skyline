/* Puzzle scores (Jacob, 18 Dec 2026). Shared by Skyline, Lamplight and Woodcut; loaded before each game's own script.

   A solved puzzle scores out of its level's cap: Normal 80, Hard 90, Harder 100.
   - Half the cap is for finishing, so nobody who solves it gets a low score.
   - A quarter is for moves, scored against that puzzle's own par (the fewest possible: one per empty square, or one per
     lamp in Lamplight). It falls off gently and never reaches nothing: twice par keeps about 90% of it, 9x par about half.
   - A quarter is for time, scored against that puzzle's own target time, worked out from its size and how hard it is
     (Skyline's solving rounds, Lamplight's "what if" steps). At or under the target keeps all of it; twice the target
     keeps about 70%, five times about 40%.
   - Each hint takes off HINT points, but never below the finishing half.
   Moves are the games' own count: every square changed counts, removing something too, and a hint is one move;
   notes, Lamplight's marks and undo don't count. Time is the puzzle's clock, which stops while the page is hidden.

   Best scores are kept on this device, per game and level, in localStorage 'puzzle-best':
   {skyline:[normal,hard,harder],...}. The score is on the picture a puzzle shares (assets/share-card.js). */
(function(){
  const CAPS=[80,90,100],HINT=5;
  const MOVE_EASE=8;   /* bigger = gentler on extra moves */
  const TIME_EASE=2.5; /* bigger = gentler on extra time */
  /* target time in seconds for one puzzle, from its par and difficulty rating; first guesses, to tune with real solves */
  const TARGET={
    skyline:(lv,par,r)=>par*[5,8,11][lv]+(r||6)*6,           /* r = solving rounds; Normal ~2:10, Hard ~3:30, Harder ~5:10 */
    lamplight:(lv,par,r)=>[130,300,540][lv]+(r||[5,15,20][lv])*[4,3,3][lv], /* r = weighted hard steps; one lamp per block from 19 Dec 2026: Normal ~2:30, Hard ~5:45, Harder (10×10) ~10:00 */
    woodcut:(lv,par)=>par*[6,9,12][lv]                        /* Normal ~2:05, Hard ~3:45, Harder ~5:10 */
  };
  let store=null;try{store=window.localStorage;store.getItem('x')}catch(e){store=null}
  const load=k=>{try{return store?JSON.parse(store.getItem(k)||'null'):null}catch(e){return null}};
  const save=(k,v)=>{try{if(store)store.setItem(k,JSON.stringify(v))}catch(e){}};

  /* o = {game, lv, moves, par, ms, hints, rating} */
  function calc(o){
    const lv=Math.max(0,Math.min(2,o.lv|0)),cap=CAPS[lv],half=cap/2,q=cap/4;
    const par=Math.max(1,o.par||1),target=TARGET[o.game](lv,par,o.rating);
    const r=Math.max(1,(o.moves||par)/par),t=Math.max(0,(o.ms||0)/1000)/target;
    const mv=1/(1+(r-1)/MOVE_EASE),tm=t<=1?1:1/(1+(t-1)/TIME_EASE);
    const raw=half+q*mv+q*tm,s=Math.round(Math.max(half,raw-HINT*(o.hints||0)));
    return{score:Math.min(cap,s),cap,lv,target:Math.round(target)}}
  function best(game,lv){const b=load('puzzle-best')||{};return b[game]&&b[game][lv]!=null?b[game][lv]:null}
  /* a fresh solve: record it, and say what the best was before it */
  function finish(o){const r=calc(o),b=load('puzzle-best')||{},row=b[o.game]||[null,null,null],prev=row[r.lv]??null;
    if(prev==null||r.score>prev){row[r.lv]=r.score;b[o.game]=row;save('puzzle-best',b)}
    return Object.assign(r,{prev,fresh:true})}
  const LV=['Normal','Hard','Harder'];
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
  window.PSCORE={calc,finish,best,card,CAPS,HINT,TARGET};
})();

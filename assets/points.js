/* Points and levels (Jacob, 22 Dec 2026). What earns points is in assets/session.js ("points"), kept in localStorage 'points'.
   This file turns them into a level, draws the emblem in the top bar, and has the panel where points are collected at the end of
   Today, Fill my time or Choose. Loaded by the home page and /profile/. Bump its ?v=N in both when it changes.

   A level is a metal emblem with one more ring each time: Reader (1 ring) to Polymath (7), in bronze. Then the same seven again in
   silver, gold and coral. A round is about four and a half months of a normal Today, every day (about 20 points).
   It's for the reader alone: points never go down, and missing a day only means missing that day's bonus. */
(function(){
  const {get,put}=SESSION,KEY=SESSION.POINTS;
  const COLOURS=['bronze','silver','gold','coral'],NAMES=['Reader','Student','Scholar','Thinker','Philosopher','Sage','Polymath'];
  const ROUND=2700,FIRST=[0,75,200,500,1000,1600,2700],AGAIN=[75,200,500,1000,1600,2100,2700];
  const cap=w=>w[0].toUpperCase()+w.slice(1),fmt=n=>n.toLocaleString('en-GB');
  const STEPS=COLOURS.flatMap((c,r)=>NAMES.map((name,j)=>({r,j,name,at:r?r*ROUND+AGAIN[j]:FIRST[j],
    img:'/assets/icons/levels/'+c+'-'+(j+1)+'.webp',small:'/assets/icons/levels/'+c+'-'+(j+1)+'-s.webp',
    full:(r?cap(c)+' ':'')+name,line:(r?cap(c)+' · ':'')+'Level '+(j+1)})));
  const at=n=>{let i=0;while(STEPS[i+1]&&n>=STEPS[i+1].at)i++;return STEPS[i]};
  const after=st=>STEPS[STEPS.indexOf(st)+1]||null;
  const part=(n,st)=>{const x=after(st);return x?Math.min(1,(n-st.at)/(x.at-st.at)):1};
  const toGo=(n,st)=>{const x=after(st);return x?fmt(x.at-n)+' to '+x.full:'Every ring there is'};
  /* the line round the emblem, where its next ring will go: one per number of rings, in the picture's own 440 units */
  const RING=['M199 76Q211 76 223 78Q235 80 246 83Q258 87 269 91Q281 95 293 99Q304 104 316 111Q328 117 339 126Q350 136 357 148Q364 160 367 174Q369 188 368 202Q366 216 361 229Q355 241 348 252Q342 263 334 273Q326 283 318 291Q310 299 302 307Q293 314 284 320Q274 325 264 330Q254 335 244 340Q233 344 222 349Q211 353 198 357Q185 361 171 362Q158 362 144 359Q130 356 118 348Q106 340 99 329Q91 317 86 304Q81 291 78 278Q76 265 74 253Q72 240 70 228Q69 216 69 203Q70 191 73 179Q76 167 82 156Q89 145 96 136Q104 126 113 118Q122 110 132 103Q141 95 152 90Q163 84 175 80Q186 77 199 76Z', 'M197 67Q210 67 223 69Q236 71 248 75Q260 79 272 83Q284 88 297 93Q309 98 322 105Q334 112 346 121Q357 131 365 144Q373 156 376 171Q378 186 377 201Q375 216 370 229Q364 243 357 255Q349 266 341 277Q333 287 325 296Q316 305 307 312Q298 320 288 326Q277 332 267 337Q256 342 245 347Q234 351 222 356Q210 361 196 365Q183 369 168 370Q153 371 139 368Q124 364 112 356Q99 348 90 336Q82 323 77 309Q72 295 69 282Q67 268 64 255Q62 242 61 229Q60 216 60 202Q60 189 63 176Q67 164 73 152Q80 140 88 131Q97 121 106 112Q116 103 126 95Q136 88 147 81Q159 75 171 71Q184 68 197 67Z', 'M195 59Q209 59 223 61Q236 64 249 68Q262 73 274 78Q287 82 300 88Q313 93 327 100Q340 107 353 117Q365 127 374 140Q382 154 385 169Q388 185 387 201Q385 217 379 231Q373 245 365 258Q357 270 348 281Q340 292 331 301Q322 311 312 319Q302 327 291 334Q280 340 269 345Q258 350 246 355Q234 359 222 364Q209 369 195 374Q181 378 165 379Q150 380 134 377Q118 374 105 365Q92 357 83 344Q74 330 68 316Q63 301 60 286Q58 272 55 258Q53 244 51 230Q50 217 50 202Q50 188 54 175Q57 161 64 149Q71 137 80 126Q89 116 99 107Q109 97 120 89Q131 81 143 75Q155 68 168 64Q182 60 195 59Z', 'M195 50Q209 50 224 53Q238 55 251 60Q264 65 277 70Q291 76 304 81Q318 87 332 94Q346 101 360 112Q373 122 382 136Q391 150 395 167Q398 183 397 200Q395 216 389 232Q382 247 374 260Q365 273 356 285Q347 296 338 306Q328 316 318 325Q308 334 296 340Q285 347 273 352Q260 357 248 362Q236 366 223 371Q209 376 194 381Q179 386 163 387Q147 388 130 385Q114 382 99 373Q85 364 75 351Q66 337 60 321Q55 306 52 290Q50 275 47 260Q45 245 43 231Q41 216 41 202Q41 187 45 172Q49 158 56 145Q63 132 73 121Q83 110 93 100Q104 91 115 82Q127 74 140 67Q152 60 166 55Q180 51 195 50Z', 'M193 42Q208 42 223 45Q238 48 252 53Q266 59 280 64Q293 70 308 76Q322 82 337 89Q352 97 366 107Q380 118 390 133Q400 148 404 165Q408 182 407 200Q405 217 398 234Q391 250 382 263Q373 277 363 289Q354 301 344 312Q334 323 323 332Q312 341 300 348Q288 355 275 360Q262 365 249 369Q236 374 222 379Q208 385 193 390Q177 394 160 396Q143 398 125 395Q108 392 93 382Q78 373 68 358Q58 344 52 328Q46 311 43 295Q40 279 37 263Q35 248 33 233Q31 217 31 202Q32 186 35 171Q39 156 47 142Q54 128 65 117Q75 106 86 95Q98 85 110 76Q122 68 135 60Q148 52 163 48Q178 43 193 42Z', 'M191 33Q208 33 223 36Q239 40 253 46Q268 51 282 58Q296 64 311 70Q326 76 342 84Q358 91 373 102Q388 113 398 129Q409 144 414 162Q418 180 416 199Q414 217 407 234Q400 251 391 266Q381 280 371 293Q360 306 350 317Q340 328 328 338Q317 347 304 354Q291 362 277 367Q264 372 250 377Q236 381 222 387Q208 392 191 397Q175 402 157 404Q139 406 120 403Q102 400 86 391Q70 381 59 366Q49 351 43 333Q37 316 34 299Q31 282 28 266Q26 249 23 233Q21 217 21 201Q21 185 25 169Q30 153 38 138Q46 124 57 112Q67 100 79 89Q91 79 104 69Q117 60 131 52Q144 44 160 39Q175 34 191 33Z', 'M190 24Q207 24 223 27Q239 31 255 38Q270 44 284 51Q299 58 314 64Q330 70 347 78Q364 85 380 97Q395 108 407 124Q418 140 423 159Q427 178 425 198Q423 217 416 235Q409 253 399 268Q389 283 378 297Q367 310 356 322Q345 334 333 343Q321 353 307 361Q294 368 280 374Q266 379 251 384Q237 388 222 393Q207 399 190 404Q173 409 154 412Q135 414 115 412Q96 409 79 399Q63 388 52 373Q40 357 34 339Q28 320 25 303Q22 285 19 268Q17 251 14 234Q12 217 12 200Q12 183 16 166Q20 149 28 134Q37 119 48 107Q60 94 73 83Q85 72 98 62Q111 52 126 44Q141 36 157 30Q173 25 190 24Z'];

  /* ---- the table ---- */
  const table=()=>get(KEY)||{};
  const sum=f=>Object.values(table()).reduce((t,x)=>t+(f(x)?x.n||0:0),0);
  const total=()=>sum(x=>x.c),waiting=()=>sum(x=>!x.c);
  const waitingIds=()=>{const t=table();return Object.keys(t).filter(id=>!t[id].c)};
  function collect(ids){const t=table();for(const id of ids)if(t[id])t[id].c=1;put(KEY,t)}
  const changed=()=>dispatchEvent(new CustomEvent('strivium:points'));
  const KINDS={a:['article','articles','/assets/icons/antifeed/article-256.webp'],p:['puzzle','puzzles','/assets/icons/games/skyline-256.webp'],x:['puzzle','puzzles','/assets/icons/games/skyline-256.webp'],
    v:['poem','poems','/assets/icons/antifeed/poem-256.webp?v=2'],g:['gallery','galleries','/assets/icons/antifeed/painting-256.webp'],r:['riddle','riddles',SESSION.RIDDLE_ICON],d:['daily bonus','daily bonuses',null],
    m:['play session','play sessions','/assets/icons/antifeed/article-256.webp']};   /* one session of a play: macbeth/index.html */
  /* what the points are made of: [{n, pts, one, many, icon}], x (any puzzle) counted with p (a day's puzzle) */
  function madeOf(ids){const t=table(),g={};for(const id of ids){if(!t[id])continue;const k=id[0]==='x'?'p':id[0];if(!KINDS[k])continue;(g[k]=g[k]||{k,n:0,pts:0,ids:[]}).n++;g[k].pts+=t[id].n;g[k].ids.push(id)}
    return ['d','a','m','p','r','g','v'].filter(k=>g[k]).map(k=>Object.assign(g[k],{name:KINDS[k][g[k].n===1?0:1],icon:KINDS[k][2]}))}
  const collected=()=>{const t=table();return madeOf(Object.keys(t).filter(id=>t[id].c))};

  /* ---- credit for what's already recorded: things finished before points existed, or on a page still running an older script.
     Safe to run any time: everything has its own id, so nothing is added twice. list = /articles/index.json ---- */
  const ymd=t=>{const d=new Date(t);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
  async function credit(list){
    const out=[],have=table(),P=SESSION.pointsFor,lines=SESSION.diary().lines,log=SESSION.log().articles;
    /* articles with every question answered; the library's own list is only fetched when something isn't in this one */
    const read=[];for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k.startsWith('recall:')&&!have['a:'+k.slice(7)])read.push(k.slice(7))}
    let arts=list||[];
    if(read.some(s=>!arts.some(a=>a.slug===s)))arts=arts.concat(await fetch('/articles/library.json').then(r=>r.ok?r.json():[]).catch(()=>[]));
    for(const a of arts)if(read.includes(a.slug)&&SESSION.answered(a))out.push(['a:'+a.slug,P.article(a.words||(a.read_mins||1)*230)]);
    /* the days' puzzles, by the score saved with them, or worked out from their moves and time */
    for(const g of ['skyline','lamplight','woodcut']){const res=get(g+'-results')||{};
      for(const day of get(g+'-solved')||[]){
        const t=get(g+'-time-'+day)||{},r=res[day]||{},lv=t.lv??r.l??0;let s=t.s;
        if(s==null&&r.m!=null&&r.t&&window.PSCORE)s=PSCORE.calc({game:g,lv,moves:r.m,par:r.p,ms:r.t,hints:r.h}).score;
        out.push(['p:'+g+':'+day,P.puzzle(s,lv)]);
        /* that day's article read on the day too */
        const a=(list||[]).find(x=>x.date===day);
        if(a&&SESSION.answered(a)&&(ymd((log[a.slug]||{}).at||0)===day||lines.some(l=>l.kind==='article'&&l.slug===a.slug&&l.end==='finished'&&ymd(l.at)===day)))out.push(['d:'+day,P.bonus])}}
    /* poems go by their length; the list is only fetched when one hasn't been credited yet, and if it can't be, they wait for next time */
    const seenPoems=get('af-poems')||{},poemIds=lines.filter(l=>l.kind==='poem').map(l=>[l.slug,l.at]).concat(Object.keys(seenPoems).filter(s=>seenPoems[s].at).map(s=>[s,seenPoems[s].at]))
      .map(([s,t])=>[s,'v:'+s+':'+ymd(t)]).filter(([,id])=>!have[id]);
    if(poemIds.length){const poems=await fetch('/poems/poems.json').then(r=>r.ok?r.json():null).catch(()=>null);
      if(poems)for(const [s,id] of poemIds)out.push([id,P.poem((poems.poems.find(p=>p.slug===s)||{}).words)])}
    for(const l of lines){
      if(l.kind==='puzzle'&&!l.daily&&l.end==='solved')out.push(['x:'+l.id,P.puzzle(l.score,l.level)]);
      if(l.kind==='painting')out.push(['g:'+l.slug+':'+ymd(l.at),P.each])}
    /* finished with learning switched off: no diary line, but the last time is kept */
    {const seen=get('af-paintings')||{};for(const s in seen)if(seen[s].at)out.push(['g:'+s+':'+ymd(seen[s].at),P.each])}
    if(SESSION.earn(out))changed()}

  /* ---- drawing ---- */
  const el=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e};
  const pic=(src,cls)=>{const i=el('img',cls);i.alt='';i.src=src;return i};
  const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SUN='<svg viewBox="0 0 24 24" fill="none" stroke="#ff5a36" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="13" r="4.5"/><path d="M12 3v2.5M4.500 13H2.500M21.500 13h-2M6.300 7.300 5 6M17.700 7.300 19 6M3 21h18"/></svg>';
  const icon=src=>{const b=el('span','pi');if(src)b.appendChild(pic(src));else b.innerHTML=SUN;return b};
  const css=el('style');css.textContent=`
.pts{width:100%;max-width:420px;margin:0 auto;text-align:left;scroll-margin-top:8px}
.pts .em{position:relative;z-index:1;width:220px;height:220px;margin:0 auto 4px;transition:transform .14s ease-out;pointer-events:none}
.pts .em img,.pts .em svg{position:absolute;inset:0;width:100%;height:100%}
.pts .em img{filter:drop-shadow(0 12px 12px rgba(30,15,10,.28))}
.pts .em svg{overflow:visible;fill:none;stroke-width:9;stroke-linecap:round}
.pts .em .bg{stroke:var(--line)}.pts .em .fg{stroke:#ff5a36}
.pts .tot{text-align:center;font:800 50px/1 var(--display,"Big Shoulders Display",Impact,sans-serif);font-variant-numeric:tabular-nums}
.pts .nx{text-align:center;color:var(--soft);margin:2px 0 14px}
.pts ul{list-style:none;margin:0;padding:0}
.pts li{display:flex;align-items:center;gap:12px;min-height:56px;padding:6px 0;border-top:1px solid var(--line)}
.pi{flex:none;display:block;width:38px;height:38px}.pi img,.pi svg{display:block;width:100%;height:100%;object-fit:contain}
.pts .t{flex:1;font-weight:700;font-size:15px;line-height:1.3}.pts .t small{display:block;font-weight:400;font-size:13px;color:var(--soft)}
.pts .g{position:relative;flex:none;min-width:36px;text-align:right;font:800 28px/1 var(--display,"Big Shoulders Display",Impact,sans-serif)}
.pts .g i{font-style:normal;color:var(--soft);opacity:0;transition:opacity .3s ease .25s}
.pts .g b{position:absolute;right:0;top:0;color:light-dark(#d93d1b,#ff7a5c);white-space:nowrap}
.pts li.off .g i{opacity:1}.pts li.off .g b{opacity:0}
.pts li.fly .g b{transform:translate(var(--across),var(--up)) scale(1.4);transition:transform 1.1s cubic-bezier(.45,.05,.55,.95),opacity .25s ease .85s}
.pts .get{position:sticky;bottom:16px;z-index:2;display:block;width:100%;min-height:52px;margin:16px 0 0;border:0;border-radius:999px;background:#ff5a36;color:#fff;font:700 17px/1 Figtree,system-ui,sans-serif;cursor:pointer;transition:opacity .2s ease}
.pts .get:disabled{opacity:0}
.ptsup{position:fixed;inset:0;width:100%;height:100%;max-width:none;max-height:none;margin:0;padding:24px;border:0;background:var(--paper,var(--bg));color:var(--ink);overflow:auto}
.ptsup[open]{display:grid;place-items:center}
.ptsup .in{width:100%;max-width:400px;text-align:center}
.ptsup .em{position:relative;width:290px;max-width:100%;aspect-ratio:1;margin:0 auto;filter:drop-shadow(0 16px 16px rgba(30,15,10,.3))}
.ptsup .em img{position:absolute;inset:0;width:100%;height:100%}
.ptsup .was{opacity:0;animation:ptsWas .5s ease .5s both}.ptsup .now{animation:ptsNow 1s cubic-bezier(.2,.8,.25,1.15) .5s both}.ptsup .say{animation:ptsSay .6s ease 1.1s both}
.ptsup .k{color:var(--soft);font-weight:600;font-size:18px;margin:10px 0 6px}
.ptsup h2{font:800 54px/1 var(--display,"Big Shoulders Display",Impact,sans-serif);text-transform:uppercase;margin:0 0 8px}
.ptsup p{margin:0;color:var(--soft)}
.ptsup button{display:block;width:100%;min-height:52px;margin:30px 0 6px;border:0;border-radius:999px;background:#ff5a36;color:#fff;font:700 17px/1 Figtree,system-ui,sans-serif;cursor:pointer}
.ptsup a{display:inline-flex;align-items:center;min-height:44px;color:var(--soft);font-weight:600;text-decoration:none}
.ptsup :focus-visible{outline:3px solid #ff5a36;outline-offset:3px}
/* a book's worth of articles read: a pop-up under the top bar */
.bk{position:fixed;z-index:60;top:calc(64px + env(safe-area-inset-top));left:50%;transform:translateX(-50%);display:flex;align-items:center;gap:12px;width:max-content;max-width:calc(100vw - 24px);
  padding:8px 8px 8px 18px;border:1px solid var(--line);border-radius:18px;background:light-dark(#fff,#1a1c22);color:light-dark(#221a20,#f3eee8);box-shadow:0 14px 40px rgba(20,16,30,.24);font:16px/1.3 Figtree,system-ui,sans-serif;cursor:pointer;animation:bkIn .4s cubic-bezier(.2,.7,.2,1)}
.bk span{font-size:24px}.bk b{text-wrap:balance}
.bk button{width:44px;height:44px;border:0;border-radius:50%;background:none;color:inherit;opacity:.65;font:24px/1 Figtree,system-ui,sans-serif;cursor:pointer}
.bk button:focus-visible{outline:3px solid #ff5a36}
@keyframes bkIn{from{opacity:0;transform:translate(-50%,-16px)}}
@keyframes ptsWas{from{opacity:1}to{opacity:0;transform:scale(1.06)}}
@keyframes ptsNow{from{opacity:0;transform:scale(.84)}to{opacity:1;transform:none}}
@keyframes ptsSay{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
.lvb{position:relative;display:block;flex:none;width:40px;height:40px}
.lvb img,.lvb svg{position:absolute;inset:0;width:100%!important;height:100%!important}
.lvb svg{overflow:visible;fill:none;stroke-width:24;stroke-linecap:round}
.lvb .bg{stroke:var(--line)}.lvb .fg{stroke:#ff5a36}
@media(prefers-reduced-motion:reduce){.bk,.pts *,.ptsup *{animation:none!important;transition:none!important}}`;
  document.head.appendChild(css);

  /* the top bar: the emblem, with the level's name on the home page (small emblems are hard to tell apart: Jacob, 22 Dec 2026),
     and the coral line round it showing how far the next level is. big = the full picture, for the profile (Jacob, 22 Dec 2026) */
  function badge(st,n,big){const b=el('span','lvb');b.append(pic(big?st.img:st.small));
    b.insertAdjacentHTML('beforeend','<svg viewBox="0 0 440 440" aria-hidden="true"><path class="bg" d="'+RING[st.j]+'"/>'+(part(n,st)>0?'<path class="fg" pathLength="100" stroke-dasharray="'+(part(n,st)*100).toFixed(1)+' 200" d="'+RING[st.j]+'"/>':'')+'</svg>');return b}
  function bar(a,name){const draw=()=>{const st=at(total());a.textContent='';a.append(badge(st,total()));if(name)a.append(el('span','',st.name));a.setAttribute('aria-label','My profile. Your level: '+st.full);a.hidden=false};
    draw();for(const e of ['strivium:points','strivium:synced','pageshow'])addEventListener(e,draw)}

  /* the moment a level is reached: the old emblem becomes the new one */
  function levelUp(from,to){
    const d=el('dialog','ptsup'),box=el('div','in'),em=el('div','em'),say=el('div','say'),b=el('button','','Carry on');b.type='button';
    d.setAttribute('aria-label','You’re now a '+to.full);em.append(pic(from.img,'was'),pic(to.img,'now'));
    const next=after(to),again=to.j===6&&next?'Next, you start again in '+COLOURS[next.r]+'.':fmt(to.at)+' points';
    say.append(el('div','k',to.line),el('h2','',to.name),el('p','',again),b);
    if(!location.pathname.startsWith('/profile')){const a=el('a','','See my profile');a.href='/profile/';say.append(a)}
    box.append(em,say);d.append(box);document.body.append(d);
    b.onclick=()=>d.close();d.addEventListener('close',()=>{d.remove();books()});d.showModal();SESSION.track('level-'+COLOURS[to.r]+'-'+(to.j+1))}

  /* ---- a book's worth of articles (Jacob, 30 Dec 2026): each time the articles read add up to another whole book, the reader is told, once.
     A book is 68,750 words, about 250 pages (Jacob, 24 Dec 2026); an article counts once its questions are answered, as on the profile.
     'books-told' = {number: 1}, so it isn't said twice, on any device. ---- */
  const BOOK=68750,wordsIn=a=>a.words||(a.read_mins||1)*230,json=u=>fetch(u).then(r=>r.ok?r.json():[]).catch(()=>[]);
  const playWords=()=>Object.entries(table()).reduce((w,[id,x])=>w+(id.startsWith('m:')?x.w||0:0),0);   /* sessions of plays count too */
  const playReads=()=>Object.keys(table()).filter(id=>id.startsWith('m:')).length;
  /* the plays: each session's words (Shakespeare's own, no stage directions) and scenes (shortened where one session crosses two acts), as in content/plays/<play>/<n>.json */
  const PLAYS={macbeth:{title:'Macbeth',by:'William Shakespeare',
    words:[1685,1317,1195,1306,1337,1208,1428,1463,1747,1408,1310,945],
    scenes:['Act 1, Scenes 1 to 3','Act 1, Scenes 4 to 6','Acts 1 and 2','Act 2, Scenes 2 and 3','Acts 2 and 3','Act 3, Scenes 1 to 3','Act 3, Scenes 4 and 5','Acts 3 and 4','Act 4, Scenes 2 and 3','Acts 4 and 5','Act 5, Scenes 2 to 5','Act 5, Scenes 6 to 8']}};
  /* sessions finished before they were counted (30 Dec 2026) are added as any page with points opens; no time is known for them */
  for(const p in PLAYS){const t=table(),w=PLAYS[p].words;let pos=0,add=false;try{pos=JSON.parse(localStorage.getItem('play:'+p)||'{}').pos||0}catch(e){}
    for(let i=0;i<Math.min(pos,w.length);i++){const id='m:'+p+':'+(i+1);if(!t[id]){t[id]={n:Math.ceil(w[i]/230),w:w[i]};add=true}}
    if(add)put(KEY,t)}
  /* finished sessions, for the profile's list: play, number, scenes and when */
  const playsDone=()=>{const t=table(),out=[];for(const id in t){const [m,p,n]=id.split(':');if(m==='m'&&PLAYS[p])out.push({play:p,n:+n,title:PLAYS[p].title,by:PLAYS[p].by,scenes:PLAYS[p].scenes[n-1],at:t[id].at||0})}return out.sort((x,y)=>y.at-x.at||y.n-x.n)};
  async function books(){
    const told=()=>Math.max(0,...Object.keys(get('books-told')||{}).map(Number)),t=table();
    /* an article's points are its words / 230, rounded up, so this is never too low: the lists are only fetched when a book may be due */
    let near=playWords();for(const id in t)if(id.startsWith('a:'))near+=t[id].n*230;
    if(near<(told()+1)*BOOK)return;
    const seen=new Set(),read=(await Promise.all([json('/articles/index.json'),json('/articles/library.json')])).flat().filter(a=>!seen.has(a.slug)&&seen.add(a.slug)&&SESSION.answered(a));
    const n=Math.floor(read.reduce((w,a)=>w+wordsIn(a),playWords())/BOOK);
    if(n<=told()||document.querySelector('.ptsup,.bk'))return;
    put('books-told',Object.assign(get('books-told')||{},{[n]:1}));
    /* a small pop-up, not a full screen (Jacob, 30 Dec 2026); it goes by itself after ten seconds, or at a tap */
    const d=el('div','bk'),x=el('button','','×');d.setAttribute('role','status');x.type='button';x.setAttribute('aria-label','Close');
    document.body.append(d);d.append(el('span','','🎉'),el('b','','You’ve read '+(n===1?'one book’s':n+' books’')+' worth'),x);
    d.onclick=()=>d.remove();setTimeout(()=>d.remove(),10000);SESSION.track('books-'+n)}

  /* ---- the panel: your emblem, what you finished and what each earned, and the button that adds it to your total (Jacob, 22 Dec 2026).
     The button says "Finish" at the end of a session, not "Collect points" (Jacob, 22 Dec 2026), and "Add N points" where nothing has just been
     finished: points left waiting, on the profile.
     rows = [{icon, title, sub, id, or ids where one row earned several (riddles)}] for what's just been finished; anything else still waiting is added underneath, so nothing is
     left behind. auto = no button, because the tap that opened the summary was "Finish" (Jacob, 22 Dec 2026): it starts by
     itself once the emblem is on screen and the page is still. Each number drifts into the emblem as the total counts up, and the line round it grows towards the next ring.
     Points are banked at the tap; the rest is only the counting. Nothing to collect: null, and no panel. ---- */
  function panel(rows,auto){
    const t=table(),left=waitingIds();if(!left.length)return null;
    const mine=new Set(),list=[];
    for(const r of rows||[]){const ids=(r.ids||[r.id]).filter(id=>id&&t[id]),on=ids.filter(id=>!t[id].c&&!mine.has(id));on.forEach(id=>mine.add(id));list.push({icon:r.icon,title:r.title,sub:r.sub,pts:on.reduce((n,id)=>n+t[id].n,0),none:!ids.length})}
    const today='d:'+ymd(Date.now());
    if(left.includes(today)){mine.add(today);list.push({icon:null,title:'Daily bonus',sub:'Both of today’s finished',pts:t[today].n})}
    for(const g of madeOf(left.filter(id=>!mine.has(id))))list.push({icon:g.icon,title:g.n===1?cap(g.name):g.n+' '+g.name,sub:rows&&rows.length?'From before':'',pts:g.pts});
    const all=left.reduce((n,id)=>n+t[id].n,0),base=total();
    const root=el('section','pts'),em=el('div','em'),img=pic(at(base).img),tot=el('div','tot'),nx=el('div','nx'),ul=el('ul'),btn=el('button','get',rows&&rows.length?'Finish':'Add '+fmt(all)+(all===1?' point':' points'));
    root.setAttribute('aria-label','Your points');btn.type='button';em.setAttribute('aria-hidden','true');
    em.append(img);em.insertAdjacentHTML('beforeend','<svg viewBox="0 0 440 440"><path class="bg"/><path class="fg" pathLength="100"/></svg>');
    const [bg,fg]=em.querySelectorAll('path');
    list.forEach(r=>{const li=el('li',r.pts?'':'off'),tx=el('span','t',r.title),g=el('span','g'),tick=el('i','',r.none?'':'✓');
      if(r.sub)tx.append(el('small','',r.sub));if(r.pts){const b=el('b','','+'+fmt(r.pts));g.append(b)}tick.setAttribute('aria-hidden','true');g.append(tick);
      li.append(icon(r.icon),tx,g);ul.append(li);r.li=li});
    let shown=null;
    function draw(n){const st=at(n);if(st!==shown){shown=st;img.src=st.img;bg.setAttribute('d',RING[st.j]);fg.setAttribute('d',RING[st.j])}
      fg.style.visibility=part(n,st)?'':'hidden';fg.style.strokeDasharray=(part(n,st)*100).toFixed(1)+' 200';   /* hidden at nothing: its round end would leave a dot */
      tot.textContent=fmt(n);nx.textContent=toGo(n,st)}
    draw(base);root.append(em,tot,nx,ul,btn);
    let state='ready';
    const settle=()=>{state='done';list.forEach(r=>{r.li.classList.add('off');r.li.classList.remove('fly')});btn.remove();root.dispatchEvent(new CustomEvent('collected',{bubbles:true}))};
    /* collected somewhere else (another panel further up, another device) */
    const other=()=>{if(state==='ready'&&!waitingIds().some(id=>left.includes(id))){draw(total());settle()}};
    addEventListener('strivium:points',other);addEventListener('strivium:synced',other);
    const start=()=>{if(state!=='ready')return;state='counting';btn.disabled=true;
      const from=at(base),to=at(base+all),bank=()=>{collect(left)};bank();SESSION.track('points-collected');
      const end=()=>{draw(base+all);settle();changed();setTimeout(()=>to!==from?levelUp(from,to):books(),reduced()?0:700)};
      if(reduced()){end();return}
      const away=root.getBoundingClientRect().top<0;if(away)root.scrollIntoView({block:'start',behavior:'smooth'});
      /* where each number has to go to reach the middle of the emblem */
      {const c=em.getBoundingClientRect();for(const r of list)if(r.pts){const b=r.li.querySelector('.g b').getBoundingClientRect();
        r.li.style.setProperty('--across',Math.round(c.left+c.width/2-b.left-b.width/2)+'px');r.li.style.setProperty('--up',Math.round(c.top+c.height/2-b.top-b.height/2)+'px')}}
      /* about a second and a half for a normal day; never more than about three */
      const long=Math.min(3000,Math.max(900,all*75)),n0=performance.now()+(away?650:250),lift=950;let beat=0;
      const starts=[];{let b=0;for(const r of list){starts.push(b);b+=r.pts}}
      const frame=now=>{
        const e=now-n0;
        list.forEach((r,i)=>{if(r.pts&&!r.gone&&e>=starts[i]/all*long){r.gone=true;r.li.classList.add('off','fly')}});
        const got=Math.max(0,Math.min(all,Math.round((e-lift)/long*all)));draw(base+got);
        const bt=Math.floor(e/300);if(got>0&&got<all&&bt!==beat){beat=bt;em.style.transform='scale('+(bt%2?1.035:1)+')'}
        if(got<all)requestAnimationFrame(frame);else{em.style.transform='';end()}};
      requestAnimationFrame(frame)};
    btn.onclick=start;
    if(auto){btn.remove();let y=null,still=0;
      const look=setInterval(()=>{
        if(state!=='ready'){clearInterval(look);return}
        if(!root.isConnected||document.hidden)return;
        const t=em.getBoundingClientRect(),on=t.top>=0&&t.bottom<=innerHeight;
        still=on&&scrollY===y?still+1:0;y=scrollY;
        if(still>=4){clearInterval(look);start()}},150)}
    return root}

  window.POINTS={BOOK,wordsIn,playWords,playReads,playsDone,books,STEPS,NAMES,COLOURS,at,after,part,toGo,fmt,total,waiting,collected,credit,bar,badge,panel,icon};
})();

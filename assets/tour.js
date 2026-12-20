/* Guided tours for the puzzles (Jacob, 19 Dec 2026). Shared by the games; each game supplies a sample board and its steps.

   Everything is dimmed except a coral box round the part being explained, with a short note beside it.
   - Look steps explain something and wait for Next.
   - Your-turn steps (act) let only the highlighted squares and the keys through. The game checks the move and calls
     TOUR.nudge(text) for a wrong one or TOUR.advance() for a right one.
   The tour never touches the real puzzle: the game swaps in its sample board while the tour runs and puts its own back after.

   TOUR.start({
     steps:[{title, body, body2?, act?:{tap,click}, hi:()=>[rects], keys?:()=>rect, enter?(), primary?, wait?}],
     onEnd(how, stepIndex),   how = 'done' | 'skip'
     extra?: {label, run}     a small link on every step (e.g. All controls); run() opens over the tour, which keeps going
   })
   A rect is anything with left/top/right/bottom in viewport pixels (a DOMRect, or the game's own projection of a 3D object).
   The boxes follow their rects every frame, so a moving camera or a resize keeps them in place. */
(function(){
  const css=`
.tour-dim,.tour-block{position:fixed;inset:0;z-index:60}
.tour-dim{background:rgba(34,26,32,.55);pointer-events:none;transition:opacity .3s}
.tour-block{background:transparent}
/* one thicker solid coral line, no soft halo (Jacob, 19 Dec 2026) */
.tour-spot{position:fixed;z-index:61;border:4px solid #ff5a36;border-radius:12px;pointer-events:none;transition:opacity .25s}
.tour-keys{position:fixed;z-index:61;border:3px dashed #ff5a36;border-radius:14px;pointer-events:none}
.tour-bub{position:fixed;z-index:62;width:min(320px,calc(100vw - 24px));background:var(--panel,#fffaf4);color:var(--ink,#221a20);border-radius:16px;padding:14px 16px 10px;
  box-shadow:0 16px 44px rgba(0,0,0,.32);font:15px/1.5 Figtree,system-ui,sans-serif;transition:top .3s,left .3s,opacity .25s}
.tour-bub h2{margin:0 0 4px;font:800 24px/1.1 'Big Shoulders Display',Impact,sans-serif;letter-spacing:.01em}
.tour-bub p{margin:0 0 6px}
.tour-bub .tour-do{font-weight:700}
.tour-bub .tour-nudge{color:#d23d1c;font-weight:700;font-size:14px}
.tour-bub .tour-nudge:empty{display:none}
.tour-nav{display:flex;align-items:center;gap:6px;margin-top:8px}
.tour-dots{display:flex;gap:5px;margin-right:auto}
.tour-dots i{width:7px;height:7px;border-radius:50%;background:var(--line,#e3d8ce)}.tour-dots i.on{background:#ff5a36}
.tour-nav button{border:0;border-radius:10px;font:700 14px Figtree,system-ui,sans-serif;min-height:40px;padding:0 14px;cursor:pointer;background:var(--key,#f1e9e1);color:var(--ink,#221a20)}
.tour-nav .tour-go{background:#ff5a36;color:#fff}
.tour-nav .tour-skip{background:transparent;color:var(--soft,#6a5f66);padding:0 8px}
.tour-nav .tour-turn{font-size:13px;font-weight:700;color:var(--soft,#6a5f66);padding:0 4px}
.tour-extra{background:none;border:0;padding:6px 0 0;color:var(--soft,#6a5f66);font:500 13px Figtree,system-ui,sans-serif;text-decoration:underline;text-underline-offset:3px;cursor:pointer}
.tour-bub.shake{animation:tourShake .35s}
/* phones: a tighter note, with All controls tucked in the top corner, so it covers less of the board */
@media(max-width:860px){.tour-bub{padding:12px 14px 8px;font-size:14px;line-height:1.42}.tour-bub h2{font-size:21px;padding-right:88px}
  .tour-extra{position:absolute;top:12px;right:14px;padding:0;min-height:0;height:auto;line-height:23px}.tour-nav{margin-top:4px}.tour-nav button{min-height:36px}}
@keyframes tourShake{20%,60%{transform:translateX(-5px)}40%,80%{transform:translateX(5px)}}
.tour-hidden{opacity:0}
.tour-offer{position:fixed;inset:0;z-index:60;display:grid;place-items:center;padding:16px;background:rgba(34,26,32,.45);animation:tourIn .3s ease-out}
.tour-offer .tour-bub{position:static;width:min(340px,100%)}
.tour-offer .tour-nav{justify-content:flex-end}
.tour-offer small{display:block;color:var(--soft,#6a5f66);font-size:13px;margin-top:2px}
@keyframes tourIn{from{opacity:0}to{opacity:1}}
@media(prefers-reduced-motion:reduce){.tour-bub.shake{animation:none}.tour-bub{transition:none}}`;
  let st=null;
  /* buttons are focused for keyboard users only: focusing one after a tap or on first load drew a focus ring round it (Jacob, 19 Dec 2026) */
  let kbd=false;addEventListener('keydown',e=>{if(e.key!=='Shift')kbd=true},true);addEventListener('pointerdown',()=>{kbd=false},true);
  const el=(c,tag='div')=>{const e=document.createElement(tag);e.className=c;return e};
  /* step text may mark **bold** words; everything else stays plain text */
  const rich=(e,t)=>{e.textContent='';String(t||'').split('**').forEach((x,k)=>{if(!x)return;const n=k%2?document.createElement('b'):document.createTextNode(x);if(k%2)n.textContent=x;e.appendChild(n)});return e};
  const coarse=()=>matchMedia('(pointer:coarse)').matches;
  function union(rs){rs=rs.filter(Boolean);if(!rs.length)return null;const p=8;
    return{l:Math.min(...rs.map(r=>r.left))-p,t:Math.min(...rs.map(r=>r.top))-p,r:Math.max(...rs.map(r=>r.right))+p,b:Math.max(...rs.map(r=>r.bottom))+p}}
  const box=(e,r)=>{if(!r){e.style.display='none';return}e.style.display='';Object.assign(e.style,{left:r.l+'px',top:r.t+'px',width:(r.r-r.l)+'px',height:(r.b-r.t)+'px'})};
  /* a full-screen path with rectangular holes: clip-path cuts them out of the dimming and out of the tap blocker */
  /* each hole is a rounded rectangle just inside its coral line, so no light shows outside the ring (Jacob, 19 Dec 2026) */
  function holes(rs){const W=innerWidth,H=innerHeight;let d=`M0 0H${W}V${H}H0Z`;
    for(const[r,k,rad]of rs)if(r){const l=r.l+k,t=r.t+k,R=r.r-k,B=r.b-k,q=Math.max(0,Math.min(rad,(R-l)/2,(B-t)/2));
      d+=`M${l+q} ${t}H${R-q}A${q} ${q} 0 0 1 ${R} ${t+q}V${B-q}A${q} ${q} 0 0 1 ${R-q} ${B}H${l+q}A${q} ${q} 0 0 1 ${l} ${B-q}V${t+q}A${q} ${q} 0 0 1 ${l+q} ${t}Z`}
    return`path(evenodd,'${d}')`}
  function place(spot,keys,avoid){
    const b=st.bub;b.style.width='';const W=innerWidth,H=innerHeight,m=12,bw=b.offsetWidth,bh=b.offsetHeight,g=14;
    if(!spot){b.style.left=(W-bw)/2+'px';b.style.top=Math.max(m,H*.25)+'px';return}
    const cx=Math.min(W-bw-m,Math.max(m,(spot.l+spot.r)/2-bw/2)),cy=Math.min(H-bh-m,Math.max(m,(spot.t+spot.b)/2-bh/2));
    const c={below:[cx,spot.b+g],above:[cx,spot.t-g-bh],right:[spot.r+g,cy],left:[spot.l-g-bw,cy],top:[cx,m],bottom:[cx,H-bh-m]};
    let order=W>860?['right','left','below','above','top','bottom']:['below','above','right','left','top','bottom'];
    const pp=st.steps[st.i].phonePlace;if(W<=860&&pp)order=[pp].concat(order.filter(k=>k!==pp));  /* e.g. keep the street view clear on phones */
    const hit=(x,y,r)=>r&&x<r.r&&x+bw>r.l&&y<r.b&&y+bh>r.t;
    /* never over the coral box or the keys; failing that, never over the keys (they're needed on your-turn steps) */
    /* a step's avoid (e.g. the whole board) is kept clear too when there's room */
    if(avoid){const ay=Math.min(H-bh-m,Math.max(m,cy));Object.assign(c,{avR:[avoid.r+g,ay],avRb:[avoid.r+g,avoid.b-bh],avRt:[avoid.r+g,avoid.t],avB:[cx,avoid.b+g],avL:[avoid.l-g-bw,ay]})}
    for(const pass of[2,1,0]){
      for(const k of(pass>1&&avoid?['avR','avRb','avRt','avB','avL'].concat(order):order)){const[x,y]=c[k];if(x>=m&&y>=m&&x+bw<=W-m&&y+bh<=H-m&&!hit(x,y,keys)&&!(pass&&hit(x,y,spot))&&!(pass>1&&hit(x,y,avoid))){b.style.left=x+'px';b.style.top=y+'px';return}}
      /* no room above or below (a tall column on a phone): a narrower note beside the box, so nothing inside it is covered */
      if(pass===1)for(const side of['right','left']){const aw=Math.min(bw,side==='right'?W-m-spot.r-g:spot.l-g-m);if(aw<170)continue;
        b.style.width=aw+'px';const h=b.offsetHeight,x=side==='right'?spot.r+g:spot.l-g-aw,y=Math.min(H-h-m,Math.max(m,(spot.t+spot.b)/2-h/2));
        if(y>=m&&!(keys&&x<keys.r&&x+aw>keys.l&&y<keys.b&&y+h>keys.t)){b.style.left=x+'px';b.style.top=y+'px';return}
        b.style.width=''}}
    b.style.left=cx+'px';b.style.top=((spot.t+spot.b)/2>H/2?m:Math.max(m,H-bh-m))+'px'}
  function frame(){if(!st)return;st.raf=requestAnimationFrame(frame);
    const s=st.steps[st.i];if(performance.now()<st.showAt)return;
    const spot=union(s.hi?s.hi():[]),keys=s.act&&s.keys?union([s.keys()]):null,avoid=s.avoid?union([].concat(s.avoid())):null;
    const sig=JSON.stringify([spot,keys,avoid,innerWidth,innerHeight,st.i,st.nudgeEl.textContent]);if(sig===st.sig)return;st.sig=sig;
    [st.dim,st.spot,st.bub].forEach(e=>e.classList.remove('tour-hidden'));
    box(st.spot,spot);box(st.keys,keys);st.spot.classList.toggle('act',!!s.act);
    const hs=[[spot,4,8],[keys,3,11]];  /* inset by each line's width; radius = its border radius minus that */
    st.dim.style.clipPath=holes(hs);
    st.block.style.clipPath=s.act?holes(hs):'none';
    place(spot,keys,avoid)}
  function render(){
    const s=st.steps[st.i],n=st.steps.length,last=st.i===n-1,prevAct=st.i>0&&st.steps[st.i-1].act;
    if(s.enter)s.enter();
    st.sig='';st.showAt=performance.now()+(s.wait||0);
    if(s.wait)[st.dim,st.spot,st.bub].forEach(e=>e.classList.add('tour-hidden')),st.keys.style.display='none';
    const b=st.bub;b.innerHTML='';
    if(s.title){const h=el('','h2');h.textContent=s.title;b.appendChild(h)}
    b.setAttribute('aria-label',(s.body||'').replace(/\*\*/g,''));
    for(const t of[s.body,s.body2])if(t)b.appendChild(rich(el('','p'),t));
    if(s.act&&(s.act.tap||s.act.click))b.appendChild(rich(el('tour-do','p'),coarse()?s.act.tap:s.act.click));
    const nd=el('tour-nudge','p');nd.setAttribute('aria-live','polite');b.appendChild(nd);st.nudgeEl=nd;
    const nav=el('tour-nav');const dots=el('tour-dots');dots.setAttribute('aria-hidden','true');
    dots.innerHTML=st.steps.map((_,k)=>`<i class="${k===st.i?'on':''}"></i>`).join('');nav.appendChild(dots);
    if(!last){const k=el('tour-skip','button');k.type='button';k.textContent='Skip';k.onclick=()=>end('skip');nav.appendChild(k)}
    if(st.i>0&&!s.act&&!prevAct){const k=el('','button');k.type='button';k.textContent='Back';k.onclick=()=>go(-1);nav.appendChild(k)}
    if(s.act){const t=el('tour-turn','span');t.textContent='Your turn';nav.appendChild(t)}
    else{const k=el('tour-go','button');k.type='button';k.textContent=s.primary||(last?'Start':'Next');k.onclick=()=>last?end('done'):go(1);nav.appendChild(k);st.goBtn=k}
    b.appendChild(nav);
    /* the extra link (e.g. All controls) sits on every step and opens above the tour without ending it */
    if(st.extra){const x=el('tour-extra','button');x.type='button';x.textContent=st.extra.label;x.onclick=()=>st.extra.run();b.appendChild(x)}
    const st0=st;
    if(!s.act&&st.goBtn&&kbd)setTimeout(()=>{if(st===st0&&st.goBtn&&st.goBtn.isConnected)st.goBtn.focus({preventScroll:true})},(s.wait||0)+30);
  }
  function go(d){if(!st)return;const n=st.i+d;if(n<0||n>=st.steps.length)return;st.i=n;st.goBtn=null;render()}
  function end(how){if(!st)return;const s=st;cancelAnimationFrame(s.raf);[s.dim,s.block,s.spot,s.keys,s.bub].forEach(e=>e.remove());st=null;s.onEnd&&s.onEnd(how,s.i)}
  function start(o){
    if(st)end('skip');
    if(!document.getElementById('tour-css')){const c=el('','style');c.id='tour-css';c.textContent=css;document.head.appendChild(c)}
    st=Object.assign({i:0,sig:'',showAt:0},o);
    st.dim=el('tour-dim');st.block=el('tour-block');st.spot=el('tour-spot');st.keys=el('tour-keys');
    st.bub=el('tour-bub');st.bub.setAttribute('role','dialog');
    [st.dim,st.block,st.spot,st.keys,st.bub].forEach(e=>document.body.appendChild(e));
    render();st.raf=requestAnimationFrame(frame)}
  function nudge(t){if(!st)return;rich(st.nudgeEl,t);if(!t)return;  /* clearing the note on a right answer must not shake */
    const b=st.bub;b.classList.remove('shake');void b.offsetWidth;b.classList.add('shake');st.sig=''}
  /* the first-visit question: a tour only if they want one (Jacob, 19 Dec 2026) */
  let offerEl=null;
  function offer(o){
    if(!document.getElementById('tour-css')){const c=el('','style');c.id='tour-css';c.textContent=css;document.head.appendChild(c)}
    if(offerEl||st)return;const w=el('tour-offer'),b=el('tour-bub');b.setAttribute('role','dialog');
    b.innerHTML='<h2 id="tourOfferT"></h2><p></p><small></small><div class="tour-nav"><button type="button" class="tour-skip"></button><button type="button" class="tour-go"></button></div>';
    const h2=b.querySelector('h2');if(o.title)h2.textContent=o.title;else h2.remove();rich(b.querySelector('p'),o.body);const sm=b.querySelector('small');if(o.note)sm.textContent=o.note;else sm.remove();b.setAttribute('aria-label',o.body.replace(/\*\*/g,''));
    const[no,yes]=b.querySelectorAll('button');no.textContent=o.no||'No thanks';yes.textContent=o.yes||'Show me how';
    const close=f=>{if(!offerEl)return;offerEl.remove();offerEl=null;removeEventListener('keydown',key,true);f&&f()};
    const key=e=>{if(e.key==='Escape'){e.stopPropagation();e.preventDefault();close(o.onNo)}else if(e.key==='Enter'&&!b.contains(document.activeElement)){e.stopPropagation();e.preventDefault();close(o.onYes)}else if(e.key!=='Tab'&&e.key!=='Enter'&&e.key!==' '){e.stopPropagation()}};
    no.onclick=()=>close(o.onNo);yes.onclick=()=>close(o.onYes);
    w.appendChild(b);document.body.appendChild(w);offerEl=w;addEventListener('keydown',key,true);if(kbd)yes.focus({preventScroll:true})}
  window.TOUR={start,end,nudge,offer,get offering(){return !!offerEl},get kbd(){return kbd},
    advance(){if(st){st.goBtn=null;if(st.i<st.steps.length-1){st.i++;render()}}},
    next(){if(st&&!st.steps[st.i].act){if(st.i===st.steps.length-1)end('done');else go(1)}},
    back(){if(st&&!st.steps[st.i].act&&!(st.i>0&&st.steps[st.i-1].act))go(-1)},
    get active(){return !!st},get step(){return st?st.steps[st.i]:null},get index(){return st?st.i:-1}};
})();

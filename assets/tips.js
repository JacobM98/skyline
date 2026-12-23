/* First-visit tour (Jacob, 22 Dec 2026): on the home page only, a small box steps through what Strivium is, then each of
   Today, Choose and Fill my time, then points, outlining each one in coral, and ends on a short video. Nothing appears after a card is tapped (Jacob:
   "If you click today, I don't think that card should appear"). Once per device; people who have used Strivium on this
   device before don't see it. ?tips shows it again. Replaces the old welcome cards (assets/welcome.js, switched off 21 Dec). */
(function(){
  const q=new URLSearchParams(location.search);
  let store=null;try{store=localStorage;store.getItem('x')}catch(e){}
  if(!store)return;
  const KEY='tip-seen:tour';
  if(q.has('tips')){store.removeItem(KEY);q.delete('tips');const s=q.toString();
    history.replaceState(history.state,'',location.pathname+(s?'?'+s:'')+location.hash)}
  else if(store.getItem(KEY))return;
  else for(let i=0;i<store.length;i++){const k=store.key(i)||'';
    /* anyone who has read, played or collected points here already knows their way round */
    if(/^(recall|skyline-|lamplight-|woodcut-|af-|points$|strivium-welcomed$|tip-seen:)/.test(k)){store.setItem(KEY,'1');return}}
  if(/(^|&)play(=|&|$)/.test(location.search.slice(1)))return;
  const STEPS=[
    Object.assign({el:null},{h:'Welcome to Strivium.',p:'Social media is built to keep you scrolling. Strivium is what to open instead: real writing and real puzzles that make you think, and then let you go. Here’s how it works.'}),
    Object.assign({el:'.hub .card[data-k=today]'},{h:'Today’s read and puzzle.',p:'Everyone gets the same article and puzzle each day. Read the article, answer a few questions from memory, then take on the puzzle. Aim for the fewest moves. If it feels hard, it’s working.'}),
    Object.assign({el:'.hub .card[data-k=choose]'},{h:'Pick for yourself.',p:'Pick an article by how long you’ve got, a puzzle, or a glimpse: a poem or a painting. It’s one thing at a time, and when you finish, you can pick the next straight away.'}),
    Object.assign({el:'.hub .card[data-k=fill]'},{h:'Say how long you’ve got.',p:'Pick the minutes and Strivium fills them with a mix of articles, puzzles, poems and paintings, one after another. You can leave things out in Settings.'}),
    Object.assign({el:'#lvl'},{h:'Points for what you finish.',p:'Everything you finish earns points, with a bonus for doing both of Today’s. They take you from Reader to Polymath, and your level shows up here.'}),
    /* Jacob, 23 Dec 2026: the tour ends on the Fill my time video. No sound; loads only when this step opens */
    Object.assign({el:null},{h:'See it in action.',v:'/assets/video/fill-my-time'})];
  function track(n){try{if(window.goatcounter&&goatcounter.count)goatcounter.count({path:n,title:n,event:true})}catch(e){}}
  const css=`
.tip{position:fixed;z-index:58;left:50%;bottom:calc(16px + env(safe-area-inset-bottom));transform:translateX(-50%);width:min(440px,calc(100vw - 24px));
  background:var(--panel,#faf6f2);color:var(--ink,#221a20);border:1px solid var(--line,#ebe2da);border-left:5px solid #ff5a36;border-radius:18px;
  padding:16px 18px 12px;box-shadow:0 18px 48px rgba(20,16,30,.22);font:15.5px/1.5 Figtree,system-ui,sans-serif;animation:tipIn .35s cubic-bezier(.2,.7,.2,1) both}
.tip h3{margin:0 0 4px;font:800 24px/1.1 'Big Shoulders Display',Impact,sans-serif;letter-spacing:.01em;text-transform:none}
.tip video{display:block;margin:8px auto 0;width:min(100%,360px,calc(80vh - 136px));width:min(100%,360px,calc(80dvh - 136px));height:auto;aspect-ratio:4/5;border-radius:12px;background:#fff;cursor:pointer}
.tip video:focus-visible{outline:3px solid #ff5a36;outline-offset:2px}
.tip p{margin:0;color:var(--soft,#6a5f66)}.tip p b{color:var(--ink,#221a20)}
.tip .tip-nav{display:flex;align-items:center;gap:14px;margin-top:10px}.tip .tip-n{font-size:13px;color:var(--soft,#6a5f66);margin-right:auto}
.tip .tip-skip{background:none;color:var(--soft,#6a5f66);padding:0 4px;font-weight:600}
.tip-on{position:relative;z-index:57;outline:2.5px solid #ff5a36!important;outline-offset:3px;border-radius:18px;box-shadow:0 0 0 8px rgba(255,90,54,.12)!important;transition:outline-color .2s}
#lvl.tip-on{padding-right:7px;margin-right:-7px;outline-offset:4px;border-radius:999px}
.tip button{border:0;border-radius:999px;min-height:40px;padding:0 20px;background:#ff5a36;color:#fff;font:700 15px Figtree,system-ui,sans-serif;cursor:pointer}
.tip button:focus-visible{outline:3px solid #ff5a36;outline-offset:2px}
.tip.out{animation:tipOut .2s ease-in both}
@keyframes tipIn{from{opacity:0;transform:translate(-50%,16px)}to{opacity:1;transform:translate(-50%,0)}}
@keyframes tipOut{to{opacity:0;transform:translate(-50%,12px)}}
@media(prefers-reduced-motion:reduce){.tip,.tip.out{animation:none}}`;
  let box=null,on=null,i=0;
  const mark=el=>{if(on)on.classList.remove('tip-on');on=el;if(el)el.classList.add('tip-on')};
  function end(how){if(!box)return;store.setItem(KEY,'1');track(how);mark(null);const b=box;box=null;b.classList.add('out');setTimeout(()=>b.remove(),200)}
  function step(n){i=n;const S=STEPS[n];track('tip-'+(n+1));
    const el=S.el&&document.querySelector(S.el);mark(el&&!el.hidden&&el.offsetParent!==null?el:null);
    const last=n===STEPS.length-1;
    box.innerHTML='<h3>'+S.h+'</h3>'+(S.v?'<video src="'+S.v+'.mp4" width="720" height="900" muted playsinline preload="auto" tabindex="0" aria-label="A Fill my time session, from a puzzle to a level-up. No sound."></video>':'<p>'+S.p+'</p>')+'<div class="tip-nav"><span class="tip-n">'+(n+1)+' of '+STEPS.length+'</span>'+
      (last?'':'<button type="button" class="tip-skip">Skip</button>')+'<button type="button" class="tip-go">'+(last?'Start':'Next')+'</button></div>';
    if(S.v)film(box.querySelector('video'),S.v+'.webp');
    const sk=box.querySelector('.tip-skip');if(sk)sk.onclick=()=>end('tip-skip-'+(n+1));
    box.querySelector('.tip-go').onclick=()=>last?end('tip-done'):step(n+1)}
  /* plays by itself, and a tap pauses it; with reduced motion, or if the browser refuses, it waits with the usual controls */
  function film(v,still){v.muted=true;const wait=()=>{v.poster=still;v.controls=true}; /* the film opens on a blank page, so the still is only for when it waits */
    const flip=()=>{if(v.controls)return;v.paused?v.play().catch(()=>{}):v.pause()};
    v.onclick=flip;v.onkeydown=e=>{if(!v.controls&&(e.key===' '||e.key==='Enter')){e.preventDefault();flip()}};
    if(matchMedia('(prefers-reduced-motion:reduce)').matches)wait();
    else v.play().catch(()=>{if(v.isConnected)wait()})}
  function open(){if(box)return;const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
    box=document.createElement('div');box.className='tip';box.setAttribute('role','dialog');box.setAttribute('aria-label','Welcome to Strivium');
    document.body.appendChild(box);step(0)}
  const go=()=>{if(document.querySelector('.hub .card'))setTimeout(open,500);else setTimeout(go,150)};
  go();
  /* tapping one of the choices ends the tour; nothing more appears */
  document.addEventListener('click',e=>{if(box&&e.target.closest&&e.target.closest('.hub .card'))end('tip-left-'+(i+1))},true);
  addEventListener('keydown',e=>{if(e.key==='Escape')end('tip-skip-'+(i+1))});
  window.TIPS={open,end};
})();

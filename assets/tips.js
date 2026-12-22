/* First-go tips (Jacob, 22 Dec 2026): a small box the first time someone opens the site, and the first time they open
   Today, Choose and Fill my time, and the first time points are waiting to collect. Each shows once per device, then never again. People who have used Strivium on this
   device before don't see them. Add ?tips to the address to see them all again. Replaces the old welcome cards
   (assets/welcome.js, switched off 21 Dec). */
(function(){
  const q=new URLSearchParams(location.search);
  let store=null;try{store=localStorage;store.getItem('x')}catch(e){}
  const get=k=>{try{return store?store.getItem(k):null}catch(e){return null}};
  const set=k=>{try{if(store)store.setItem(k,'1')}catch(e){}};
  const K=t=>'tip-seen:'+t;
  if(!store)return;
  if(q.has('tips')){['welcome','today','choose','fill','points'].forEach(t=>store.removeItem(K(t)));q.delete('tips');const s=q.toString();
    history.replaceState(history.state,'',location.pathname+(s?'?'+s:'')+location.hash)}
  else if(!get(K('welcome'))){
    /* anyone who has read, played or collected points here already knows their way round */
    for(let i=0;i<store.length;i++){const k=store.key(i)||'';
      if(/^(recall|skyline-|lamplight-|woodcut-|af-|points$|strivium-welcomed$)/.test(k)){['welcome','today','choose','fill','points'].forEach(t=>set(K(t)));return}}}

  const TIPS={
    welcome:{h:'Welcome to Strivium.',p:'Social media is built to keep you scrolling. Strivium is what to open instead: real writing and real puzzles that make you think, and then let you go. Start with <b>Today</b>, pick something yourself in <b>Choose</b>, or let <b>Fill my time</b> pick for you.'},
    today:{h:'Today’s read and puzzle.',p:'Everyone gets the same article and puzzle each day. Read the article, answer a few questions from memory, then take on the puzzle. Aim for the fewest moves. If it feels hard, it’s working.'},
    choose:{h:'Pick for yourself.',p:'Pick an article by how long you’ve got, a puzzle, or a <b>vignette</b>: a poem or a painting. It’s one thing at a time, and when you finish, you can pick the next straight away.'},
    points:{h:'Points for what you finish.',p:'Everything you finish earns points: articles by their length, puzzles by your score, with a bonus for doing both of Today’s. Tap <b>Finish</b> to add them up and climb from <b>Reader</b> to <b>Polymath</b>. Points are never lost.'},
    fill:{h:'Say how long you’ve got.',p:'Pick the minutes and Strivium fills them with a mix of articles, puzzles, poems and paintings, one after another. When the time’s up, you’re done. You can leave things out in Settings.'}
  };

  function track(n){try{if(window.goatcounter&&goatcounter.count)goatcounter.count({path:n,title:n,event:true})}catch(e){}}
  const css=`
.tip{position:fixed;z-index:58;left:50%;bottom:calc(16px + env(safe-area-inset-bottom));transform:translateX(-50%);width:min(440px,calc(100vw - 24px));
  background:var(--panel,#faf6f2);color:var(--ink,#221a20);border:1px solid var(--line,#ebe2da);border-left:5px solid #ff5a36;border-radius:18px;
  padding:16px 18px 12px;box-shadow:0 18px 48px rgba(20,16,30,.22);font:15.5px/1.5 Figtree,system-ui,sans-serif;animation:tipIn .35s cubic-bezier(.2,.7,.2,1) both}
.tip h3{margin:0 0 4px;font:800 24px/1.1 'Big Shoulders Display',Impact,sans-serif;letter-spacing:.01em;text-transform:none}
.tip p{margin:0;color:var(--soft,#6a5f66)}.tip p b{color:var(--ink,#221a20)}
.tip .tip-nav{display:flex;justify-content:flex-end;margin-top:10px}
.tip button{border:0;border-radius:999px;min-height:40px;padding:0 20px;background:#ff5a36;color:#fff;font:700 15px Figtree,system-ui,sans-serif;cursor:pointer}
.tip button:focus-visible{outline:3px solid #ff5a36;outline-offset:2px}
.tip.out{animation:tipOut .2s ease-in both}
@keyframes tipIn{from{opacity:0;transform:translate(-50%,16px)}to{opacity:1;transform:translate(-50%,0)}}
@keyframes tipOut{to{opacity:0;transform:translate(-50%,12px)}}
@media(prefers-reduced-motion:reduce){.tip,.tip.out{animation:none}}`;
  let st=null,box=null,showing=null;
  function hide(){if(!box)return;const b=box;box=null;showing=null;b.classList.add('out');setTimeout(()=>b.remove(),200)}
  function show(t){
    if(get(K(t))||showing===t)return;hide();set(K(t));track('tip-'+t);
    if(!st){st=document.createElement('style');st.textContent=css;document.head.appendChild(st)}
    box=document.createElement('div');box.className='tip';box.setAttribute('role','status');showing=t;
    box.innerHTML='<h3>'+TIPS[t].h+'</h3><p>'+TIPS[t].p+'</p><div class="tip-nav"><button type="button">Got it</button></div>';
    box.querySelector('button').onclick=hide;document.body.appendChild(box)}
  /* first points panel: wrap POINTS.panel once it exists */
  (function hook(n){const P=window.POINTS;if(!P||!P.panel){if(n<40)setTimeout(()=>hook(n+1),250);return}
    const orig=P.panel;P.panel=function(){const r=orig.apply(this,arguments);if(r&&!get(K('points')))setTimeout(()=>show('points'),900);return r}})(0);
  window.TIPS={show,hide};

  /* the welcome box once the home page's three choices are on screen; the others the first time each card is opened */
  const ready=()=>document.querySelector('.hub .card');
  const go=()=>{if(/[?&]play\b/.test(location.search))return;if(ready()){if(!get(K('welcome')))setTimeout(()=>show('welcome'),500)}else setTimeout(go,150)};
  go();
  document.addEventListener('click',e=>{const c=e.target.closest&&e.target.closest('.hub .card[data-k]');if(!c)return;
    const t=c.dataset.k;if(!TIPS[t]||get(K(t)))return;
    if(showing==='welcome')hide();
    try{sessionStorage.setItem('tip-pending',t)}catch(_){}   /* Today can reload the page (?play), so the box waits for it */
    setTimeout(()=>{try{sessionStorage.removeItem('tip-pending')}catch(_){}show(t)},t==='today'?700:350)},true);
  try{const t=sessionStorage.getItem('tip-pending');if(t&&TIPS[t]){sessionStorage.removeItem('tip-pending');setTimeout(()=>show(t),700)}}catch(_){}
  addEventListener('keydown',e=>{if(e.key==='Escape')hide()});
})();

/* Two helps for reading, asked for by Jacob on 23 Dec 2026. Both only add marks to the text, never words, so quotes, the reader's
   place and the word count don't change. The marks come from content/modern/<slug>.json (build_articles.py).
   - Meanings, for any essay: .old marks a hard word (technical, archaic or half-remembered), and a tap shows what it means here.
   - "Modernised", for older out-of-copyright essays only: .brk marks where a new, shorter paragraph starts, and does nothing
     until body.modern is on. The choice is kept for every older essay.
   - Headings, for some of those: a .brk with data-head also starts a section, and shows our heading in coral, in "Modernised" only.
   Loaded only by essays with marks; bump its ?v=N in build_articles.py when it changes. */
(function(){
  const box=document.querySelector('.body');if(!box)return;
  const KEY='older-view',TAPPED='meanings-tapped',breaks=box.querySelector('.brk'),heads=[...box.querySelectorAll('.brk[data-head]')],olds=[...box.querySelectorAll('.old')];
  const st=document.createElement('style');st.textContent=
    '.views{margin:22px 0 26px}'+
    '.views div{display:grid;grid-template-columns:1fr 1fr;max-width:300px;margin:0 auto;padding:3px;border-radius:12px;background:var(--key)}'+
    '.views button{min-height:44px;padding:0 6px;border:0;border-radius:9px;background:none;color:var(--soft);font:500 15px/1 var(--sans);cursor:pointer}'+
    '.views button[aria-pressed=true]{background:var(--bg);color:var(--ink);font-weight:700}'+
    '.views button:focus-visible,.old:focus-visible{outline:3px solid var(--coral);outline-offset:2px}'+
    '.views p{margin:14px 0 0;font-size:15px;color:var(--soft);text-align:center;text-wrap:balance}'+
    '.taphint{margin:0 0 22px;font-size:15px;color:var(--soft);text-align:center;text-wrap:balance}'+
    '.modern .brk{display:block;height:1.05em}'+
    '.modern .brk[data-head]{height:auto}'+
    '.modern .brk[data-head]::before,.firsthead{content:attr(data-head);display:block;font:800 30px/1.05 var(--display);text-transform:uppercase;letter-spacing:.01em;color:var(--coral);margin:1.7em 0 .55em}'+
    '.firsthead{margin-top:0}body:not(.modern) .firsthead{display:none}'+
    '.old{cursor:pointer;border-radius:4px;text-decoration:underline dotted 1.5px color-mix(in srgb,var(--coral) 75%,transparent);text-underline-offset:5px}'+
    '.old[aria-expanded=true]{background:color-mix(in srgb,var(--coral) 18%,transparent);text-decoration-color:transparent}'+
    '.means{position:absolute;z-index:5;max-width:min(300px,calc(100vw - 24px));padding:9px 13px;border-radius:10px;background:var(--ink);color:light-dark(#fff,#111318);font:500 16px/1.35 var(--sans);pointer-events:none}'+
    '.means[hidden]{display:none}'+
    '.means::after{content:"";position:absolute;left:var(--x);bottom:-5px;width:10px;height:10px;margin-left:-5px;background:inherit;transform:rotate(45deg)}'+
    '.means.below::after{bottom:auto;top:-5px}';
  document.head.append(st);

  const views=document.createElement('div');views.className='views';
  views.innerHTML='<div role="group" aria-label="How to read this essay"><button type="button">Original</button><button type="button">Modernised</button></div><p></p>';
  const [plain,modern]=views.querySelectorAll('button'),note=views.querySelector('p');
  const who=(document.querySelector('.byline')||{textContent:''}).textContent.replace(/^\s*By\s+/,'').split(',')[0].trim();
  note.textContent='Every word'+(heads.length?' except the headings':'')+' is still '+(who||'the author')+'’s, in shorter paragraphs.';
  if(breaks)box.before(views);

  const tip=document.createElement('div');tip.className='means';tip.setAttribute('role','status');tip.hidden=true;document.body.append(tip);
  let open=null;
  function close(){if(open)open.setAttribute('aria-expanded','false');open=null;tip.hidden=true}
  function show(w){
    if(open===w){close();return}
    try{localStorage.setItem(TAPPED,'1')}catch(e){}
    close();open=w;w.setAttribute('aria-expanded','true');
    tip.textContent=w.dataset.means;tip.hidden=false;tip.style.left='0';
    /* in the player this page is a frame as tall as the essay, so how close the word is to the top is the frame's place plus its own */
    let up=0;try{if(window.frameElement)up=window.frameElement.getBoundingClientRect().top}catch(e){}
    const rs=w.getClientRects(),a=rs[0],z=rs[rs.length-1],t=tip.getBoundingClientRect(),vw=document.documentElement.clientWidth;
    const below=up+a.top-t.height-10<76,r=below?z:a,mid=r.left+r.width/2,left=Math.max(12,Math.min(vw-12-t.width,mid-t.width/2));
    tip.classList.toggle('below',below);
    tip.style.left=left+scrollX+'px';tip.style.top=scrollY+(below?r.bottom+8:r.top-t.height-8)+'px';
    tip.style.setProperty('--x',Math.max(16,Math.min(t.width-16,mid-left))+'px')}

  function set(on){
    close();document.body.classList.toggle('modern',on);
    for(const h of heads)for(const [k,v] of [['role','heading'],['aria-level','2'],['aria-label',h.dataset.head]])on?h.setAttribute(k,v):h.removeAttribute(k);
    plain.setAttribute('aria-pressed',String(!on));modern.setAttribute('aria-pressed',String(on));note.hidden=!on}
  function choose(on){set(on);try{localStorage.setItem(KEY,on?'modern':'original')}catch(e){}}
  plain.addEventListener('click',()=>choose(false));modern.addEventListener('click',()=>choose(true));
  document.addEventListener('click',e=>{
    const w=e.target.closest('.old');
    if(w&&getSelection().isCollapsed)show(w);else close()});
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape')close();
    else if((e.key==='Enter'||e.key===' ')&&e.target.matches&&e.target.matches('.old')){e.preventDefault();show(e.target)}});
  let vw=innerWidth;addEventListener('resize',()=>{if(innerWidth!==vw){vw=innerWidth;close()}});

  let was='',tapped='';try{was=localStorage.getItem(KEY)||'';tapped=localStorage.getItem(TAPPED)||''}catch(e){}
  for(const w of olds){w.setAttribute('role','button');w.tabIndex=0;w.setAttribute('aria-expanded','false')}
  if(olds.length&&!tapped){ /* only until the reader has tapped a word once, on any essay */
    const hint=document.createElement('p');hint.className='taphint';hint.textContent='Tap an underlined word for its meaning.';box.before(hint)}
  /* a heading on the first line goes above the text, so the big first letter stays the essay's own */
  if(heads[0]&&heads[0].parentNode===box.firstElementChild&&!heads[0].previousSibling){
    const h=document.createElement('h2');h.className='firsthead';h.textContent=heads[0].dataset.head;box.before(h);heads.shift().remove()}
  set(!!breaks&&was==='modern');
})();

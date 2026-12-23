/* "Modernised" view of an older essay (Jacob, 23 Dec 2026): the author's own words in shorter paragraphs, with a tap on an old
   word showing its meaning. The text is on the page once: .brk marks where a new paragraph starts and .old marks a word with
   a meaning, and both do nothing until body.modern is on. So quotes, the reader's place and the word count are the same in
   either view. The marks come from content/modern/<slug>.json (build_articles.py). The choice is kept for every older essay.
   Loaded only by essays that have the view; bump its ?v=N in build_articles.py when it changes. */
(function(){
  const box=document.querySelector('.body');if(!box)return;
  const KEY='older-view',olds=[...box.querySelectorAll('.old')];
  const st=document.createElement('style');st.textContent=
    '.views{margin:22px 0 26px}'+
    '.views div{display:grid;grid-template-columns:1fr 1fr;max-width:300px;margin:0 auto;padding:3px;border-radius:12px;background:var(--key)}'+
    '.views button{min-height:44px;padding:0 6px;border:0;border-radius:9px;background:none;color:var(--soft);font:500 15px/1 var(--sans);cursor:pointer}'+
    '.views button[aria-pressed=true]{background:var(--bg);color:var(--ink);font-weight:700}'+
    '.views button:focus-visible,.modern .old:focus-visible{outline:3px solid var(--coral);outline-offset:2px}'+
    '.views p{margin:14px 0 0;font-size:15px;color:var(--soft);text-align:center;text-wrap:balance}'+
    '.modern .brk{display:block;height:1.05em}'+
    '.modern .old{cursor:pointer;border-radius:4px;text-decoration:underline dotted 1.5px color-mix(in srgb,var(--coral) 75%,transparent);text-underline-offset:5px}'+
    '.modern .old[aria-expanded=true]{background:color-mix(in srgb,var(--coral) 18%,transparent);text-decoration-color:transparent}'+
    '.means{position:absolute;z-index:5;max-width:min(300px,calc(100vw - 24px));padding:9px 13px;border-radius:10px;background:var(--ink);color:light-dark(#fff,#111318);font:500 16px/1.35 var(--sans);pointer-events:none}'+
    '.means[hidden]{display:none}'+
    '.means::after{content:"";position:absolute;left:var(--x);bottom:-5px;width:10px;height:10px;margin-left:-5px;background:inherit;transform:rotate(45deg)}'+
    '.means.below::after{bottom:auto;top:-5px}';
  document.head.append(st);

  const views=document.createElement('div');views.className='views';
  views.innerHTML='<div role="group" aria-label="How to read this essay"><button type="button">Original</button><button type="button">Modernised</button></div><p></p>';
  const [plain,modern]=views.querySelectorAll('button'),note=views.querySelector('p');
  const who=(document.querySelector('.byline')||{textContent:''}).textContent.replace(/^\s*By\s+/,'').split(',')[0].trim();
  note.textContent='Every word is still '+(who||'the author')+'’s, in shorter paragraphs. Tap an underlined word for its meaning.';
  box.before(views);

  const tip=document.createElement('div');tip.className='means';tip.setAttribute('role','status');tip.hidden=true;document.body.append(tip);
  let open=null;
  function close(){if(open)open.setAttribute('aria-expanded','false');open=null;tip.hidden=true}
  function show(w){
    if(open===w){close();return}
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
    plain.setAttribute('aria-pressed',String(!on));modern.setAttribute('aria-pressed',String(on));note.hidden=!on;
    for(const w of olds)if(on){w.setAttribute('role','button');w.tabIndex=0;w.setAttribute('aria-expanded','false')}
      else for(const k of ['role','tabindex','aria-expanded'])w.removeAttribute(k)}
  function choose(on){set(on);try{localStorage.setItem(KEY,on?'modern':'original')}catch(e){}}
  plain.addEventListener('click',()=>choose(false));modern.addEventListener('click',()=>choose(true));
  document.addEventListener('click',e=>{
    const w=document.body.classList.contains('modern')&&e.target.closest('.old');
    if(w&&getSelection().isCollapsed)show(w);else close()});
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape')close();
    else if((e.key==='Enter'||e.key===' ')&&e.target.matches&&e.target.matches('.modern .old')){e.preventDefault();show(e.target)}});
  let vw=innerWidth;addEventListener('resize',()=>{if(innerWidth!==vw){vw=innerWidth;close()}});

  let was='';try{was=localStorage.getItem(KEY)||''}catch(e){}
  set(was==='modern');
})();

/* "Modernised", for older out-of-copyright essays only (Jacob, 23 Dec 2026). It only adds marks to the text, never words, so quotes,
   the reader's place and the word count don't change. The marks come from content/modern/<slug>.json (build_articles.py):
   - .brk marks where a new, shorter paragraph starts, and does nothing until body.modern is on. The choice is kept for every older essay.
   - Headings, for some of those: a .brk with data-head also starts a section, and shows our heading in coral, in "Modernised" only.
   Loaded only by essays with breaks; bump its ?v=N in build_articles.py when it changes. Meanings used to be here too, on
   underlined words; since 25 Dec 2026 any word can be looked up instead (assets/words.js). */
(function(){
  const box=document.querySelector('.body');if(!box||!box.querySelector('.brk'))return;
  const KEY='older-view',heads=[...box.querySelectorAll('.brk[data-head]')];
  const st=document.createElement('style');st.textContent=
    '.views{margin:22px 0 26px}'+
    '.views div{display:grid;grid-template-columns:1fr 1fr;max-width:300px;margin:0 auto;padding:3px;border-radius:12px;background:var(--key)}'+
    '.views button{min-height:44px;padding:0 6px;border:0;border-radius:9px;background:none;color:var(--soft);font:500 15px/1 var(--sans);cursor:pointer}'+
    '.views button[aria-pressed=true]{background:var(--bg);color:var(--ink);font-weight:700}'+
    '.views button:focus-visible{outline:3px solid var(--coral);outline-offset:2px}'+
    '.views p{margin:14px 0 0;font-size:15px;color:var(--soft);text-align:center;text-wrap:balance}'+
    '.modern .brk{display:block;height:1.05em}'+
    '.modern .brk[data-head]{height:auto}'+
    '.modern .brk[data-head]::before,.firsthead{content:attr(data-head);display:block;font:800 30px/1.05 var(--display);text-transform:uppercase;letter-spacing:.01em;color:var(--coral);margin:1.7em 0 .55em}'+
    '.firsthead{margin-top:0}body:not(.modern) .firsthead{display:none}';
  document.head.append(st);

  const views=document.createElement('div');views.className='views';
  views.innerHTML='<div role="group" aria-label="How to read this essay"><button type="button">Original</button><button type="button">Modernised</button></div><p></p>';
  const [plain,modern]=views.querySelectorAll('button'),note=views.querySelector('p');
  const who=(document.querySelector('.byline')||{textContent:''}).textContent.replace(/^\s*By\s+/,'').split(',')[0].trim();
  note.textContent='Every word'+(heads.length?' except the headings':'')+' is still '+(who||'the author')+'’s, in shorter paragraphs.';
  box.before(views);

  function set(on){
    document.body.classList.toggle('modern',on);
    for(const h of heads)for(const [k,v] of [['role','heading'],['aria-level','2'],['aria-label',h.dataset.head]])on?h.setAttribute(k,v):h.removeAttribute(k);
    plain.setAttribute('aria-pressed',String(!on));modern.setAttribute('aria-pressed',String(on));note.hidden=!on}
  function choose(on){set(on);try{localStorage.setItem(KEY,on?'modern':'original')}catch(e){}}
  plain.addEventListener('click',()=>choose(false));modern.addEventListener('click',()=>choose(true));
  let was='';try{was=localStorage.getItem(KEY)||''}catch(e){}
  /* a heading on the first line goes above the text, so the big first letter stays the essay's own */
  if(heads[0]&&heads[0].parentNode===box.firstElementChild&&!heads[0].previousSibling){
    const h=document.createElement('h2');h.className='firsthead';h.textContent=heads[0].dataset.head;box.before(h);heads.shift().remove()}
  set(was==='modern');
})();

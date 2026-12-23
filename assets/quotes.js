/* Quotes (Jacob, 22 Dec 2026): highlight a passage in an article or a poem and a "Save quote" button appears; saved ones are
   listed at /quotes/, opened from Settings. Loaded by articles (templates/article.html), the poem page, Settings and /quotes/.
   Bump its ?v=N there when it changes.

   Each quote is a key of its own, saved-quote:<source>/<hash of the words> = {at, on, text, title, by}, where source is
   article/<slug> or poem/<slug>. Taking one down keeps the key as {at, on:0}, without the words, so the newest choice
   reaches a signed-in reader's other devices (assets/account.js, NEWEST).

   Phones show their own menu (Copy, Share…) right by the highlighted words, and that can't be added to or moved. So with
   touch our button keeps away from it, near the foot of the screen; with a mouse it sits just under the words. */
(function(){
  if(window.QUOTES)return;
  const SQ='saved-quote:',MAX=1000;
  const get=k=>{try{return JSON.parse(localStorage.getItem(k)||'null')}catch(e){return null}};
  const put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch(e){return false}};
  const track=n=>{try{if(window.goatcounter&&window.goatcounter.count)window.goatcounter.count({path:n,title:n,event:true})}catch(e){}};
  const hash=s=>{let a=5381,b=52711;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=(a*33^c)>>>0;b=(b*31^c)>>>0}return a.toString(36)+b.toString(36)};
  const idOf=(src,text)=>src+'/'+hash(text.replace(/\s+/g,' '));
  const has=id=>!!(get(SQ+id)||{}).on;
  function save(id,q){const ok=put(SQ+id,{at:Date.now(),on:1,text:q.text,title:q.title,by:q.by});if(ok)track('quote-saved');return ok}
  function remove(id){track('quote-removed');return put(SQ+id,{at:Date.now(),on:0})}
  /* the saved ones, latest first */
  function list(){const out=[];
    for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(!k.startsWith(SQ))continue;
      const v=get(k);if(!v||!v.on||typeof v.text!=='string')continue;
      const id=k.slice(SQ.length),[type,slug]=id.split('/');out.push({...v,id,type,slug})}
    return out.sort((a,b)=>(b.at||0)-(a.at||0))}
  window.QUOTES={list,save,remove,has};

  /* ---- highlighting, on the pages with something to quote ---- */
  const art=/^\/articles\/([^/]+)\//.exec(location.pathname),poem=/^\/explore\/poem\//.test(location.pathname)&&new URLSearchParams(location.search).get('p');
  if(!art&&!poem)return;
  const src=art?'article/'+art[1]:'poem/'+poem;
  const box=document.querySelector(art?'.body':'#text');if(!box)return;

  /* the words highlighted, one line per paragraph or line of verse; anything outside the piece itself is left out */
  function words(r){
    const parts=[];let last=null;
    for(const el of box.querySelectorAll(art?'p,h2:not(.ours),h3,li,blockquote':'span')){
      if(!r.intersectsNode(el)||el.querySelector('p')||el.closest('figure'))continue;
      const s=document.createRange();s.selectNodeContents(el);
      if(r.compareBoundaryPoints(Range.START_TO_START,s)>0)s.setStart(r.startContainer,r.startOffset);
      if(r.compareBoundaryPoints(Range.END_TO_END,s)<0)s.setEnd(r.endContainer,r.endOffset);
      const t=s.toString().replace(/\s+/g,' ').trim();if(!t)continue;
      parts.push(last?(art||last!==el.parentNode?'\n\n':'\n'):'',t);last=el.parentNode}
    return parts.join('')}
  function by(){
    if(poem)return document.getElementById('poet').textContent;
    const b=document.querySelector('.byline');if(!b)return '';
    const names=[...(b.querySelector('.every')||b).querySelectorAll('a')].map(a=>a.textContent.trim());
    if(!names.length)return b.textContent.trim().replace(/^By\s+/,'').split(',')[0];
    return names.length>3?names[0]+' and others':names.length>1?names.slice(0,-1).join(', ')+' and '+names[names.length-1]:names[0]}

  /* in the player this page is a frame as tall as the article, so the button belongs to the window around it */
  const framed=!!(window.SESSION&&SESSION.EMBED),host=framed?window.parent:window,doc=host.document;
  const mouse=matchMedia('(hover:hover) and (pointer:fine)').matches;
  let btn=null,now=null,timer=0,shut=0,held=false;
  function make(){
    btn=doc.createElement('button');btn.type='button';btn.setAttribute('aria-live','polite');
    btn.style.cssText='position:fixed;z-index:60;display:none;align-items:center;gap:8px;min-height:46px;padding:0 20px;border:0;border-radius:999px;background:#ff5a36;color:#fff;font:700 16px/1 Figtree,system-ui,sans-serif;white-space:nowrap;box-shadow:0 2px 6px rgba(0,0,0,.18),0 8px 24px rgba(0,0,0,.22);cursor:pointer;touch-action:manipulation;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent';
    btn.addEventListener('pointerdown',e=>{held=true;e.preventDefault()});   /* keep the words highlighted */
    btn.addEventListener('mousedown',e=>e.preventDefault());
    btn.addEventListener('pointercancel',()=>{held=false});
    btn.addEventListener('click',()=>{held=false;if(!now||now.done||now.long)return;
      now.done=true;const ok=save(now.id,now),w=btn.offsetWidth;label(ok?'Saved':'Couldn’t save');
      btn.style.left=parseFloat(btn.style.left)+(w-btn.offsetWidth)/2+'px';   /* the shorter word stays centred */
      getSelection().removeAllRanges();clearTimeout(shut);shut=setTimeout(hide,1500)});
    doc.body.append(btn)}
  const MARK='<svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden="true"><path d="M10 6.500C6.300 7.600 4 10.300 4 14.100 4 16.500 5.400 18 7.300 18c1.800 0 3.100-1.300 3.100-3s-1.200-2.900-2.800-2.900c-.3 0-.7.1-.8.1.3-1.600 1.700-3.100 3.900-4zM20 6.500c-3.700 1.100-6 3.800-6 7.600 0 2.400 1.400 3.900 3.300 3.900 1.800 0 3.100-1.300 3.100-3s-1.200-2.900-2.800-2.900c-.3 0-.7.1-.8.1.3-1.600 1.700-3.100 3.900-4z"/></svg>';
  const TICK='<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.500 4.500 4.500L19 7.500"/></svg>';
  function label(t){btn.innerHTML=t==='Saved'?TICK:t==='Save quote'?MARK:'';btn.append(t)}
  function hide(){clearTimeout(shut);now=null;held=false;if(btn)btn.style.display='none'}
  function place(){
    if(!now||now.done||!btn)return;
    const rs=[...now.range.getClientRects()].filter(r=>r.width&&r.height);if(!rs.length)return;
    const f=framed&&window.frameElement?window.frameElement.getBoundingClientRect():{left:0,top:0};
    const vw=doc.documentElement.clientWidth,vh=host.innerHeight,w=btn.offsetWidth,h=btn.offsetHeight;
    const a=rs[0],z=rs[rs.length-1],top=f.top+a.top,bot=f.top+z.bottom;
    let x=(vw-w)/2,y;
    if(mouse){
      x=Math.max(10,Math.min(vw-w-10,f.left+z.left+z.width/2-w/2));
      y=bot+10;if(y+h>vh-10)y=top-h-10;
      y=Math.max(78,Math.min(vh-h-10,y));   /* a passage taller than the screen: stay on it */
    }else{
      /* clear of the very bottom, where Chrome on Android slides up its own search bar for highlighted words */
      y=vh-h-92;
      if(bot>y-34&&bot<y+h+34&&top>220)y=84;   /* the last line, with its handle, is right there: go to the top instead */
    }
    btn.style.left=x+'px';btn.style.top=y+'px'}
  let down=false;
  function look(){
    if(held||down)return;
    const s=getSelection(),r=s&&s.rangeCount&&!s.isCollapsed?s.getRangeAt(0):null;
    const text=r&&r.intersectsNode(box)?words(r):'';
    if(text.length<3){if(!(now&&now.done))hide();return}
    clearTimeout(shut);if(!btn)make();
    const id=idOf(src,text),old=has(id);
    now={id,text,range:r.cloneRange(),title:document.querySelector('h1').textContent.trim(),by:by(),done:old,long:text.length>MAX};
    label(old?'Saved':now.long?'Too long to save':'Save quote');
    btn.style.display='inline-flex';now.done=false;place();now.done=old}
  const soon=ms=>{clearTimeout(timer);timer=setTimeout(look,ms)};
  document.addEventListener('selectionchange',()=>soon(260));   /* long enough for a tap on the button to land first */
  if(mouse){
    document.addEventListener('pointerdown',()=>{down=true});
    const up=()=>{if(down){down=false;soon(10)}};
    for(const w of new Set([window,host])){w.addEventListener('pointerup',up);w.addEventListener('pointercancel',up)}
  }
  host.addEventListener('scroll',place,{passive:true});host.addEventListener('resize',place);
  addEventListener('pagehide',()=>{if(btn)btn.remove();btn=null;now=null});
})();

/* Talk it over (Jacob, 25 Dec 2026): the brain button in the corner of every essay. It opens a chat that argues with the reader
   about what they're reading, at any point. It's only for people with an account (Jacob, 29 Dec 2026): anyone signed out who taps the
   button goes to /sign-in/, which brings them back. It never sums the essay up or says what it means. Loaded by templates/article.html;
   bump its ?v=N there when it changes.

   The replies come from supabase/functions/talk/index.ts, which holds the chat's rules, its model and the daily limits.
   Nothing is saved: the conversation lasts as long as the page does. */
(function(){
  const slug=(/^\/articles\/([^/]+)\//.exec(location.pathname)||[])[1],body=document.querySelector('.body');
  if(!slug||!body)return;
  const MOST=10;
  /* the chat's first line: an open one part-way through, a question once they've reached the end. An essay can have its own */
  const MIDWAY='What’s on your mind so far? It can be a line you doubt, or something you’d like to know more about.';
  const ENDED='Which of the writer’s claims are you least sure about, and what would change your mind?';
  const OWN={
    'frost-flowers':'Alberg had witnesses: a friend who really had eaten cabbage, and another’s son, who dreamed of the very farm that appeared on his window. What would it have taken to convince him he was wrong?',
    'how-do-you-know-we-went-to-the-moon':'Origgi says we shouldn’t try to check the news for ourselves. We should check who is vouching for it. Take something you came to believe this week: who was vouching for it, and why did you trust them?',
    'chesterton-on-running-after-ones-hat':'Chesterton finds the flood in Battersea delightful, but he was away in the country when it happened. Does that spoil his argument, or is it beside the point?',
    'when-loneliness-was-invented':'Alberti says English had no word for loneliness, as we mean it, until around 1800. Can people have a feeling before there’s a word for it?'};
  const SORRY={'signed-out':'You’ve been signed out. Close this chat and tap the button again to sign in.',reader:'You’ve reached today’s limit for messages. The chat will be back tomorrow.',all:'The chat has reached its limit for today. It’ll be back tomorrow.',
    refused:'It wouldn’t answer that one. Try putting it another way.'};
  const signedIn=()=>{try{return !!localStorage.getItem('strivium-account')}catch(e){return false}};
  const signIn=()=>{const l=host.location;l.href='/sign-in/?to='+encodeURIComponent(l.pathname+l.search)};
  const track=n=>{try{if(window.goatcounter&&window.goatcounter.count)window.goatcounter.count({path:n,title:n,event:true})}catch(e){}};

  /* in the player this page is a frame as tall as the essay, so the button and the chat belong to the window around it */
  const framed=!!(window.SESSION&&SESSION.EMBED),host=framed?window.parent:window,doc=host.document;
  const frame=()=>framed&&window.frameElement?window.frameElement.getBoundingClientRect():{top:0};
  const mouse=matchMedia('(hover:hover) and (pointer:fine)').matches;

  /* on a computer the essay moves over (.tk-over), so the open chat doesn't cover it */
  const CSS='.tk-open,.tk{--bg:light-dark(#fff,#111318);--ink:light-dark(#221a20,#f3eee8);--soft:light-dark(#6a5f66,#a9a2a6);--panel:light-dark(#faf6f2,#1a1c22);--line:light-dark(#ebe2da,#363a45);--key:light-dark(#f1e9e1,#2b2e37);color-scheme:light dark;box-sizing:border-box}'+
    '.tk *{box-sizing:border-box;min-width:0}.tk-open[hidden],.tk[hidden],.tk [hidden]{display:none!important}'+
    '.tk-open{position:fixed;right:max(20px,env(safe-area-inset-right));bottom:max(20px,env(safe-area-inset-bottom));z-index:40;width:50px;height:50px;padding:0;border:0;border-radius:50%;background:#ff5a36;color:#fff;display:grid;place-items:center;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,.13);touch-action:manipulation;-webkit-tap-highlight-color:transparent}'+
    '.tk-open svg{width:27px;height:27px}'+
    '.tk{position:fixed;z-index:50;right:20px;bottom:20px;width:390px;height:min(600px,calc(100dvh - 100px));display:flex;flex-direction:column;background:var(--panel);color:var(--ink);font:16px/1.5 Figtree,system-ui,sans-serif;text-align:left;border:1px solid var(--line);border-radius:18px;box-shadow:0 10px 40px rgba(0,0,0,.27);overflow:hidden;transform-origin:bottom right;animation:tk-up .18s ease-out}'+
    '@keyframes tk-up{from{opacity:0;transform:scale(.92)}}'+
    '.tk button{font:inherit;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}'+
    '.tk .top{display:flex;align-items:center;justify-content:space-between;padding:10px 10px 10px 20px;border-bottom:1px solid var(--line)}'+
    '.tk h2{font:800 24px/1.1 "Big Shoulders Display",Impact,sans-serif;letter-spacing:normal;text-transform:uppercase;margin:0;color:inherit}'+
    '.tk .x{width:44px;height:44px;padding:0;border:0;background:none;color:var(--soft);display:grid;place-items:center;border-radius:50%}'+
    '.tk .mid{flex:1;overflow-y:auto;overscroll-behavior:contain;padding:18px 20px 8px}.tk .log{display:grid;gap:16px}'+
    '.tk .m{margin:0;white-space:pre-wrap;overflow-wrap:anywhere}.tk .it{font:18.5px/1.5 Newsreader,Georgia,serif}'+
    '.tk .me{justify-self:end;max-width:86%;background:var(--key);border-radius:16px 16px 4px 16px;padding:10px 14px}.tk .wait{color:var(--soft);font-style:italic}'+
    '.tk .note{font-size:14px;color:var(--soft);margin:12px 0 0}.tk .note:empty{display:none}'+
    '.tk .again{font-size:14px;color:var(--soft);background:none;border:0;text-decoration:underline;text-underline-offset:3px;min-height:44px;padding:0}'+
    '.tk form{display:flex;gap:10px;align-items:end;margin:0;padding:12px 14px max(14px,env(safe-area-inset-bottom))}'+
    '.tk textarea{flex:1;margin:0;font:16px/1.4 Figtree,system-ui,sans-serif;color:var(--ink);background:var(--bg);border:1.5px solid var(--line);border-radius:14px;padding:11px 14px;min-height:48px;max-height:120px;resize:none;field-sizing:content}'+
    '.tk .go{font-weight:700;min-height:48px;padding:0 20px;border:0;border-radius:999px;background:#c93513;color:#fff}'+
    '.tk-open:focus-visible,.tk :focus-visible{outline:3px solid #ff5a36;outline-offset:2px}'+
    '@media(min-width:1120px){.tk-over{position:relative;left:min(0px,50vw - 770px)}}'+
    '@media(max-width:520px){.tk{right:0;left:0;bottom:0;width:auto;height:min(68dvh,560px);border-radius:18px 18px 0 0;border-width:1px 0 0;transform-origin:bottom}}'+
    '@media(prefers-reduced-motion:reduce){.tk{animation:none}}@media print{.tk,.tk-open{display:none!important}}';
  /* brain icon: Lucide (ISC licence) */
  const BRAIN='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 18V5"/><path d="M15 13a4.17 4.17 0 0 1-3-4 4.17 4.17 0 0 1-3 4"/><path d="M17.707 6.294A3 3 0 1 0 12 5a3 3 0 1 0-5.707 1.294"/><path d="M17.996 5.125a4 4 0 0 1 2.526 5.77"/><path d="M18 18a4 4 0 0 0 2-7.465"/><path d="M19.967 17.482a4 4 0 1 1-7.967.517 4 4 0 1 1-7.967-.517"/><path d="M6 18a4 4 0 0 1-2-7.465"/><path d="M6.004 5.125a4 4 0 0 0-2.526 5.77"/></svg>';
  if(!doc.getElementById('tk-css')){const s=doc.createElement('style');s.id='tk-css';s.textContent=CSS;doc.head.append(s)}

  const btn=doc.createElement('button');btn.type='button';btn.className='tk-open';btn.innerHTML=BRAIN;btn.hidden=true;btn.setAttribute('aria-label','Talk it over');
  const box=doc.createElement('section');box.className='tk';box.hidden=true;box.setAttribute('aria-label','Talk it over');
  box.innerHTML='<div class="top"><h2>Talk it over</h2><button class="x" type="button" aria-label="Close the chat"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg></button></div>'+
    '<div class="mid"><div class="log" aria-live="polite"></div><p class="note" role="status"></p><button class="again" type="button" hidden>Start this chat again</button></div>'+
    '<form><textarea rows="1" maxlength="600" aria-label="Your message" placeholder="Say what you think"></textarea><button class="go">Send</button></form>';
  doc.body.append(btn,box);
  const $=s=>box.querySelector(s),log=$('.log'),mid=$('.mid'),form=$('form'),say=$('textarea'),go=$('.go'),again=$('.again');
  const HELLO='You’re talking to an AI. It can get things wrong.';
  let turns=[],opened='',furthest=0,busy=null,open=false;

  /* how far they've read, and how the paragraph in the middle of the part of the screen they can see begins */
  function look(){
    const all=[...body.children],top=frame().top,low=host.innerHeight,y=p=>top+p.getBoundingClientRect().top;
    if(all.length)furthest=Math.max(furthest,all.filter(p=>y(p)<low-60).length/all.length);
    const half=(open&&host.innerWidth<=520?box.getBoundingClientRect().top:low)/2,here=all.filter(p=>y(p)<half).pop();
    return {far:Math.round(furthest*100),here:here?here.textContent.trim().split(/\s+/).slice(0,14).join(' ').slice(0,200):''}}
  const opener=()=>look().far<100?MIDWAY:Object.hasOwn(OWN,slug)?OWN[slug]:ENDED;
  const said=()=>turns.filter(t=>t.role==='user').length,note=t=>{$('.note').textContent=t},toEnd=()=>{mid.scrollTop=mid.scrollHeight};
  function add(cls,text){const p=doc.createElement('p');p.className='m '+cls;p.textContent=text;if(cls==='it')slant(p);log.append(p);return p}
  /* the AI marks a title or a foreign word *like this*: show it in italics, and never as HTML */
  function slant(p){const bits=p.textContent.split(/\*{1,2}(?=\S)([^*\n]*[^*\s])\*{1,2}/);
    p.replaceChildren(...bits.map((b,i)=>{if(i%2===0)return doc.createTextNode(b);const e=doc.createElement('em');e.textContent=b;return e}))}
  function state(){const over=said()>=MOST&&!busy;form.hidden=over;again.hidden=!turns.length||!!busy;if(over)note('That’s the end of this chat.')}
  function draw(){if(!turns.length)opened=opener();log.replaceChildren();add('it',opened);for(const t of turns)add(t.role==='user'?'me':'it',t.content);note(turns.length?'':HELLO);state();toEnd()}

  async function send(){
    const text=say.value.trim();if(!text||busy||said()>=MOST)return;
    const stop=busy=new AbortController(),slow=setTimeout(()=>stop.abort('slow'),60000);
    turns.push({role:'user',content:text,...look()});say.value='';note('');
    const mine=add('me',text),out=add('it wait','Thinking…');go.textContent='Stop';state();toEnd();
    try{
      const r=await ACCOUNT.ask('talk',{slug,opener:opened,turns},stop.signal),d=await r.json().catch(()=>({}));
      if(!r.ok||typeof d.reply!=='string'||!d.reply)throw {code:d.error};
      out.classList.remove('wait');out.textContent=d.reply;slant(out);turns.push({role:'assistant',content:d.reply});if(said()===1)track('talk-started');
    }catch(e){
      turns.pop();mine.remove();out.remove();if(!say.value)say.value=text;
      if(!stop.signal.aborted||stop.signal.reason==='slow')note(SORRY[e&&e.code]||'No reply came back. Your message is still in the box, so you can send it again.');
    }finally{clearTimeout(slow);busy=null;go.textContent='Send';state();toEnd()}}

  /* the button shows while the essay is in the middle of the screen; the player can hold several essays, one after another */
  function show(){const r=(framed?window.frameElement:document.documentElement).getBoundingClientRect(),m=host.innerHeight/2;
    btn.hidden=open||(framed&&(r.top>m||r.bottom<m||!!doc.querySelector('.tk:not([hidden])')))}
  const moves=framed?window.frameElement:document.querySelector('main');
  function toggle(on){
    if(open===on)return;open=on;box.hidden=!on;if(moves)moves.classList.toggle('tk-over',on);show();
    if(on){if(window.WORDS)WORDS.close();draw();if(mouse)say.focus();track('talk-opened')}
    else if(!btn.hidden)btn.focus({preventScroll:true})}
  btn.addEventListener('click',()=>{if(signedIn())toggle(true);else{track('talk-sign-in');signIn()}});$('.x').addEventListener('click',()=>toggle(false));
  form.addEventListener('submit',e=>{e.preventDefault();busy?busy.abort():send()});
  say.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&mouse){e.preventDefault();if(!busy)send()}});
  again.addEventListener('click',()=>{turns=[];draw();say.focus()});
  const esc=e=>{if(e.key==='Escape'&&open)toggle(false)};
  let q=0;const moved=()=>{if(!q)q=requestAnimationFrame(()=>{q=0;look();show()})};
  /* a phone's keyboard covers the bottom of the page: keep the chat above it */
  const vv=host.visualViewport,lift=()=>{const k=Math.max(0,host.innerHeight-vv.height-vv.offsetTop),up=k>80,t=box.style;t.bottom=up?k+'px':'';t.height=up&&host.innerWidth<=520?Math.min(vv.height*.8,560)+'px':''};
  const on=[[host,'scroll',moved],[host,'resize',moved],[doc,'keydown',esc],...(framed?[[document,'keydown',esc]]:[]),...(vv?[[vv,'resize',lift],[vv,'scroll',lift]]:[])];
  for(const [t,n,f] of on)t.addEventListener(n,f,{passive:true});
  /* the player shows its frames once they're ready, and grows them to fit */
  const grown=new ResizeObserver(moved);grown.observe(document.documentElement);
  /* leaving the player's essay takes the button and the chat with it */
  if(framed)addEventListener('pagehide',()=>{if(busy)busy.abort();for(const [t,n,f] of on)t.removeEventListener(n,f);btn.remove();box.remove()});
  moved();
})();

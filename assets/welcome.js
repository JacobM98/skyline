/* Welcome: a five-screen introduction for first-time visitors to the homepage (Daily and AntiFeed views) – Jacob, 13 Dec 2026.
   Shows once per device. Not shown to people who have already used Strivium on this device (any recall, puzzle or AntiFeed data),
   and never on article or puzzle pages (it's only loaded by index.html). Add ?welcome to the address to see it again.
   Copy rules: no "calm", "hand-picked" not "curated", and don't advertise "no accounts" or "stays on your device" (accounts are planned). */
(function(){
  var KEY='strivium-welcomed';
  var q=new URLSearchParams(location.search),force=q.has('welcome');
  var store=null;try{store=localStorage;store.getItem('x')}catch(e){}
  function get(k){try{return store?store.getItem(k):null}catch(e){return null}}
  function set(k,v){try{if(store)store.setItem(k,v)}catch(e){}}
  function usedBefore(){if(!store)return true;
    for(var i=0;i<store.length;i++){var k=store.key(i)||'';if(/^(recall|skyline-|lamplight-|woodcut-|af-)/.test(k))return true}return false}
  if(!force){if(!store||get(KEY))return;if(usedBefore()){set(KEY,'1');return}}
  if(force){q.delete('welcome');var s=q.toString();history.replaceState(history.state,'',location.pathname+(s?'?'+s:'')+location.hash)}

  function track(name){try{if(window.goatcounter&&window.goatcounter.count)window.goatcounter.count({path:name,title:name,event:true})}catch(e){}}

  var css=
  '.wl{position:fixed;inset:0;z-index:60;display:grid;place-items:center;padding:12px;background:rgba(34,26,32,.5);font-family:Figtree,system-ui,sans-serif;animation:wlIn .25s ease-out}'+
  '.wl[hidden]{display:none}'+
  '@keyframes wlIn{from{opacity:0}to{opacity:1}}'+
  '.wl-card{position:relative;background:var(--panel);color:var(--ink);border:1px solid var(--line);border-radius:28px;width:min(520px,100%);height:min(690px,calc(100vh - 24px));height:min(690px,calc(100dvh - 24px));display:flex;flex-direction:column;padding:22px 30px 26px;box-shadow:0 30px 80px rgba(0,0,0,.3);overflow:hidden}'+
  '.wl-top{display:flex;justify-content:flex-end;align-items:center;min-height:28px}'+
  '.wl-skip{background:none;border:0;padding:4px 0;min-height:0;font:600 15px Figtree,system-ui,sans-serif;color:var(--soft);cursor:pointer}'+
  '.wl-skip:hover{color:var(--ink)}.wl-card:focus{outline:none}'+
  '.wl-body{flex:1;display:flex;flex-direction:column;min-height:0}'+
  '.wl-body.go{animation:wlSlide .28s ease-out}.wl-body.back{animation:wlSlideB .28s ease-out}'+
  '@keyframes wlSlide{from{opacity:0;transform:translateX(24px)}to{opacity:1;transform:none}}'+
  '@keyframes wlSlideB{from{opacity:0;transform:translateX(-24px)}to{opacity:1;transform:none}}'+
  '.wl-vis{flex:1;display:grid;place-items:center;padding:16px 0 10px;position:relative;min-height:0}'+
  '.wl h2{font:800 40px/1.02 "Big Shoulders Display",Impact,sans-serif;letter-spacing:.01em;margin:0 0 12px}'+
  '.wl p{margin:0 0 10px;font-size:17px;line-height:1.5;color:var(--soft)}'+
  '.wl-nav{display:flex;align-items:center;gap:12px;margin-top:18px}'+
  '.wl-dots{display:flex;gap:7px;margin-right:auto}'+
  '.wl-dots i{width:8px;height:8px;border-radius:99px;background:var(--line);transition:width .2s,background-color .2s}'+
  '.wl-dots i.on{width:22px;background:var(--coral)}'+
  '.wl-nav button{min-height:48px;border-radius:999px;font:700 17px Figtree,system-ui,sans-serif;cursor:pointer;border:0}'+
  '.wl-back{background:none;color:var(--soft);padding:0 10px}.wl-back:hover{color:var(--ink)}'+
  '.wl-next{background:var(--coral);color:#fff;padding:0 26px}'+
  '.wl button:focus-visible,.wl input:focus-visible{outline:3px solid var(--coral);outline-offset:2px}'+
  '.wl-rings{position:absolute;inset:0;display:grid;place-items:center;pointer-events:none}'+
  '.wl-rings svg{width:120%;height:120%;color:var(--coral);opacity:.35}'+
  '.wl-wm{position:relative;z-index:1;width:min(300px,72vw);height:auto;color:var(--ink)}'+
  '.wl-clue{display:flex;align-items:center;gap:16px;width:100%;padding:16px 18px;border-radius:22px;background:var(--bg);border:1px solid var(--line);box-shadow:0 14px 30px rgba(20,16,30,.08)}'+
  '.wl-clue img{flex:none;width:96px;height:96px;filter:drop-shadow(0 6px 8px rgba(20,16,30,.14))}'+
  '.wl-clue small{display:block;font-size:11px;font-weight:700;letter-spacing:.12em;color:var(--soft);margin-bottom:4px}'+
  '.wl-clue b{display:block;font-size:17px;line-height:1.3}'+
  '.wl-clue span{display:block;margin-top:8px;font-weight:700;color:light-dark(#d93d1b,#ff7a5c)}'+
  '.wl-tests{display:grid;gap:12px;width:100%}'+
  '.wl-test{display:flex;align-items:center;gap:16px;padding:18px;border-radius:18px;background:var(--bg);border:1px solid var(--line);font-weight:700;font-size:19px}'+
  '.wl-test span{flex:none;display:grid;place-items:center;width:40px;height:40px;border-radius:50%;background:var(--coral);color:#fff;font:800 22px "Big Shoulders Display",sans-serif}'+
  '.wl-icons{display:flex;flex-wrap:wrap;justify-content:center;gap:2px 4px;max-width:412px;margin:0 auto}'+
  '.wl-icons img{width:96px;height:96px;filter:drop-shadow(0 6px 8px rgba(20,16,30,.14))}'+
  '.wl-games{display:flex;justify-content:center;gap:10px;margin-top:6px;padding-top:12px;border-top:1px dashed var(--line)}'+
  '.wl-games img{width:104px;height:104px}'+
  '.wl-ways{display:grid;gap:12px;width:100%}'+
  '.wl-way{padding:16px 18px;border-radius:18px;background:var(--bg);border:1px solid var(--line)}'+
  '.wl-way h3{display:flex;align-items:center;gap:10px;margin:0 0 4px;font-size:19px}'+
  '.wl-way h3 svg{width:24px;height:24px;color:var(--coral)}'+
  '.wl-way p{font-size:15.5px;margin:0}'+
  '.wl-dial{margin-top:12px}'+
  '.wl-out{font-size:15px;color:var(--soft);margin-bottom:6px}.wl-out b{font:800 40px/1 "Big Shoulders Display",Impact,sans-serif;color:var(--ink);margin-right:4px}'+
  '.wl-track{--p:33.333%;position:relative;height:28px}'+
  '.wl-track i{position:absolute;left:0;right:0;top:11px;height:6px;border-radius:3px;background:linear-gradient(90deg,#ff5a36 calc(14px + (100% - 28px) * .33333),var(--line) 0)}'+
  '.wl-track s{position:absolute;top:0;left:calc((100% - 28px) * .33333);width:28px;height:28px;box-sizing:border-box;border-radius:50%;background:#fff;border:3px solid #ff5a36;box-shadow:0 2px 8px rgba(0,0,0,.15)}'+
  '.wl-ticks{display:flex;justify-content:space-between;font-size:12px;font-weight:700;color:var(--soft);padding:2px 4px 0}.wl-ticks span{width:2ch;text-align:center}'+
  '.wl-today{width:100%;max-width:420px;padding:6px;border-radius:24px;background:var(--bg);border:1px solid var(--line);box-shadow:0 14px 30px rgba(20,16,30,.08)}'+
  '.wl-day{display:flex;gap:14px;align-items:center;padding:10px 12px}.wl-day+.wl-day{border-top:1px solid var(--line)}'+
  '.wl-day img{flex:none;width:84px;height:84px;filter:drop-shadow(0 6px 8px rgba(20,16,30,.14))}'+
  '.wl-day small{display:block;font-size:11px;font-weight:700;letter-spacing:.12em;color:var(--soft);margin-bottom:3px}'+
  '.wl-day b{display:block;font-size:16px;line-height:1.3}.wl-day em{display:block;font-style:normal;font-size:13.5px;color:var(--soft);margin-top:3px}'+
  '.wl-day span{display:block;margin-top:4px;font-weight:700;font-size:15px;color:light-dark(#d93d1b,#ff7a5c)}'+
  '.wl-inbox{width:100%;max-width:380px;padding:16px 18px;border-radius:18px;background:var(--bg);border:1px solid var(--line);box-shadow:0 14px 30px rgba(20,16,30,.08)}'+
  '.wl-mrow{display:flex;justify-content:space-between;font-size:16px}.wl-mrow span{color:var(--soft);font-size:14px}'+
  '.wl-msub{font-weight:700;margin:2px 0 12px}'+
  '.wl-mprev{display:flex;gap:12px;align-items:center;font-size:15px;color:var(--soft);border-top:1px solid var(--line);padding-top:12px}'+
  '.wl-mprev img{width:52px;height:52px}.wl-mprev small{display:block;font-size:11px;font-weight:700;letter-spacing:.1em}'+
  '.wl-mail{display:flex;gap:8px;width:100%;margin-top:4px}'+
  '.wl-mail input{flex:1;min-height:48px;font:16px Figtree,system-ui,sans-serif;padding:0 14px;border-radius:12px;border:1px solid var(--line);background:var(--bg);color:var(--ink)}'+
  '.wl-mail button{min-height:48px;border-radius:12px;border:0;padding:0 14px;font:700 16px Figtree,system-ui,sans-serif;background:var(--key);color:var(--ink);cursor:pointer}'+
  '.wl-sent{font-weight:600;color:var(--ink)!important}'+
  '@media(max-width:600px){'+
    '.wl{padding:0;background:transparent;place-items:stretch}'+
    '.wl-card{width:100%;height:100%;border-radius:0;border:0;padding:calc(16px + env(safe-area-inset-top)) 24px calc(22px + env(safe-area-inset-bottom));box-shadow:none}'+
    '.wl h2{font-size:38px}.wl-icons img{width:80px;height:80px}.wl-icons{max-width:340px}.wl-games img{width:100px;height:100px}'+
    '.wl-rings svg{width:92%;height:92%}.wl-wm{width:min(220px,58vw)}.wl-ways{gap:10px}.wl-way{padding:14px 16px}.wl-way p{font-size:15px}'+
  '}'+
  '@media(max-height:760px){.wl h2{font-size:31px}.wl p{font-size:15px;line-height:1.45}.wl-vis{padding:8px 0 6px}.wl-icons img{width:68px;height:68px}.wl-icons{max-width:290px}.wl-games{margin-top:2px;padding-top:6px}.wl-games img{width:80px;height:80px}.wl-ways{gap:8px}.wl-way{padding:10px 14px}.wl-way h3{font-size:17px}.wl-way p{font-size:14px}.wl-dial{margin-top:6px}.wl-out b{font-size:30px}.wl-clue img{width:72px;height:72px}.wl-nav{margin-top:10px}.wl-day{padding:6px 10px}.wl-day img{width:60px;height:60px}.wl-day b{font-size:15px}.wl-day span{margin-top:2px}}'+
  '@media(prefers-reduced-motion:reduce){.wl,.wl-body.go,.wl-body.back{animation:none}}';

  var sun='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="13" r="4.5"/><path d="M12 3v2.5M4.5 13H2.5M21.5 13h-2M6.3 7.3 5 6M17.7 7.3 19 6M3 20h18"/></svg>',
  glass='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h12M6 21h12M7 3c0 5 10 5 10 9s-10 4-10 9M17 3c0 5-10 5-10 9s10 4 10 9"/></svg>';
  function blob(r,s){var d='';for(var a=0;a<=64;a++){var t=a/64*Math.PI*2,k=r*(1+.08*Math.sin(3*t+s)+.05*Math.cos(5*t-s*1.3));d+=(a?'L':'M')+(k*Math.cos(t)).toFixed(1)+' '+(k*.72*Math.sin(t)).toFixed(1)}return d+'Z'}
  var rings='<svg viewBox="-106 -106 212 212" fill="none" stroke="currentColor" stroke-width=".6" aria-hidden="true">'+[18,30,42,54,66,78,90].map(function(r,i){return '<path d="'+blob(r,i)+'"/>'}).join('')+'</svg>';
  var wmEl=document.querySelector('.wordmark'),WM='';
  if(wmEl){var c=wmEl.cloneNode(true);c.setAttribute('class','wl-wm');c.setAttribute('role','img');c.setAttribute('aria-label','Strivium');c.removeAttribute('aria-hidden');WM=c.outerHTML}
  var cats=['nature','history','philosophy','places','people','science','culture'];
  var signed=!!get('skyline-mail-signed');

  var S=[
   {v:'<div class="wl-rings">'+rings+'</div>'+WM,
    h:'Trade the feed for something worth your time.',
    p:'<p>Social media traps you with endless options and the illusion of endless time, steering you towards easy gratification. Strivium cuts the noise with finite, deliberate moments made for minds that want more.</p>'},
   {v:'<div class="wl-clue" aria-hidden="true"><img src="/assets/icons/categories/nature-256.webp" alt="" width="96" height="96"><div><small>TODAY’S READ · NATURE</small><b>On a bent wire, a hungry thinker and three moves ahead</b><span>Read →</span></div></div>',
    h:'A blind date with a better read.',
    p:'<p>Every article starts as a clue, not a headline – a surprise until you open it. By taking away self-curation, Strivium nudges you past familiar picks and towards pieces genuinely worth your time.</p>'},
   {v:'<div><div class="wl-icons">'+cats.map(function(c){return '<img src="/assets/icons/categories/'+c+'-256.webp" alt="" width="80" height="80">'}).join('')+'</div><div class="wl-games"><img src="/assets/icons/games/skyline-256.webp" alt="" width="96" height="96"><img src="/assets/icons/games/lamplight-256.webp" alt="" width="96" height="96"></div></div>',
    h:'Seven subjects. Puzzles that reward thought.',
    p:'<p>Read across nature, history, philosophy, places, people, science and culture. Pair it with rotating logic puzzles – starting with Skyline and Lamplight, with more ahead – designed for clean reasoning rather than lucky guesses.</p>'},
   {v:'<div class="wl-ways"><div class="wl-way"><h3>'+sun+'Daily</h3><p>One surprise article and one puzzle a day.</p></div><div class="wl-way"><h3>'+glass+'AntiFeed</h3><p>Pick your minutes, and AntiFeed fills them.</p><div class="wl-dial" aria-hidden="true"><div class="wl-out"><b>15</b> minutes</div><div class="wl-track"><i></i><s></s></div><div class="wl-ticks"><span>5</span><span>10</span><span>15</span><span>20</span><span>30</span><span>45</span><span>60</span></div></div></div></div>',
    h:'Daily ritual or custom AntiFeed.',p:'<p>Start with one surprise article and one daily puzzle, or pick how many minutes you have and let AntiFeed fill the slot – with filters to exclude any topics or formats you’d rather skip.</p>'},
   {v:'<div class="wl-today" aria-hidden="true"><div class="wl-day"><img src="/assets/icons/categories/philosophy-256.webp" alt=""><div><small>TODAY’S READ · PHILOSOPHY</small><b>On a clockwork duck, a hidden player and minds of metal</b><em>Jessica Riskin · 12 min read</em><span>Read →</span></div></div><div class="wl-day"><img src="/assets/icons/games/lamplight-256.webp" alt=""><div><small>TODAY’S PUZZLE · LAMPLIGHT</small><b>Light today’s street</b><em>No luck, just logic</em><span>Play →</span></div></div></div>',
    h:'Your morning, on purpose.',
    p:signed?'<p>Jump straight into today’s surprise article or set a timer with AntiFeed. No feed to chase – just a clean place to begin.</p>'
     :'<p>Jump straight into today’s surprise article, set a timer with AntiFeed, or have it waiting in your inbox at 7:30am. No feed to chase – just a clean place to begin.</p>'+
      '<form class="wl-mail" id="wlForm" method="post" target="_blank" action="https://buttondown.com/api/emails/embed-subscribe/strivium"><label for="wlEmail" class="sr">Your email address</label><input type="email" name="email" id="wlEmail" required autocomplete="email" placeholder="you@example.com"><input type="hidden" name="embed" value="1"><input type="hidden" name="tag" value="skyline-site"><button type="submit">Sign up</button></form>',
    last:1}
  ];

  var st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
  var root=document.createElement('div');root.className='wl';root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-labelledby','wlTitle');
  root.innerHTML='<div class="wl-card" tabindex="-1" id="wlCard"><div class="wl-top"><button type="button" class="wl-skip" id="wlSkip">Skip</button></div><div class="wl-body" id="wlBody"></div><div class="wl-nav"><div class="wl-dots" aria-hidden="true">'+S.map(function(){return '<i></i>'}).join('')+'</div><button type="button" class="wl-back" id="wlBack">Back</button><button type="button" class="wl-next" id="wlNext">Next</button></div></div>';
  document.body.appendChild(root);
  var $=function(id){return document.getElementById(id)},n=0,prevOverflow=document.documentElement.style.overflow,lastFocus=document.activeElement;
  document.documentElement.style.overflow='hidden';
  var bg=[].slice.call(document.body.children).filter(function(el){return el!==root&&!el.inert&&el.tagName!=='SCRIPT'&&el.tagName!=='STYLE'});
  bg.forEach(function(el){el.inert=true});

  function render(dir){
    var s=S[n],b=$('wlBody');
    b.innerHTML='<div class="wl-vis">'+s.v+'</div><h2 id="wlTitle">'+s.h+'</h2>'+s.p;
    b.className='wl-body'+(dir?' '+dir:'');
    [].forEach.call(root.querySelectorAll('.wl-dots i'),function(d,i){d.className=i===n?'on':''});
    $('wlBack').hidden=!n;$('wlSkip').style.visibility=s.last?'hidden':'visible';
    $('wlNext').textContent=s.last?'Start reading':'Next';
    var f=$('wlForm');
    if(f)f.addEventListener('submit',function(){setTimeout(function(){set('skyline-mail-signed','1');track('email-signup');track('welcome-signup');
      f.outerHTML='<p class="wl-sent">Nearly there: finish in the Buttondown tab that opened, then click the link in the confirmation email.</p>';
      var hub=$('mailForm'),done=$('mailDone');if(hub&&done){hub.hidden=true;done.hidden=false}},50)});
    track('welcome-'+(n+1));
  }
  function close(how){
    set(KEY,'1');track('welcome-'+how);
    bg.forEach(function(el){el.inert=false});
    document.documentElement.style.overflow=prevOverflow;
    root.remove();st.remove();
    removeEventListener('keydown',onKey);
    if(lastFocus&&lastFocus.focus)try{lastFocus.focus()}catch(e){}
  }
  function next(){if(n<S.length-1){n++;render('go')}else close('done')}
  function back(){if(n>0){n--;render('back')}}
  function onKey(e){
    if(e.target&&e.target.tagName==='INPUT')return;
    if(e.key==='Escape')close('skip-'+(n+1));else if(e.key==='ArrowRight')next();else if(e.key==='ArrowLeft')back()}
  $('wlNext').onclick=next;$('wlBack').onclick=back;$('wlSkip').onclick=function(){close('skip-'+(n+1))};
  addEventListener('keydown',onKey);
  /* swipe between screens on phones */
  var x0=null,y0=0;
  root.addEventListener('touchstart',function(e){if(e.touches.length===1){x0=e.touches[0].clientX;y0=e.touches[0].clientY}},{passive:true});
  root.addEventListener('touchend',function(e){if(x0==null)return;var t=e.changedTouches[0],dx=t.clientX-x0,dy=t.clientY-y0;x0=null;
    if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.5){if(dx<0){if(n<S.length-1)next()}else back()}},{passive:true});
  render();
  $('wlCard').focus({preventScroll:true});
})();

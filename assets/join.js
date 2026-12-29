/* Join (Jacob, 26 Dec 2026): one form that makes an account and, if the reader ticks the box, signs them up to the daily email.
   It's offered after something is finished, never before, and reading never needs it (only the chat does). Shown:
     - at the end of an article's own page and on a puzzle's finish card (assets/session.js, mountJoin)
     - on /sign-in/, where a signed-out reader is sent for the essay chat (assets/talk.js)
     - in the player, after an article reached from a link, at the end of Today, Fill my time or a choice (index.html)
   Never to anyone signed in. "Not now" hides it for a week ('join-later', the time it was pressed).

   The box starts unticked: UK rules want people to say yes to emails themselves. Google, or the code we send, proves the address is
   theirs, so supabase/functions/daily adds it to Buttondown with no second confirmation email.
   Bump its ?v=N in index.html and assets/session.js when it changes. */
(function(){
  if(window.JOIN)return;
  const WEEK=7*864e5,ACCOUNT_SRC='/assets/account.js?v=14';
  const read=k=>{try{return JSON.parse(localStorage.getItem(k)||'null')}catch(e){return null}};
  const track=n=>{try{if(window.goatcounter&&window.goatcounter.count)window.goatcounter.count({path:n,title:n,event:true})}catch(e){}};
  const wanted=()=>!read('strivium-account')&&!(Date.now()-(read('join-later')||0)<WEEK);

  const CSS='.jn{--jbg:light-dark(#fff,#1a1c22);--jink:light-dark(#221a20,#f3eee8);--jsoft:light-dark(#6a5f66,#a9a2a6);--jline:light-dark(#e6ded8,#363a45);--jcoral:light-dark(#d93d1b,#ff7a5c);box-sizing:border-box;width:100%;max-width:480px;margin:26px auto;padding:22px;border:1px solid var(--jline);border-radius:24px;background:var(--jbg);color:var(--jink);font:16px/1.45 Figtree,system-ui,sans-serif;text-align:left}'+
    '.jn *{box-sizing:border-box}.jn [hidden]{display:none!important}'+
    '.jn h3{font:800 32px/1 "Big Shoulders Display",Impact,sans-serif;letter-spacing:normal;text-transform:uppercase;margin:0 0 8px;color:inherit}'+
    '.jn p{margin:0 0 16px;font-size:16px;line-height:1.45;color:var(--jsoft)}'+
    '.jn .tick{display:flex;gap:12px;align-items:flex-start;margin:0 0 16px;padding:14px;border:1.5px solid #ff5a36;border-radius:16px;font-weight:600;line-height:1.35;cursor:pointer}'+
    '.jn .tick input{flex:none;width:24px;height:24px;margin:0;accent-color:#d93d1b;cursor:pointer}'+
    '.jn .tick small{display:block;margin-top:2px;font-size:14px;font-weight:400;color:var(--jsoft)}'+
    '.jn .g{min-height:44px;display:flex;justify-content:center}.jn .g iframe{color-scheme:normal}'+
    '.jn .or{display:flex;align-items:center;gap:12px;margin:13px 0;font-size:13px;color:var(--jsoft)}.jn .or::before,.jn .or::after{content:"";flex:1;border-top:1px solid var(--jline)}'+
    '.jn form{display:flex;gap:8px;margin:0}'+
    '.jn form input{flex:1;min-width:0;height:46px;margin:0;padding:0 16px;font:16px Figtree,system-ui,sans-serif;color:var(--jink);background:light-dark(#fff,#111318);border:1px solid light-dark(#8d8288,#6d7280);border-radius:999px}'+
    '.jn .code input{letter-spacing:.2em;font-variant-numeric:tabular-nums}'+
    '.jn .b{flex:none;min-height:46px;padding:0 18px;border:0;border-radius:999px;background:#d93d1b;color:#fff;font:700 15px Figtree,system-ui,sans-serif;cursor:pointer}.jn .b:disabled{opacity:.6;cursor:default}'+
    '.jn .l{min-height:44px;padding:0;border:0;background:none;color:var(--jsoft);font:14px Figtree,system-ui,sans-serif;text-decoration:underline;text-underline-offset:3px;cursor:pointer}'+
    '.jn .f{display:flex;justify-content:space-between;align-items:center;gap:12px;margin:6px 0 -10px;font-size:14px;color:var(--jsoft)}.jn .f a{color:inherit;display:inline-block;padding:11px 0}'+
    '.jn .err{margin:10px 4px 0;font-size:14px;color:var(--jcoral)}.jn .err:empty{display:none}'+
    '.jn :focus-visible{outline:3px solid #ff5a36;outline-offset:2px}.jn h3:focus{outline:none}'+
    /* on a puzzle's finish card, which has its own frame and is always light, or always dark for Lamplight */
    '.jn.in{color-scheme:light;margin:20px 0 0;padding:20px 0 0;border-width:1px 0 0;border-radius:0;background:none}'+
    '.jn.dark{color-scheme:dark}'+
    '@media print{.jn{display:none}}';

  let loading=null;
  const account=()=>window.ACCOUNT?Promise.resolve(window.ACCOUNT):loading||(loading=new Promise((ok,no)=>{
    const s=document.createElement('script');s.src=ACCOUNT_SRC;s.onload=()=>window.ACCOUNT?ok(window.ACCOUNT):no(new Error('no account'));s.onerror=()=>{loading=null;s.remove();no(new Error('network'))};document.head.append(s)}));
  const plain=e=>{const m=String(e&&e.message);return /rate|seconds|too many/i.test(m)?'Too many tries. Please wait a minute and try again.':
    /expired|invalid|otp/i.test(m)?'That code didn’t work. Check it, or send a new one.':
    /fetch|network|load/i.test(m)?'Couldn’t reach Strivium. Check your connection and try again.':'Something went wrong. Please try again.'};

  /* place: where it's shown, for the counts and the record of consent. o.title: its heading. o.next: what "Not now" and "Carry on"
     do, when there's something below to go to; o.on: words for "Carry on". o.say: the line under the heading. o.inside: on a puzzle's finish card; o.dark: a dark one. */
  function card(place,o){
    o=o||{};
    if(!document.getElementById('jn-css')){const s=document.createElement('style');s.id='jn-css';s.textContent=CSS;document.head.append(s)}
    const el=document.createElement('section'),has=!!read('skyline-mail-signed');   /* already gets the email: only the account is offered */
    el.className='jn'+(o.inside?' in':'')+(o.dark?' dark':'');el.setAttribute('aria-label','Join Strivium');
    el.innerHTML='<h3 tabindex="-1"></h3><p class="say">Join free and your essays and puzzle scores follow you to any device.</p><div class="ask">'+
      '<label class="tick"><input type="checkbox"><span>Email me each morning<small>One article and one puzzle at 7:30. Unsubscribe any time.</small></span></label>'+
      '<div class="g"></div><div class="or"><span>or use your email</span></div>'+
      '<form class="mail"><input type="email" required autocomplete="email" placeholder="you@example.com" aria-label="Your email address"><button class="b">Send code</button></form></div>'+
      '<form class="code" hidden><input required inputmode="numeric" pattern="[0-9 ]*" maxlength="12" autocomplete="one-time-code" placeholder="Code" aria-label="The code from the email"><button class="b">Join</button></form>'+
      '<p class="err" role="alert"></p>'+
      '<div class="f"><span>Free. <a href="/privacy/" target="_blank" rel="noopener">Privacy</a></span><button type="button" class="l back" hidden>Use a different email</button><button type="button" class="l later">Not now</button></div>';
    const $=s=>el.querySelector(s),h=$('h3'),say=$('.say'),err=$('.err'),tick=$('.tick input'),ask=$('.ask'),mail=$('.mail'),code=$('.code'),TITLE=o.title||'Keep what you read',SAY=say.textContent=o.say||say.textContent;
    h.textContent=TITLE;$('.tick').hidden=has;
    let address='',finished=false;
    const busy=(f,on)=>{f.querySelector('button').disabled=on};
    function first(){h.textContent=TITLE;say.textContent=SAY;ask.hidden=false;code.hidden=true;$('.back').hidden=true;err.textContent=''}

    async function done(){
      if(finished)return;finished=true;removeEventListener('strivium:account',heard);
      const yes=!has&&tick.checked;track('join-'+place);
      ask.hidden=code.hidden=$('.f').hidden=true;err.textContent='';h.textContent='You’re in.';
      const saved='Your reading is saved to your account.';
      const button=(text,go)=>{const b=document.createElement('button');b.type='button';b.className='b';b.textContent=text;b.addEventListener('click',()=>go(b));el.append(b);return b};
      const onward=()=>{if(o.next)button(o.on||'Carry on',b=>{b.remove();o.next()});else say.style.marginBottom='0'};
      async function daily(b){
        say.textContent=saved+' Adding you to the daily email…';if(b)b.remove();
        try{await window.ACCOUNT.daily(place);track('email-signup');say.textContent=saved+' Your first daily email will arrive at 7:30 in the morning.';onward()}
        catch(e){say.textContent=saved+' The daily email didn’t go through, though.';button('Try the email again',daily);if(o.next){const l=button(o.on||'Carry on',()=>o.next());l.className='l';l.style.marginLeft='16px'}}}
      if(yes)await daily();else{say.textContent=saved;onward()}
      h.focus({preventScroll:true})}
    const heard=e=>{if(e.detail&&e.detail.signedIn&&el.isConnected)done()};
    addEventListener('strivium:account',heard);

    mail.addEventListener('submit',async e=>{e.preventDefault();err.textContent='';address=mail.elements[0].value.trim();busy(mail,true);
      try{const A=await account();await A.sendCode(address);
        h.textContent='Check your email';say.textContent='We’ve sent a code to '+address+'. It can take a minute to arrive.';
        ask.hidden=true;code.hidden=false;$('.back').hidden=false;code.elements[0].value='';code.elements[0].focus({preventScroll:true})}
      catch(x){err.textContent=plain(x)}finally{busy(mail,false)}});
    code.addEventListener('submit',async e=>{e.preventDefault();err.textContent='';busy(code,true);
      try{await window.ACCOUNT.verifyCode(address,code.elements[0].value)}catch(x){err.textContent=plain(x)}finally{busy(code,false)}});
    $('.back').addEventListener('click',()=>{first();mail.elements[0].focus({preventScroll:true})});
    $('.later').addEventListener('click',()=>{if(place!=='talk')try{localStorage.setItem('join-later',String(Date.now()))}catch(e){}track('join-later-'+place);
      removeEventListener('strivium:account',heard);if(o.next)o.next();else el.remove()});

    /* Google's button is only fetched once the form is nearly on screen, so nobody's browser contacts Google just for opening a page */
    const google=()=>{const none=()=>{$('.g').hidden=$('.or').hidden=true};
      account().then(A=>A.user?el.remove():A.googleButton($('.g'),{onError:x=>{err.textContent='Google sign-in didn’t work. Try again, or use your email.'}}).then(ok=>{if(!ok)none()})).catch(none)};
    const io=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting)){io.disconnect();track('join-seen-'+place);google()}},{rootMargin:'200px'});io.observe(el);
    return el}

  window.JOIN={wanted,card};
})();

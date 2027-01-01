/* Strivium accounts (Jacob, 20 Dec 2026): optional sign-in, so a reader's progress follows them across devices.
   Everything the site saves for a reader in localStorage is synced (see LOCAL for the few exceptions), so a new feature's
   data is kept in the account without any change here.

   How it works
   - Sign-in and storage are Supabase (auth + one table, public.progress: user_id, key, value, updated_at; row-level security
     so each reader only ever sees their own rows). See /mnt/project-files/accounts/setup.sql in the project files.
   - No Supabase library: a few fetch calls to its REST endpoints keep this file small. Readers who never sign in never load it
     (session.js only adds it when 'strivium-account' is in localStorage; Settings and /reading/ load it directly).
   - Sync is additive and works on the same localStorage keys the pages already use, so no page needs to know about accounts:
       pull: rows changed on the server since the last pull are merged in (a key this device hasn't got is copied in; if both
             have it, merge() joins them). Pages listen for the 'strivium:synced' event to redraw.
       push: any synced key whose value differs from what was last sent is upserted. Checked on load, shortly after any
             localStorage write, and when the page is hidden.
   localStorage
     strivium-account    {at, rt, exp, email, name, pulled}  (access token, refresh token, expiry in ms, server time of the last pull)
     strivium-sync-sent  {key: value-as-sent}  what the server is known to hold, so only changes are pushed
     strivium-owner      a hash of the email whose account this browser's data belongs to. It outlives signing out, so that if
                         someone else signs in next, the first person's data is taken off this browser, not added to theirs
*/
(function(){
  if(window.ACCOUNT)return;
  /* ---- config: public values (safe in a public repo); filled in once Jacob has set up Supabase and Google ---- */
  const URL_='https://nnajfzkeeskgaqifutzm.supabase.co';
  const KEY_='sb_publishable_B9EGyxA9WvHPQ60C5G3xqA_-V6Zadm2';
  const GOOGLE_CLIENT='674246364550-86m6kbuvn7jkb0m96ce7s4algpoonolk.apps.googleusercontent.com';
  const READY=!/SUPABASE-PROJECT|SUPABASE-PUBLISHABLE/.test(URL_+KEY_),GOOGLE=!/GOOGLE-CLIENT-ID/.test(GOOGLE_CLIENT);

  const A='strivium-account',SENT='strivium-sync-sent',OWNER='strivium-owner';
  /* Everything a reader builds up is kept in their account (Jacob, 20 Dec 2026: "all your data needs to be held in the account"):
     reading and answers, puzzles (days solved, stats, boards, best scores, levels), the Explore diary, ratings, log and
     settings, which tours and welcome screens you've seen. So this lists what is NOT synced: this file's own keys, caches that
     each device rebuilds, and things that only make sense on one device (a session in progress, an extra puzzle being played). */
  const LOCAL=[/^strivium-account$/,/^strivium-owner$/,/^strivium-sync-/,/^strivium-index$/,/^af-session$/,
    /^(skyline|lamplight|woodcut)-new(-|$)/,/-practice-/,/^lamplight-puzzle-/,/^riddles-place$/];
  /* settings: the newest choice wins outright rather than being merged */
  const SETTING=[/-level$/,/^af-prefs$/];
  /* your place in an article: the latest wins. It changes as you scroll, so it doesn't set off a sync of its own; it goes
     with the next one, and always when you leave the page. */
  const PLACE=/^af-place:/;
  /* the latest change wins, by its own time: your place, and the paintings, poems, quotes and words you've saved or taken down */
  const NEWEST=/^(af-place|saved-painting|saved-poem|saved-article|saved-quote|saved-word|word-card):/;
  /* not a reader's data: what stays when someone else signs in (skipgc is GoatCounter's own "don't count this browser") */
  const NOT_THEIRS=[/^strivium-index$/,/^lamplight-puzzle-/,/^skipgc$/];
  const synced=k=>typeof k==='string'&&!LOCAL.some(r=>r.test(k));
  const raw=Storage.prototype.getItem,rawSet=Storage.prototype.setItem,rawDel=Storage.prototype.removeItem;
  const ls=window.localStorage;
  const jget=k=>{try{return JSON.parse(raw.call(ls,k)||'null')}catch(e){return null}};
  const jput=(k,v)=>{try{rawSet.call(ls,k,JSON.stringify(v))}catch(e){}};
  const acct=()=>jget(A);
  const keys=()=>Array.from({length:ls.length},(_,i)=>ls.key(i));
  /* is the same person still signed in as when a request set off? */
  const still=a=>{const b=acct();return !!b&&b.email===a.email};
  const fire=(name,detail)=>{try{window.dispatchEvent(new CustomEvent(name,{detail}))}catch(e){}};

  /* ---- talking to Supabase ---- */
  async function call(path,{method='GET',body,auth=true,prefer,keepalive}={}){
    const h={'apikey':KEY_,'Content-Type':'application/json'};
    if(auth){const t=await token();if(!t)throw new Error('signed-out');h.Authorization='Bearer '+t}
    if(prefer)h.Prefer=prefer;
    const r=await fetch(URL_+path,{method,headers:h,body:body==null?undefined:JSON.stringify(body),keepalive});
    const txt=await r.text();let data=null;try{data=txt?JSON.parse(txt):null}catch(e){data=txt}
    if(!r.ok){const err=new Error((data&&(data.msg||data.message||data.error_description||data.error))||('HTTP '+r.status));err.status=r.status;throw err}
    return data;
  }
  function keep(s){
    if(!s||!s.access_token)throw new Error('No session');
    const u=s.user||{},m=u.user_metadata||{},old=acct()||{};
    const a={at:s.access_token,rt:s.refresh_token,exp:Date.now()+((s.expires_in||3600)-60)*1000,
      email:u.email||old.email||'',name:m.full_name||m.name||old.name||'',pulled:old.pulled||null,sv:old.sv};
    jput(A,a);return a;
  }
  let refreshing=null;
  async function token(){
    const a=acct();if(!a)return null;
    if(Date.now()<a.exp)return a.at;
    if(!refreshing)refreshing=(async()=>{
      try{const s=await call('/auth/v1/token?grant_type=refresh_token',{method:'POST',auth:false,body:{refresh_token:a.rt}});return still(a)?keep(s).at:null}
      catch(e){
        /* another tab may have refreshed (and rotated the token) a moment ago */
        const b=acct();if(b&&b.rt!==a.rt&&Date.now()<b.exp)return still(a)?b.at:null;
        if(still(a)&&(e.status===400||e.status===401)){forget();fire('strivium:account',{signedIn:false,expired:true})}
        return null}
      finally{setTimeout(()=>{refreshing=null},0)}
    })();
    return refreshing;
  }
  function forget(){try{rawDel.call(ls,A);rawDel.call(ls,SENT)}catch(e){}}

  /* ---- sync ---- */
  const size=v=>v&&typeof v==='object'?Object.keys(v).length:(v==null?0:1);
  const isObj=v=>v&&typeof v==='object'&&!Array.isArray(v);
  const GONE={'$gone':1},isGone=v=>isObj(v)&&v.$gone===1;   /* what the server keeps for a key deleted on a device */
  /* both devices have the key. Nothing is thrown away: lists are joined (days solved, diary lines by id, in time order),
     tables are joined key by key, best scores keep the higher, a finished board beats an unfinished one. Settings: the
     server's copy is the newer (pull only sees rows changed elsewhere since this device last looked), so it wins. */
  function merge(k,here,there){
    if(SETTING.some(r=>r.test(k)))return there;
    if(NEWEST.test(k))return isObj(there)&&(there.at||0)>(here.at||0)?there:here;
    if(isObj(here)&&isObj(there)&&'solved' in here&&'solved' in there&&!!here.solved!==!!there.solved)return here.solved?here:there;
    if(/^recall:/.test(k)||/-day-/.test(k))return size(there)>size(here)?there:here;   /* one answer sheet / one board: don't mix two */
    if(k==='riddles')return most(here,there);
    return deep(here,there);
  }
  /* riddles: solved, shown or hinted on either device counts on both; the later time wins, and wrong answers are joined */
  function most(h,t){
    if(isObj(h)&&isObj(t)){const o=Object.assign({},h);for(const k in t)o[k]=k in h?most(h[k],t[k]):t[k];return o}
    return typeof h==='number'&&typeof t==='number'?Math.max(h,t):deep(h,t)}
  function deep(h,t){
    if(Array.isArray(h)&&Array.isArray(t)){
      if(h.length===t.length&&h.concat(t).every(x=>typeof x==='number'))return h.map((x,i)=>Math.max(x,t[i]));   /* best scores */
      if(h.concat(t).every(x=>isObj(x)&&x.id!=null)){const m=new Map();for(const x of t.concat(h))m.set(x.id,x);
        return [...m.values()].sort((x,y)=>(x.at||0)-(y.at||0)).slice(-4000)}   /* diary lines */
      const seen=new Set(),out=[];for(const x of h.concat(t)){const j=JSON.stringify(x);if(!seen.has(j)){seen.add(j);out.push(x)}}
      return out.every(x=>typeof x==='string')?out.sort():out;
    }
    if(isObj(h)&&isObj(t)){const o=Object.assign({},h);for(const k in t)o[k]=k in h?deep(h[k],t[k]):t[k];return o}
    return h==null?t:h;   /* a single value inside a table: this device's (e.g. the diary's device id) */
  }
  /* first = the first look after signing in: something deleted from the account but made again here while signed out is kept */
  async function pull(first){
    const a=acct();if(!a)return [];
    let q='/rest/v1/progress?select=key,value,updated_at&order=updated_at.asc';
    if(a.pulled)q+='&updated_at=gt.'+encodeURIComponent(a.pulled);
    const rows=await call(q)||[];
    if(!still(a))return [];
    const sent=jget(SENT)||{},changed=[];
    for(const r of rows){
      if(!synced(r.key))continue;
      const here=jget(r.key),there=r.value;
      sent[r.key]=JSON.stringify(there);
      if(isGone(there)){if(here!=null&&!first){rawDel.call(ls,r.key);changed.push(r.key)}continue}
      const m=here==null?there:merge(r.key,here,there);
      if(JSON.stringify(m)!==JSON.stringify(here)){rawSet.call(ls,r.key,JSON.stringify(m));changed.push(r.key)}   /* if m isn't what the server has, push() sends it */
    }
    jput(SENT,sent);
    const b=acct();if(b&&rows.length){b.pulled=rows[rows.length-1].updated_at;jput(A,b)}
    if(changed.length)fire('strivium:synced',{keys:changed});
    return changed;
  }
  let pushing=false;
  async function push(keepalive){
    const a=acct();if(!a||pushing)return;
    const sent=jget(SENT)||{},rows=[];
    for(let i=0;i<ls.length;i++){const k=ls.key(i);if(!synced(k))continue;
      const v=raw.call(ls,k);if(v==null||sent[k]===v)continue;
      try{rows.push({key:k,value:JSON.parse(v)})}catch(e){}}
    if(!rows.length)return;
    pushing=true;
    try{
      await call('/rest/v1/progress?on_conflict=user_id,key',{method:'POST',body:rows,prefer:'resolution=merge-duplicates,return=minimal',keepalive});
      if(!still(a))return;
      const s=jget(SENT)||{};for(const r of rows)s[r.key]=JSON.stringify(r.value);jput(SENT,s);
    }catch(e){/* offline or signed out: tried again on the next change or page load */}
    finally{pushing=false}
  }
  let t=null;
  const soon=()=>{clearTimeout(t);t=setTimeout(()=>push(false),1500)};
  /* catch the pages' own writes without changing them */
  Storage.prototype.setItem=function(k,v){rawSet.call(this,k,v);if(this===ls&&synced(k)&&!PLACE.test(k)&&acct())soon()};
  /* a page deleting something (e.g. Settings' Clear my data) deletes it everywhere: the server keeps a marker that other devices act on */
  Storage.prototype.removeItem=function(k){const had=this===ls&&raw.call(ls,k)!=null;rawDel.call(this,k);
    if(had&&synced(k)&&acct()){const s=jget(SENT)||{};s[k]=JSON.stringify(GONE);jput(SENT,s);
      call('/rest/v1/progress?on_conflict=user_id,key',{method:'POST',body:[{key:k,value:GONE}],prefer:'resolution=merge-duplicates,return=minimal'}).catch(()=>{})}};
  document.addEventListener('visibilitychange',()=>{if(document.hidden)push(true);else if(acct())sync()});
  addEventListener('pagehide',()=>push(true));

  let syncing=null;
  /* bump when what's synced or how it's merged changes: the next sync on each device then reads every row again, not just
     the ones changed since it last looked. (A device on older code skipped rows it didn't sync yet but still moved its
     'pulled' mark past them, so e.g. a puzzle solved on the phone never reached the laptop's homepage. Jacob, 20 Dec 2026.) */
  const SV=3;
  function sync(first){
    if(!READY||!acct())return Promise.resolve([]);
    {const a=acct();if(a.sv!==SV){a.sv=SV;a.pulled=null;jput(A,a)}}
    if(!syncing)syncing=own().then(()=>pull(first===true)).then(c=>push(false).then(()=>c)).catch(()=>[]).finally(()=>{syncing=null});
    return syncing;
  }

  /* ---- whose data this browser holds ---- */
  const ownerOf=email=>sha256hex('strivium:'+email.trim().toLowerCase());
  /* note it for whoever is signed in (also covers people who signed in before this was kept) */
  async function own(){
    const a=acct();if(!a||!a.email||raw.call(ls,OWNER))return;
    const o=await ownerOf(a.email);if(still(a))rawSet.call(ls,OWNER,o);
  }
  /* someone else's data: take it off this browser only. Their account keeps its copy. */
  function clearOthers(){
    const gone=keys().filter(k=>!NOT_THEIRS.some(r=>r.test(k)));
    for(const k of gone)rawDel.call(ls,k);
    fire('strivium:synced',{keys:gone});
  }
  /* Settings' Clear my data: delete these keys here and, when signed in, from the account, which other devices then follow.
     The account goes first: if it can't be reached this throws and nothing is cleared. match(key) says which keys to delete. */
  async function clear(match){
    const gone=k=>synced(k)&&match(k),a=acct();
    if(a){
      await syncing;clearTimeout(t);
      const all=new Set(keys().filter(k=>gone(k)&&k.length<=120));   /* the table's longest key */
      for(let from=0,n=1000;n===1000;from+=n){   /* Supabase answers 1,000 rows at a time */
        const rows=await call('/rest/v1/progress?select=key&order=key.asc&limit=1000&offset='+from);
        n=rows.length;for(const r of rows)if(gone(r.key))all.add(r.key)}
      if(all.size)await call('/rest/v1/progress?on_conflict=user_id,key',{method:'POST',body:[...all].map(k=>({key:k,value:GONE})),prefer:'resolution=merge-duplicates,return=minimal'});
      if(!still(a))return;
      const s=jget(SENT)||{};for(const k of all)s[k]=JSON.stringify(GONE);jput(SENT,s);
    }else rawDel.call(ls,OWNER);   /* nobody's data is left, so whoever signs in next keeps what they do from now on */
    for(const k of keys())if(match(k))rawDel.call(ls,k);
  }

  /* ---- signing in ---- */
  async function signedIn(s){
    if(!s||!s.access_token)throw new Error('No session');
    await syncing;
    const email=(s.user&&s.user.email)||'',o=email&&await ownerOf(email),was=raw.call(ls,OWNER);
    forget();                          /* first sync on this device: take everything, then send ours */
    if(was&&was!==o)clearOthers();     /* …unless ours is the last person's */
    if(o)rawSet.call(ls,OWNER,o);
    const a=keep(s);
    await sync(true);
    fire('strivium:account',{signedIn:true});
    return a;
  }
  async function sha256hex(str){
    const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(str));
    return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
  }
  function loadScript(src){return new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.async=true;s.onload=ok;s.onerror=no;document.head.appendChild(s)})}
  /* Google's own button (Google Identity Services), so Google shows strivium.app rather than the Supabase address.
     The ID token it returns is swapped for a Supabase session; the nonce stops a token being replayed. */
  async function googleButton(el,{onError}={}){
    if(!READY||!GOOGLE){el.hidden=true;return false}
    await loadScript('https://accounts.google.com/gsi/client');
    const nonce=[...crypto.getRandomValues(new Uint8Array(16))].map(x=>x.toString(16).padStart(2,'0')).join('');
    const hashed=await sha256hex(nonce);
    google.accounts.id.initialize({client_id:GOOGLE_CLIENT,nonce:hashed,use_fedcm_for_button:true,itp_support:true,
      callback:async r=>{
        try{await signedIn(await call('/auth/v1/token?grant_type=id_token',{method:'POST',auth:false,body:{provider:'google',id_token:r.credential,nonce}}))}
        catch(e){onError&&onError(e)}
      }});
    const dark=matchMedia('(prefers-color-scheme: dark)').matches;
    google.accounts.id.renderButton(el,{type:'standard',theme:dark?'filled_black':'outline',size:'large',shape:'pill',text:'continue_with',
      logo_alignment:'center',width:Math.min(400,Math.max(200,el.clientWidth||320))});
    return true;
  }
  /* email: a 6-digit code (not a link: on phones a link opens in the mail app's own browser, signing in the wrong place) */
  const sendCode=email=>call('/auth/v1/otp',{method:'POST',auth:false,body:{email,create_user:true}});
  const verifyCode=async(email,code)=>signedIn(await call('/auth/v1/verify',{method:'POST',auth:false,body:{type:'email',email,token:String(code).replace(/\D/g,'')}}));

  async function signOut(){
    await push(false);
    try{await call('/auth/v1/logout',{method:'POST'})}catch(e){}
    forget();fire('strivium:account',{signedIn:false});
  }
  /* deletes the sign-in and every saved row on the server (public.delete_me); what's in this browser stays */
  async function deleteAccount(){
    await call('/rest/v1/rpc/delete_me',{method:'POST',body:{}});
    forget();fire('strivium:account',{signedIn:false});
  }
  /* the daily email, in the same step (Jacob, 26 Dec 2026): supabase/functions/daily adds this account's own address to Buttondown.
     Only call it once the reader has asked for it. skyline-mail-signed is the "already signed up" flag. */
  async function daily(place){
    await call('/functions/v1/daily',{method:'POST',body:{place}});
    localStorage.setItem('skyline-mail-signed','1');
  }
  /* every saved row with its server time, for /reading/ (dates you read things on any device) */
  const rows=()=>call('/rest/v1/progress?select=key,updated_at&order=updated_at.desc');

  /* with the reader's sign-in, one of our own Supabase functions that needs it (assets/talk.js) */
  async function ask(name,body,signal){
    const t=await token();if(!t)throw {code:acct()?'':'signed-out'};
    return fetch(URL_+'/functions/v1/'+name,{method:'POST',signal,headers:{apikey:KEY_,Authorization:'Bearer '+t,'Content-Type':'application/json'},body:JSON.stringify(body)});
  }

  window.ACCOUNT={ready:READY,ask,get user(){const a=acct();return a?{email:a.email,name:a.name}:null},
    sync,clear,googleButton,sendCode,verifyCode,signOut,deleteAccount,daily,rows};
  sync();
})();

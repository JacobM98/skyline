/* Meanings (Jacob, 25 Dec 2026): select any one word in an essay or a poem and a "Meaning" button appears (assets/quotes.js finds
   the word and shows the button; two words or more get "Save quote" there instead). Pressing it opens two boxes made here: what the
   word means, then "Add to your dictionary?", Yes or No. The words kept are listed at /dictionary/, opened from My profile.
   Loaded by articles (templates/article.html), the poem page, My profile and /dictionary/. Bump its ?v=N there when it changes.

   Where a meaning comes from: ours, if the word is marked in content/modern/<slug>.json (the marks are invisible), because ours are
   written for that sentence; otherwise what the word means in that sentence, worked out by an AI through our own service
   (supabase/functions/meaning/), then the dictionary's meaning that fits, if one does, which the same AI picks (Jacob, 29 Dec 2026:
   show both), with the rest behind "Other meanings". If that service is slow, the dictionary's are shown after 3 seconds until it
   answers; if it can't answer at all, they stay. The dictionary is the Simple English Wiktionary, because Jacob wants modern wording
   (30 Dec 2026); when nothing in it fits, the AI may pick from the full Wiktionary instead. Only when there's no exact meaning, and it hasn't got the word, do the bigger, older ones step in. All are our own
   copies, in assets/dictionary/: assets/tools/build_dictionary.py explains the files, and build_simple.py and build_backup.py add
   those two.

   Each word kept is a key of its own, saved-word:<id> = {at, on, word, means: [[part of speech, meaning]...], line, title, src},
   and def, the one definition its practice card shows (see fit),
   where line is the sentence it was in and src is article/<slug> or poem/<slug>. The id is the word, and for a meaning that belongs
   to one sentence also a hash of the sentence, so the same word can be kept twice in two senses. Taking one down keeps the key as
   {at, on:0}, so the newest choice reaches a signed-in reader's other devices (assets/account.js, NEWEST). */
(function(){
  if(window.WORDS)return;
  const SW='saved-word:',USED='meaning-used';
  const get=k=>{try{return JSON.parse(localStorage.getItem(k)||'null')}catch(e){return null}};
  const put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch(e){return false}};
  const track=n=>{try{if(window.goatcounter&&window.goatcounter.count)window.goatcounter.count({path:n,title:n,event:true})}catch(e){}};
  const hash=s=>{let a=5381,b=52711;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=(a*33^c)>>>0;b=(b*31^c)>>>0}return a.toString(36)+b.toString(36)};
  const idOf=(w,line)=>w.toLowerCase().replace(/\s+/g,' ')+(line?'~'+hash(line):'');
  const has=id=>!!(get(SW+id)||{}).on;
  function save(id,w){const ok=put(SW+id,{at:Date.now(),on:1,word:w.word,means:w.means,def:w.def,line:w.line,title:w.title,src:w.src});if(ok)track('word-saved');return ok}
  function remove(id){track('word-removed');return put(SW+id,{at:Date.now(),on:0})}
  /* the kept ones, latest first */
  function list(){const out=[];
    for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(!k.startsWith(SW))continue;
      const v=get(k);if(!v||!v.on||typeof v.word!=='string'||!Array.isArray(v.means))continue;
      const [type,slug]=(v.src||'').split('/');out.push({...v,id:k.slice(SW.length),type,slug})}
    return out.sort((a,b)=>(b.at||0)-(a.at||0))}

  /* ---- the dictionary ---- */
  const PARTS={n:'noun',v:'verb',a:'adjective',r:'adverb',p:'preposition',c:'conjunction',o:'pronoun',i:'exclamation'};
  const BIG='al an ba be bo br ca ch co cr de di en ex fo gr ha he ho in la li ma me mi mo no pa pe pl po pr ra re sa sc se sh si so sp st su ta te th tr un';   /* first two letters with so many words that they're split again by the third. build_dictionary.py reads this */
  const split=new Set(BIG.split(' ')),files={};
  function file(word){
    const a=word.normalize('NFD').replace(/æ/g,'ae').replace(/œ/g,'oe').replace(/[^a-z]/g,''),two=a.slice(0,2);
    return !a?'0':split.has(two)?a.slice(0,3):two}
  function load(name){
    return files[name]||(files[name]=fetch('/assets/dictionary/'+name+'.json',window.AbortSignal&&AbortSignal.timeout?{signal:AbortSignal.timeout(8000)}:{}).then(r=>{
      if(r.status===404)return {w:{},f:{}};if(!r.ok)throw new Error(r.status);return r.json()}).catch(e=>{delete files[name];throw e}))}
  const one=async (w,set)=>{const d=await load(file(w)),from=d[set||'w']||{};return {groups:Object.hasOwn(from,w)?from[w]:[],forms:Object.hasOwn(d.f,w)?d.f[w]:[]}};
  /* the words a regular ending may have been added to, likeliest first, with the parts of speech that take that ending */
  function bases(w){
    const out=[],add=(p,...xs)=>{for(const x of xs)if(x.length>1)out.push([x,p])};
    const stem=(s,p)=>/([b-df-hj-np-tv-z])\1$/.test(s)?add(p,s,s.slice(0,-1)):add(p,s+'e',s);
    if(/ies$/.test(w))add('nv',w.slice(0,-3)+'y',w.slice(0,-1));
    else if(/(s|x|z|ch|sh|o)es$/.test(w))add('nv',w.slice(0,-2),w.slice(0,-1));
    else if(/[^su]s$/.test(w)&&!/is$/.test(w))add('nv',w.slice(0,-1));
    if(/ied$/.test(w))add('v',w.slice(0,-3)+'y',w.slice(0,-1));else if(/ed$/.test(w))stem(w.slice(0,-2),'v');
    if(/men$/.test(w))add('n',w.slice(0,-2)+'an');
    if(/ying$/.test(w))add('v',w.slice(0,-3),w.slice(0,-4)+'ie');else if(/ing$/.test(w))stem(w.slice(0,-3),'v');
    return out}
  /* only for a word that isn't there itself: comparatives, old verb endings, -ly and -ness, other spellings */
  function kin(w){
    const out=[],add=(p,...xs)=>{for(const x of xs)if(x.length>2)out.push([x,p])};
    for(const e of ['er','est'])if(w.endsWith(e)){const s=w.slice(0,-e.length);
      if(/i$/.test(s))add('ar',s.slice(0,-1)+'y');add('ar',s+'e',s);if(/(.)\1$/.test(s))add('ar',s.slice(0,-1))}
    for(const e of ['eth','est'])if(w.endsWith(e)){const s=w.slice(0,-e.length);add('v',s+'e',s);if(/(.)\1$/.test(s))add('v',s.slice(0,-1));if(/i$/.test(s))add('v',s.slice(0,-1)+'y')}
    if(/ly$/.test(w))add('a',w.slice(0,-2),w.slice(0,-1)+'e',w.slice(0,-3)+'y');
    if(/ness$/.test(w))add('a',w.slice(0,-4),w.slice(0,-5)+'y');
    const other=w.replace(/is(e[sdr]?|ing|ation|ations)$/,'iz$1').replace(/our/,'or').replace(/æ/g,'ae').replace(/œ/g,'oe').replace(/yse/,'yze');
    if(other!==w)add('nvar',other,...bases(other).map(b=>b[0]));
    if(w.includes('-'))add('nvarpcoi',w.replace(/-/g,''));
    const plain=w.normalize('NFD').replace(/[\u0300-\u036f]/g,'');if(plain!==w){add('nvarpcoi',plain);out.push(...bases(plain))}
    return out}
  const SHORT={re:'be',ve:'have',ll:'will',d:'would',m:'be',s:'be'};
  /* everything the dictionary has for a word as it stands in the text: [{word, part, means, at}], the usual meaning first.
     set: 's' for the Simple English Wiktionary, 'b' for the full one. at is where it is in the dictionary's files */
  async function lookup(text,starts,set){
    const w=text.toLowerCase().replace(/’/g,"'").replace(/'s$|'$/,''),capital=text!==text.toLowerCase();
    const out=[],seen=new Set();
    const take=(word,groups,parts)=>{groups.forEach(([p,n,cap,...means],i)=>{
      const k=word+p+cap;if(parts&&!parts.includes(p)||seen.has(k))return;seen.add(k);out.push({word:cap||word,part:p,n,cap:!!cap,means,at:[file(word),word,i],set})})};
    const self=await one(w,set);take(w,self.groups);
    for(const [b,p] of self.forms)take(b,(await one(b,set)).groups,p);
    const tries=async xs=>{const got=new Set();
      for(const [b,p] of xs){if(got.has(p))continue;const g=(await one(b,set)).groups,n=out.length;take(b,g,p);if(out.length>n)got.add(p)}};
    if(!self.forms.length&&!out.some(g=>'pcod'.includes(g.part)))await tries(bases(w));
    if(!out.length)await tries(kin(w));
    /* "nineteenth-century", "don't": what each part means */
    if(!set&&!out.length&&/[-']/.test(w)){
      const not=/^(.+)n't$/.exec(w),bits=not?[{ca:'can',wo:'will',sha:'shall'}[not[1]]||not[1],'not']:w.split(/-|'/).map(b=>w.includes("'")?SHORT[b]||b:b);
      if(bits.length<4)for(const b of bits){const g=b&&(await lookup(b,starts))[0];if(g)out.push({...g,means:g.means.slice(0,1),bit:true})}
      return out}
    /* a name ("Mercury") only when the word has a capital that isn't just the start of a sentence, or when there's nothing else */
    const rank=g=>g.cap?(capital&&!starts?0:2):1;
    if(!capital&&out.some(g=>!g.cap))for(let i=out.length;i--;)if(out[i].cap)out.splice(i,1);
    return out.map((g,i)=>[g,i]).sort((a,b)=>rank(a[0])-rank(b[0])||b[0].n-a[0].n||a[1]-b[1]).map(x=>x[0])}
  /* the few worth showing first: up to three, from the two commonest kinds */
  function first(groups){
    const [a,b]=groups;if(!a)return [];
    if(a.bit)return groups;
    const two=b&&(b.n>=a.n*.15||a.n<5);
    return [{...a,means:a.means.slice(0,two?2:3)},...(two?[{...b,means:b.means.slice(0,1)}]:[])]}
  /* {meaning, pick}: what the word means where it is, and which of all (each [group, number]) says so too; or null. Sent as plain text so that the browser needn't ask permission first */
  const MEANING='https://nnajfzkeeskgaqifutzm.supabase.co/functions/v1/meaning';
  async function exact(w,all){
    if(w.before==null||!w.src)return null;
    const word=w.text.replace(/[’']s$/,''),stop=new AbortController(),t=setTimeout(()=>stop.abort(),9000);
    try{const r=await fetch(MEANING,{method:'POST',signal:stop.signal,body:JSON.stringify({src:w.src,word,before:w.before,after:w.text.slice(word.length)+w.after,dict:all.map(([g,i])=>[...g.at,i,...(g.set==='b'?['b']:[])])})});
      const m=r.ok&&await r.json();return m&&typeof m.meaning==='string'&&m.meaning?{meaning:m.meaning,pick:all[m.pick]||null}:null}
    catch(e){return null}finally{clearTimeout(t)}}
  /* the definitions to pick from: the simple dictionary's, then the full one's */
  const some=(gs,most)=>gs.flatMap(g=>g.means.map((t,i)=>[g,i])).slice(0,most);
  const choices=async (t,starts)=>{const [s,b]=await Promise.all(['s','b'].map(set=>lookup(t,starts,set)));return [...some(s,24),...some(b,36)]};
  /* the one definition for a practice card, [part of speech, definition]: the dictionary's own, for the sense the word had in the piece
     (Jacob, 30 Dec 2026), or our short meaning if the dictionary has none that fits. Words kept before then don't say which it is, so
     it's asked for once, from the sentence kept with them, and remembered; the key's time stays the same, as nothing was chosen */
  async function fit(w){
    if(w.def)return w.def;
    const [a,b]=w.means,keep=def=>{const v=get(SW+w.id);if(v&&v.on)put(SW+w.id,{...v,def});return def};
    if(w.means.length===2&&!a[0]&&b[0])return keep(b);
    try{
      const line=(w.line||'').replace(/^…|…$/g,''),want=w.word.toLowerCase().replace(/’/g,"'"),bare=t=>t.replace(/[’']s$|[’']$/,'');
      const words=[...line.matchAll(/[\p{L}\p{N}][\p{L}\p{M}\p{N}'’-]*/gu)].map(m=>({text:bare(m[0]),at:m.index}));
      let it=words.find(x=>x.text.toLowerCase().replace(/’/g,"'")===want);
      /* kept in its plain form: "lie" for "lay" */
      if(!it)for(const x of words)if(x.text[0].toLowerCase()===want[0]&&(await lookup(x.text)).some(g=>g.word.toLowerCase()===want)){it=x;break}
      if(!it)return a;
      const end=it.at+it.text.length,all=await choices(it.text,!it.at);
      if(!all.length)return a[0]?a:keep(a);
      const m=await exact({src:w.src,text:it.text,before:line.slice(Math.max(0,it.at-60),it.at),after:line.slice(end,end+60)},all);
      return !m?a:keep(m.pick?[m.pick[0].part,m.pick[0].means[m.pick[1]]]:a[0]?['',m.meaning]:a)}
    catch(e){return a}}
  window.WORDS={list,save,remove,has,fit,lookup,first,PARTS,close:()=>{},open};

  /* ---- the two boxes ---- */
  const CSS='.wd{position:fixed;z-index:61;width:min(360px,calc(100vw - 24px));color-scheme:light dark;--bg:light-dark(#fff,#1f222a);--ink:light-dark(#221a20,#f3eee8);--soft:light-dark(#6a5f66,#a9a2a6);--line:light-dark(#ebe2da,#363a45);--ci:light-dark(#d93d1b,#ff7a5c);display:flex;flex-direction:column;gap:8px;font:400 16px/1.4 Figtree,system-ui,sans-serif;color:var(--ink);text-align:left}'+
    '.wd *{box-sizing:border-box;margin:0}'+
    '.wd>div{background:var(--bg);border:1px solid var(--line);border-radius:16px;box-shadow:0 2px 6px rgba(0,0,0,.1),0 8px 28px rgba(0,0,0,.2)}'+
    '.wd .m{padding:14px 16px 16px;max-height:min(46vh,380px);overflow:auto;overscroll-behavior:contain}'+
    '.wd .t{display:flex;align-items:flex-start;justify-content:space-between;gap:8px}'+
    '.wd .t b{font:500 25px/1.2 Newsreader,Georgia,serif;overflow-wrap:anywhere}'+
    '.wd button{font:inherit;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}'+
    '.wd :focus-visible{outline:3px solid #ff5a36;outline-offset:2px}'+
    '.wd .x{flex:none;display:grid;place-items:center;width:44px;height:44px;margin:-9px -11px -5px 0;padding:0;border:0;background:none;color:var(--soft)}'+
    '.wd .p{margin-top:8px;font-size:14px;color:var(--soft)}'+
    '.wd .from{margin-top:12px;padding-top:10px;border-top:1px solid var(--line)}.wd .def{margin-top:2px}'+
    '.wd ul{margin:2px 0 0;padding:0;list-style:none}.wd li+li{margin-top:6px}'+
    '.wd .more,.wd a{display:flex;width:fit-content;align-items:center;min-height:44px;margin:2px 0 -10px;padding:0;border:0;background:none;color:var(--ci);font-weight:700;text-decoration:none}'+
    '.wd .a{display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:62px;padding:8px 10px 8px 16px;font-weight:700}'+
    '.wd .a span{display:flex;align-items:center;gap:8px}.wd .a svg{flex:none;color:var(--ci)}'+
    '.wd .a button{min-width:58px;min-height:44px;padding:0 14px;border-radius:999px;border:1.5px solid var(--line);background:none;color:inherit;font-weight:700}'+
    '.wd .a .yes{background:#ff5a36;border-color:#ff5a36;color:#fff}';
  const TICK='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.500 4.500 4.500L19 7.500"/></svg>';
  /* w: {text, before, after, ours: {word, means} or null, starts, line, title, src}; at: {doc, host, mouse, spot()} where spot() is the word's place
     on the screen; done() is called when the boxes close */
  function open(w,at,done){
    WORDS.close();
    try{localStorage.setItem(USED,'1')}catch(e){}
    document.querySelectorAll('.anyword').forEach(h=>h.remove());track('word-meaning');
    const {doc,host,mouse,spot}=at,make=(tag,cls,...kids)=>{const e=doc.createElement(tag);if(cls)e.className=cls;e.append(...kids);return e};
    if(!doc.getElementById('wd-css')){const s=make('style','',CSS);s.id='wd-css';doc.head.append(s)}
    const word=w.ours?w.ours.word:w.text;
    const x=make('button','x');x.type='button';x.setAttribute('aria-label','Close');x.innerHTML='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
    const body=make('div','',make('p','p','Looking it up…')),box=make('div','m',make('div','t',make('b','',word),x),body),all=make('div','wd',box);
    all.setAttribute('role','dialog');all.setAttribute('aria-label','What “'+word+'” means');body.setAttribute('aria-live','polite');
    doc.body.append(all);
    function place(){
      const r=spot(),vw=doc.documentElement.clientWidth,vh=host.innerHeight,W=all.offsetWidth,H=all.offsetHeight;let left=(vw-W)/2,top;
      if(mouse){
        left=Math.max(12,Math.min(vw-W-12,r.left+r.width/2-W/2));
        top=r.bottom+10;if(top+H>vh-12&&r.top-H-10>=12)top=r.top-H-10;
        top=Math.max(12,Math.min(vh-H-12,top))
      }else top=r.top>vh*.45?76:vh-H-16;   /* on a phone, at whichever end of the screen the word isn't */
      all.style.left=left+'px';all.style.top=top+'px'}
    const groups=gs=>gs.map(g=>make('div','',...(PARTS[g.part]||g.word.toLowerCase()!==word.toLowerCase()?[make('p','p',[g.word.toLowerCase()!==word.toLowerCase()?g.word:'',PARTS[g.part]||''].filter(Boolean).join(', '))]:[]),make('ul','',...g.means.map(m=>make('li','',m)))));
    let kept=null;
    function offer(){
      const id=idOf(kept.word,kept.here&&kept.line),b=make('div','a'),said=t=>{const s=make('span');s.innerHTML=TICK;s.append(t);b.replaceChildren(s)};
      b.setAttribute('aria-live','polite');
      if(has(id))said('In your dictionary');
      else{
        const yes=make('button','yes','Yes'),no=make('button','','No');yes.type=no.type='button';
        yes.addEventListener('click',()=>{if(save(id,kept))said('Added to your dictionary');else b.replaceChildren('Couldn’t save it on this device')});
        no.addEventListener('click',()=>{b.remove();if(!mouse)place()});
        const both=make('span','',yes,no);b.append('Add to your dictionary?',both)}
      all.append(b)}
    /* here: the meaning is for this sentence only */
    function ask(shown,name,here,def){kept={here,def,word:name,means:shown.flatMap(g=>g.means.map(m=>[g.part,m])),line:w.line,title:w.title,src:w.src};offer()}
    const look=(t,site)=>{const a=make('a','',t);a.href='https://en.'+site+'.org/wiki/Special:Search?search='+encodeURIComponent(w.text.replace(/[’']s$/,''));a.target='_blank';a.rel='noopener';return a};
    const count=l=>l.reduce((t,g)=>t+g.means.length,0);
    async function find(){
      const modern=lookup(w.text,w.starts,'s'),list=choices(w.text,w.starts),other=modern.then(gs=>gs.length?gs:lookup(w.text,w.starts));other.catch(()=>{});
      /* when the exact meaning is slow, the dictionary's are there to read meanwhile (Jacob, 28 Dec 2026) */
      let settled=false;const slow=setTimeout(()=>other.then(gs=>{if(settled||!all.isConnected||!gs.length)return;
        body.replaceChildren(...groups(first(gs)),make('p','p','Finding the one that fits here…'));place()},()=>{}),3000);
      /* the service needs to know what the dictionary has, but not if that's slow to load */
      const known=await Promise.race([list.catch(()=>{}),new Promise(r=>setTimeout(r,1500))]);
      const m=await exact(w,known||[]);settled=true;clearTimeout(slow);if(!all.isConnected)return;
      if(!m){fromDictionary(other);return}
      const gs=await modern.catch(()=>[]),any=await other.catch(()=>[]);if(!all.isConnected)return;
      const bare=w.text.replace(/[’']s$/,''),mine=[{word,part:'',means:[m.meaning]}];body.replaceChildren(...groups(mine));
      if(m.pick){const [g,i]=m.pick,t=g.means[i];if(t.toLowerCase()!==m.meaning.toLowerCase()){
        const same={...g,means:[t]};mine.push(same);body.append(make('p','p from','Dictionary'+(PARTS[g.part]?', '+PARTS[g.part]:'')),make('p','def',t))}}
      const rest=m.pick?gs.map(g=>g===m.pick[0]?{...g,means:g.means.filter((t,i)=>i!==m.pick[1])}:g).filter(g=>g.means.length):gs;
      if(count(rest)){const b=make('button','more','Other meanings');b.type='button';
        b.addEventListener('click',()=>{b.replaceWith(make('p','p','Also in the dictionary'),...groups(rest));place()});body.append(b)}
      ask(mine,w.starts&&any[0]&&!any[0].cap?bare.toLowerCase():bare,true,m.pick?[m.pick[0].part,m.pick[0].means[m.pick[1]]]:known?['',m.meaning]:undefined);place()}
    function fromDictionary(got){
      got.then(gs=>{
        if(!all.isConnected)return;
        if(!gs.length&&w.spare){body.replaceChildren(...groups([{word,part:'',means:[w.spare]}]));ask([{part:'',means:[w.spare]}],word);place();return}
        if(!gs.length){
          const name=w.text!==w.text.toLowerCase();
          body.replaceChildren(make('p','p',name?'Not in the dictionary. It may be a name.':'Not in the dictionary.'),
            name?look('Look it up on Wikipedia','wikipedia'):look('Look it up on Wiktionary','wiktionary'));place();return}
        const few=first(gs);
        body.replaceChildren(...groups(few));
        if(count(gs)>count(few)){const m=make('button','more','More meanings');m.type='button';
          m.addEventListener('click',()=>{body.replaceChildren(...groups(gs));place()});body.append(m)}
        /* kept as it stands if that's a word of its own ("advanced"), otherwise as its plain form ("lie" for "lay") */
        const own=few.find(g=>g.word.toLowerCase()===word.toLowerCase().replace(/[’']s$/,''));
        ask(few,few[0].bit?word:(own||few[0]).word);
        /* "Mercury" may be the god, not the metal */
        if(w.text!==w.text.toLowerCase()&&!w.starts&&!gs.some(g=>g.cap))body.append(look('If it’s a name: Wikipedia','wikipedia'));
        place()
      },()=>{if(!all.isConnected)return;const again=make('button','more','Try again');again.type='button';again.addEventListener('click',()=>{body.replaceChildren(make('p','p','Looking it up…'));find()});
        body.replaceChildren(make('p','p','Couldn’t load the meaning. Check your connection.'),again);place()})}
    if(w.ours){body.replaceChildren(...groups([{word,part:'',means:[w.ours.means]}]));ask([{part:'',means:[w.ours.means]}],word,true)}else find();
    place();
    const out=e=>{if(!all.contains(e.target))close()},esc=e=>{if(e.key==='Escape')close()},move=()=>{if(mouse)place()};
    const docs=[...new Set([document,doc])];
    function close(){all.remove();for(const d of docs){d.removeEventListener('pointerdown',out);d.removeEventListener('keydown',esc)}
      host.removeEventListener('scroll',move);host.removeEventListener('resize',place);removeEventListener('pagehide',close);WORDS.close=()=>{};done()}
    for(const d of docs){d.addEventListener('pointerdown',out);d.addEventListener('keydown',esc)}
    host.addEventListener('scroll',move,{passive:true});host.addEventListener('resize',place);addEventListener('pagehide',close);
    x.addEventListener('click',close);WORDS.close=close}

  /* a one-line hint above an essay, until the reader has looked up a word once */
  const text=/^\/articles\/[^/]+\//.test(location.pathname)&&document.querySelector('.body');
  let used=1;try{used=localStorage.getItem(USED)}catch(e){}
  if(text&&!used){const h=document.createElement('p');h.className='anyword';
    h.style.cssText='margin:0 0 22px;font-size:15px;color:var(--soft);text-align:center;text-wrap:balance';
    h.textContent=(matchMedia('(hover:hover) and (pointer:fine)').matches?'Double-click':'Press and hold')+' any word for its meaning.';text.before(h)}
})();

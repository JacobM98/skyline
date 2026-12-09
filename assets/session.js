/* "Got time?" sessions (strivium.app/time/): a finite list of articles and puzzles that fits the time someone has.
   This small script is shared by the time page, the articles, Skyline and Lamplight. Everything stays in this browser's
   localStorage – nothing is sent anywhere:
     af-session  the running session: {v, mins, start, ended, items:[{type:'article'|'puzzle', slug|game, practice, est, done, secs}]}
     af-log      what's been finished and how long it took, used to learn pace: {articles:{slug:{secs,est,at}}, puzzles:[{game,secs,at}]}
   Pages tell it something is finished with SESSION.done(...). When that page is a step of a running session, it shows a
   "Next" link back to /time/ (at the end of an article, and on the puzzle finish card in #winNext). */
(function(){
  const S='af-session',L='af-log';
  const get=k=>{try{return JSON.parse(localStorage.getItem(k)||'null')}catch(e){return null}};
  const put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
  const MAX_AGE=3*36e5;  /* a session left open for more than three hours is over */
  function session(){const s=get(S);if(!s||s.v!==1||s.ended||Date.now()-s.start>MAX_AGE)return null;return s}
  function log(){const l=get(L)||{};l.articles=l.articles||{};l.puzzles=l.puzzles||[];return l}
  function minsLeft(s){return Math.max(0,s.mins-(Date.now()-s.start)/6e4)}

  /* how a step is shown and where it goes – shared with /time/ */
  const NAMES={skyline:'Skyline',lamplight:'Lamplight'};
  function stepHref(it){
    if(it.type==='article')return '/articles/'+it.slug+'/';
    if(it.game==='skyline')return it.practice?'/?mode=practice':'/#play';
    return it.practice?'/lamplight/?mode=practice':'/lamplight/'}
  function stepKicker(it){
    if(it.type==='article')return ({today:'Today’s read',new:'Read',again:'Read again'})[it.kind]+' · '+it.cat;
    return (it.practice?'Puzzle':'Today’s puzzle')+' · '+NAMES[it.game]}
  function stepTitle(it){
    if(it.type==='article')return it.title;
    return it.game==='skyline'?(it.practice?'Build a new city':'Build today’s city'):(it.practice?'Light a new street':'Light today’s street')}

  /* which page is this? */
  const path=location.pathname;
  const art=(path.match(/\/articles\/([^/]+)\/?$/)||[])[1]||null;
  const game=art?null:/^\/lamplight\/?/.test(path)?'lamplight':(path==='/'||path==='/index.html')?'skyline':null;
  function myStep(s){if(!s)return -1;return s.items.findIndex(it=>!it.done&&(art?it.type==='article'&&it.slug===art:game?it.type==='puzzle'&&it.game===game:false))}

  /* reading time: counted only while the page is on screen */
  let seen=0,since=document.hidden?0:performance.now();
  document.addEventListener('visibilitychange',()=>{if(document.hidden){if(since)seen+=performance.now()-since;since=0}else since=performance.now()});
  const onScreen=()=>Math.round((seen+(since?performance.now()-since:0))/1000);

  function finishStep(secs){
    const s=session(),i=myStep(s);if(i<0)return false;
    s.items[i].done=true;s.items[i].secs=secs;put(S,s);return true}
  /* the step after this page's one, or null when the list is done or the time is up */
  function nextFrom(s,me){if(!s||minsLeft(s)<=0)return null;
    const i=s.items.findIndex((it,j)=>j!==me&&!it.done&&!it.skipped);return i<0?null:{i,it:s.items[i]}}
  /* what the next step is called on a button: "Play Lamplight →", "Next read: History →" */
  function goLabel(n){if(!n)return 'Finish →';return n.it.type==='article'?'Next read: '+n.it.cat+' →':'Play '+NAMES[n.it.game]+' →'}
  function stepIcon(it){return it.type==='article'?'/assets/icons/categories/'+it.cat_slug+'-256.webp':'/assets/icons/games/'+it.game+'-256.webp'}
  function stepLede(it){
    if(it.type==='article')return it.title;
    if(it.game==='skyline')return (it.practice?'A new city to build.':'Today’s city is ready to build.')+' No luck, just logic.';
    return (it.practice?'A new street to light.':'Today’s street is waiting to be lit.')+' No luck, just logic.'}
  function goHref(n){return n?stepHref(n.it):'/time/'}
  /* leaving for the next step: this one counts as finished, the next one as opened */
  function leave(me,n,secs){const s=session();if(!s)return;
    if(me>=0&&!s.items[me].done){s.items[me].done=true;s.items[me].secs=secs}if(n&&s.items[n.i])s.items[n.i].opened=true;put(S,s)}

  /* an article was finished (all three questions answered) */
  function articleDone(est){
    if(!art)return;const secs=onScreen(),l=log();
    if(secs>=20){l.articles[art]={secs,est:est||0,at:Date.now()};put(L,l)}  /* skip accidental instant finishes */
    finishStep(secs)}
  /* a puzzle was solved (daily or practice); secs is the game's own play time */
  function puzzleDone(g,secs){
    const l=log();if(secs>0){l.puzzles.push({game:g,secs:Math.round(secs),at:Date.now()});l.puzzles=l.puzzles.slice(-40);put(L,l)}
    const s=session(),me=myStep(s);if(me<0)return false;finishStep(Math.round(secs));showGameNext(me);return true}

  /* in a session, the article's closing "Now for the puzzle" box points to the next step instead.
     Following it counts as finishing this article (a re-read's questions are already answered). */
  function mountArticleNext(){
    const s=session(),me=myStep(s);if(me<0)return;
    const box=document.querySelector('section.next');if(!box)return;
    const n=nextFrom(s,me),h=box.querySelector('h2'),p=box.querySelector('.lede'),a=box.querySelector('a.btn');
    /* the box becomes whatever's next: its icon, its name, its button */
    if(h)h.textContent=n?(n.it.type==='article'?n.it.cat:NAMES[n.it.game]):'That’s your list';
    if(p){p.textContent=n?stepLede(n.it):'Nothing left – see how your '+s.mins+' minutes went.';if(n&&n.it.type==='article')p.style.fontWeight='700'}
    if(n){const img=document.createElement('img');img.src=stepIcon(n.it);img.alt='';img.width=img.height=120;
      img.style.cssText='display:block;width:120px;height:120px;margin:-6px auto 6px';box.prepend(img)}
    if(a){a.href=goHref(n);a.textContent=n&&n.it.type==='article'?'Read →':goLabel(n);a.addEventListener('click',()=>leave(me,nextFrom(session(),me),onScreen()))}}
  /* on a puzzle's finish card, #winNext does the same */
  function showGameNext(me){
    const el=document.getElementById('winNext');if(!el)return;
    const s=session();if(!s){el.hidden=true;return}
    const n=nextFrom(s,me);el.href=goHref(n);el.textContent=goLabel(n);el.hidden=false;
    el.onclick=()=>leave(me,nextFrom(session(),me),0);
    const r=document.getElementById('winRead');if(r)r.hidden=true}  /* one link on the finish card, not two */

  /* games open straight into a practice puzzle with ?mode=practice */
  const practice=new URLSearchParams(location.search).get('mode')==='practice';

  window.SESSION={session,log,minsLeft,stepHref,stepIcon,stepKicker,stepTitle,articleDone,puzzleDone,practice,showGameNext,get,put,KEY:S,LOG:L};
  if(art){if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mountArticleNext);else mountArticleNext()}
})();

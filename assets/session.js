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
  function nextText(){const s=session();if(!s)return '';return 'Back to your '+s.mins+' minutes →'}

  /* an article was finished (all three questions answered) */
  function articleDone(est){
    if(!art)return;const secs=onScreen(),l=log();
    if(secs>=20){l.articles[art]={secs,est:est||0,at:Date.now()};put(L,l)}  /* skip accidental instant finishes */
    finishStep(secs)}
  /* a puzzle was solved (daily or practice); secs is the game's own play time */
  function puzzleDone(g,secs){
    const l=log();if(secs>0){l.puzzles.push({game:g,secs:Math.round(secs),at:Date.now()});l.puzzles=l.puzzles.slice(-40);put(L,l)}
    const s=session();if(myStep(s)<0)return false;finishStep(Math.round(secs));showGameNext();return true}

  /* the article's "Next" line sits at the end of the questions; it also counts as finishing (for a re-read, whose questions are already answered) */
  function mountArticleNext(){
    const s=session();if(myStep(s)<0)return;
    const anchor=document.getElementById('score');if(!anchor||document.getElementById('afNext'))return;
    const p=document.createElement('p');p.id='afNext';p.className='afnext';
    p.style.cssText='margin:22px 0 0;font-weight:700;font-size:17px';
    const a=document.createElement('a');a.href='/time/';a.textContent=nextText();
    a.style.cssText='color:light-dark(#d93d1b,#ff7a5c);text-decoration:none';
    a.addEventListener('click',()=>{finishStep(onScreen())});
    p.appendChild(a);anchor.after(p)}
  function showGameNext(){
    const el=document.getElementById('winNext');if(!el)return;
    const s=session();if(!s){el.hidden=true;return}
    el.href='/time/';el.textContent=nextText();el.hidden=false;
    const r=document.getElementById('winRead');if(r)r.hidden=true}  /* one link on the finish card, not two */

  /* games open straight into a practice puzzle with ?mode=practice */
  const practice=new URLSearchParams(location.search).get('mode')==='practice';

  window.SESSION={session,log,minsLeft,articleDone,puzzleDone,practice,showGameNext,get,put,KEY:S,LOG:L};
  if(art){if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mountArticleNext);else mountArticleNext()}
})();

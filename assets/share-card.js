/* Strivium share card: a square picture (1080\u00d71080) of the day, drawn on a canvas so the result can't be edited
   like text can. Coral contour field, white card: wordmark, the day's number, a tick for the article with one question
   from it, a tick for the puzzle with the move count. Never the board (spoiler). Only the steps done today appear.
   Used by "Share today's Strivium" on the homepage, every puzzle's "Share result" (its own layout,
   drawPuzzleCard), and the weekly quiz's "Share your score" (drawQuizCard).
   The card is drawn ahead of time (prepare) so the share sheet opens straight from the tap \u2013
   iPhones refuse to open it if the tap is followed by a slow wait. */
{
const CARD_WM='M442 18Q243 18 158.0 -67.0Q73 -152 64 -349Q63 -388 63.0 -430.0Q63 -472 65.0 -513.5Q67 -555 71 -595H314Q310 -518 309.5 -442.5Q309 -367 314 -302Q319 -248 349.5 -220.5Q380 -193 442 -193Q503 -193 531.0 -220.5Q559 -248 564 -302Q568 -342 569.5 -378.0Q571 -414 569.5 -451.0Q568 -488 564 -529Q561 -579 539.5 -617.0Q518 -655 468 -668L319 -706Q222 -731 166.0 -778.5Q110 -826 85.5 -898.0Q61 -970 58 -1068Q57 -1117 57.0 -1162.5Q57 -1208 58 -1253Q63 -1384 101.5 -1464.5Q140 -1545 222.5 -1581.5Q305 -1618 442 -1618Q635 -1618 721.5 -1533.5Q808 -1449 816 -1253Q818 -1207 817.0 -1140.0Q816 -1073 813 -1011H565Q568 -1083 569.0 -1155.5Q570 -1228 567 -1300Q565 -1353 532.5 -1380.0Q500 -1407 442 -1407Q380 -1407 351.0 -1380.0Q322 -1353 316 -1300Q311 -1242 311.0 -1184.0Q311 -1126 316 -1068Q321 -1016 342.5 -980.0Q364 -944 418 -931L549 -900Q652 -875 711.0 -825.5Q770 -776 795.5 -702.0Q821 -628 824 -529Q825 -496 825.0 -466.5Q825 -437 824.5 -408.5Q824 -380 822 -349Q814 -152 728.5 -67.0Q643 18 442 18ZM1445 -62Q1239 -62 1150.5 -138.0Q1062 -214 1062 -389V-1084H956V-1280H1064V-1620H1324V-1280H1520V-1084H1320V-361Q1320 -302 1344.0 -278.0Q1368 -254 1446 -254Q1470 -254 1491.5 -255.0Q1513 -256 1540 -257V-72Q1519 -66 1495.5 -64.0Q1472 -62 1445 -62ZM1695 -160V-1360H1953V-1219H1999Q2010 -1302 2051.5 -1334.5Q2093 -1367 2158 -1367Q2182 -1367 2204.5 -1365.0Q2227 -1363 2239 -1362V-1164H2162Q2054 -1164 2009.5 -1130.0Q1965 -1096 1953 -1034V-160ZM2386 -240V-1440H2644V-240ZM2969 -320 2796 -1520H3058L3127 -917L3149 -511H3213L3235 -917L3307 -1520H3569L3393 -320ZM3723 -400V-1600H3981V-400ZM4443 -462Q4327 -462 4258.5 -534.5Q4190 -607 4190 -775V-1680H4448V-753Q4448 -700 4471.5 -675.5Q4495 -651 4543 -651Q4586 -651 4631.0 -676.5Q4676 -702 4694 -746V-1680H4953V-480H4694V-604H4658Q4617 -528 4566.0 -495.0Q4515 -462 4443 -462ZM5170 -560V-1760H5428V-1636H5474Q5512 -1705 5556.5 -1741.5Q5601 -1778 5689 -1778Q5774 -1778 5830.5 -1741.0Q5887 -1704 5913 -1619H5955Q5994 -1688 6046.5 -1733.0Q6099 -1778 6187 -1778Q6304 -1778 6368.0 -1706.0Q6432 -1634 6432 -1466V-560H6174V-1487Q6174 -1540 6150.0 -1564.5Q6126 -1589 6078 -1589Q6036 -1589 5995.0 -1560.5Q5954 -1532 5934 -1489V-560H5676V-1487Q5676 -1540 5652.5 -1564.5Q5629 -1589 5580 -1589Q5536 -1589 5491.0 -1564.0Q5446 -1539 5428 -1494V-560Z',
  CARD_DOTS='M2376 -1631V-1840H2653V-1631ZM3713 -1791V-2000H3990V-1791Z';
function cardContours(ctx,seed){
  /* the homepage's contour drawing, with a fixed seed per day so a day's card always looks the same */
  let a=seed*9973;const R=()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
  const P=new Uint8Array(512);{const p=[...Array(256).keys()];for(let i=255;i>0;i--){const j=Math.floor(R()*(i+1));[p[i],p[j]]=[p[j],p[i]]}for(let i=0;i<512;i++)P[i]=p[i&255]}
  const fade=t=>t*t*t*(t*(t*6-15)+10),lerp=(a,b,t)=>a+t*(b-a);
  const grad=(h,x,y,z)=>{h&=15;const u=h<8?x:y,v=h<4?y:(h===12||h===14?x:z);return((h&1)?-u:u)+((h&2)?-v:v)};
  const noise=(x,y,z)=>{const X=Math.floor(x)&255,Y=Math.floor(y)&255,Z=Math.floor(z)&255;x-=Math.floor(x);y-=Math.floor(y);z-=Math.floor(z);
    const u=fade(x),v=fade(y),w=fade(z),A=P[X]+Y,AA=P[A]+Z,AB=P[A+1]+Z,B=P[X+1]+Y,BA=P[B]+Z,BB=P[B+1]+Z;
    return lerp(lerp(lerp(grad(P[AA],x,y,z),grad(P[BA],x-1,y,z),u),lerp(grad(P[AB],x,y-1,z),grad(P[BB],x-1,y-1,z),u),v),
      lerp(lerp(grad(P[AA+1],x,y,z-1),grad(P[BA+1],x-1,y,z-1),u),lerp(grad(P[AB+1],x,y-1,z-1),grad(P[BB+1],x-1,y-1,z-1),u),v),w)};
  const W=1080,H=1080,CELL=6,LEVELS=[-.42,-.28,-.14,0,.14,.28,.42],HI=3,t=1.11;
  const cols=Math.ceil(W/CELL)+1,rows=Math.ceil(H/CELL)+1,f=new Float32Array(cols*rows);
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const x=i*CELL,y=j*CELL;f[j*cols+i]=noise(x*.0021,y*.0026,t)+.3*noise(x*.006,y*.007,t*1.5+7)}
  LEVELS.forEach((lv,L)=>{ctx.beginPath();
    for(let j=0;j<rows-1;j++)for(let i=0;i<cols-1;i++){const a=f[j*cols+i],b=f[j*cols+i+1],c=f[(j+1)*cols+i+1],d=f[(j+1)*cols+i];
      const k=(a>lv?8:0)|(b>lv?4:0)|(c>lv?2:0)|(d>lv?1:0);if(k===0||k===15)continue;
      const x=i*CELL,y=j*CELL,e=(p,q)=>(lv-p)/(q-p),T=[x+CELL*e(a,b),y],Rt=[x+CELL,y+CELL*e(b,c)],B=[x+CELL*e(d,c),y+CELL],Lf=[x,y+CELL*e(a,d)];
      const seg=(p,q)=>{ctx.moveTo(p[0],p[1]);ctx.lineTo(q[0],q[1])};
      switch(k){case 1:case 14:seg(Lf,B);break;case 2:case 13:seg(B,Rt);break;case 3:case 12:seg(Lf,Rt);break;case 4:case 11:seg(T,Rt);break;
        case 5:seg(Lf,T);seg(B,Rt);break;case 6:case 9:seg(T,B);break;case 7:case 8:seg(Lf,T);break;case 10:seg(T,Rt);seg(Lf,B);break}}
    ctx.strokeStyle=L===HI?'rgba(34,26,32,.35)':'rgba(255,255,255,.3)';ctx.lineWidth=L===HI?1.8:1.4;ctx.stroke()})}
function cardWrap(ctx,text,w,max){
  const words=text.split(/\s+/),lines=[];let cur='';
  for(const wd of words){const t=cur?cur+' '+wd:wd;if(ctx.measureText(t).width>w&&cur){lines.push(cur);cur=wd}else cur=t}
  if(cur)lines.push(cur);
  if(lines.length>max){lines.length=max;let l=lines[max-1];while(l&&ctx.measureText(l+'\u2026\u201d').width>w)l=l.replace(/\s*\S+$/,'');lines[max-1]=l+'\u2026\u201d'}
  return lines}
async function drawCard(s){
  if(s.kind==='quiz')return drawQuizCard(s);
  if(s.kind==='puzzle')return drawPuzzleCard(s);
  try{await Promise.all(['800 120px "Big Shoulders Display"','700 34px Figtree','500 32px Figtree','italic 500 38px Figtree'].map(f=>document.fonts.load(f)))}catch(e){}
  const cv=document.createElement('canvas');cv.width=cv.height=1080;const ctx=cv.getContext('2d');
  const CORAL='#ff5a36',INK='#221a20',SOFT='#5d4b55',RULE='#f1e6d6';
  ctx.fillStyle=CORAL;ctx.fillRect(0,0,1080,1080);cardContours(ctx,s.no);
  /* the white card */
  const X=72,Y=72,CW=936,CH=858,pad=76,L=X+pad,Rr=X+CW-pad,TW=Rr-L;
  ctx.save();ctx.shadowColor='rgba(120,30,10,.22)';ctx.shadowBlur=50;ctx.shadowOffsetY=18;ctx.fillStyle='#fff';
  ctx.beginPath();ctx.roundRect?ctx.roundRect(X,Y,CW,CH,40):ctx.rect(X,Y,CW,CH);ctx.fill();ctx.restore();
  /* wordmark + day number */
  const wmH=92,sc=wmH/2340,top=Y+70;
  ctx.save();ctx.translate(L+60*sc,top+2280*sc);ctx.scale(sc,sc);ctx.fillStyle=INK;ctx.fill(new Path2D(CARD_WM));ctx.fillStyle=CORAL;ctx.fill(new Path2D(CARD_DOTS));ctx.restore();
  ctx.fillStyle=CORAL;ctx.font='800 44px "Big Shoulders Display",Impact,sans-serif';ctx.textAlign='right';ctx.textBaseline='alphabetic';
  ctx.fillText('No. '+s.no,Rr,top+wmH-8);ctx.textAlign='left';
  const rule=y=>{ctx.fillStyle=RULE;ctx.fillRect(L,y,TW,2)};
  const tick=(y,label)=>{ctx.fillStyle=CORAL;ctx.beginPath();ctx.arc(L+22,y,22,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle='#fff';ctx.lineWidth=5;ctx.lineCap=ctx.lineJoin='round';ctx.beginPath();ctx.moveTo(L+11.9,y+.8);ctx.lineTo(L+18.5,y+7.3);ctx.lineTo(L+32.1,y-6.6);ctx.stroke();
    ctx.fillStyle=INK;ctx.font='700 34px Figtree,sans-serif';ctx.textBaseline='middle';ctx.fillText(label,L+68,y+1);ctx.textBaseline='alphabetic'};
  let y=top+wmH+48;rule(y);
  /* lay the blocks out first, then centre them in the space left on the card */
  const blocks=[];
  if(s.read){ctx.font='italic 500 38px Figtree,sans-serif';const q=cardWrap(ctx,'\u201c'+s.q.replace(/^[\u201c"]|[\u201d"]$/g,'')+'\u201d',TW,3);blocks.push({h:44+24+q.length*50,draw:y0=>{tick(y0+22,'Today\u2019s article has been read');
    ctx.fillStyle=INK;ctx.font='italic 500 38px Figtree,sans-serif';q.forEach((l,i)=>ctx.fillText(l,L,y0+44+24+38+i*50))}})}
  if(s.solved)blocks.push({h:44+14+110,draw:y0=>{tick(y0+22,'Today\u2019s puzzle has been solved');
    const by=y0+44+14+100;
    if(s.moves!=null){ctx.fillStyle=CORAL;ctx.font='800 120px "Big Shoulders Display",Impact,sans-serif';const n=String(s.moves);ctx.fillText(n,L-4,by);
      const nw=ctx.measureText(n).width;ctx.fillStyle=SOFT;ctx.font='500 32px Figtree,sans-serif';
      ctx.fillText((s.moves===1?'move':'moves')+' \u00b7 '+s.game+(s.lv?' \u00b7 '+s.lv:''),L+nw+14,by)}
    else{ctx.fillStyle=SOFT;ctx.font='500 32px Figtree,sans-serif';ctx.fillText(s.game,L+68,y0+44+50)}}});
  const gap=96,inner=blocks.reduce((t,b)=>t+b.h,0)+gap*(blocks.length-1),room=Y+CH-pad-(y+2);
  let by=y+2+Math.max(40,(room-inner)/2);
  blocks.forEach((b,i)=>{if(i){rule(by-gap/2-1)}b.draw(by);by+=b.h+gap});
  ctx.fillStyle='#fff';ctx.font='700 38px Figtree,sans-serif';ctx.textAlign='center';ctx.fillText('strivium.app',540,1018);ctx.textAlign='left';
  return new Promise(r=>cv.toBlob(r,'image/png'))}
/* the weekly quiz's card: same coral field and white card; the score, then one row per round with a dot per question
   (coral = right, pale = wrong). No questions or answers on it, so it can't spoil the quiz. s = {kind:'quiz', no, n, of, rounds:[{t, r:[bool]}]} */
async function drawQuizCard(s){
  try{await Promise.all(['800 220px "Big Shoulders Display"','700 34px Figtree','500 32px Figtree'].map(f=>document.fonts.load(f)))}catch(e){}
  const cv=document.createElement('canvas');cv.width=cv.height=1080;const ctx=cv.getContext('2d');
  const CORAL='#ff5a36',INK='#221a20',SOFT='#5d4b55',RULE='#f1e6d6',PALE='#f3e7df';
  ctx.fillStyle=CORAL;ctx.fillRect(0,0,1080,1080);cardContours(ctx,900+s.no);
  const X=72,Y=72,CW=936,CH=858,pad=76,L=X+pad,Rr=X+CW-pad,TW=Rr-L;
  ctx.save();ctx.shadowColor='rgba(120,30,10,.22)';ctx.shadowBlur=50;ctx.shadowOffsetY=18;ctx.fillStyle='#fff';
  ctx.beginPath();ctx.roundRect?ctx.roundRect(X,Y,CW,CH,40):ctx.rect(X,Y,CW,CH);ctx.fill();ctx.restore();
  const wmH=92,sc=wmH/2340,top=Y+70;
  ctx.save();ctx.translate(L+60*sc,top+2280*sc);ctx.scale(sc,sc);ctx.fillStyle=INK;ctx.fill(new Path2D(CARD_WM));ctx.fillStyle=CORAL;ctx.fill(new Path2D(CARD_DOTS));ctx.restore();
  ctx.fillStyle=CORAL;ctx.font='800 44px "Big Shoulders Display",Impact,sans-serif';ctx.textAlign='right';
  ctx.fillText('Quiz No. '+s.no,Rr,top+wmH-8);ctx.textAlign='left';
  let y=top+wmH+48;ctx.fillStyle=RULE;ctx.fillRect(L,y,TW,2);
  /* the score, big, with a line beside it */
  const R=s.rounds||[],rowH=58,rowsH=R.length*rowH,scoreH=190,gap=44,room=Y+CH-pad-(y+2),y0=y+2+Math.max(30,(room-scoreH-gap-rowsH)/2);
  ctx.font='800 220px "Big Shoulders Display",Impact,sans-serif';const big=String(s.n),bw=ctx.measureText(big).width;
  ctx.fillStyle=CORAL;ctx.fillText(big,L-6,y0+176);
  ctx.fillStyle=INK;ctx.font='800 92px "Big Shoulders Display",Impact,sans-serif';ctx.fillText('/ '+s.of,L+bw+10,y0+176);
  const ow=ctx.measureText('/ '+s.of).width;
  ctx.fillStyle=SOFT;ctx.font='500 32px Figtree,sans-serif';
  const line=s.n===s.of?'A perfect week.':s.n>=s.of*.8?'Sharp work.':s.n>=s.of*.5?'A solid week.':'Not bad for a guess.';
  ctx.fillText('The weekly quiz',L+bw+ow+40,y0+120);ctx.fillStyle=INK;ctx.font='700 34px Figtree,sans-serif';ctx.fillText(line,L+bw+ow+40,y0+168);
  /* one row per round: name, then a dot per question */
  let ry=y0+scoreH+gap;const dotsX=Rr-Math.max(...R.map(r=>r.r.length),1)*56+18;
  R.forEach(r=>{ctx.fillStyle=INK;ctx.font='700 32px Figtree,sans-serif';ctx.textBaseline='middle';
    let t=r.t;while(ctx.measureText(t).width>dotsX-L-24&&t.length>3)t=t.slice(0,-2)+'…';ctx.fillText(t,L,ry+rowH/2);
    r.r.forEach((ok,i)=>{const cx=dotsX+i*56+19,cy=ry+rowH/2;ctx.beginPath();ctx.arc(cx,cy,19,0,Math.PI*2);ctx.fillStyle=ok?CORAL:PALE;ctx.fill();
      if(ok){ctx.strokeStyle='#fff';ctx.lineWidth=4.5;ctx.lineCap=ctx.lineJoin='round';ctx.beginPath();ctx.moveTo(cx-9,cy+.5);ctx.lineTo(cx-3,cy+6.5);ctx.lineTo(cx+9.5,cy-6);ctx.stroke()}});
    ctx.textBaseline='alphabetic';ry+=rowH});
  ctx.fillStyle='#fff';ctx.font='700 38px Figtree,sans-serif';ctx.textAlign='center';ctx.fillText('strivium.app/quiz',540,1018);ctx.textAlign='left';
  return new Promise(r=>cv.toBlob(r,'image/png'))}
/* one puzzle's result, the day's or any other: the game's icon and name, the score out of its level's cap, then time,
   difficulty and moves (Jacob, 22 Dec 2026). Never the board or Woodcut's word (spoilers).
   s = {kind:'puzzle', game id, no (the day's puzzle only), score, cap, ms, lv, moves} */
const GAMES={skyline:'Skyline',lamplight:'Lamplight',woodcut:'Woodcut'};
async function drawPuzzleCard(s){
  const icon=new Image();icon.src='/assets/icons/games/'+s.game+'-512.webp';
  const [hasIcon]=await Promise.all([icon.decode().then(()=>true,()=>false),
    ...['800 210px "Big Shoulders Display"','700 34px Figtree','500 32px Figtree'].map(f=>document.fonts.load(f).catch(()=>{}))]);
  const cv=document.createElement('canvas');cv.width=cv.height=1080;const ctx=cv.getContext('2d');
  const CORAL='#ff5a36',INK='#221a20',SOFT='#5d4b55';
  ctx.fillStyle=CORAL;ctx.fillRect(0,0,1080,1080);cardContours(ctx,s.no||700+Object.keys(GAMES).indexOf(s.game)*40+s.moves);
  const X=72,Y=72,CW=936,CH=858;
  ctx.save();ctx.shadowColor='rgba(120,30,10,.22)';ctx.shadowBlur=50;ctx.shadowOffsetY=18;ctx.fillStyle='#fff';
  ctx.beginPath();ctx.roundRect?ctx.roundRect(X,Y,CW,CH,40):ctx.rect(X,Y,CW,CH);ctx.fill();ctx.restore();
  const wmH=92,sc=wmH/2340,top=Y+46,wmX=540-(58+6432)/2*sc;  /* the wordmark's outline runs from 58 to 6432 */
  ctx.save();ctx.translate(wmX,top+2280*sc);ctx.scale(sc,sc);ctx.fillStyle=INK;ctx.fill(new Path2D(CARD_WM));ctx.fillStyle=CORAL;ctx.fill(new Path2D(CARD_DOTS));ctx.restore();
  if(hasIcon)ctx.drawImage(icon,540-106,216,212,212);
  ctx.textAlign='center';
  ctx.fillStyle=SOFT;ctx.font='700 34px Figtree,sans-serif';ctx.fillText(GAMES[s.game]+(s.no?' No. '+s.no:''),540,470);
  ctx.fillStyle=CORAL;ctx.font='800 210px "Big Shoulders Display",Impact,sans-serif';ctx.fillText(s.score,540,668);
  ctx.fillStyle=INK;ctx.font='700 34px Figtree,sans-serif';ctx.fillText('out of '+s.cap,540,722);
  /* time, difficulty and moves in three equal columns under a rule */
  ctx.fillStyle='#f1e6d6';ctx.fillRect(X+76,762,CW-152,2);
  const sec=Math.round(s.ms/1000),hr=Math.floor(sec/3600),mm=Math.floor(sec/60)%60,two=n=>String(n).padStart(2,'0');
  [[(hr?hr+':'+two(mm):mm)+':'+two(sec%60),'Time'],[['Normal','Hard','Hardest'][s.lv|0],'Difficulty'],[s.moves,'Moves']].forEach(([v,k],i)=>{
    const cx=540+(i-1)*(CW-152)/3;
    ctx.fillStyle=INK;ctx.font='700 44px Figtree,sans-serif';ctx.fillText(v,cx,828);
    ctx.fillStyle=SOFT;ctx.font='500 28px Figtree,sans-serif';ctx.fillText(k,cx,870)});
  ctx.font='700 38px Figtree,sans-serif';
  ctx.fillStyle='#fff';ctx.fillText('strivium.app',540,1018);
  return new Promise(r=>cv.toBlob(r,'image/png'))}
let cardSig='',cardBlob=null,cardJob=null;
/* s = {no, read, q, solved, game, moves, lv}. Draws ahead of time and caches by content, so a tap can share at once. */
function prepare(s){
  if(!s||(!s.kind&&!s.read&&!s.solved))return null;
  const sig=JSON.stringify(s);if(sig===cardSig&&cardJob)return cardJob;
  cardSig=sig;cardBlob=null;cardJob=drawCard(s).then(b=>{if(cardSig===sig)cardBlob=b;return b}).catch(()=>null);return cardJob}
/* opts: {state, caption, text (fallback words), btn, label} */
const fileName=s=>'strivium-'+(s.kind==='quiz'?'quiz-'+s.no:s.kind==='puzzle'?s.game:s.no)+'.png';
async function share(o){
  const btn=o.btn,flash=t=>{if(!btn)return;btn.textContent=t;setTimeout(()=>{btn.textContent=o.label},2400)};
  const drawn=prepare(o.state);
  /* phones: the share sheet, with the picture and the link. The picture is normally drawn already; on a slow phone a quick
     tap can beat it, so give it a moment rather than fall back to words */
  if(navigator.share&&window.matchMedia('(pointer: coarse)').matches){
    if(!cardBlob&&drawn)await Promise.race([drawn,new Promise(r=>setTimeout(r,2500))]);
    const file=cardBlob&&new File([cardBlob],fileName(o.state),{type:'image/png'});
    try{if(file&&navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],text:o.caption});return}
      await navigator.share({text:o.text});return}
    catch(e){if(e&&e.name==='AbortError')return}}
  /* computers: copy the picture to paste into a chat; if that isn't allowed, download it */
  const job=cardJob||prepare(o.state);
  try{if(!window.ClipboardItem||!job)throw 0;await navigator.clipboard.write([new ClipboardItem({'image/png':job.then(b=>{if(!b)throw 0;return b})})]);flash('Picture copied \u2013 paste it anywhere');return}catch(e){}
  try{const b=await job;if(!b)throw 0;const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=fileName(o.state);document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);flash('Picture saved');return}catch(e){}
  try{await navigator.clipboard.writeText(o.text);flash('Copied \u2013 paste it anywhere')}catch(e){flash('Couldn\u2019t share')}}
/* what today's card shows, from what this browser has stored. art = today's entry in articles/index.json (or null) */
function today(o){
  const load=k=>{try{return JSON.parse(localStorage.getItem(k)||'null')}catch(e){return null}};
  const art=o.art,rc=art&&load('recall:'+art.slug);
  const s={no:o.no,read:!!rc&&Object.keys(rc).length>=(art.questions??3),solved:(load(o.game+'-solved')||[]).includes(o.key)};
  if(s.read)s.q=art.share_q||art.title;
  if(s.solved){const rec=load(o.game+'-time-'+o.key)||{};s.game=({lamplight:'Lamplight',woodcut:'Woodcut'})[o.game]||'Skyline';s.moves=rec.moves;s.lv=rec.lv!=null?['Normal','Hard','Hardest'][rec.lv]:null}
  return s}
/* the state for one finished puzzle's card: r = {game, no, score, cap, ms, lv, moves} */
const puzzle=r=>Object.assign({kind:'puzzle'},r);
window.StriviumCard={prepare,share,today,puzzle};
}

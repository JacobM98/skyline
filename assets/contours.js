/* contours: faint topographic lines of a slowly shifting landscape, across the whole screen, behind the homepage and AntiFeed.
   Needs <div class="dots" aria-hidden="true"><canvas id="dots"></canvas></div>. Runs only while on screen (and, on the homepage, while the hub is showing); one still frame for "reduce motion".
   The drawing happens in a Web Worker on an OffscreenCanvas where the browser has them, so redrawing the whole screen 15 times a second
   never blocks scrolling, taps or hovers on the page itself (on a large desktop screen it used to keep the main thread over half busy).
   Older browsers fall back to drawing on the page, as before. */
{
/* the whole engine: noise, marching squares and a 15fps timer. It runs as is either inside the worker or on the page. */
function engine(cv,first){
const ctx=cv.getContext('2d');
/* classic Perlin noise in 3D, with a fixed seed and time taken from the clock, so every page shows the same landscape at the same moment
   and switching between Daily and AntiFeed doesn't redraw it (the noise repeats every 256 in z, so the wrap is seamless) */
const P=new Uint8Array(512);{let a=20261130;const rnd=()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
  const p=[...Array(256).keys()];for(let i=255;i>0;i--){const j=Math.floor(rnd()*(i+1));[p[i],p[j]]=[p[j],p[i]]}for(let i=0;i<512;i++)P[i]=p[i&255]}
const fade=t=>t*t*t*(t*(t*6-15)+10),lerp=(a,b,t)=>a+t*(b-a);
const grad=(h,x,y,z)=>{h&=15;const u=h<8?x:y,v=h<4?y:(h===12||h===14?x:z);return((h&1)?-u:u)+((h&2)?-v:v)};
function noise(x,y,z){const X=Math.floor(x)&255,Y=Math.floor(y)&255,Z=Math.floor(z)&255;x-=Math.floor(x);y-=Math.floor(y);z-=Math.floor(z);
  const u=fade(x),v=fade(y),w=fade(z),A=P[X]+Y,AA=P[A]+Z,AB=P[A+1]+Z,B=P[X+1]+Y,BA=P[B]+Z,BB=P[B+1]+Z;
  return lerp(lerp(lerp(grad(P[AA],x,y,z),grad(P[BA],x-1,y,z),u),lerp(grad(P[AB],x,y-1,z),grad(P[BB],x-1,y-1,z),u),v),
              lerp(lerp(grad(P[AA+1],x,y,z-1),grad(P[BA+1],x-1,y,z-1),u),lerp(grad(P[AB+1],x,y-1,z-1),grad(P[BB+1],x-1,y-1,z-1),u),v),w)}
const clock=()=>(Date.now()/30000)%256;   /* the same drift speed as before: .0022 every 66ms */
let W=0,H=0,dark=false,run=false,timer=0;
const CELL=10,LEVELS=[-.42,-.28,-.14,0,.14,.28,.42],HI=3;   /* widely spaced levels; the middle one in coral */
function draw(){
  if(!W||!H)return;const t=clock();
  const cols=Math.ceil(W/CELL)+1,rows=Math.ceil(H/CELL)+1,f=new Float32Array(cols*rows);
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const x=i*CELL,y=j*CELL;f[j*cols+i]=noise(x*.0021,y*.0026,t)+.3*noise(x*.006,y*.007,t*1.5+7)}
  ctx.clearRect(0,0,W,H);const ink=dark?'243,238,232':'34,26,32';
  LEVELS.forEach((lv,L)=>{ctx.beginPath();
    for(let j=0;j<rows-1;j++)for(let i=0;i<cols-1;i++){const a=f[j*cols+i],b=f[j*cols+i+1],c=f[(j+1)*cols+i+1],d=f[(j+1)*cols+i];
      const k=(a>lv?8:0)|(b>lv?4:0)|(c>lv?2:0)|(d>lv?1:0);if(k===0||k===15)continue;
      const x=i*CELL,y=j*CELL,e=(p,q)=>(lv-p)/(q-p),T=[x+CELL*e(a,b),y],R=[x+CELL,y+CELL*e(b,c)],B=[x+CELL*e(d,c),y+CELL],Lf=[x,y+CELL*e(a,d)];
      const seg=(p,q)=>{ctx.moveTo(p[0],p[1]);ctx.lineTo(q[0],q[1])};
      switch(k){case 1:case 14:seg(Lf,B);break;case 2:case 13:seg(B,R);break;case 3:case 12:seg(Lf,R);break;case 4:case 11:seg(T,R);break;
        case 5:seg(Lf,T);seg(B,R);break;case 6:case 9:seg(T,B);break;case 7:case 8:seg(Lf,T);break;case 10:seg(T,R);seg(Lf,B);break}}
    ctx.strokeStyle=L===HI?'rgba(255,90,54,.38)':`rgba(${ink},${dark?.1:.09})`;ctx.lineWidth=1;ctx.stroke()});if(first){first();first=null}}
function tick(){timer=0;if(!run)return;draw();timer=setTimeout(tick,66)}
return {
  size(w,h,dpr){cv.width=w*dpr;cv.height=h*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);W=w;H=h;draw()},
  set(s){if('dark' in s&&s.dark!==dark){dark=s.dark;draw()}
    if('run' in s&&s.run!==run){run=s.run;clearTimeout(timer);timer=0;if(run)tick()}}
}}

const cv=document.getElementById('dots');
if(cv&&cv.getContext){
const hub=document.getElementById('hub'),still=matchMedia('(prefers-reduced-motion: reduce)'),darkQ=matchMedia('(prefers-color-scheme: dark)');
let send;
/* a gentle start: the lines fade in once their first frame is ready, and hold still until the page has finished loading.
   While the page loads, the browser is busy with fonts and pictures, and lines that drift then come out jerky. */
const quiet=still.matches;let settled=false;
if(!quiet){cv.style.opacity=0;cv.style.transition='opacity .8s ease'}
function shown(){cv.style.opacity=''}
setTimeout(shown,1500);   /* never leave the lines hidden */
const settle=()=>setTimeout(()=>{settled=true;state()},700);
if(document.readyState==='complete')settle();else addEventListener('load',settle,{once:true});
try{
  if(!cv.transferControlToOffscreen||!window.Worker)throw 0;
  const off=cv.transferControlToOffscreen();
  const src=engine.toString()+';let E;onmessage=m=>{const d=m.data;if(d.canvas)E=engine(d.canvas,()=>postMessage(\'drawn\'));if(d.size)E.size(...d.size);if(d.state)E.set(d.state)}';
  const url=URL.createObjectURL(new Blob([src],{type:'text/javascript'})),w=new Worker(url);URL.revokeObjectURL(url);
  w.postMessage({canvas:off},[off]);
  send=m=>w.postMessage(m);w.onmessage=shown;
}catch(e){
  const E=engine(cv,()=>shown());send=m=>{if(m.size)E.size(...m.size);if(m.state)E.set(m.state)};
}
let onScreen=true;
function state(){send({state:{dark:darkQ.matches,run:settled&&!still.matches&&onScreen&&!document.hidden&&!(hub&&hub.classList.contains('away'))}})}
function size(){const w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return;send({size:[w,h,Math.min(2,devicePixelRatio||1)]})}
state();size();   /* draw straight away, so the first frame of the page (and of a switch between Daily and AntiFeed) already has the lines */
new ResizeObserver(size).observe(cv);
new IntersectionObserver(e=>{onScreen=e[0].isIntersecting;state()}).observe(cv);
if(hub)new MutationObserver(state).observe(hub,{attributes:true,attributeFilter:['class']});
document.addEventListener('visibilitychange',state);
darkQ.addEventListener('change',state);still.addEventListener('change',state);
}
}

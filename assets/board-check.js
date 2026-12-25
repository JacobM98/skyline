/* Skyline and Lamplight draw their boards with three.js (kept in assets/vendor, so no outside service is needed) and WebGL.
   If either is missing, say so on the board: otherwise the page shows an empty board and buttons that do nothing.
   Loaded after three.js and before the game's own script. */
(function(){
  function webgl(){try{const g=document.createElement('canvas').getContext('webgl');if(!g)return false;
    const x=g.getExtension('WEBGL_lose_context');if(x)x.loseContext();return true}catch(e){return false}}
  const lib=!!window.THREE;if(lib&&webgl())return;
  const stage=document.getElementById('stage'),box=document.createElement('div');
  box.setAttribute('role','alert');
  box.style.cssText='position:absolute;inset:0;z-index:3;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;padding:24px;text-align:center;font-weight:700;background:var(--panel);color:var(--ink)';
  const p=document.createElement('p');p.style.margin='0';
  p.textContent=lib?'This browser can’t show the 3D board. Try another browser, or update this one.':'The puzzle didn’t load. Check your connection and try again.';
  box.append(p);
  if(!lib){const b=document.createElement('button');b.type='button';b.textContent='Try again';
    b.style.cssText='font:inherit;color:#fff;background:#b8432f;border:0;border-radius:999px;padding:0 20px;min-height:44px;cursor:pointer';
    b.addEventListener('click',()=>location.reload());box.append(b)}
  stage.append(box);
  document.querySelectorAll('.panel button').forEach(b=>{b.disabled=true});
})();

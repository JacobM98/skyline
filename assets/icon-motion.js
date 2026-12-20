/* Strivium icon motion: small, occasional animations for the category and puzzle icons.
   Markup: <span class="ic" data-icon="lamplight"><img src="…/lamplight-512.webp" alt=""></span>
   The still <img> is always there, so the icon looks right before (or without) this script.
   Layers come from assets/icons/motion/ and their positions from geometry.js (both made by
   assets/tools/process_icons.py). Everything stops for people who ask for reduced motion,
   and pauses while the icon is off screen or the tab is hidden. */
(function () {
  const GEO = window.STRIVIUM_ICON_GEO || {};
  const BASE = '/assets/icons/motion/';
  const GAMES = { skyline: 1, lamplight: 1, woodcut: 1 };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const R = (a, b) => a + Math.random() * (b - a);
  const css = document.createElement('style');
  css.textContent = `
.ic{position:relative;display:block}
.ic>img,.ic>.lay{position:absolute;inset:0;width:100%;height:100%;display:block}
.ic>img.still{position:relative}
.ic .win{position:absolute;overflow:hidden;opacity:0;transition:opacity .5s}
.ic .win img{position:absolute;max-width:none}
.ic .ring{position:absolute;inset:0;width:100%;height:100%;overflow:visible;pointer-events:none}
.ic .sweep{position:absolute;inset:0;pointer-events:none;-webkit-mask-size:100% 100%;mask-size:100% 100%;
  background:linear-gradient(100deg,transparent 28%,rgba(255,244,228,.06) 38%,rgba(255,244,228,.2) 47%,rgba(255,244,228,.24) 50%,rgba(255,244,228,.2) 53%,rgba(255,244,228,.06) 62%,transparent 72%) no-repeat;background-size:260% 100%;
  background-position:115% 0;animation:icSweep 11s cubic-bezier(.42,0,.58,1) infinite;mix-blend-mode:screen}
@keyframes icSweep{0%,52%{background-position:115% 0}96%,100%{background-position:-15% 0}}
.ic .sweep.slow{animation-duration:14s}
.ic .sweep.warm{background-image:linear-gradient(120deg,transparent 30%,rgba(255,236,205,.05) 40%,rgba(255,236,205,.22) 49%,rgba(255,236,205,.26) 52%,rgba(255,236,205,.2) 55%,rgba(255,236,205,.05) 64%,transparent 74%)}
.ic .sprout{animation:icSprout 7s ease-in-out infinite}
@keyframes icSprout{0%,100%{transform:rotate(-2.5deg)}50%{transform:rotate(3deg)}}
.ic .page{animation:icPage 6.5s ease-in-out infinite}
@keyframes icPage{0%,18%,100%{transform:none}52%{transform:rotate(-2.2deg) translateY(-.9%)}}
.ic .ribbon{animation:icRibbon 6.5s ease-in-out infinite}
@keyframes icRibbon{0%,24%,100%{transform:none}58%{transform:rotate(1.6deg) translateY(-.5%)}}
.ic .glow{animation:icGlow 4.5s ease-in-out infinite}
@keyframes icGlow{0%,100%{opacity:.25}50%{opacity:1}}
.ic .flake{position:absolute;border-radius:50%;background:#fff;box-shadow:0 0 2px rgba(70,70,90,.35);opacity:0;pointer-events:none;transition:transform linear,opacity 1.2s ease}
.ic.paused *,.ic.paused>img.still{animation-play-state:paused!important}
`;
  document.head.appendChild(css);

  const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => {
    e.target.classList.toggle('paused', !e.isIntersecting); e.target._vis = e.isIntersecting;
  })) : null;
  const live = el => el._vis !== false && !document.hidden && el.isConnected;

  function img(src, cls) { const i = new Image(); i.src = src; i.alt = ''; i.className = cls || 'lay'; i.decoding = 'async'; i.draggable = false; return i; }
  function still(el) { let s = el.querySelector('img.still') || el.querySelector('img'); s.classList.add('still'); return s; }
  function stillSrc(name) { return '/assets/icons/' + (GAMES[name] ? 'games' : 'categories') + '/' + name + '-512.webp'; }
  function clear(el) {
    (el._timers || []).forEach(clearTimeout); el._timers = []; el._token = null;
    if (el._raf) cancelAnimationFrame(el._raf), el._raf = 0;
    el.classList.remove('sway');
    el.querySelectorAll(':scope>:not(img.still)').forEach(n => n.remove());
    const s = still(el); s.style.opacity = ''; s.style.transform = ''; s.style.transformOrigin = '';
  }
  function later(el, fn, ms) { const t = setTimeout(() => { if (el.isConnected) fn(); }, ms); (el._timers = el._timers || []).push(t); }
  function masked(node, src) { node.style.webkitMaskImage = node.style.maskImage = 'url(' + src + ')'; }
  function sweep(el, s, cls) { const d = document.createElement('span'); d.className = 'sweep' + (cls ? ' ' + cls : ''); masked(d, stillSrc(el.dataset.icon)); el.appendChild(d); }

  /* People: sunlight glides across the bust. Jacob's relighting: it reads the still picture, estimates the
     bust's surface shape and hollows from it, and relights it in a canvas, so it needs no extra layers. */
  function boxBlur(field, S, radius, passes) {
    if (radius < 1) return;
    const tmp = new Float32Array(S * S);
    const inv = 1 / (radius * 2 + 1);
    for (let pass = 0; pass < passes; pass++) {
      for (let y = 0; y < S; y++) {
        const row = y * S;
        let sum = 0;
        for (let k = -radius; k <= radius; k++) sum += field[row + Math.max(0, Math.min(S - 1, k))];
        for (let x = 0; x < S; x++) {
          tmp[row + x] = sum * inv;
          sum += field[row + Math.min(S - 1, x + radius + 1)] - field[row + Math.max(0, x - radius)];
        }
      }
      for (let x = 0; x < S; x++) {
        let sum = 0;
        for (let k = -radius; k <= radius; k++) sum += tmp[Math.max(0, Math.min(S - 1, k)) * S + x];
        for (let y = 0; y < S; y++) {
          field[y * S + x] = sum * inv;
          sum += tmp[Math.min(S - 1, y + radius + 1) * S + x] - tmp[Math.max(0, y - radius) * S + x];
        }
      }
    }
  }

  function distanceMap(px, S) {
    const d = new Float32Array(S * S);
    for (let i = 0; i < S * S; i++) d[i] = px[i * 4 + 3] >= 128 ? 1e6 : 0;
    for (let y = 1; y < S - 1; y++) {
      const r = y * S;
      for (let x = 1; x < S - 1; x++) {
        const i = r + x;
        if (!d[i]) continue;
        d[i] = Math.min(d[i], d[i - 1] + 3, d[i - S] + 3, d[i - S - 1] + 4, d[i - S + 1] + 4);
      }
    }
    for (let y = S - 2; y >= 1; y--) {
      const r = y * S;
      for (let x = S - 2; x >= 1; x--) {
        const i = r + x;
        if (!d[i]) continue;
        d[i] = Math.min(d[i], d[i + 1] + 3, d[i + S] + 3, d[i + S + 1] + 4, d[i + S - 1] + 4);
      }
    }
    const maxD = 95 * (S / 512);
    for (let i = 0; i < S * S; i++) d[i] = Math.min(maxD, d[i] / 3);
    return d;
  }
  function relight(el, s) {
    const token = el._token = {};
    const im = new Image(); im.decoding = 'async';
    im.onload = () => { if (el._token === token && el.isConnected) relightDraw(el, s, im); };
    im.src = stillSrc('people');
  }
  function relightDraw(el, s, img) {
    const rect = el.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const S = Math.min(256, Math.max(160, Math.round((rect.width || 128) * dpr)));
    const scale = S / 512;

    const work = document.createElement('canvas');
    work.width = S;
    work.height = S;
    const wCtx = work.getContext('2d');
    wCtx.drawImage(img, 0, 0, S, S);
    const imgData = wCtx.getImageData(0, 0, S, S);
    const src = imgData.data;

    const active = [];
    const lumRaw = new Float32Array(S * S);
    let xMin = S, xMax = 0, yMin = S, yMax = 0;

    for (let y = 0; y < S; y++) {
      for (let x = 0; x < S; x++) {
        const idx = y * S + x;
        const p = idx * 4;
        if (src[p + 3] >= 6) {
          active.push(idx);
          if (x < xMin) xMin = x;
          if (x > xMax) xMax = x;
          if (y < yMin) yMin = y;
          if (y > yMax) yMax = y;
          lumRaw[idx] = (0.299 * src[p] + 0.587 * src[p + 1] + 0.114 * src[p + 2]) / 255;
        } else {
          lumRaw[idx] = 0.48;
        }
      }
    }

    const activeIdx = new Uint32Array(active);
    const bustW = Math.max(1, xMax - xMin);
    const bustH = Math.max(1, yMax - yMin);

    const smoothDist = distanceMap(src, S);
    boxBlur(smoothDist, S, Math.max(2, Math.round(16 * scale)), 2);

    const lumFine = new Float32Array(lumRaw);
    boxBlur(lumFine, S, Math.max(1, Math.round(2 * scale)), 1);

    const lumMed = new Float32Array(lumRaw);
    boxBlur(lumMed, S, Math.max(2, Math.round(5 * scale)), 2);

    const lumWide = new Float32Array(lumRaw);
    boxBlur(lumWide, S, Math.max(4, Math.round(18 * scale)), 2);

    // Pre-fuse normal components and cavity AO once per opaque pixel
    const nX = new Float32Array(activeIdx.length);
    const nY = new Float32Array(activeIdx.length);
    const nZ = new Float32Array(activeIdx.length);
    const aoArr = new Float32Array(activeIdx.length);
    const edgeArr = new Float32Array(activeIdx.length);
    const uXArr = new Float32Array(activeIdx.length);
    const uYArr = new Float32Array(activeIdx.length);

    const gradScale = 1 / Math.max(0.25, scale);

    for (let i = 0; i < activeIdx.length; i++) {
      const idx = activeIdx[i];
      const x = idx % S;
      const y = (idx - x) / S;
      const a = src[idx * 4 + 3] / 255;

      const edgeW = Math.min(1, a * Math.min(1, smoothDist[idx] / Math.max(1, 3.5 * scale)));
      edgeArr[i] = edgeW;

      const l = lumRaw[idx];
      const cavity = Math.max(0.25, Math.min(1.05, (l + 0.06) / (lumWide[idx] + 0.12)));
      const absTone = Math.pow(Math.max(0, Math.min(1, l / 0.68)), 0.72);
      aoArr[i] = Math.max(0.08, Math.min(1, 0.16 + 0.84 * absTone * cavity));

      uXArr[i] = (x - xMin) / bustW;
      uYArr[i] = (y - yMin) / bustH;

      let mx = 0, my = 0, rx = 0, ry = 0;
      if (x >= 2 && x < S - 2 && y >= 2 && y < S - 2) {
        const gx = (smoothDist[idx + 2] - smoothDist[idx - 2]) * 0.25 * gradScale;
        const gy = (smoothDist[idx + S * 2] - smoothDist[idx - S * 2]) * 0.25 * gradScale;
        mx = -gx * 1.15;
        my = -gy * 0.95;

        const dxF = (lumFine[idx + 1] - lumFine[idx - 1]) * 0.5 * gradScale;
        const dyF = (lumFine[idx + S] - lumFine[idx - S]) * 0.5 * gradScale;
        const dxM = (lumMed[idx + 2] - lumMed[idx - 2]) * 0.25 * gradScale;
        const dyM = (lumMed[idx + S * 2] - lumMed[idx - S * 2]) * 0.25 * gradScale;
        const rw = 0.55 + 0.45 * edgeW;
        rx = -(dxF * 8.5 + dxM * 16.0) * rw;
        ry = -(dyF * 8.5 + dyM * 16.0) * rw;
      }

      const mInv = 1 / Math.hypot(mx, my, 1.0);
      const rInv = 1 / Math.hypot(rx, ry, 1.0);
      const fx = mx * mInv * 0.62 + rx * rInv * 0.52;
      const fy = my * mInv * 0.62 + ry * rInv * 0.52;
      const fz = mInv * 0.62 + rInv * 0.52;
      const fInv = 1 / Math.hypot(fx, fy, fz);

      nX[i] = fx * fInv;
      nY[i] = fy * fInv;
      nZ[i] = fz * fInv;
    }

    const outCanvas = document.createElement('canvas');
    outCanvas.width = S;
    outCanvas.height = S;
    outCanvas.className = 'lay'; outCanvas.style.pointerEvents = 'none';
    el.appendChild(outCanvas);
    s.style.opacity = '0';

    const ctx = outCanvas.getContext('2d');
    const outData = wCtx.createImageData(S, S);
    const dst = outData.data;
    dst.set(src);

    // Calm 13s gallery cycle: 8.8s smooth sunlit pass across the 3D form, 4.2s serene rest
    const CYCLE = 13.0;
    const ACTIVE = 0.68;
    const twoSigmaSq = 2 * 0.44 * 0.44;
    let t0 = performance.now() - 0.16 * CYCLE * 1000;
    let last = 0;
    let drewRest = false;


    function drawFrame(now) {
      el._raf = requestAnimationFrame(drawFrame);
      if (!live(el)) return;
      // Smooth 24 fps cadence keeps CPU light on category grids
      if (now - last < 41) return;
      if (last && now - last > 800) t0 += now - last - 41;
      last = now;

      const cp = (((now - t0) / 1000) % CYCLE) / CYCLE;
      if (cp >= ACTIVE) {
        if (!drewRest) {
          ctx.clearRect(0, 0, S, S);
          ctx.drawImage(img, 0, 0, S, S);
          drewRest = true;
        }
        return;
      }
      drewRest = false;

      const u = cp / ACTIVE;
      const eased = 0.5 - 0.5 * Math.cos(Math.PI * u);
      const fadeIn = Math.min(1, u / 0.16);
      const fadeOut = Math.min(1, (1 - u) / 0.18);
      const envelope = (0.5 - 0.5 * Math.cos(Math.PI * fadeIn)) * (0.5 - 0.5 * Math.cos(Math.PI * fadeOut));

      const lxR = -0.74 + eased * 1.48;
      const lyR = -0.48 - Math.sin(u * Math.PI) * 0.16;
      const lzR = 0.64;
      const lInv = 1 / Math.hypot(lxR, lyR, lzR);
      const lx = lxR * lInv;
      const ly = lyR * lInv;
      const lz = lzR * lInv;

      const hInv = 1 / Math.hypot(lx, ly, lz + 1);
      const hx = lx * hInv;
      const hy = ly * hInv;
      const hz = (lz + 1) * hInv;

      const beamCenter = -0.26 + eased * 1.52;

      for (let i = 0; i < activeIdx.length; i++) {
        const idx = activeIdx[i];
        const p = idx * 4;

        const axis = 0.5 + (uXArr[i] - 0.5) * 0.94 + (uYArr[i] - 0.45) * 0.34;
        const dA = axis - beamCenter;
        const beam = Math.exp(-(dA * dA) / twoSigmaSq);
        const mask = envelope * beam;

        const nx = nX[i], ny = nY[i], nz = nZ[i];
        const ndotl = Math.max(0, nx * lx + ny * ly + nz * lz);
        const wrap = Math.pow(Math.min(1, ndotl * 0.88 + 0.12), 1.38);
        const ndoth = Math.max(0, nx * hx + ny * hy + nz * hz);

        const ao = aoArr[i];
        const edge = edgeArr[i];
        const spec = Math.pow(ndoth, 18) * 0.21 * ao * edge;
        const gain = mask * 0.28 * wrap * ao * (0.4 + 0.6 * edge);
        const dip = envelope * 0.028 * Math.max(0, 0.55 - ndotl) * (0.35 + 0.65 * beam);
        const specAdd = mask * spec * 175;

        const r0 = src[p], g0 = src[p + 1], b0 = src[p + 2];
        dst[p] = Math.max(0, Math.min(255, Math.round(r0 * (1 + gain * 1.09 - dip) + specAdd)));
        dst[p + 1] = Math.max(0, Math.min(255, Math.round(g0 * (1 + gain * 0.96 - dip) + specAdd * 0.94)));
        dst[p + 2] = Math.max(0, Math.min(255, Math.round(b0 * (1 + gain * 0.81 - dip * 0.85) + specAdd * 0.83)));
      }

      wCtx.putImageData(outData, 0, 0);
      ctx.clearRect(0, 0, S, S);
      ctx.drawImage(work, 0, 0);
    }

    el._raf = requestAnimationFrame(drawFrame);
  }

  /* Philosophy: the hourglass, drawn in a canvas from the four sand layers (Jacob's Gemini version): the top
     drains with a dip over the neck, a cone of sand builds below with a few falling grains, it rests, then the
     sand dissolves back to the top without the frame flipping. */
  function loadImg(src) { return new Promise((ok, no) => { const i = new Image(); i.decoding = 'async'; i.onload = () => ok(i); i.onerror = no; i.src = src; }); }
  function extractBounds(data, S) {
    const minY = new Float32Array(S);
    const maxY = new Float32Array(S);
    const valid = new Uint8Array(S);
    const px = data.data;
    let xMin = S;
    let xMax = 0;

    for (let x = 0; x < S; x++) {
      let first = -1;
      let last = -1;
      for (let y = 0; y < S; y++) {
        if (px[(y * S + x) * 4 + 3] >= 20) {
          if (first === -1) first = y;
          last = y;
        }
      }
      if (first !== -1 && last - first >= 2) {
        valid[x] = 1;
        minY[x] = first;
        maxY[x] = last;
        if (x < xMin) xMin = x;
        if (x > xMax) xMax = x;
      }
    }
    return { minY, maxY, valid, xMin, xMax };
  }

  function sampleBilinear(src, S, x, y, out) {
    const x0 = Math.max(0, Math.min(S - 2, x | 0));
    const y0 = Math.max(0, Math.min(S - 2, y | 0));
    const fx = x - x0;
    const fy = y - y0;
    const i00 = (y0 * S + x0) * 4;
    const i10 = i00 + 4;
    const i01 = ((y0 + 1) * S + x0) * 4;
    const i11 = i01 + 4;
    const w00 = (1 - fx) * (1 - fy);
    const w10 = fx * (1 - fy);
    const w01 = (1 - fx) * fy;
    const w11 = fx * fy;
    out[0] = src[i00] * w00 + src[i10] * w10 + src[i01] * w01 + src[i11] * w11;
    out[1] = src[i00 + 1] * w00 + src[i10 + 1] * w10 + src[i01 + 1] * w01 + src[i11 + 1] * w11;
    out[2] = src[i00 + 2] * w00 + src[i10 + 2] * w10 + src[i01 + 2] * w01 + src[i11 + 2] * w11;
    out[3] = src[i00 + 3] * w00 + src[i10 + 3] * w10 + src[i01 + 3] * w01 + src[i11 + 3] * w11;
  }

  function sineEase(v) {
    return 0.5 - 0.5 * Math.cos(Math.PI * Math.max(0, Math.min(1, v)));
  }

  async function hourglass(el, s) {
    const rect = el.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const S = Math.min(256, Math.max(160, Math.round((rect.width || 128) * dpr)));

    const token = el._token = {};
    let emptyImg, topImg, botImg, streamImg;
    try {
      [emptyImg, topImg, botImg, streamImg] = await Promise.all(['empty', 'topsand', 'botsand', 'stream'].map(n => loadImg(BASE + 'philosophy-' + n + '.webp')));
    } catch (e) {
      return;
    }
    if (el._token !== token || !el.isConnected) return;

    const makeBuf = (img) => {
      const c = document.createElement('canvas');
      c.width = S;
      c.height = S;
      const cx = c.getContext('2d');
      cx.drawImage(img, 0, 0, S, S);
      return { canvas: c, ctx: cx, data: cx.getImageData(0, 0, S, S) };
    };

    const emptyBuf = makeBuf(emptyImg);
    const topSrc = makeBuf(topImg).data;
    const botSrc = makeBuf(botImg).data;
    const topB = extractBounds(topSrc, S);
    const botB = extractBounds(botSrc, S);

    const topCenterX = (topB.xMin + topB.xMax) * 0.5;
    const botCenterX = Math.round((botB.xMin + botB.xMax) * 0.5);
    let topRimY = S, topNeckY = 0;
    for (let x = topB.xMin; x <= topB.xMax; x++) {
      if (!topB.valid[x]) continue;
      if (topB.minY[x] < topRimY) topRimY = topB.minY[x];
      if (topB.maxY[x] > topNeckY) topNeckY = topB.maxY[x];
    }
    let botPeakY = S, botFloorY = 0;
    for (let x = botB.xMin; x <= botB.xMax; x++) {
      if (!botB.valid[x]) continue;
      if (botB.minY[x] < botPeakY) botPeakY = botB.minY[x];
      if (botB.maxY[x] > botFloorY) botFloorY = botB.maxY[x];
    }
    const streamTopY = Math.round(0.438 * S);
    const streamBotY = Math.round(0.67 * S);

    const glossCanvas = document.createElement('canvas');
    glossCanvas.width = S;
    glossCanvas.height = S;
    const gctx = glossCanvas.getContext('2d');
    const gOut = gctx.createImageData(S, S);
    for (let y = Math.round(0.21 * S); y < Math.round(0.8 * S); y++) {
      for (let x = Math.round(0.32 * S); x < Math.round(0.68 * S); x++) {
        const i = (y * S + x) * 4;
        if (emptyBuf.data.data[i + 3] < 180) continue;
        const lum = emptyBuf.data.data[i] * 0.299 + emptyBuf.data.data[i + 1] * 0.587 + emptyBuf.data.data[i + 2] * 0.114;
        if (lum > 220) {
          gOut.data[i] = 255;
          gOut.data[i + 1] = 253;
          gOut.data[i + 2] = 249;
          gOut.data[i + 3] = Math.round(Math.min(1, (lum - 220) / 22) * 110);
        }
      }
    }
    gctx.putImageData(gOut, 0, 0);

    const sw = streamImg.naturalWidth || 512;
    const sh = streamImg.naturalHeight || 512;
    const sliceW = Math.max(8, Math.round((40 / 512) * S));
    const sliceH = Math.max(8, Math.round((42 / 512) * S));
    const sliceCanvas = document.createElement('canvas');
    sliceCanvas.width = sliceW;
    sliceCanvas.height = sliceH;
    sliceCanvas.getContext('2d').drawImage(
      streamImg,
      (236 / 512) * sw,
      (290 / 512) * sh,
      (40 / 512) * sw,
      (42 / 512) * sh,
      0, 0, sliceW, sliceH
    );

    const outCanvas = document.createElement('canvas');
    outCanvas.width = S;
    outCanvas.height = S;
    outCanvas.className = 'lay'; outCanvas.style.pointerEvents = 'none';
    el.appendChild(outCanvas);
    s.style.opacity = '0';

    const ctx = outCanvas.getContext('2d');
    const topWork = document.createElement('canvas');
    topWork.width = S;
    topWork.height = S;
    const topCtx = topWork.getContext('2d');
    const topOut = topCtx.createImageData(S, S);

    const botWork = document.createElement('canvas');
    botWork.width = S;
    botWork.height = S;
    const botCtx = botWork.getContext('2d');
    const botOut = botCtx.createImageData(S, S);

    const rgba = [0, 0, 0, 0];
    const grains = [];
    // Calm philosophy pacing without frame rotation: 20s drain, 3.5s rest, 1.9s smooth refill, 0.5s settle
    const RUN = 20;
    const HOLD = 3.5;
    const REFILL = 1.9;
    const PAUSE = 0.5;
    const CYCLE = RUN + HOLD + REFILL + PAUSE;
    let t0 = performance.now() - 0.3 * RUN * 1000;
    let last = 0;


    function drawFrame(now) {
      el._raf = requestAnimationFrame(drawFrame);
      if (!live(el)) return;
      if (now - last < 41) return;
      if (last && now - last > 800) t0 += now - last - 41;
      const dt = Math.min(0.06, last ? (now - last) / 1000 : 0.041);
      last = now;

      const t = ((now - t0) / 1000) % CYCLE;
      const isRefilling = t >= RUN + HOLD && t < RUN + HOLD + REFILL;
      const isPausedTop = t >= RUN + HOLD + REFILL;
      const rp = isRefilling ? (t - RUN - HOLD) / REFILL : 0;
      const p = isPausedTop ? 0 : isRefilling ? 1 : Math.min(1, t / RUN);

      const k = S / 512;
      const centerX = 256 * k;
      const maxR = 80.5 * k;
      const maxH = 104 * k;
      const floorOrigin = 412 * k;
      const hFactor = Math.pow(p, 0.43);
      const apexY = floorOrigin - maxH * hFactor;

      // Top sand buffer (0 during refill fade-in, normal p during drain)
      const topP = isRefilling ? 0 : p;
      const tDst = topOut.data;
      tDst.fill(0);
      if (topP < 0.996) {
        const dropF = 1 - Math.pow(1 - topP, 0.56);
        const fEnv = Math.min(1, topP / 0.12) * Math.min(1, (1 - topP) / 0.16) * 0.75;
        const halfW = (topB.xMax - topB.xMin) * 0.5;
        const avgDrop = dropF * (topNeckY - topRimY);

        for (let x = topB.xMin; x <= topB.xMax; x++) {
          if (!topB.valid[x]) continue;
          const u = (x - topCenterX) / halfW;
          const origTop = topB.minY[x];
          const wallBot = topB.maxY[x];
          const baseY = origTop + avgDrop;
          const rem = Math.max(0, topNeckY - baseY);
          const span = 0.58 - 0.18 * dropF;
          const dip = fEnv * Math.exp(-(u * u) / (2 * span * span)) * Math.min(S * 0.066, rem * 0.52);
          const colTop = Math.min(wallBot, baseY + dip);
          const hNew = wallBot - colTop;
          if (hNew <= 0.6) continue;
          const hOrig = wallBot - origTop;
          const topBand = Math.min(S * 0.036, hNew * 0.45);
          const srcBand = Math.min(S * 0.04, hOrig * 0.45);
          const fade = Math.min(1, hNew / 2);

          for (let y = Math.max(0, Math.floor(colTop)); y <= Math.min(S - 1, Math.ceil(wallBot)); y++) {
            const dy = y - colTop;
            if (dy < 0) continue;
            const srcY =
              dy <= topBand
                ? origTop + (dy / Math.max(0.5, topBand)) * srcBand
                : wallBot - Math.min(1, (wallBot - y) / Math.max(1, hNew - topBand)) * Math.max(1, hOrig - srcBand);
            sampleBilinear(topSrc.data, S, x, srcY, rgba);
            if (rgba[3] < 4) continue;
            const shade = dy < topBand * 1.4 && fEnv > 0.02 ? 1 - (1 - dy / (topBand * 1.4)) * Math.exp(-(u * u) / 0.08) * 0.14 * fEnv : 1;
            const i = (y * S + x) * 4;
            tDst[i] = Math.min(255, rgba[0] * shade);
            tDst[i + 1] = Math.min(255, rgba[1] * shade);
            tDst[i + 2] = Math.min(255, rgba[2] * shade);
            tDst[i + 3] = Math.round(rgba[3] * fade);
          }
        }
      }
      topCtx.putImageData(topOut, 0, 0);

      // Smooth bottom sand buffer
      const botP = isRefilling ? 1 : p;
      const bDst = botOut.data;
      bDst.fill(0);
      if (botP > 0.005) {
        const bR = maxR * Math.pow(botP, 0.36);
        const bConeH = maxH * Math.pow(botP, 0.43);
        const wallSpread = botP > 0.44 ? Math.pow((botP - 0.44) / 0.56, 1.35) : 0;
        const tipBase = Math.sqrt(0.024);
        const tipSpan = Math.sqrt(1.024) - tipBase;
        const x0 = Math.max(0, Math.floor(centerX - bR - 1));
        const x1 = Math.min(S - 1, Math.ceil(centerX + bR + 1));

        for (let x = x0; x <= x1; x++) {
          const dx = x - centerX;
          const uBowl = dx / maxR;
          if (Math.abs(uBowl) >= 1) continue;
          const uCone = dx / Math.max(1, bR);
          const rAbs = Math.abs(uCone);
          if (rAbs >= 1) continue;

          const floorY = (413 - 34 * (1 - Math.pow(Math.max(0, 1 - uBowl * uBowl), 0.56))) * k;
          const tip = (Math.sqrt(rAbs * rAbs + 0.024) - tipBase) / tipSpan;
          const colH = Math.max(0, bConeH * (1 - tip) + wallSpread * 34 * k * Math.pow(rAbs, 1.35));
          if (colH < 0.6) continue;
          const colTop = floorY - colH;
          const colA = Math.min(1, (bR - Math.abs(dx)) / 1.5) * Math.min(1, (maxR - Math.abs(dx)) / 1.5) * Math.min(1, colH / 1.5);
          if (colA <= 0.01) continue;

          const texX = (254 + rAbs * 40) * k;
          const slopeLight = 1.02 - uCone * 0.075 + 0.03 * Math.exp(-uCone * uCone * 16);
          const vSpan = Math.min(1, colH / maxH);

          for (let y = Math.max(0, Math.floor(colTop)); y <= Math.min(S - 1, Math.ceil(floorY)); y++) {
            const tr = (y - colTop) / Math.max(0.5, colH);
            if (tr < -0.02 || tr > 1.02) continue;
            const tC = Math.max(0, Math.min(1, tr));
            sampleBilinear(botSrc.data, S, texX, (338 + tC * vSpan * 48) * k, rgba);
            const rB = rgba[3] > 200 ? rgba[0] : 204;
            const gB = rgba[3] > 200 ? rgba[1] : 178;
            const bB = rgba[3] > 200 ? rgba[2] : 140;
            const rim = tC > 0.76 ? 1 - 0.42 * Math.pow((tC - 0.76) / 0.24, 1.35) : 1;
            const shade = slopeLight * rim;
            const topAA = y - colTop < 1.1 ? Math.max(0, Math.min(1, (y - colTop + 0.3) / 1.1)) : 1;
            const botAA = floorY - y < 1.1 ? Math.max(0, Math.min(1, (floorY - y + 0.3) / 1.1)) : 1;
            const i = (y * S + x) * 4;
            bDst[i] = Math.max(0, Math.min(255, rB * shade));
            bDst[i + 1] = Math.max(0, Math.min(255, gB * shade));
            bDst[i + 2] = Math.max(0, Math.min(255, bB * shade));
            bDst[i + 3] = Math.round(255 * topAA * botAA * colA);
          }
        }
      }
      botCtx.putImageData(botOut, 0, 0);

      // Composite final frame
      ctx.clearRect(0, 0, S, S);
      ctx.drawImage(emptyImg, 0, 0, S, S);

      if (isRefilling) {
        const botFade = 1 - sineEase(rp / 0.58);
        const topFade = sineEase((rp - 0.34) / 0.66);
        if (botFade > 0.005) {
          ctx.save();
          ctx.globalAlpha = botFade;
          ctx.drawImage(botWork, 0, (1 - botFade) * (S * 0.005));
          ctx.restore();
        }
        if (topFade > 0.005) {
          ctx.save();
          ctx.globalAlpha = topFade;
          ctx.drawImage(topWork, 0, -(1 - topFade) * (S * 0.004));
          ctx.restore();
        }
        grains.length = 0;
      } else {
        ctx.drawImage(botWork, 0, 0);
        ctx.drawImage(topWork, 0, 0);

        if (!isPausedTop && p > 0.004 && p < 0.995) {
          const pinch = p > 0.97 ? (p - 0.97) / 0.03 : 0;
          const activeTop = streamTopY + pinch * pinch * (apexY - streamTopY);
          const sway = Math.sin(now * 0.01) * (S * 0.0004);
          ctx.save();
          ctx.beginPath();
          ctx.rect(0.42 * S, activeTop, 0.16 * S, Math.max(0, apexY + 2 - activeTop));
          ctx.clip();
          ctx.drawImage(streamImg, sway, 0, S, S);
          if (apexY + 2 > streamBotY - 4) {
            const extY = streamBotY - 6;
            ctx.drawImage(sliceCanvas, (236 / 512) * S + sway, extY, sliceW, Math.max(1, apexY + 3 - extY));
          }
          ctx.restore();

          if (grains.length < 12 && Math.random() < 0.5) {
            grains.push({
              x: botCenterX + (Math.random() - 0.5) * (S * 0.006),
              y: topNeckY,
              vy: S * 0.28 + Math.random() * S * 0.1,
              vx: (Math.random() - 0.5) * S * 0.006,
            });
          }
          ctx.fillStyle = 'rgba(218, 192, 152, 0.45)';
          for (let i = grains.length - 1; i >= 0; i--) {
            const g = grains[i];
            g.vy += S * 0.65 * dt;
            g.x += g.vx * dt;
            g.y += g.vy * dt;
            if (g.y >= apexY) {
              grains.splice(i, 1);
              continue;
            }
            ctx.fillRect(g.x, g.y, Math.max(1, S * 0.004), Math.max(1, S * 0.006));
          }
        }
      }

      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      ctx.globalAlpha = 0.68;
      ctx.drawImage(glossCanvas, 0, 0);
      ctx.restore();
    }

    el._raf = requestAnimationFrame(drawFrame);
  }

  /* Places: a gale of snow (Jacob's Gemini version): three depths of flakes, some behind the peak, streaking
     in gusts, with spindrift whipped off the summit. Drawn in a canvas over the still picture. */
  function makeSprite(size, kind) {
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    const r = size * 0.5;
    const g = ctx.createRadialGradient(r, r, 0, r, r, r);
    if (kind === 0) {
      g.addColorStop(0, 'rgba(255,255,255,1)');
      g.addColorStop(0.45, 'rgba(248,251,255,0.94)');
      g.addColorStop(0.75, 'rgba(205,219,236,0.38)');
      g.addColorStop(1, 'rgba(180,198,220,0)');
    } else if (kind === 1) {
      g.addColorStop(0, 'rgba(255,255,255,0.96)');
      g.addColorStop(0.38, 'rgba(246,250,255,0.80)');
      g.addColorStop(0.76, 'rgba(210,224,240,0.24)');
      g.addColorStop(1, 'rgba(190,208,228,0)');
    } else if (kind === 2) {
      g.addColorStop(0, 'rgba(255,255,255,0.78)');
      g.addColorStop(0.42, 'rgba(242,248,255,0.48)');
      g.addColorStop(0.8, 'rgba(212,225,242,0.14)');
      g.addColorStop(1, 'rgba(200,215,235,0)');
    } else {
      g.addColorStop(0, 'rgba(255,255,255,0.32)');
      g.addColorStop(0.55, 'rgba(244,248,255,0.14)');
      g.addColorStop(1, 'rgba(235,242,250,0)');
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    return c;
  }

  async function blizzard(el, s) {
    const token = el._token = {};
    let img;
    try {
      img = await loadImg(stillSrc('places'));
    } catch (e) {
      return;
    }
    if (el._token !== token || !el.isConnected) return;

    const rect = el.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const S = Math.min(260, Math.max(160, Math.round((rect.width || 140) * dpr)));
    const k = S / 512;

    // Build mountain-hugging atmospheric mask
    const maskCanvas = document.createElement('canvas');
    maskCanvas.width = S;
    maskCanvas.height = S;
    const mCtx = maskCanvas.getContext('2d');
    const skyG = mCtx.createRadialGradient(255 * k, 218 * k, 65 * k, 255 * k, 253 * k, 235 * k);
    skyG.addColorStop(0, 'rgba(255,255,255,1)');
    skyG.addColorStop(0.68, 'rgba(255,255,255,0.85)');
    skyG.addColorStop(1, 'rgba(255,255,255,0)');
    mCtx.fillStyle = skyG;
    mCtx.fillRect(0, 0, S, S);
    mCtx.drawImage(img, 0, 0, S, S);
    mCtx.globalCompositeOperation = 'destination-out';
    const footG = mCtx.createLinearGradient(0, 403 * k, 0, 447 * k);
    footG.addColorStop(0, 'rgba(0,0,0,0)');
    footG.addColorStop(1, 'rgba(0,0,0,1)');
    mCtx.fillStyle = footG;
    mCtx.fillRect(0, 403 * k, S, 64 * k);
    mCtx.globalCompositeOperation = 'source-over';

    const workCanvas = document.createElement('canvas');
    workCanvas.width = S;
    workCanvas.height = S;
    const wCtx = workCanvas.getContext('2d');

    const outCanvas = document.createElement('canvas');
    outCanvas.width = S;
    outCanvas.height = S;
    outCanvas.className = 'lay'; outCanvas.style.pointerEvents = 'none';
    el.appendChild(outCanvas);
    s.style.opacity = '0';

    const ctx = outCanvas.getContext('2d');
    const sprites = [makeSprite(16, 0), makeSprite(22, 1), makeSprite(32, 2)];
    const wispSprite = makeSprite(48, 3);

    const xMin = 70 * k, xMax = 440 * k, yMin = 83 * k, yMax = 427 * k;
    const WIND_STRENGTH = 1.35;
    const FLUTTER = 1.35;
    const FALL_SPEED = 1.5;
    const TARGET_FLAKES = 133;
    const flakes = [];
    const wisps = [];

    function spawnFlake(seeded) {
      const roll = Math.random();
      const depth = roll < 0.25 ? 0 : roll < 0.84 ? 1 : 2;
      const spriteIdx = depth === 2 ? 2 : Math.random() < 0.62 ? 0 : 1;
      const startY = yMin - 42 * k + Math.random() * 160 * k;
      const endY = yMax - 6 * k;
      const maxLife = R(2.6, 5.4);
      const life = seeded ? Math.random() * maxLife * 0.85 : 0;
      const baseVy = depth === 0 ? R(34, 58) : depth === 1 ? R(46, 80) : R(68, 102);
      flakes.push({
        x: xMin - 30 * k + Math.random() * (xMax - xMin + 60 * k),
        y: seeded ? startY + (life / maxLife) * (endY - startY) : startY,
        baseVy,
        vxNow: 30,
        vyNow: baseVy,
        size: (depth === 0 ? R(3.0, 5.5) : depth === 1 ? R(3.2, 7.0) : R(6.2, 10.8)) * k,
        depth,
        spriteIdx,
        swayAmp: depth === 2 ? 32 : R(18, 42),
        swayFreq: R(1.8, 3.9),
        phase: Math.random() * Math.PI * 2,
        spin: Math.random() * Math.PI * 2,
        spinSpeed: R(-2.1, 2.1),
        squash: R(0.65, 1.0),
        alpha: depth === 0 ? R(0.50, 0.78) : depth === 1 ? R(0.72, 0.98) : R(0.38, 0.66),
        life,
        maxLife,
      });
    }

    for (let i = 0; i < 110; i++) spawnFlake(true);

    function drawDepth(targetCtx, depth) {
      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        if (f.depth !== depth) continue;
        const u = f.life / f.maxLife;
        const a = f.alpha * Math.min(1, u / 0.12) * Math.min(1, (1 - u) / 0.2);
        if (a <= 0.01) continue;
        const speed = Math.hypot(f.vxNow, f.vyNow);
        const stretch = Math.min(2.15, 1 + Math.max(0, speed - 48) / 95);
        const motionAngle = Math.atan2(f.vyNow, f.vxNow);
        targetCtx.save();
        targetCtx.globalAlpha = a;
        targetCtx.translate(f.x, f.y);
        targetCtx.rotate(motionAngle);
        targetCtx.scale(stretch, f.squash * (0.85 + 0.15 * Math.cos(f.spin)));
        targetCtx.drawImage(sprites[f.spriteIdx], -f.size * 0.5, -f.size * 0.5, f.size, f.size);
        targetCtx.restore();
      }
    }

    let last = 0;
    let simTime = 0;

    function drawFrame(now) {
      el._raf = requestAnimationFrame(drawFrame);
      if (!live(el)) return;
      // 24 fps delivers fierce blizzard motion while keeping CPU light on icon grids
      if (now - last < 41) return;
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.041);
      last = now;
      simTime += dt;

      while (flakes.length < TARGET_FLAKES) spawnFlake(false);

      const squallWave = 36 + 22 * Math.sin(simTime * 0.85) + 13 * Math.sin(simTime * 2.15 + 0.8);
      const windBase = WIND_STRENGTH * squallWave;

      for (let i = flakes.length - 1; i >= 0; i--) {
        const f = flakes[i];
        f.life += dt;
        if (f.life >= f.maxLife || f.y > yMax + 14 * k) {
          flakes.splice(i, 1);
          continue;
        }
        const dWind = f.depth === 0 ? 0.65 : f.depth === 1 ? 1.05 : 1.4;
        const flutterVx =
          FLUTTER *
          f.swayAmp *
          (Math.cos(simTime * f.swayFreq + f.phase) * 0.68 +
            Math.cos(simTime * f.swayFreq * 2.4 + f.phase * 1.7) * 0.32);
        const vx = windBase * dWind + flutterVx;
        const vy = f.baseVy * FALL_SPEED * (1 + 0.16 * Math.sin(simTime * 1.9 + f.phase));
        f.vxNow = vx;
        f.vyNow = vy;
        f.x += vx * k * dt;
        f.y += vy * k * dt;
        f.spin += f.spinSpeed * dt;
        if (f.x < xMin - 34 * k) f.x = xMax + 30 * k;
        else if (f.x > xMax + 34 * k) f.x = xMin - 30 * k;
        if (f.y < yMin - 52 * k) f.y = yMin - 52 * k;
      }

      if (wisps.length < 22 && Math.random() < 0.45) {
        const r = Math.random();
        wisps.push({
          x: (r < 0.6 ? 255 + R(-14, 14) : r < 0.82 ? 172 + R(-9, 9) : 338 + R(-10, 10)) * k,
          y: (r < 0.6 ? R(92, 120) : R(178, 196)) * k,
          vx: R(42, 90) * k,
          vy: R(4, 14) * k,
          size: R(30, 62) * k,
          alpha: R(0.28, 0.48),
          life: 0,
          maxLife: R(1.2, 2.3),
        });
      }
      const breezeFactor = 0.55 + WIND_STRENGTH * 0.85;
      for (let i = wisps.length - 1; i >= 0; i--) {
        const w = wisps[i];
        w.life += dt;
        if (w.life >= w.maxLife) {
          wisps.splice(i, 1);
          continue;
        }
        w.x += w.vx * breezeFactor * dt;
        w.y += w.vy * dt;
      }

      ctx.clearRect(0, 0, S, S);

      // 1. Far snow behind mountain peaks
      wCtx.clearRect(0, 0, S, S);
      drawDepth(wCtx, 0);
      wCtx.globalCompositeOperation = 'destination-in';
      wCtx.drawImage(maskCanvas, 0, 0);
      wCtx.globalCompositeOperation = 'source-over';
      ctx.drawImage(workCanvas, 0, 0);

      // 2. Mountain illustration
      ctx.drawImage(img, 0, 0, S, S);

      // 3. Summit spindrift + mid & near snowfall
      wCtx.clearRect(0, 0, S, S);
      for (let i = 0; i < wisps.length; i++) {
        const w = wisps[i];
        wCtx.save();
        wCtx.globalAlpha = w.alpha * Math.sin((w.life / w.maxLife) * Math.PI);
        wCtx.translate(w.x, w.y);
        wCtx.scale(1.45, 0.55);
        wCtx.drawImage(wispSprite, -w.size * 0.5, -w.size * 0.5, w.size, w.size);
        wCtx.restore();
      }
      drawDepth(wCtx, 1);
      drawDepth(wCtx, 2);
      wCtx.globalCompositeOperation = 'destination-in';
      wCtx.drawImage(maskCanvas, 0, 0);
      wCtx.globalCompositeOperation = 'source-over';
      ctx.drawImage(workCanvas, 0, 0);
    }

    el._raf = requestAnimationFrame(drawFrame);
  }

  /* Woodcut: black oil ink spreads over the raised W and border along the grain, like a roller passing, with a
     wet sheen trailing the edge. It rests freshly inked, then dries back over a few seconds to a dull, part-inked
     block (it never goes back to bare wood) and is rolled again. A tap rolls it straight away. Jacob's organic
     ink-spread script (20 Dec 2026, from Gemini), fitted in here, in its default "brayer" mode with the border
     inked with the letter: it blends the inked still into the bare copy pixel by pixel. */
  function woodcutInk(el, s) {
    const S = 512, AXIS = (-18.05 * Math.PI) / 180, CX = 252.3, CY = 223.2;   // the W's centre in the 512px still
    const token = el._token = {};
    const ld = src => new Promise((ok, no) => { const i = new Image(); i.decoding = 'async'; i.onload = () => ok(i); i.onerror = no; i.src = src; });
    Promise.all([ld(s.currentSrc || s.src), ld(BASE + 'woodcut-bare.webp')]).then(([inked, bare]) => {
      if (el._token !== token || !el.isConnected) return;
      woodcutRun(el, s, inked, bare, S, AXIS, CX, CY);
    }).catch(() => {});
  }
  function wHash(ix, iy) { let n = ix * 374761393 + iy * 668265263; n = (n ^ (n >> 13)) * 1274126177; return ((n ^ (n >> 16)) >>> 0) / 4294967295; }
  function wNoise(x, y) {
    const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    const a = wHash(ix, iy), b = wHash(ix + 1, iy), c = wHash(ix, iy + 1), d = wHash(ix + 1, iy + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  function wFbm(x, y) { let val = 0, amp = 0.52, f = 1; for (let o = 0; o < 4; o++) { val += amp * (wNoise(x * f, y * f) - 0.5); f *= 2.07; amp *= 0.48; } return val; }
  const c01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
  const sstep = (e0, e1, x) => { const t = c01((x - e0) / Math.max(1e-5, e1 - e0)); return t * t * (3 - 2 * t); };
  const cb = n => n < 0 ? 0 : n > 255 ? 255 : n | 0;
  function woodcutRun(el, s, inkedImg, bareImg, S, AXIS, CX, CY) {
    const total = S * S;
    const px = im => { const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, S, S); return x.getImageData(0, 0, S, S).data; };
    const ip = px(inkedImg), bp = px(bareImg);
    const lum = (d, o) => d[o] * 0.299 + d[o + 1] * 0.587 + d[o + 2] * 0.114;
    // the inked parts: dark in the inked picture, light in the bare one; the two biggest pieces are the W and the border
    const core = new Uint8Array(total);
    for (let i = 0; i < total; i++) { const o = i * 4; if (ip[o + 3] >= 120 && lum(ip, o) < 108 && lum(bp, o) - lum(ip, o) > 34) core[i] = 1; }
    const q = new Int32Array(total), lbl = new Int32Array(total), sizes = []; let nid = 1;
    for (let i = 0; i < total; i++) {
      if (!core[i] || lbl[i]) continue;
      let h = 0, t = 0; q[t++] = i; lbl[i] = nid;
      while (h < t) {
        const c = q[h++], x = c % S;
        if (x > 0 && core[c - 1] && !lbl[c - 1]) { lbl[c - 1] = nid; q[t++] = c - 1; }
        if (x < S - 1 && core[c + 1] && !lbl[c + 1]) { lbl[c + 1] = nid; q[t++] = c + 1; }
        if (c >= S && core[c - S] && !lbl[c - S]) { lbl[c - S] = nid; q[t++] = c - S; }
        if (c < total - S && core[c + S] && !lbl[c + S]) { lbl[c + S] = nid; q[t++] = c + S; }
      }
      sizes.push({ id: nid, size: t }); nid++;
    }
    sizes.sort((a, b) => b.size - a.size);
    const letId = sizes[0] ? sizes[0].id : -1, brdId = sizes[1] ? sizes[1].id : -1;
    const reg = new Uint8Array(total);
    for (let i = 0; i < total; i++) reg[i] = lbl[i] === letId ? 1 : lbl[i] === brdId ? 2 : 0;
    for (let pass = 0; pass < 4; pass++) {
      const prev = reg.slice();
      for (let y = 1; y < S - 1; y++) for (let x = 1; x < S - 1; x++) {
        const k = y * S + x; if (prev[k]) continue;
        const n = prev[k - 1] || prev[k + 1] || prev[k - S] || prev[k + S]; if (n) reg[k] = n;
      }
    }
    const ux = Math.cos(AXIS), uy = Math.sin(AXIS), nx = -uy, ny = ux;
    const T = [];
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const i = y * S + x; if (!reg[i]) continue;
      const o = i * 4; if (ip[o + 3] < 80) continue;
      const diff = lum(bp, o) - lum(ip, o); if (diff <= 14) continue;
      const m = core[i] ? 1 : c01((diff - 14) / 40); if (m < 0.04) continue;
      T.push([o, x, y, m]);
    }
    const n = T.length; let minU = 1e9, maxU = -1e9;
    for (const [, x, y] of T) { const u = (x - CX) * ux + (y - CY) * uy; if (u < minU) minU = u; if (u > maxU) maxU = u; }
    const span = Math.max(1, maxU - minU);
    const off = new Uint32Array(n), mask = new Float32Array(n), dirU = new Float32Array(n), nz = new Float32Array(n), pore = new Float32Array(n);
    T.forEach(([o, x, y, m], k) => {
      const dx = x - CX, dy = y - CY, u = dx * ux + dy * uy, v = dx * nx + dy * ny;
      off[k] = o; mask[k] = m; dirU[k] = (u - minU) / span;
      nz[k] = wFbm(u * 0.018 + 3.1, v * 0.068 + 1.7); pore[k] = wFbm(x * 0.11 + 8.3, y * 0.11 + 2.9);
    });
    const cv = document.createElement('canvas'); cv.width = cv.height = S; cv.className = 'lay';
    const ctx = cv.getContext('2d'), data = new ImageData(new Uint8ClampedArray(bp), S, S), p = data.data;
    el.appendChild(cv); s.style.opacity = '0';
    const soft = 0.08, grain = 0.9 * 0.14, sheenAmt = 0.95, pad = soft + grain + 0.14;
    // between rolls the block keeps 72% of its ink, dried a little lighter and flatter (Jacob's "floor")
    const FLOOR = 0.72, lift = (1 - FLOOR) * 125, restF = 0.55 * sstep(0.05, 0.35, FLOOR);
    const rest = new Uint8ClampedArray(n * 3);
    for (let k = 0; k < n; k++) {
      const o = off[k], m = mask[k];
      for (let c = 0; c < 3; c++) {
        const w = bp[o + c], i = ip[o + c], mid = w + (i - w) * FLOOR, r = mid * (1 - restF) + (i + lift * [1, 0.976, 0.96][c]) * restF;
        rest[k * 3 + c] = cb(w + (r - w) * m);
      }
    }
    // Jacob's timing: roll 3.6s, rest freshly inked 6.5s, dry back 2.8s, rest dry 2.4s. It starts freshly inked,
    // like the still, and dries for the first time after 2s.
    const INK = 3.6, HOLD_INK = 6.5, FADE = 2.8, HOLD_DRY = 2.4, FIRST_HOLD = 2;
    let phase = 'hold-inked', prog = 1, dry = 0, timer = HOLD_INK - FIRST_HOLD, last = 0;
    function render(pr, fade) {
      const fresh = 1 - fade, e = pr * pr * (3 - 2 * pr), front = -pad + e * (1 + pad * 2);
      for (let k = 0; k < n; k++) {
        const o = off[k], k3 = k * 3, uE = dirU[k] + (nz[k] * 0.72 + pore[k] * 0.28) * grain, edge = front - uE;
        const cov = sstep(-soft * 0.65, soft * 0.75, edge);
        const local = fade > 0.001 ? c01(1 - fade * (0.9 + 0.2 * (0.5 + pore[k]))) : 1, a = cov * local;
        if (a <= 0.002) { p[o] = rest[k3]; p[o + 1] = rest[k3 + 1]; p[o + 2] = rest[k3 + 2]; continue; }
        let sheen = 0, bead = 0;
        if (edge > 0.005 && edge < 0.28) { const sn = edge / 0.28; sheen = Math.pow(Math.sin(sn * Math.PI), 1.35) * (1 - sn * 0.35); }
        if (edge > -soft * 0.4 && edge < soft * 0.55) bead = Math.max(0, 1 - Math.abs(edge - soft * 0.08) / (soft * 0.55));
        const bd = 1 - bead * fresh * 0.22; let tr = ip[o] * bd, tg = ip[o + 1] * bd, tb = ip[o + 2] * bd;
        if (sheen > 0 && fresh > 0.01) { const g = sheen * sheenAmt * fresh * (0.65 + 0.55 * (0.5 + pore[k])); tr += g * 48; tg += g * 46; tb += g * 44; }
        // the dry block shows through where the fresh ink hasn't reached, or has dried off
        const wr = bp[o], wg = bp[o + 1], wb = bp[o + 2], m = mask[k];
        const tR = wr + (tr - wr) * m, tG = wg + (tg - wg) * m, tB = wb + (tb - wb) * m;
        p[o] = cb(rest[k3] + (tR - rest[k3]) * a); p[o + 1] = cb(rest[k3 + 1] + (tG - rest[k3 + 1]) * a); p[o + 2] = cb(rest[k3 + 2] + (tB - rest[k3 + 2]) * a);
      }
      ctx.putImageData(data, 0, 0);
    }
    el.addEventListener('click', () => { phase = 'ink'; prog = 0; dry = 0; timer = 0; });
    function tick(now) {
      el._raf = requestAnimationFrame(tick);
      if (!live(el) || now - last < 20) return;
      const dt = Math.min(0.08, last ? (now - last) / 1000 : 0.02); last = now;
      const was = prog + ',' + dry;
      if (phase === 'ink') { prog += dt / INK; if (prog >= 1) { prog = 1; phase = 'hold-inked'; timer = 0; } }
      else if (phase === 'hold-inked') { timer += dt; if (timer >= HOLD_INK) { phase = 'fade'; timer = 0; } }
      else if (phase === 'fade') { timer += dt; const u = Math.min(1, timer / FADE); dry = u * u * (3 - 2 * u); if (u >= 1) { prog = 0; dry = 0; phase = 'hold-dry'; timer = 0; } }
      else { timer += dt; if (timer >= HOLD_DRY) { phase = 'ink'; timer = 0; } }
      if (prog + ',' + dry !== was) render(prog, dry);   // nothing to redraw while it rests
    }
    render(prog, dry);
    el._raf = requestAnimationFrame(tick);
  }

  /* Science: the two inner gimbal rings of the armillary turn in 3D around the arrow, at different speeds,
     while the meridian ring, the horizon ring, the arrow, the stand and the plain brass orb stay put.
     Jacob's armillary script (19 Dec 2026, second version, from Gemini), fitted in here: it cuts the fixed parts
     out of the still, rebuilds the horizon ring where the old inner rings crossed it, and draws the moving rings
     as shaded brass in a canvas. The orb is the unlit one, with no glow (Jacob). All the numbers are positions in
     the 512px still. */
  const ARM = { CX: 255.8, CY: 204.2, MX: 254.96, MY: 206.35, AXIS: (-53.32 * Math.PI) / 180, OX: 255.16, OY: 203.79, OR: 38.75,
    ICX: 255.26, ICY: 204.79, IRX: 113.29, IRY: 115.46, FOCAL: 680, SEG: 108 };
  function armillary(el, s) {
    const token = el._token = {};
    // the still is the unlit armillary; the fixed rings and arrow are cut from the lit copy, as Jacob's script expects
    Promise.all([loadImg(BASE + 'science-lit.webp'), loadImg(BASE + 'science-unlit.webp').catch(() => null)]).then(([lit, unlit]) => {
      if (el._token !== token || !el.isConnected) return;
      armRun(el, s, armLayers(lit, unlit));
    }).catch(() => {});
  }
  const aNorm = v => { const l = Math.hypot(v.x, v.y, v.z) || 1; return { x: v.x / l, y: v.y / l, z: v.z / l }; };
  const aDot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
  const aCross = (a, b) => ({ x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x });
  const aRotX = (v, a) => { const c = Math.cos(a), s = Math.sin(a); return { x: v.x, y: v.y * c - v.z * s, z: v.y * s + v.z * c }; };
  const aRotZ = (v, a) => { const c = Math.cos(a), s = Math.sin(a); return { x: v.x * c - v.y * s, y: v.x * s + v.y * c, z: v.z }; };
  const aProj = v => { const k = ARM.FOCAL / (ARM.FOCAL - v.z); return { x: ARM.MX + v.x * k, y: ARM.MY + v.y * k, s: k }; };
  const A_KEY = aNorm({ x: -0.46, y: -0.72, z: 0.52 }), A_FILL = aNorm({ x: 0.58, y: 0.32, z: 0.74 }), A_HALF = aNorm({ x: A_KEY.x, y: A_KEY.y, z: A_KEY.z + 1 });
  function armBrass(n, z, kind) {
    n = aNorm(n);
    const ndl = Math.max(0, aDot(n, A_KEY)), fill = Math.max(0, aDot(n, A_FILL)), spec = Math.pow(Math.max(0, aDot(n, A_HALF)), 22) * 0.8;
    let r = 86 + ndl * 72 + fill * 28, g = 58 + ndl * 54 + fill * 21, b = 30 + ndl * 30 + fill * 13;
    if (kind === 1) { r *= 0.85; g *= 0.83; b *= 0.80; } else if (kind === 2) { r *= 0.88; g *= 0.86; b *= 0.81; }
    r += spec * 86; g += spec * 74; b += spec * 52;
    const fade = z < 0 ? Math.max(0.76, 1 + z / 380) : 1;
    return 'rgb(' + cb(r * fade) + ',' + cb(g * fade) + ',' + cb(b * fade) + ')';
  }
  function armLayers(litImg, unlitImg) {
    const S = 512, { CX, CY, MX, MY, AXIS, OX, OY, OR, ICX, ICY, IRX, IRY } = ARM;
    const ux = Math.cos(AXIS), uy = Math.sin(AXIS), nx = -uy, ny = ux;
    const pixels = im => { const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'); x.drawImage(im, 0, 0, S, S); return x.getImageData(0, 0, S, S).data; };
    const sp = pixels(litImg), up = unlitImg ? pixels(unlitImg) : sp;
    const ellR = (x, y) => Math.hypot((x - ICX) / IRX, (y - ICY) / IRY);   // 1 on the inside edge of the meridian ring
    const frontY = x => { const q = (x - 255.5) / 156; return 204.5 + 34 * Math.sqrt(Math.max(0, 1 - q * q)); };              // front of the horizon ring
    const backY = x => { const q = (x - 255.5) / 156; return 203.4 - 20.5 * Math.sqrt(Math.max(0, 1 - q * q)); };             // back of the horizon ring
    function bilin(fx, fy) {
      const x0 = Math.max(0, Math.min(S - 2, Math.floor(fx))), y0 = Math.max(0, Math.min(S - 2, Math.floor(fy))), tx = fx - x0, ty = fy - y0;
      const i00 = (y0 * S + x0) * 4, i10 = i00 + 4, i01 = i00 + S * 4, i11 = i01 + 4;
      const w00 = (1 - tx) * (1 - ty), w10 = tx * (1 - ty), w01 = (1 - tx) * ty, w11 = tx * ty, o = [];
      for (let c = 0; c < 4; c++) o.push(sp[i00 + c] * w00 + sp[i10 + c] * w10 + sp[i01 + c] * w01 + sp[i11 + c] * w11);
      return o;
    }
    function over(d, i, r, g, b, a) {
      const aS = a / 255; if (aS <= 0.001) return;
      const aD = d[i + 3] / 255, out = aS + aD * (1 - aS); if (out <= 0.001) return;
      d[i] = Math.round((r * aS + d[i] * aD * (1 - aS)) / out); d[i + 1] = Math.round((g * aS + d[i + 1] * aD * (1 - aS)) / out);
      d[i + 2] = Math.round((b * aS + d[i + 2] * aD * (1 - aS)) / out); d[i + 3] = Math.round(out * 255);
    }
    // a clean cross-section of the arrow shaft, and of the back of the horizon ring at each side, to rebuild them from
    const HALF = 4.2, shaftCols = [];
    for (let d = -HALF; d <= HALF; d += 0.25) shaftCols.push(bilin(MX + 82 * ux + d * nx, MY + 82 * uy + d * ny));
    const backCol = (x0, x1) => { const col = []; for (let dy = -10; dy <= 10; dy += 0.5) { const t = [0, 0, 0, 0]; for (let x = x0; x <= x1; x++) bilin(x, backY(x) + dy).forEach((v, c) => t[c] += v); col.push(t.map(v => v / (x1 - x0 + 1))); } return col; };
    const leftCol = backCol(158, 165), rightCol = backCol(345, 352);
    const frontCol = (x0, x1) => { const col = []; for (let dy = -12; dy <= -2; dy += 0.5) { const t = [0, 0, 0, 0]; for (let x = x0; x <= x1; x++) bilin(x, frontY(x) + dy).forEach((v, c) => t[c] += v); col.push(t.map(v => v / (x1 - x0 + 1))); } return col; };
    const leftFront = frontCol(160, 170), rightFront = frontCol(344, 354);
    const mk = () => { const c = document.createElement('canvas'); c.width = c.height = S; const ctx = c.getContext('2d'); return { c, ctx, d: ctx.createImageData(S, S) }; };
    const frame = mk(), shaft = mk(), front = mk(), orb = mk();
    const fp = frame.d.data, shp = shaft.d.data, hp = front.d.data, op = orb.d.data;
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const i = (y * S + x) * 4, r0 = sp[i], g0 = sp[i + 1], b0 = sp[i + 2], a = sp[i + 3];
      const dx = x - CX, dy = y - CY, fD = y - frontY(x), bD = y - backY(x), oD = Math.hypot(x - OX, y - OY);
      // the front of the horizon ring, drawn over everything; its top edge is healed from clean samples at the sides,
      // where the old inner rings used to sit on it
      const top = -10 - 1.4 * sstep(82, 108, Math.abs(dx));
      if (Math.abs(dx) <= 118 && fD >= top - 0.8 && fD <= 10.2 && a > 4) {
        const m = sstep(top - 0.5, top + 0.7, fD) * (1 - sstep(8.9, 9.9, fD)) * (1 - sstep(109, 117, Math.abs(dx)));
        if (m > 0.01) {
          let hr = r0, hg = g0, hb = b0;
          const heal = 1 - sstep(-3.6, -2.3, fD);
          if (heal > 0.01) {
            const mix = sstep(-95, 95, dx), si = Math.max(0, Math.min(leftFront.length - 1, Math.round((fD + 12) * 2))), L = leftFront[si], Rc = rightFront[si];
            hr += (L[0] * (1 - mix) + Rc[0] * mix - hr) * heal; hg += (L[1] * (1 - mix) + Rc[1] * mix - hg) * heal; hb += (L[2] * (1 - mix) + Rc[2] * mix - hb) * heal;
          }
          hp[i] = cb(hr); hp[i + 1] = cb(hg); hp[i + 2] = cb(hb); hp[i + 3] = Math.round(a * m);
        }
      }
      // the orb, unlit brass
      if (oD <= OR + 0.8 && fD < -9 && up[i + 3] > 4) {
        const k = (1 - sstep(OR - 0.7, OR + 0.4, oD)) * (1 - sstep(-10.8, -9.2, fD));
        if (k > 0.01) { op[i] = up[i]; op[i + 1] = up[i + 1]; op[i + 2] = up[i + 2]; op[i + 3] = Math.round(up[i + 3] * k); }
      }
      // the back of the horizon ring, rebuilt where the old inner rings crossed it
      if (Math.abs(dx) <= 116 && Math.abs(bD) <= 10) {
        const vAA = sstep(-9.2, -7.6, bD) * (1 - sstep(7.4, 9.1, bD)), cut = sstep(OR - 1.2, OR + 0.8, oD);
        if (vAA > 0.01 && cut > 0.01) {
          const mix = sstep(-95, 95, dx), si = Math.max(0, Math.min(leftCol.length - 1, Math.round((bD + 10) * 2))), L = leftCol[si], Rc = rightCol[si];
          const fa = Math.round((L[3] * (1 - mix) + Rc[3] * mix) * vAA * cut);
          if (fa > 2) over(fp, i, L[0] * (1 - mix) + Rc[0] * mix, L[1] * (1 - mix) + Rc[1] * mix, L[2] * (1 - mix) + Rc[2] * mix, fa);
        }
      }
      // everything outside the meridian ring (with the ring itself, the horizon ring's flanges and the cap the
      // stand meets) stays as it is
      const inFl = Math.abs(dx) >= 111 && y >= 180 && y <= 242;
      const fAA = inFl ? sstep(111, 114.5, Math.abs(dx)) * sstep(180, 184, y) * (1 - sstep(238, 242, y)) : 0;
      const capAA = y >= 316 && y <= 323 ? sstep(316.3, 317.3, y) * (1 - sstep(11.5, 13.5, Math.abs(x - ICX))) : 0;
      const mAA = Math.max(sstep(0.999, 1.009, ellR(x, y)), fAA, capAA);
      if (mAA > 0.01 && a > 4) over(fp, i, r0, g0, b0, a * mAA);
      // the arrow shaft through the middle, rebuilt clean from one cross-section
      const ax = x - MX, ay = y - MY, along = ax * ux + ay * uy, perp = ax * nx + ay * ny;
      if (Math.abs(perp) <= HALF + 0.8 && Math.abs(along) <= 116) {
        const m = (1 - sstep(HALF - 0.9, HALF + 0.45, Math.abs(perp))) * sstep(OR - 1.0, OR + 0.6, oD) * (1 - sstep(111, 116, Math.abs(along)));
        if (m > 0.01) {
          const pos = ((perp + HALF) / (HALF * 2)) * (shaftCols.length - 1), s0 = Math.max(0, Math.min(shaftCols.length - 1, Math.floor(pos))), s1 = Math.min(shaftCols.length - 1, s0 + 1), f = pos - s0;
          const c0 = shaftCols[s0], c1 = shaftCols[s1], sa = (c0[3] * (1 - f) + c1[3] * f) * m;
          if (sa > 3) { for (let c = 0; c < 3; c++) shp[i + c] = cb(c0[c] * (1 - f) + c1[c] * f); shp[i + 3] = Math.round(sa); }
        }
      }
    }
    [frame, shaft, front, orb].forEach(L => L.ctx.putImageData(L.d, 0, 0));
    return { frame: frame.c, shaft: shaft.c, front: front.c, orb: orb.c };
  }
  function armRing(rIn, rOut, h, xf, bQ, fQ, bR, fR) {
    const view = { x: 0, y: 0, z: 1 }, SEG = ARM.SEG;
    const push = (v0, v1, v2, v3, n, kind) => {
      if (aDot(n, view) <= -0.08) return;
      const p0 = aProj(v0), p1 = aProj(v1), p2 = aProj(v2), p3 = aProj(v3), z = (v0.z + v1.z + v2.z + v3.z) / 4;
      (z < -0.5 ? bQ : fQ).push({ pts: [p0.x, p0.y, p1.x, p1.y, p2.x, p2.y, p3.x, p3.y], z, fill: armBrass(n, z, kind) });
    };
    for (let i = 0; i < SEG; i++) {
      const a0 = (i / SEG) * Math.PI * 2, a1 = ((i + 1) / SEG) * Math.PI * 2, am = (a0 + a1) / 2;
      const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
      const fi0 = xf({ x: rIn * c0, y: rIn * s0, z: h }), fo0 = xf({ x: rOut * c0, y: rOut * s0, z: h }), fo1 = xf({ x: rOut * c1, y: rOut * s1, z: h }), fi1 = xf({ x: rIn * c1, y: rIn * s1, z: h });
      const bi0 = xf({ x: rIn * c0, y: rIn * s0, z: -h }), bo0 = xf({ x: rOut * c0, y: rOut * s0, z: -h }), bo1 = xf({ x: rOut * c1, y: rOut * s1, z: -h }), bi1 = xf({ x: rIn * c1, y: rIn * s1, z: -h });
      const mid = xf({ x: (rIn + rOut) / 2 * Math.cos(am), y: (rIn + rOut) / 2 * Math.sin(am), z: 0 });
      const sub = (p, q) => ({ x: p.x - q.x, y: p.y - q.y, z: p.z - q.z }), neg = v => ({ x: -v.x, y: -v.y, z: -v.z });
      const rimN = aNorm(aCross(sub(fo1, fo0), sub(fo0, bo0))), faceN = aNorm(aCross(sub(fo0, fi0), sub(fi1, fi0)));
      if (aDot(faceN, view) >= 0) push(fi0, fo0, fo1, fi1, faceN, 0); else push(bi1, bo1, bo0, bi0, neg(faceN), 0);
      const outN = aDot(rimN, sub(fo0, mid)) >= 0 ? rimN : neg(rimN);
      push(fo0, bo0, bo1, fo1, outN, 1);
      push(bi0, fi0, fi1, bi1, neg(outN), 2);
    }
    const rM = (rIn + rOut) / 2;
    [0.25, 0.75, 1.25, 1.75].forEach(t => {   // four rivets on each ring
      const ang = Math.PI * t, c = Math.cos(ang) * rM, sn = Math.sin(ang) * rM;
      const base = xf({ x: c, y: sn, z: 0 }), fP = xf({ x: c, y: sn, z: h + 0.65 }), kP = xf({ x: c, y: sn, z: -(h + 0.65) });
      const fn = aNorm({ x: fP.x - base.x, y: fP.y - base.y, z: fP.z - base.z }), P = fn.z >= 0 ? fP : kP, N = fn.z >= 0 ? fn : { x: -fn.x, y: -fn.y, z: -fn.z };
      if (N.z > 0.14) { const pr = aProj(P); (P.z < -0.5 ? bR : fR).push({ x: pr.x, y: pr.y, z: P.z, s: pr.s, sh: Math.max(0.22, aDot(N, A_KEY)) }); }
    });
  }
  function armDraw(ctx, quads, rivs) {
    quads.sort((a, b) => a.z - b.z);
    ctx.lineJoin = 'round'; ctx.lineWidth = 0.55;
    for (const q of quads) {
      const p = q.pts; ctx.fillStyle = ctx.strokeStyle = q.fill;
      ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(p[2], p[3]); ctx.lineTo(p[4], p[5]); ctx.lineTo(p[6], p[7]); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    rivs.sort((a, b) => a.z - b.z);
    for (const rv of rivs) {
      const rad = 2.6 * rv.s, hi = cb(205 + rv.sh * 48), g = ctx.createRadialGradient(rv.x - rad * 0.35, rv.y - rad * 0.35, 0.2, rv.x, rv.y, rad);
      g.addColorStop(0, 'rgb(' + hi + ',' + cb(hi * 0.85) + ',' + cb(hi * 0.58) + ')'); g.addColorStop(0.7, 'rgb(138,97,54)'); g.addColorStop(1, 'rgb(74,46,20)');
      ctx.beginPath(); ctx.arc(rv.x, rv.y, rad, 0, Math.PI * 2); ctx.fillStyle = g; ctx.fill();
      ctx.strokeStyle = 'rgba(58,34,14,0.55)'; ctx.lineWidth = 0.6; ctx.stroke();
    }
  }
  function armRun(el, s, L) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2), w = el.getBoundingClientRect().width || 180;
    const S = Math.min(512, Math.max(256, Math.round(w * dpr))), scale = S / 512;
    const cv = document.createElement('canvas'); cv.width = cv.height = S; cv.className = 'lay';
    el.appendChild(cv); s.style.opacity = '0';
    const ctx = cv.getContext('2d'), CYCLE = 14;   // the rings come round every 14s
    let last = 0, t = 0;
    function draw() {
      const p = ((t % CYCLE) / CYCLE) * Math.PI * 2;
      const spin1 = 0.78 + p + 0.14 * Math.sin(p), spin2 = -0.52 - p * 2 + 0.22 * Math.cos(p * 2 + 0.9);
      const bQ = [], fQ = [], bR = [], fR = [];
      armRing(81.5, 95.0, 4.2, v => aRotZ(aRotX(v, spin1), ARM.AXIS), bQ, fQ, bR, fR);
      armRing(66.5, 78.8, 3.8, v => aRotZ(aRotX(v, spin2), ARM.AXIS), bQ, fQ, bR, fR);
      ctx.setTransform(scale, 0, 0, scale, 0, 0); ctx.clearRect(0, 0, 512, 512);
      ctx.drawImage(L.frame, 0, 0); armDraw(ctx, bQ, bR); ctx.drawImage(L.shaft, 0, 0);
      ctx.drawImage(L.orb, 0, 0);
      armDraw(ctx, fQ, fR); ctx.drawImage(L.front, 0, 0);
    }
    function tick(now) {
      el._raf = requestAnimationFrame(tick);
      if (!live(el) || now - last < 33) return;
      t += Math.min(0.06, last ? (now - last) / 1000 : 0.033); last = now;
      draw();
    }
    draw();
    el._raf = requestAnimationFrame(tick);
  }

  const KINDS = {
    /* the lantern flickers now and then: the lit lantern sits over an unlit copy and dips */
    lamplight(el, s) {
      el.insertBefore(img(BASE + 'lamplight-off.webp'), s);
      s.style.transition = 'opacity 60ms linear';
      const burst = () => {
        if (!live(el)) return later(el, burst, 1500);
        let t = 0; const n = Math.round(R(2, 4));
        for (let i = 0; i < n; i++) {
          later(el, () => s.style.opacity = R(.45, .8), t); t += R(50, 110);
          later(el, () => s.style.opacity = R(.92, 1), t); t += R(60, 170);
        }
        later(el, () => s.style.opacity = 1, t);
        later(el, burst, t + R(3500, 8000));
      };
      later(el, burst, 1200);
    },
    /* windows switch on one at a time, stay lit for a while, then go off */
    skyline(el) {
      const lit = BASE + 'skyline-lit.webp';
      const wins = (GEO.skyline && GEO.skyline.windows || []).map(([x, y, w, h]) => {
        const d = document.createElement('span'); d.className = 'win';
        Object.assign(d.style, { left: x * 100 + '%', top: y * 100 + '%', width: w * 100 + '%', height: h * 100 + '%' });
        const i = img(lit, ''); Object.assign(i.style, { width: 100 / w + '%', height: 100 / h + '%', left: -x / w * 100 + '%', top: -y / h * 100 + '%' });
        d.appendChild(i); el.appendChild(d); return d;
      });
      const step = () => {
        if (live(el) && wins.length) {
          const off = wins.filter(w => !w._on), on = wins.filter(w => w._on);
          const w = (on.length > 6 || !off.length) && Math.random() < .6 ? on[Math.random() * on.length | 0] : off[Math.random() * off.length | 0];
          if (w) { w._on = !w._on; w.style.opacity = w._on ? 1 : 0; }
        }
        later(el, step, R(500, 1600));
      };
      later(el, step, 900);
    },
    /* ink rolls over the raised W and border, rests, and wipes back to bare wood */
    woodcut(el, s) { woodcutInk(el, s); },
    /* the sprout sways slowly from behind the acorn, which stays put */
    nature(el, s) {
      const p = GEO.nature && GEO.nature.pivot; if (!p) return;
      s.src = BASE + 'nature-nosprout.webp';
      const sp = img(BASE + 'nature-sprout.webp', 'lay sprout'); sp.style.transformOrigin = p[0] * 100 + '% ' + p[1] * 100 + '%'; el.insertBefore(sp, s);
    },
    /* now and then a chip of stone drops from the capital: it starts hidden behind the scroll and lands
       hidden behind the broken stump, so it never visibly appears or vanishes */
    history(el, s) {
      const c = GEO.history && GEO.history.chip; if (!c) return;
      const ch = img(BASE + 'history-chip.webp', 'chip');
      Object.assign(ch.style, { position: 'absolute', width: c.w * 100 + '%', height: c.h * 100 + '%', left: (c.from[0] - c.w / 2) * 100 + '%', top: (c.from[1] - c.h / 2) * 100 + '%' });
      el.insertBefore(ch, s);
      const dx = (c.to[0] - c.from[0]) / c.w * 100, dy = (c.to[1] - c.from[1]) / c.h * 100;
      const drop = () => {
        if (live(el) && ch.animate) ch.animate([{ transform: 'none' }, { transform: 'translate(' + dx + '%,' + dy + '%) rotate(' + R(140, 260) + 'deg)' }],
          { duration: 1100, easing: 'cubic-bezier(.55,0,1,.7)', fill: 'forwards' });
        later(el, drop, R(6000, 11000));
      };
      later(el, drop, R(1500, 3500));
    },
    /* sand drains, rests, and dissolves back to the top */
    philosophy(el, s) { hourglass(el, s); },
    /* snow blows across the mountain */
    places(el, s) { blizzard(el, s); },
    /* a soft band of light passes slowly over the bust */
    people(el, s) { relight(el, s); },
    /* the two inner rings turn around the arrow; the orb stays plain brass */
    science(el, s) { armillary(el, s); },
    /* the top page and the ribbon lift and settle, as if in a faint breeze */
    culture(el, s) {
      const g = GEO.culture; if (!g || !g.page) return;
      s.src = BASE + 'culture-base.webp';
      const pg = img(BASE + 'culture-page.webp', 'lay page'), rb = img(BASE + 'culture-ribbon.webp', 'lay ribbon');
      pg.style.transformOrigin = g.page[0] * 100 + '% ' + g.page[1] * 100 + '%';
      rb.style.transformOrigin = g.ribbon[0] * 100 + '% ' + g.ribbon[1] * 100 + '%';
      el.appendChild(pg); el.appendChild(rb);
    }
  };

  function mount(el) {
    const name = el.dataset.icon;
    if (!name || el._icon === name) return;
    clear(el);
    const s = still(el);
    if (!s.src.includes('/' + name + '-')) s.src = stillSrc(name);
    el._icon = name;
    if (reduce.matches || !KINDS[name]) return;
    KINDS[name](el, s);
    if (io) io.observe(el);
  }
  function mountAll() { document.querySelectorAll('.ic[data-icon]').forEach(mount); }
  reduce.addEventListener && reduce.addEventListener('change', () => document.querySelectorAll('.ic[data-icon]').forEach(el => { el._icon = ''; mount(el); }));
  window.SIcon = { mount, mountAll };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountAll); else mountAll();
})();

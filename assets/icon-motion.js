/* Strivium icon motion: small, occasional animations for the category and puzzle icons.
   Markup: <span class="ic" data-icon="lamplight"><img src="…/lamplight-512.webp" alt=""></span>
   The still <img> is always there, so the icon looks right before (or without) this script.
   Layers come from assets/icons/motion/ and their positions from geometry.js (both made by
   assets/tools/process_icons.py). Everything stops for people who ask for reduced motion,
   and pauses while the icon is off screen or the tab is hidden. */
(function () {
  const GEO = window.STRIVIUM_ICON_GEO || {};
  const BASE = '/assets/icons/motion/';
  const GAMES = { skyline: 1, lamplight: 1 };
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
    /* sand drains from the top bulb to the bottom one, then the glass quietly refills and it runs again */
    philosophy(el, s) {
      const g = GEO.philosophy && GEO.philosophy.sand; if (!g) return;
      s.src = BASE + 'philosophy-empty.webp';
      const top = img(BASE + 'philosophy-topsand.webp'), bot = img(BASE + 'philosophy-botsand.webp'), st = img(BASE + 'philosophy-stream.webp');
      [bot, top, st].forEach(l => { l.style.transition = 'opacity .6s'; el.appendChild(l); });
      const F = 2.5, pc = v => (v * 100).toFixed(2) + '%';
      const wipe = (l, dir, line) => /* shows the layer below the line */ { const m = 'linear-gradient(' + dir + ',transparent calc(' + pc(line) + ' - ' + F + '%),#000 calc(' + pc(line) + ' + ' + F + '%))';
        l.style.webkitMaskImage = l.style.maskImage = m; };
      const RUN = 10, DRAIN = 1.3, HOLD = 1.4, REFILL = 1.4, CYCLE = RUN + DRAIN + HOLD + REFILL;
      let t0 = performance.now() - .35 * RUN * 1000, last = 0, phase = '';
      const draw = now => {
        el._raf = requestAnimationFrame(draw);
        if (!live(el) || now - last < 50) return;
        if (now - last > 1000 && last) t0 += now - last - 50;   /* don't jump ahead after a pause */
        last = now;
        const t = ((now - t0) / 1000) % CYCLE, p = Math.min(1, t / (RUN + DRAIN));
        const e = Math.min(1, t / RUN), et = e * e * .15 + e * .85;   /* the top empties a touch faster at the end, as a real one does */
        const heap = g.bottom[1] - (g.bottom[1] - g.bottom[0]) * p - .01;
        wipe(top, 'to bottom', g.top[0] + (g.top[1] - g.top[0]) * et - .01);
        wipe(bot, 'to bottom', heap);
        /* once the top bowl is empty, the sand left in the neck runs down after it */
        const d = Math.max(0, Math.min(1, (t - RUN) / DRAIN)), from = g.stream - .03 + (heap + .03 - g.stream) * d * d;
        const m = 'linear-gradient(to bottom,transparent ' + pc(from) + ',#000 ' + pc(from + .012) + ',#000 ' + pc(heap + .02) + ',transparent ' + pc(heap + .035) + ')';
        st.style.webkitMaskImage = st.style.maskImage = m;
        const ph = t < RUN + DRAIN ? 'run' : t < RUN + DRAIN + HOLD ? 'hold' : 'refill';
        if (ph !== phase) {
          phase = ph;
          st.style.opacity = ph === 'run' ? 1 : 0;
          if (ph === 'refill') { top.style.webkitMaskImage = top.style.maskImage = 'none'; top.style.opacity = 0; requestAnimationFrame(() => top.style.opacity = 1); bot.style.opacity = 0; }
          if (ph === 'run') bot.style.opacity = 1;
        }
        if (ph === 'refill') { top.style.webkitMaskImage = top.style.maskImage = 'none'; bot.style.opacity = 0; }
      };
      el._raf = requestAnimationFrame(draw);
    },
    /* snow falls gently over the mountain */
    places(el) {
      const flake = () => {
        if (live(el)) {
          const d = document.createElement('span'); d.className = 'flake';
          const z = R(.007, .014), dur = R(4.5, 7.5), x = R(.18, .82);
          Object.assign(d.style, { width: z * 100 + '%', height: z * 100 + '%', left: x * 100 + '%', top: R(.04, .2) * 100 + '%', transitionDuration: dur + 's, 1.2s' });
          el.appendChild(d);
          requestAnimationFrame(() => requestAnimationFrame(() => { d.style.opacity = R(.75, 1); d.style.transform = 'translate(' + R(-300, 300) + '%,' + R(2400, 3400) + '%)'; }));
          later(el, () => d.style.opacity = 0, dur * 1000 - 1300);
          later(el, () => d.remove(), dur * 1000 + 100);
        }
        later(el, flake, R(160, 420));
      };
      later(el, flake, 200);
    },
    /* a soft band of light passes slowly over the bust */
    people(el, s) { relight(el, s); },
    /* the light at the centre slowly brightens and dims */
    science(el, s) {
      s.src = BASE + 'science-unlit.webp';
      el.appendChild(img(BASE + 'science-glow.webp', 'lay glow'));
    },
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

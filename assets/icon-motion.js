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
.ic .dust{position:absolute;border-radius:50%;background:#f3dcb8;box-shadow:0 0 4px 1px rgba(255,226,180,.55);opacity:0;pointer-events:none;transition:transform linear,opacity 1.2s ease}
.ic.sway>img.still{animation:icSway 8s ease-in-out infinite}
@keyframes icSway{0%,70%,100%{transform:rotate(0)}74%{transform:rotate(7deg)}79%{transform:rotate(-5deg)}84%{transform:rotate(3deg)}89%{transform:rotate(-1.2deg)}94%{transform:rotate(.4deg)}}
.ic .needle{animation:icNeedle 7s ease-in-out infinite}
@keyframes icNeedle{0%,64%,100%{transform:rotate(0)}70%{transform:rotate(-26deg)}76%{transform:rotate(14deg)}82%{transform:rotate(-7deg)}88%{transform:rotate(3deg)}94%{transform:rotate(-1deg)}}
.ic.turn>img{animation:icTurn 12s ease-in-out infinite}
@keyframes icTurn{0%,57%,67%,83%,93%,100%{transform:none}62%,88%{transform:perspective(600px) rotateY(38deg) rotate(-3deg) scale(.97)}}
.ic .sad,.ic.turn>img.sad{opacity:0;animation:icMask 12s linear infinite,icTurn 12s ease-in-out infinite}
@keyframes icMask{0%,61.2%,89.2%,100%{opacity:0}62.8%,87.6%{opacity:1}}
.ic .bubbles{position:absolute;inset:0;pointer-events:none;-webkit-mask-size:100% 100%;mask-size:100% 100%}
.ic .bub{position:absolute;border-radius:50%;border:1.5px solid rgba(255,255,255,.85);background:radial-gradient(circle at 35% 30%,rgba(255,255,255,.9) 0 18%,rgba(255,255,255,.15) 30%,transparent 70%);
  transition:transform linear,opacity .4s}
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
    (el._timers || []).forEach(clearTimeout); el._timers = [];
    if (el._raf) cancelAnimationFrame(el._raf), el._raf = 0;
    el.classList.remove('sway', 'turn');
    el.querySelectorAll(':scope>:not(img.still)').forEach(n => n.remove());
    const s = still(el); s.style.opacity = ''; s.style.transform = ''; s.style.transformOrigin = '';
  }
  function later(el, fn, ms) { const t = setTimeout(() => { if (el.isConnected) fn(); }, ms); (el._timers = el._timers || []).push(t); }
  function masked(node, src) { node.style.webkitMaskImage = node.style.maskImage = 'url(' + src + ')'; }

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
    /* the acorn swings from its stem and settles */
    nature(el, s) {
      const h = GEO.nature && GEO.nature.hang || [.5, .1];
      s.style.transformOrigin = h[0] * 100 + '% ' + h[1] * 100 + '%'; el.classList.add('sway');
    },
    /* a soft band of light passes over the object */
    people(el, s) { const d = document.createElement('span'); d.className = 'sweep'; masked(d, s.src); el.appendChild(d); },
    /* the light passes, and specks of dust drift slowly up through the air around the ruin */
    history(el, s) {
      KINDS.people(el, s);
      const [t, b] = GEO.history && GEO.history.edges || [.15, .85];
      const mote = () => {
        if (live(el)) {
          const d = document.createElement('span'); d.className = 'dust';
          const z = R(.008, .018), dur = R(5, 8);
          Object.assign(d.style, { width: z * 100 + '%', height: z * 100 + '%', left: R(.14, .86) * 100 + '%', top: R(t + .1, b) * 100 + '%', transitionDuration: dur + 's, 1.2s' });
          el.appendChild(d);
          requestAnimationFrame(() => requestAnimationFrame(() => { d.style.opacity = R(.45, .9); d.style.transform = 'translate(' + R(-250, 250) + '%,' + R(-900, -1600) + '%)'; }));
          later(el, () => d.style.opacity = 0, dur * 1000 - 1300);
          later(el, () => d.remove(), dur * 1000 + 100);
        }
        later(el, mote, R(350, 800));
      };
      later(el, mote, 300);
    },
    /* the coral ring is drawn here, half behind and half in front, and slowly wobbles */
    philosophy(el, s) {
      const g = GEO.philosophy && GEO.philosophy.ring; if (!g) return;
      s.src = BASE + 'philosophy-noring.webp';
      const NS = 'http://www.w3.org/2000/svg';
      const mk = () => { const v = document.createElementNS(NS, 'svg'); v.setAttribute('class', 'ring'); v.setAttribute('viewBox', '0 0 100 100'); v.setAttribute('aria-hidden', 'true');
        const p = [0, 1].map(k => { const q = document.createElementNS(NS, 'path'); q.setAttribute('fill', 'none'); q.setAttribute('stroke-linecap', 'round');
          q.setAttribute('stroke', k ? 'rgba(255,214,196,.75)' : g.colour); q.setAttribute('stroke-width', g.width * 100 * (k ? .32 : 1)); v.appendChild(q); return q; });
        return [v, p]; };
      const [back, bp] = mk(), [front, fp] = mk();
      el.insertBefore(back, s); el.appendChild(front);
      let a0 = g.angle; if (a0 > 90) a0 -= 180;
      const arc = (a, ry, from, to, lift) => { let d = '';
        const ca = Math.cos(a), sa = Math.sin(a);
        for (let i = 0; i <= 40; i++) { const t = from + (to - from) * i / 40, x = g.rx * Math.cos(t), y = ry * Math.sin(t) - lift;
          d += (i ? 'L' : 'M') + ((g.cx + x * ca - y * sa) * 100).toFixed(2) + ' ' + ((g.cy + x * sa + y * ca) * 100).toFixed(2); }
        return d; };
      const t0 = performance.now();
      const draw = now => {
        el._raf = requestAnimationFrame(draw);
        if (!live(el)) return;
        const t = (now - t0) / 1000, a = (a0 + 5 * Math.sin(t * .55)) * Math.PI / 180, ry = g.ry * (1 + .16 * Math.sin(t * .42 + 1));
        const lift = g.width * .22;
        bp[0].setAttribute('d', arc(a, ry, Math.PI, 2 * Math.PI, 0)); bp[1].setAttribute('d', arc(a, ry, Math.PI, 2 * Math.PI, lift));
        fp[0].setAttribute('d', arc(a, ry, 0, Math.PI, 0)); fp[1].setAttribute('d', arc(a, ry, 0, Math.PI, lift));
      };
      el._raf = requestAnimationFrame(draw);
    },
    /* the compass needle swings and settles */
    places(el, s) {
      const p = GEO.places && GEO.places.pivot; if (!p) return;
      s.src = BASE + 'places-noneedle.webp';
      const n = img(BASE + 'places-needle.webp', 'lay needle'); n.style.transformOrigin = p[0] * 100 + '% ' + p[1] * 100 + '%'; el.appendChild(n);
    },
    /* bubbles rise through the glowing liquid and vanish at the surface */
    science(el, s) {
      const L = GEO.science && GEO.science.liquid; if (!L) return;
      s.src = BASE + 'science-nobubbles.webp';
      const box = document.createElement('span'); box.className = 'bubbles'; masked(box, BASE + 'science-liquid.webp'); el.appendChild(box);
      const [x0, y0, x1, y1] = L;
      const blow = () => {
        if (live(el)) {
          const b = document.createElement('span'); b.className = 'bub';
          const size = R(.025, .05), x = R(x0 + (x1 - x0) * .25, x1 - (x1 - x0) * .25 - size), dur = R(1.8, 3);
          Object.assign(b.style, { width: size * 100 + '%', height: size * 100 + '%', left: x * 100 + '%', top: (y1 - size - .03) * 100 + '%', transitionDuration: dur + 's, .4s' });
          box.appendChild(b);
          requestAnimationFrame(() => requestAnimationFrame(() => { b.style.transform = 'translate(' + R(-6, 6) + '%,' + (-(y1 - y0 - size - .02) / size * 100) + '%)'; }));
          later(el, () => b.style.opacity = 0, dur * 1000 - 300);
          later(el, () => b.remove(), dur * 1000 + 200);
        }
        later(el, blow, R(500, 1400));
      };
      later(el, blow, 600);
    },
    /* the comedy mask slowly turns to tragedy, holds, and smiles again */
    /* the comedy mask turns away and comes back as tragedy, holds, then turns back to a smile; the swap happens mid-turn */
    culture(el) { el.classList.add('turn'); el.appendChild(img(BASE + 'culture-sad.webp', 'lay sad')); }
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

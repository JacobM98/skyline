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
.ic.turn>img{animation:icTurn 11s ease-in-out infinite}
@keyframes icTurn{0%,30%,85%,100%{transform:none}45%,70%{transform:perspective(700px) rotateY(-5deg) translateX(-.6%)}}
.ic .turned{opacity:0;animation:icTurned 11s ease-in-out infinite,icTurn 11s ease-in-out infinite}
@keyframes icTurned{0%,31%,84%,100%{opacity:0}44%,71%{opacity:1}}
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
  function sweep(el, s, cls) { const d = document.createElement('span'); d.className = 'sweep' + (cls ? ' ' + cls : ''); masked(d, stillSrc(el.dataset.icon)); el.appendChild(d); }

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
      st.style.transformOrigin = g.x * 100 + '% 0'; st.style.transition = 'opacity .6s, transform 1.4s ease-in';
      const F = 2.5, pc = v => (v * 100).toFixed(2) + '%';
      const wipe = (l, dir, line) => /* shows the layer below the line */ { const m = 'linear-gradient(' + dir + ',transparent calc(' + pc(line) + ' - ' + F + '%),#000 calc(' + pc(line) + ' + ' + F + '%))';
        l.style.webkitMaskImage = l.style.maskImage = m; };
      const RUN = 10, HOLD = 1.6, REFILL = 1.4, CYCLE = RUN + HOLD + REFILL;
      let t0 = performance.now() - .35 * RUN * 1000, last = 0, phase = '';
      const draw = now => {
        el._raf = requestAnimationFrame(draw);
        if (!live(el) || now - last < 50) return;
        if (now - last > 1000 && last) t0 += now - last - 50;   /* don't jump ahead after a pause */
        last = now;
        const t = ((now - t0) / 1000) % CYCLE, p = Math.min(1, t / RUN);
        const e = p * p * .15 + p * .85;   /* the top empties a touch faster at the end, as a real one does */
        wipe(top, 'to bottom', g.top[0] + (g.top[1] - g.top[0]) * e - .01);
        wipe(bot, 'to bottom', g.bottom[1] - (g.bottom[1] - g.bottom[0]) * p - .01);
        const ph = t < RUN - 1.2 ? 'run' : t < RUN + HOLD ? 'hold' : 'refill';
        if (ph !== phase) {
          phase = ph;
          st.style.opacity = ph === 'run' ? 1 : 0;
          st.style.transform = ph === 'run' ? 'none' : 'scaleX(.15)';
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
          const z = R(.012, .024), dur = R(4.5, 7.5), x = R(.18, .82);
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
    /* the bust turns a few degrees one way, pauses, and turns back: a second, turned render fades in as it turns */
    people(el, s) {
      el.classList.add('turn');
      el.appendChild(img(BASE + 'people-turned.webp', 'lay turned'));
    },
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

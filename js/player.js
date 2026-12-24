// One animation player for the whole course. A scene is a pure function of time, so it can be
// scrubbed, stepped and replayed exactly. A scene provides:
//   label, size {wide:[w,h], narrow:[w,h]}, build(params, broken) -> model {duration, steps:[{at,text,hot}], liveAt, breakAt}
//   draw(put, t, model, narrow) (js/story.js writes both for simple scenes), and optionally params, breakText, code(params, broken, lang) -> lines
{
const NS = 'http://www.w3.org/2000/svg';
const ICON = {
  play: '<path d="M7 4.5v15l12-7.5z"/>', pause: '<path d="M6 4.5h4v15H6zM14 4.5h4v15h-4z"/>',
  back: '<path d="M5 5h3v14H5zM20 5v14L9.500 12z"/>', next: '<path d="M16 5h3v14h-3zM4 5v14l10.500-7z"/>',
  reset: '<path d="M12 5a7 7 0 1 1-6.700 5h2.200A5 5 0 1 0 12 7v3L7.500 6 12 2z"/>',
};
const icon = (n) => `<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">${ICON[n]}</svg>`;
let uid = 0;

window.Player = function (host, scene, opts = {}) {
  const id = 'p' + (++uid);
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const params = Object.fromEntries((scene.params || []).map((p) => [p.id, p.value]));
  let broken = false, t = 0, playing = false, stopAt = null, last = 0, frame = 0, lang = opts.lang || 'py';
  let narrow = false, model = scene.build(params, broken, narrow, lang), shownStep = -1;

  host.classList.add('player');
  host.innerHTML = `
    <div class="stage"><svg class="scene" role="img" aria-label="${scene.label}"></svg></div>
    <p class="caption" aria-live="polite"></p>
    <div class="controls">
      ${opts.compact ? '' : `<button data-a="reset" aria-label="Reset" title="Reset">${icon('reset')}</button><button data-a="back" aria-label="Step back" title="Step back">${icon('back')}</button>`}
      <button data-a="play" class="main"></button>
      ${opts.compact ? '' : `<button data-a="next" aria-label="Step forward" title="Step forward">${icon('next')}</button>`}
      <input type="range" class="seek" id="${id}-seek" min="0" step="0.01" aria-label="Position in the animation">
      ${opts.compact ? '' : `<label class="speed">Speed <select id="${id}-speed"><option value="0.5">0.5×</option><option value="1" selected>1×</option><option value="2">2×</option></select></label>`}
    </div>
    ${scene.code ? `<div class="pcode"><p>${scene.codeTitle || 'The code running now'}</p><pre tabindex="0" aria-label="Code for this step"></pre></div>` : ''}
    ${scene.params ? `<div class="knobs">${scene.params.map((p) => `<label for="${id}-${p.id}"><span>${p.label}</span><output>${p.format(p.value)}</output>
      <input type="range" id="${id}-${p.id}" data-p="${p.id}" min="${p.min}" max="${p.max}" step="${p.step}" value="${p.value}"></label>`).join('')}
      <button data-a="break" class="break" aria-pressed="false">Break it</button></div>` : ''}`;
  const $ = (s) => host.querySelector(s);
  const svg = $('.scene'), seek = $('.seek'), playBtn = $('[data-a=play]'), pre = $('.pcode pre');

  // Elements are kept between frames, and only attributes that changed are written.
  const live = new Map(), layers = ['back', 'mid', 'front'].map((n) => svg.appendChild(document.createElementNS(NS, 'g')));
  let seen;
  const put = (key, tag, attrs, text) => {
    const z = key[0] === '<' ? 0 : key[0] === '>' ? 2 : 1;
    let e = live.get(key);
    if (!e) { e = { el: layers[z].appendChild(document.createElementNS(NS, tag)), a: {}, text: undefined }; live.set(key, e); }
    for (const k in attrs) if (e.a[k] !== attrs[k]) e.el.setAttribute(k, e.a[k] = attrs[k]);
    if (text !== undefined && e.text !== text) e.el.textContent = e.text = text;
    seen.add(key);
  };

  const stepAt = (x) => { let i = 0; while (model.steps[i + 1] && x >= model.steps[i + 1].at) i++; return i; };
  const endOf = (i) => (model.steps[i + 1] ? model.steps[i + 1].at : model.duration) - 0.001;

  function render() {
    const i = stepAt(t);
    seen = new Set();
    // With reduced motion, each step shows its finished state instead of moving.
    scene.draw(put, calm.matches ? endOf(i) : t, model, narrow);
    for (const [k, e] of live) if (!seen.has(k)) { e.el.remove(); live.delete(k); }
    seek.value = t; seek.style.setProperty('--p', (t / model.duration) * 100 + '%');
    if (i !== shownStep) {
      shownStep = i;
      $('.caption').textContent = model.steps[i].text;
      seek.setAttribute('aria-valuetext', `Step ${i + 1} of ${model.steps.length}`);
      if (pre) {
        const hot = model.steps[i].hot || [];
        [...pre.children].forEach((l, n) => l.classList.toggle('hot', hot.includes(n)));
        const first = pre.querySelector('.hot');
        if (first) pre.scrollTop = first.offsetTop - pre.clientHeight / 2;
      }
    }
  }
  function drawCode() {
    if (!pre) return;
    pre.innerHTML = scene.code(params, broken, lang).map((l) => `<span>${window.paint(l, scene.codeLang || lang) || ' '}</span>`).join('');
    shownStep = -1;
  }
  function setPlaying(on, until = null) {
    playing = on; stopAt = until;
    playBtn.innerHTML = icon(on ? 'pause' : 'play') + `<span>${on ? 'Pause' : 'Play'}</span>`;
    cancelAnimationFrame(frame);
    if (on) { last = performance.now(); frame = requestAnimationFrame(tick); }
  }
  function tick(now) {
    if (!host.isConnected) return;
    const speed = opts.compact ? 1 : +$(`#${id}-speed`).value;
    t += Math.min((now - last) / 1000, 0.1) * speed; last = now;
    const end = stopAt ?? model.duration;
    if (t >= end) {
      if (opts.loop && stopAt === null) t = 0;
      else { t = Math.min(end, model.duration - 0.001); render(); setPlaying(false); return; }
    }
    render();
    frame = requestAnimationFrame(tick);
  }
  function rebuild() {
    model = scene.build(params, broken, narrow, lang);
    seek.max = model.duration; t = Math.min(t, model.duration - 0.001);
    drawCode(); shownStep = -1; render();
  }

  host.addEventListener('click', (e) => {
    const a = e.target.closest('[data-a]')?.dataset.a;
    if (!a) return;
    const i = stepAt(t);
    if (a === 'play') { if (!playing && t >= model.duration - 0.01) t = 0; setPlaying(!playing); }
    if (a === 'reset') {
      for (const p of scene.params || []) { params[p.id] = p.value; const el = $(`[data-p=${p.id}]`); el.value = p.value; el.parentNode.querySelector('output').textContent = p.format(p.value); }
      broken = false; syncBreak(); t = 0; setPlaying(false); rebuild();
    }
    if (a === 'next') {
      const go = t - model.steps[i].at < 0.01 && !playing ? i : Math.min(i + 1, model.steps.length - 1);
      t = model.steps[go].at; render(); setPlaying(true, endOf(go));
    }
    if (a === 'back') { setPlaying(false); t = i ? endOf(i - 1) : 0; render(); }
    if (a === 'break') { broken = !broken; syncBreak(); t = model.steps[model.breakAt].at; rebuild(); setPlaying(true); }
  });
  function syncBreak() {
    const b = $('.break'); if (!b) return;
    b.textContent = broken ? 'Fix it' : 'Break it'; b.setAttribute('aria-pressed', broken);
    host.classList.toggle('broken', broken);
  }
  host.addEventListener('input', (e) => {
    if (e.target === seek) { setPlaying(false); t = Math.min(+seek.value, model.duration - 0.001); render(); return; }
    const p = (scene.params || []).find((x) => x.id === e.target.dataset.p);
    if (!p) return;
    params[p.id] = +e.target.value;
    e.target.parentNode.querySelector('output').textContent = p.format(params[p.id]);
    if (t < model.steps[model.liveAt].at || t > model.duration - 0.5) t = model.steps[model.liveAt].at;
    rebuild();
    if (!playing) setPlaying(true);
  });

  const fit = () => {
    const w = svg.clientWidth; if (!w) return;
    const was = narrow; narrow = w < 560;
    const [vw, vh] = scene.size[narrow ? 'narrow' : 'wide'];
    svg.setAttribute('viewBox', `0 0 ${vw} ${vh}`);
    if (was !== narrow) rebuild(); else render();
  };
  rebuild(); setPlaying(false);
  fit();
  const ro = new ResizeObserver(fit); ro.observe(svg);
  if (opts.autoplay && !calm.matches) setPlaying(true);
  return { setLang(l) { lang = l; rebuild(); } };
};

// Shared drawing helpers, so every scene looks the same.
const clamp = (x) => Math.max(0, Math.min(1, x));
window.Draw = {
  clamp,
  ease: (x) => { x = clamp(x); return x < 0.5 ? 4 * x ** 3 : 1 - ((-2 * x + 2) ** 3) / 2; },
  out: (x) => 1 - (1 - clamp(x)) ** 3,
  // A point part-way (0 to 1) along a line made of several points.
  along(pts, k) {
    const len = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]));
    let d = clamp(k) * len.reduce((a, b) => a + b, 0), i = 0;
    while (i < len.length - 1 && d > len[i]) d -= len[i++];
    const f = len[i] ? d / len[i] : 0, a = pts[i], b = pts[i + 1];
    return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
  },
  text: (put, key, x, y, str, size, cls = '', anchor = 'middle', opacity = 1) =>
    put(key, 'text', { x, y, 'font-size': size, class: cls, 'text-anchor': anchor, opacity }, str),
  // A message: a small labelled box in the topic colour.
  message(put, key, x, y, str, w, h, cls = '', opacity = 1) {
    put(key, 'rect', { x: -w / 2, y: -h / 2, width: w, height: h, rx: 5, class: 'msg ' + cls, transform: `translate(${x.toFixed(2)} ${y.toFixed(2)})`, opacity });
    put(key + 't', 'text', { y: h * 0.19, 'font-size': h * 0.6, class: 'msgt ' + cls, 'text-anchor': 'middle', transform: `translate(${x.toFixed(2)} ${y.toFixed(2)})`, opacity }, str);
  },
};
}

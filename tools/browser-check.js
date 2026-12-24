// Load on any page of the site, then run:
//   await checkSite()        the pages, search and chooser
//   await checkSite([0, 1])  every control and animation in those lessons
// Both use the current window size.
window.checkSite = async (only) => {
  const bad = [], wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
  const ok = (c, m) => { if (!c) bad.push(m); };
  const go = async (h) => {
    const old = $('main').firstElementChild; if (location.hash === '#' + h) return;
    location.hash = h;
    for (let i = 0; i < 100 && $('main').firstElementChild === old; i++) await wait(50);
    await wait(150);
  };
  const overflow = (n) => ok(document.documentElement.scrollWidth <= innerWidth, `${n}: page scrolls sideways (${document.documentElement.scrollWidth} > ${innerWidth})`);
  const hit = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
  const set = (e, v) => { e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); };
  const seekTo = (p, t) => set(p.querySelector('.seek'), t);
  const name = (s) => `"${s.replace(/\d+/g, 'N')}"`;
  // Looks at the whole timeline for messages covering text, text covering text, and text that is cut off or leaves its box.
  const sweep = (p, where) => {
    const found = new Set(), max = +p.querySelector('.seek').max;
    for (let t = 0; t < max; t += 0.25) {
      seekTo(p, t);
      const view = p.querySelector('.scene').getBoundingClientRect();
      const texts = [...p.querySelectorAll('.scene text:not(.msgt)')].filter((e) => e.textContent && +(e.getAttribute('opacity') ?? 1) > 0.1).map((e) => [e.textContent, e.getBoundingClientRect(), e.dataset.in]);
      const messages = [...p.querySelectorAll('.scene .msg, .scene [data-moves]')].filter((e) => +(e.getAttribute('opacity') ?? 1) > 0.1).map((e) => e.getBoundingClientRect());
      for (const m of messages) for (const [s, b] of texts) if (hit(m, b)) found.add(`message covers ${name(s)}`);
      texts.forEach(([s, b, box], i) => {
        if (b.left < view.left - 1 || b.right > view.right + 1 || b.bottom > view.bottom + 1) found.add(`${name(s)} is cut off`);
        const r = box && p.querySelector(`[data-box="${box}"]`)?.getBoundingClientRect();
        if (r && (b.left < r.left - 1 || b.right > r.right + 1 || b.bottom > r.bottom + 1)) found.add(`${name(s)} sticks out of its box`);
        for (const [s2, b2] of texts.slice(i + 1)) if (hit(b, b2)) found.add(`${name(s)} overlaps ${name(s2)}`);
      });
    }
    found.forEach((f) => bad.push(`${where}: ${f}`));
  };
  // A fingerprint of the whole animation, to see whether a control changes anything.
  const film = (p) => {
    const max = +p.querySelector('.seek').max; let out = p.querySelector('.pcode').textContent;
    for (let i = 0; i < 16; i++) { seekTo(p, max * i / 16); out += p.querySelector('.scene').innerHTML + p.querySelector('.caption').textContent; }
    return out;
  };

  const lesson = async (n, lang) => {
    await go('lesson-' + n); $(`header [data-lang=${lang}]`).click(); await wait(100);
    const at = `lesson ${n} ${lang}`, p = $('#scene'); overflow(at);
    if (!p) { bad.push(at + ': no animation'); return; }
    const press = (a) => p.querySelector(`[data-a=${a}]`).click(), cap = () => p.querySelector('.caption').textContent, seek = () => +p.querySelector('.seek').value;
    const param = (id) => p.querySelector(`[data-p=${id}]`), ids = [...p.querySelectorAll('[data-p]')].map((e) => [e.dataset.p, e.min, e.max, e.value]);
    const normal = film(p);
    for (const mode of ['normal', 'broken']) {
      if (mode === 'broken') { press('break'); ok(film(p) !== normal, at + ': break changes nothing'); }
      sweep(p, `${at} ${mode}`);
      for (const [id, min, max, was] of ids) {
        const films = [min, max].map((v) => { set(param(id), v); sweep(p, `${at} ${mode} ${id}=${v}`); return film(p); });
        ok(films[0] !== films[1], `${at} ${mode}: ${id} changes nothing`);
        set(param(id), was);
      }
    }
    press('break'); press('reset');
    ok(seek() === 0 && ids.every(([id, , , was]) => param(id).value === was), at + ': reset');
    const first = cap(); press('next'); press('next'); ok(cap() !== first, at + ': step forward'); press('back'); press('back'); ok(cap() === first, at + ': step back');
    press('play'); const before = seek(); await wait(400); ok(seek() > before, at + ': play does not move (is this browser tab hidden?)'); press('play'); press('reset');
    for (const b of $$('.tabs button')) { b.click(); for (const l of $$('.lines button')) { l.click(); ok($('.why').textContent.length > 40, `${at}: no explanation: ${l.textContent}`); } }
    for (const b of $$('.tree button')) { b.click(); ok($('.tree p').textContent.includes(b.dataset.about), at + ': file tree'); }
    ok($$('.quiz fieldset').length === 3, at + ': three questions');
    for (const f of $$('.quiz fieldset')) for (const b of f.querySelectorAll('button')) { b.click(); ok(f.querySelector('p').textContent.length > 20, at + ': quiz'); }
    $$('.lesson details').forEach((d) => { d.open = true; }); overflow(at + ', all open');
    ok(!/undefined(?! reference)|\[object/.test($('main').textContent), at + ': undefined text');
    let copied; navigator.clipboard.writeText = async (x) => { copied = x; };
    for (const c of $$('[data-copy]')) { c.click(); ok(copied === c.closest('figure').querySelector('pre').textContent, at + ': copy'); }
    delete navigator.clipboard.writeText;
    if (n === 10) {
      const look = () => p.querySelector('.scene').textContent;
      for (const v of [1, 5]) { set(param('queue'), v); set(param('work'), 1.5); set(param('rate'), 5); sweep(p, `${at} queue ${v}`); ok(/dropped/.test(look()), 'a full queue drops nothing'); }
      press('reset'); press('break'); seekTo(p, 37); ok(/nothing arrives/.test(look()), 'broken monitor still receives'); press('break');
    }
  };

  if (only) for (const n of only) for (const lang of ['cpp', 'py']) await lesson(n, lang);
  else {
    for (const h of ['home', 'course', 'choose', 'glossary', 'cheat-sheet', 'lesson-46']) {
      await go(h); ok($('main h1'), h + ' is empty'); overflow(h); ok(!/undefined(?! reference)|\[object/.test($('main').textContent), h + ': undefined text');
      if (h === 'home') sweep($('#robot'), 'home scene');
    }
    const known = new Set(COURSE.glossary.map((r) => r[0]));
    for (const n in LESSONS) for (const w of LESSONS[n].words) ok(known.has(w), `lesson ${n}: "${w}" is not in the glossary`);
    await go('lesson-10');
    const had = $('#finish').textContent; $('#finish').click(); ok($('#finish').textContent !== had, 'finish'); $('#finish').click();
    $('#open-search').click();
    for (const [s, want] of [['callback', 'callback'], ['lidar', '28'], ['zzzz', 'Nothing']]) { set($('#q'), s); ok($('#hits').textContent.includes(want), 'search ' + s); }
    $('#search').close();
    for (const [k, v] of [['yes', 'parameter'], ['no no', 'topic'], ['no yes yes', 'action'], ['no yes no', 'service']]) {
      await go('home'); await go('choose');
      k.split(' ').forEach((a) => $(`#chooser [data-v=${a}]`).click()); ok($('#chooser h2').textContent.includes(v), 'chooser ' + k);
    }
  }
  return { width: innerWidth, only, problems: [...new Set(bad)] };
};

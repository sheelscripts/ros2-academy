{
const C = window.COURSE, LESSONS = window.LESSONS;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const all = C.parts.flatMap((p) => p.lessons.map(([n, title]) => ({ n, title, part: p, ready: n in LESSONS })));
const written = all.filter((l) => l.ready);

// Saved in this browser only. Everything still works if storage is blocked.
const KEY = 'ros2zero';
let saved = { done: [], lang: 'py' };
try { saved = { ...saved, ...JSON.parse(localStorage.getItem(KEY)) }; } catch {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch {} };
const pick = (x) => (x && typeof x === 'object' && 'py' in x ? x[saved.lang] : x);

// ---------- Code colours ----------
const WORDS = {
  docker: 'FROM RUN COPY WORKDIR CMD ENV EXPOSE ENTRYPOINT', ini: '',
  py: 'import from class def self return if elif else try except finally pass for in while with as and or not None True False',
  cpp: 'include using namespace class public private void int float char const return if else this bool auto true false std rclcpp',
  bash: 'cd source mkdir docker ros2 colcon exit git gh echo ls cat rm cp mv pwd touch if then else fi for do done until exec set open bash python3 chmod sleep', cmake: '', xml: '',
};
const RULES = {
  py: /(#.*)|(f?'[^'\n]*'|f?"[^"\n]*")|\b(\d[\d.]*)\b|([A-Za-z_]\w*)/g,
  cpp: /(\/\/.*|\/\*.*?\*\/)|("[^"\n]*"|<\w+>(?=\s*$))|\b(\d[\w.]*)\b|([A-Za-z_]\w*)/gm,
  bash: /(#.*)|('[^']*'|"[^"]*")|(\B--?[\w-]+)|([A-Za-z_][\w]*)/g,
  docker: /(#.*)|('[^']*'|"[^"]*")|(\B--?[\w-]+)|([A-Za-z_]\w*)/g,
  ini: /(#.*)|(\[[^\]]*\])|\b(\d[\d.]*)\b|([A-Za-z_]\w*(?==))/g,
  yaml: /(#.*)|('[^']*'|"[^"]*")|\b(\d[\d.]*)\b|([A-Za-z_]\w*(?=:))/g,
  cmake: /(#.*)|("[^"]*")|\b(\d[\d.]*)\b|([A-Za-z_]\w*(?=\())/g,
  xml: /(<!--.*?-->)|("[^"]*")|(<\/?[\w?]+|\??>)|([A-Za-z_]\w*(?==))/g,
};
window.paint = (code, lang) => {
  const words = new Set((WORDS[lang] || '').split(' ')), rule = RULES[lang];
  if (!rule) return esc(code);
  let out = '', at = 0;
  for (const m of code.matchAll(rule)) {
    out += esc(code.slice(at, m.index)); at = m.index + m[0].length;
    const kind = m[1] ? 'co' : m[2] ? 'st' : m[3] ? 'nu' : lang === 'cmake' || lang === 'xml' || lang === 'ini' || lang === 'yaml' || words.has(m[4]) ? 'kw' : '';
    out += kind ? `<i class="${kind}">${esc(m[0])}</i>` : esc(m[0]);
  }
  return out + esc(code.slice(at));
};
const block = (code, lang, label, cls = '') => `<figure class="code ${cls}"><figcaption><span>${label}</span><button data-copy>Copy</button></figcaption><pre tabindex="0"><code>${paint(code.trimEnd(), lang)}</code></pre></figure>`;
const WHERE = { mac: 'Mac terminal', box: 'Container terminal' };
const both = (x) => (x && 'py' in x ? [...x.py, ...x.cpp] : x || []);
const notesFor = (L, f) => f.notes || (f.skip ? null : pick(L.notes));
const LANG = { py: 'Python', cpp: 'C++' };

// ---------- Pages ----------
const row = (l) => `<li class="${l.ready ? 'ready' : 'later'}"><span class="num">${l.n}</span>${l.ready
  ? `<a href="#lesson-${l.n}">${l.title}</a><span class="state">${saved.done.includes(l.n) ? 'Finished' : 'Ready'}</span>`
  : `<span>${l.title}</span><span class="state">Not written yet</span>`}</li>`;
const startLesson = () => written.find((l) => l.n === saved.last) || written.find((l) => !saved.done.includes(l.n)) || written[0];

const pages = {
  home() {
    const l = startLesson(), going = saved.last !== undefined;
    return { title: '', html: `
      <section class="hero"><div class="wrap">
        <div class="lead"><h1>Program a robot, starting from zero</h1>
          <div><p>Learn ROS 2, Gazebo, Docker and how to contribute to open robotics. Each lesson lets you see the idea move, then write the code yourself.</p>
          <a class="btn" href="#lesson-${l.n}">${going ? 'Continue' : 'Start'} with lesson ${l.n}: ${l.title.split(':')[0]}</a></div></div>
        <div id="robot"></div></div></section>
      <section class="wrap path"><h2>What you will be able to do</h2><ol>${C.parts.map((p) => `<li><h3>${p.name}</h3><p>${p.can}</p><span>${p.lessons.length === 1 ? 'Lesson' : 'Lessons'} ${p.lessons[0][0]}${p.lessons.length > 1 ? ` to ${p.lessons.at(-1)[0]}` : ''}</span></li>`).join('')}</ol>
      <p class="note">All ${all.length} lessons are written. <a href="#course">See the full course map</a></p></section>`,
    mount() { Player($('#robot'), SCENES.robot, { compact: true, loop: true, autoplay: true }); } };
  },
  course: () => ({ title: 'Course', html: `<div class="wrap page"><h1>Course map</h1>
      <p class="intro">You have finished ${saved.done.length} of ${all.length} lessons.</p>
      ${C.parts.map((p) => `<section class="part"><h2>${p.name}</h2><ul class="lessons">${p.lessons.map(([n]) => row(all.find((l) => l.n === n))).join('')}</ul></section>`).join('')}
      <section class="reset"><h2>Your progress</h2><p>Progress is saved only in this browser.</p><button id="wipe">Reset progress</button></section></div>`,
    mount() {
      $('#wipe').onclick = (e) => {
        if (!e.target.dataset.sure) { e.target.dataset.sure = 1; e.target.textContent = 'Click again to erase your progress'; return; }
        saved.done = []; delete saved.last; save(); show();
      };
    } }),
  choose: () => ({ title: 'Choose', html: `<div class="wrap page"><h1>Topic, service, action or parameter?</h1><p class="intro">Think of one thing your robot needs to communicate, then answer up to three questions.</p><div id="chooser" class="chooser" aria-live="polite"></div></div>`,
    mount() {
      const box = $('#chooser'), path = [];
      const ask = () => {
        const Q = C.questions[path.length];
        box.innerHTML = `<h2 tabindex="-1">${Q.q}</h2><p>${Q.hint}</p><div class="row"><button class="btn" data-v="yes">Yes</button><button class="btn" data-v="no">No</button>${path.length ? '<button data-v="back">Back</button>' : ''}</div>`;
      };
      const answer = (k) => {
        const r = C.kinds[k], l = all.find((x) => x.n === r.lesson);
        box.innerHTML = `<h2 tabindex="-1">Use ${/^[aeiou]/.test(k) ? 'an' : 'a'} <b class="c-${k}">${r.name}</b></h2><p>${r.why}</p><p><strong>Example:</strong> ${r.example}</p><h3>Why not something else?</h3><ul>${r.others.map((o) => `<li>${o}</li>`).join('')}</ul>
          <p>${l.ready ? `<a href="#lesson-${l.n}">Go to lesson ${l.n}: ${l.title}</a>` : `Lesson ${l.n} will cover this. It is not written yet.`}</p><div class="row"><button data-v="back">Back</button><button data-v="again">Start again</button></div>`;
      };
      box.onclick = (e) => {
        const v = e.target.dataset.v; if (!v) return;
        const Q = C.questions[path.length];
        if (v === 'again') path.length = 0; else if (v === 'back') path.pop();
        else if (Q[v]) { path.push(v); answer(Q[v]); $('h2', box).focus(); return; } else path.push(v);
        ask(); $('h2', box).focus();
      };
      ask();
    } }),
  glossary: () => ({ title: 'Glossary', html: `<div class="wrap page"><h1>Glossary</h1><p class="intro">Every term in one plain sentence or two.</p><dl class="terms">${C.glossary.map(([w, d, c]) => `<div id="term-${w.replace(/\W+/g, '-')}"><dt class="${c ? 'c-' + c : ''}">${w}</dt><dd>${d}</dd></div>`).join('')}</dl></div>` }),
  'cheat-sheet': () => ({ title: 'Cheat sheet', html: `<div class="wrap page"><h1>Cheat sheet</h1><p class="intro">All commands, code patterns and file trees of the course on one page.</p>
      ${written.filter((l) => LESSONS[l.n].cheat).map((l) => `<h2>${LESSONS[l.n].cheat.title}</h2><div class="cmds">${LESSONS[l.n].cheat.rows.map(([c, d, w = 'box']) => `<div>${block(c, 'bash', WHERE[w], w)}<p>${d}</p></div>`).join('')}</div>`).join('')}
      <h2>Every new terminal</h2>${block('docker exec -it robot-course bash', 'bash', WHERE.mac)}${block('source /opt/ros/jazzy/setup.bash\nsource /robot_ws/install/setup.bash', 'bash', WHERE.box)}
      <h2>After changing code</h2>${block('cd /robot_ws\ncolcon build\nsource install/setup.bash', 'bash', WHERE.box)}
      <h2>Look at topics</h2><div class="cmds">${[['ros2 topic list', 'Every topic that exists now'], ['ros2 topic info /distance', 'Its type, and how many nodes send and receive'], ['ros2 topic echo /distance', 'Print each message as it arrives'], ['ros2 topic hz /distance', 'Measure how many messages arrive per second'], ['ros2 topic pub --once /distance std_msgs/msg/Float32 "{data: 0.3}"', 'Send one message by hand']].map(([c, d]) => `<div>${block(c, 'bash', WHERE.box)}<p>${d}</p></div>`).join('')}</div>
      <h2>Every code pattern</h2><p>The blank skeleton of each lesson, in ${saved.lang === 'py' ? 'Python' : 'C++'} where there is a choice. Replace the words in capitals.</p>${written.filter((l) => LESSONS[l.n].skeleton).map((l) => { const k = pick(LESSONS[l.n].skeleton); return `<details><summary>${l.n}. ${l.title}</summary>${block(k.code, k.lang, k.label || (k.lang === 'py' ? 'Python' : 'C++'))}</details>`; }).join('')}
      <h2>Files in a package</h2>${tree(pick(LESSONS[10].tree))}
      <h2>Files in the whole project</h2>${tree(LESSONS[46].tree)}</div>`, mount: mountTree }),
};

const tree = (items) => `<div class="tree"><ul>${items.map(([d, name, state, about], i) => `<li style="--d:${d}"><button data-about="${esc(about)}" aria-pressed="${i === 0}"><code>${name}</code>${state === 'new' ? '<em class="new">new</em>' : state === 'changed' ? '<em class="chg">changed</em>' : state === 'made' ? '<em>made for you</em>' : ''}</button></li>`).join('')}</ul><p aria-live="polite"><strong><code>${items[0][1]}</code></strong><span>${items[0][3]}</span></p></div>`;
function mountTree() {
  $$('.tree').forEach((t) => t.onclick = (e) => {
    const b = e.target.closest('button'); if (!b) return;
    $$('button', t).forEach((x) => x.setAttribute('aria-pressed', x === b));
    $('p code', t).textContent = $('code', b).textContent; $('p span', t).textContent = b.dataset.about;
  });
}

// ---------- Lesson page ----------
const SECTIONS = ['The problem', 'An everyday comparison', 'See it move', 'When to use it', 'The files', 'The pattern to remember', 'The complete code', 'Line by line', 'Build and run', 'When it goes wrong', 'Your turn', 'Check yourself'];

function lessonPage(n) {
  const info = all.find((l) => l.n === n), i = all.indexOf(info), L = LESSONS[n];
  const nav = `<nav class="pn" aria-label="Lessons">${[all[i - 1], all[i + 1]].map((l, k) => l ? `<a href="#lesson-${l.n}"><span>${k ? 'Next' : 'Previous'}</span>${l.n}. ${l.title}${l.ready ? '' : '<small>Not written yet</small>'}</a>` : '<span></span>').join('')}</nav>`;
  if (!L) return { title: info.title, html: `<div class="wrap page"><h1>${info.title}</h1><p class="intro">Lesson ${n} is not written yet. It is planned for phase ${info.part.phase} of this site.</p><p><a class="btn" href="#lesson-${written[0].n}">Go to lesson ${written[0].n}, which is ready</a></p>${nav}</div>` };
  saved.last = n; save();
  const files = pick(L.files), lang = saved.lang, name = LANG[lang], explained = files.filter((f) => notesFor(L, f));
  const define = (w) => C.glossary.find((g) => g[0] === w);
  const sec = (k, html) => `<section data-sec="${k}"><h2 tabindex="-1">${SECTIONS[k]}</h2>${html}</section>`;
  return { title: info.title, html: `<div class="wrap lesson">
    <aside><nav aria-label="In this lesson"><ol>${SECTIONS.map((s, k) => `<li><button data-go="${k}">${s}</button></li>`).join('')}</ol></nav></aside>
    <article>
      <h1>${info.title}</h1><p class="intro">${L.goal}</p>
      <p class="note">Lesson ${n}, about ${L.minutes} minutes. ${L.needs}</p>
      <details class="words" open><summary>Words you need</summary><dl class="terms">${L.words.map(define).map(([w, d, c]) => `<div><dt class="${c ? 'c-' + c : ''}">${w}</dt><dd>${d}</dd></div>`).join('')}</dl></details>
      ${sec(0, L.problem)}
      ${sec(1, L.analogy + `<p><strong>Where the comparison breaks down.</strong> ${L.breaks}</p>`)}
      ${sec(2, `<p>Press Play, or step through at your own pace. ${L.sceneNote || ''}</p><div id="scene"></div>`)}
      ${sec(3, `<div class="two"><div><h3>${L.whenTitle || 'Use it when'}</h3><ul>${L.use.map((x) => `<li>${x}</li>`).join('')}</ul></div><div><h3>Choose something else when</h3><ul>${L.avoid.map((x) => `<li>${x}</li>`).join('')}</ul></div></div><p><strong>A common wrong choice.</strong> ${L.mistake}</p>${L.chooser ? '<p><a href="#choose">Not sure? Answer three questions</a></p>' : ''}`)}
      ${sec(4, `<p>Select a file to see what it is for.</p>${tree(pick(L.tree))}`)}
      ${sec(5, `<p>${L.patternNote || 'Replace the words in capitals.'}</p>${block(pick(L.skeleton).code, pick(L.skeleton).lang, pick(L.skeleton).label || `${name} pattern, not a complete program`)}`)}
      ${sec(6, `${pick(L.codeNote) ? `<p>${pick(L.codeNote)}</p>` : ''}
        ${L.primer ? `<details class="primer"><summary>New to ${name}? Read these ${pick(L.primer).length} ideas first</summary><dl>${pick(L.primer).map(([w, c, d]) => `<div><dt>${w}</dt><dd><code>${paint(c, lang)}</code>${d}</dd></div>`).join('')}</dl></details>` : ''}
        ${files.map((f) => `<h3>${f.role}</h3>${block(f.code, f.lang, f.path, 'long')}`).join('')}`)}
      ${sec(7, `<p>Select a line to see what it does, and what breaks without it. The arrow keys move up and down. ${L.lineNote || ''}</p><div class="explain"><div class="tabs" role="group" aria-label="File">${explained.map((f, k) => `<button data-f="${k}" aria-pressed="${!k}">${f.path.split('/').pop()}</button>`).join('')}</div><div class="lines"></div><div class="why" aria-live="polite"></div></div>`)}
      ${sec(8, `<p>Each command says where to type it. A <b>Mac terminal</b> is a normal Terminal window. A <b>container terminal</b> is one where you are already inside Docker.</p><ol class="steps">${pick(L.run).map((s) => `<li><p>${s.say}</p>${s.cmd ? block(s.cmd, 'bash', WHERE[s.where], s.where) : ''}${s.out ? `<p class="see">You should see something like this:</p><pre class="out" tabindex="0">${esc(s.out)}</pre>` : ''}${s.note ? `<p class="note">${s.note}</p>` : ''}</li>`).join('')}</ol>`)}
      ${sec(9, L.errors.map((e) => `<div class="err"><h3>${pick(e.msg)}</h3><p>${pick(e.cause)}</p>${e.fix ? block(pick(e.fix), pick(e.lang) || 'bash', pick(e.label) || WHERE[e.where || 'box'], e.where || 'box') : ''}${e.then ? `<p>${e.then}</p>` : ''}</div>`).join(''))}
      ${sec(10, `<p>${L.exercise.task}</p>${L.exercise.check ? `<p>${L.exercise.checkNote || 'Check your answer:'}</p>${block(pick(L.exercise.check), 'bash', WHERE[L.exercise.where || 'box'], L.exercise.where || 'box')}` : ''}${L.exercise.expect ? `<p class="see">You should see something like this:</p><pre class="out" tabindex="0">${esc(pick(L.exercise.expect))}</pre>` : ''}
        ${L.exercise.hints.map((h, k) => `<details><summary>Hint ${k + 1}</summary><p>${pick(h)}</p></details>`).join('')}
        <details><summary>Show the solution</summary>${pick(L.exercise.solution).map((f) => block(f.code, f.lang, f.path)).join('')}</details>`)}
      ${sec(11, `<div class="quiz">${L.quiz.map((q, k) => `<fieldset data-q="${k}"><legend>${q.q}</legend>${q.a.map(([a], j) => `<button data-a="${j}">${a}</button>`).join('')}<p aria-live="polite"></p></fieldset>`).join('')}</div>
        <button class="btn" id="finish"></button>`)}
      <section class="sources"><h2>Official sources</h2><ul>${L.sources.map(([t, u]) => `<li><a href="${u}" target="_blank" rel="noopener">${t}</a></li>`).join('')}</ul></section>${nav}
    </article></div>`,
  mount() {
    const player = Player($('#scene'), SCENES[L.scene], { lang });
    mountTree();
    $('.lesson aside').onclick = (e) => { if (e.target.dataset.go) goSection(+e.target.dataset.go); };
    let current;
    const explain = (k) => {
      const f = explained[k], notes = notesFor(L, f);
      $('.lines').innerHTML = f.code.trimEnd().split('\n').map((raw) => {
        const note = notes.findIndex((x) => (x[0][0] === ' ' ? raw : raw.trim()).startsWith(x[0]));
        return note >= 0 && raw.trim() ? `<button data-n="${note}" tabindex="-1">${paint(raw, f.lang)}</button>` : `<span>${paint(raw, f.lang) || ' '}</span>`;
      }).join('');
      current = notes;
      choose($$('.lines button').find((b) => /class /.test(b.textContent)) || $('.lines button'));
      $('.lines').scrollTop = 0;
    };
    const choose = (b) => {
      $$('.lines button').forEach((x) => { x.setAttribute('aria-pressed', x === b); x.tabIndex = x === b ? 0 : -1; });
      const x = current[b.dataset.n];
      $('.why').innerHTML = `<h3>What it does</h3><p>${x[1]}</p><h3>Without it</h3><p>${x[2]}</p>`;
    };
    $('.lines').onclick = (e) => { const b = e.target.closest('button'); if (b) choose(b); };
    $('.lines').onkeydown = (e) => {
      const d = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (!d) return;
      e.preventDefault();
      const bs = $$('.lines button'), b = bs[bs.indexOf(document.activeElement) + d];
      if (b) { choose(b); b.focus(); }
    };
    $('.tabs').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; $$('.tabs button').forEach((x) => x.setAttribute('aria-pressed', x === b)); explain(+b.dataset.f); };
    explain(0);
    $('.quiz').onclick = (e) => {
      const b = e.target.closest('button'); if (!b) return;
      const set = b.closest('fieldset'), a = L.quiz[set.dataset.q].a[b.dataset.a];
      $$('button', set).forEach((x) => x.className = x === b ? (a[2] ? 'right' : 'wrong') : '');
      $('p', set).textContent = (a[2] ? '' : 'Not quite. ') + a[1];
    };
    const fin = $('#finish'), label = () => { fin.textContent = saved.done.includes(n) ? 'Finished. Mark as not finished' : 'Mark this lesson as finished'; };
    fin.onclick = () => { saved.done = saved.done.includes(n) ? saved.done.filter((x) => x !== n) : [...saved.done, n]; save(); label(); };
    label();
    const spy = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) $$('.lesson aside button').forEach((b) => b.toggleAttribute('data-here', b.dataset.go === e.target.dataset.sec)); }), { rootMargin: '-20% 0px -70% 0px' });
    $$('[data-sec]').forEach((s) => spy.observe(s));
  } };
}
function goSection(k) { const h = $(`[data-sec="${k}"] h2`); if (h) { h.scrollIntoView(); h.focus({ preventScroll: true }); } }

// ---------- Routing ----------
function show(keep) {
  const id = location.hash.slice(1) || 'home', m = id.match(/^lesson-(\d+)$/), y = scrollY;
  if (id === 'main') return;
  const page = m && all.some((l) => l.n === +m[1]) ? lessonPage(+m[1]) : (pages[id] || pages.home)();
  $('main').innerHTML = page.html;
  document.title = page.title ? `${page.title} | ROS 2 from zero` : 'ROS 2 from zero';
  $$('header nav a').forEach((a) => a.hash === '#' + id || (m && a.hash === '#course') ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  page.mount?.();
  if (keep !== true) { scrollTo(0, 0); if (keep) $('main').focus({ preventScroll: true }); } else scrollTo(0, y);
}
addEventListener('hashchange', show);

// ---------- Header ----------
const syncLang = () => $$('[data-lang]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.lang === saved.lang));
$('header .seg').onclick = (e) => {
  const l = e.target.dataset.lang; if (!l || l === saved.lang) return;
  // Python and C++ pages differ in length, so return to the same section rather than the same pixel.
  const here = $$('[data-sec]').findLast((s) => s.getBoundingClientRect().top < innerHeight * 0.4);
  const top = here?.getBoundingClientRect().top;
  saved.lang = l; save(); syncLang(); show(true);
  if (here) scrollBy(0, $(`[data-sec="${here.dataset.sec}"]`).getBoundingClientRect().top - top);
};
const dark = () => (document.documentElement.dataset.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')) === 'dark';
const syncTheme = () => { $('#theme').textContent = dark() ? 'Light mode' : 'Dark mode'; };
$('#theme').onclick = () => { saved.theme = document.documentElement.dataset.theme = dark() ? 'light' : 'dark'; save(); syncTheme(); };
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', syncTheme);

document.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-copy]'); if (!b) return;
  const pre = $('pre', b.closest('figure'));
  try { await navigator.clipboard.writeText(pre.textContent); b.textContent = 'Copied'; }
  catch { getSelection().selectAllChildren(pre); b.textContent = 'Selected: press ⌘C'; }
  setTimeout(() => { b.textContent = 'Copy'; }, 1800);
});

// ---------- Search ----------
const plain = (h) => { const d = document.createElement('div'); d.innerHTML = h; return d.textContent.replace(/\s+/g, ' ').trim(); };
const index = [
  ...all.map((l) => ({ t: `${l.n}. ${l.title}`, d: l.ready ? l.part.name : 'Not written yet', to: `lesson-${l.n}`, x: '' })),
  ...C.glossary.map(([w, d]) => ({ t: w, d, to: 'glossary', el: 'term-' + w.replace(/\W+/g, '-'), x: '' })),
  ...written.flatMap((l) => {
    const L = LESSONS[l.n];
    return [[0, L.problem], [1, L.analogy + L.breaks], [3, [...L.use, ...L.avoid, L.mistake].join(' ')], [4, both(L.tree).map((r) => r[1] + ' ' + r[3]).join(' ')],
      [6, both(L.files).map((f) => esc(f.code)).join(' ')], [7, [...both(L.notes), ...both(L.files).flatMap((f) => f.notes || [])].map((r) => esc(r.join(' '))).join(' ')], [8, both(L.run).map((r) => esc(`${r.say} ${r.cmd || ''} ${r.note || ''}`)).join(' ')],
      [9, L.errors.map((e) => esc(JSON.stringify([e.msg, e.cause]))).join(' ')], [10, L.exercise.task]]
      .map(([k, h]) => ({ t: SECTIONS[k], d: `Lesson ${l.n}: ${l.title}`, to: `lesson-${l.n}`, sec: k, x: plain(h) }));
  }),
];
const dlg = $('#search'), q = $('#q'), hits = $('#hits');
const find = () => {
  const s = q.value.trim().toLowerCase();
  const found = s ? index.map((r) => ({ r, w: r.t.toLowerCase().includes(s) ? 0 : r.d.toLowerCase().includes(s) ? 1 : r.x.toLowerCase().includes(s) ? 2 : 9 })).filter((f) => f.w < 9).sort((a, b) => a.w - b.w).slice(0, 12) : [];
  hits.replaceChildren(...(s && !found.length ? [Object.assign(document.createElement('li'), { textContent: 'Nothing found. Try a shorter word, such as “topic” or “build”.' })] : found.map(({ r }) => {
    const li = document.createElement('li'), a = document.createElement('a'), b = document.createElement('b'), p = document.createElement('span');
    a.href = '#' + r.to; b.textContent = r.t;
    const at = r.x.toLowerCase().indexOf(s);
    p.textContent = r.d + (at >= 0 ? `: …${r.x.slice(Math.max(0, at - 30), at + 60)}…` : '');
    a.append(b, p); li.append(a);
    a.onclick = (e) => {
      e.preventDefault(); dlg.close();
      if (location.hash !== a.hash) { history.pushState(null, '', a.hash); show(); }
      if (r.sec !== undefined) goSection(r.sec); else if (r.el) document.getElementById(r.el).scrollIntoView({ block: 'center' });
    };
    return li;
  })));
};
const openSearch = () => { q.value = ''; find(); dlg.showModal(); };
$('#open-search').onclick = openSearch;
q.oninput = find;
$('form', dlg).onsubmit = (e) => { if (e.submitter && document.activeElement === q && hits.querySelector('a')) { e.preventDefault(); hits.querySelector('a').click(); } };
addEventListener('popstate', () => show());
addEventListener('keydown', (e) => { if (e.key === '/' && !dlg.open && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); openSearch(); } });
dlg.onclick = (e) => { if (e.target === dlg) dlg.close(); };

syncLang(); syncTheme(); show(true);
}

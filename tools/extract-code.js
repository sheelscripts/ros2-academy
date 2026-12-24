// Writes a lesson's code to a folder, so the code on the site is the code that gets tested.
// Usage: node tools/extract-code.js 10 /some/empty/folder [--solution]
const fs = require('fs'), path = require('path'), vm = require('vm');
const [id, out, solution] = process.argv.slice(2);
const window = { LESSONS: {} };
const read = (f) => fs.readFileSync(path.join(__dirname, '../content', f), 'utf8');
vm.runInNewContext(read('shared.js').replace('window.ROS', 'var ROS') + read(`lesson-${id}.js`), { window, LESSONS: window.LESSONS, Story: (s) => s, SCENES: {} });
const lesson = window.LESSONS[id];
const pick = (x, lang) => (x && 'py' in x ? x[lang] : x || []);
for (const lang of ['py', 'cpp']) {
  // Every code line needs an explanation, apart from blank lines and lone brackets.
  for (const f of pick(lesson.files, lang).filter((f) => !f.skip))
    for (const line of f.code.split('\n').map((l) => l.trim()))
      if (line && !/^[{}\[\](),]+;?$/.test(line) && !(f.notes || pick(lesson.notes, lang)).some((n) => line.startsWith(n[0].trim())))
        throw new Error(`No explanation for "${line}" in ${f.path}`);
  for (const f of [...pick(lesson.files, lang), ...(solution ? pick(lesson.exercise.solution, lang).filter((f) => !f.skipFile) : [])]) {
    const to = path.join(out, f.path.replace('~/', ''));
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.writeFileSync(to, f.code);
  }
}

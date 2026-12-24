// Turns a short description into a scene for Player. def.build(params, broken, narrow, lang) returns:
//   items: { id: {t:'box'|'tok'|'txt'|'line', ...where it starts} }   coordinates are in the units of def.size
//   steps: [{ len, text, hot, do: [[delay, id, changes, seconds]] }]   numbers glide, everything else switches
//   t:'fn' items draw themselves: draw(put, state, id, time, narrow), where state holds the gliding numbers
//   breakAt, live: the step to jump to after "Break it", and after moving a slider
{
const { ease } = Draw;
window.SCENES = window.SCENES || {};
window.LESSONS = window.LESSONS || {};
const list = (x) => (x === undefined || x === '' ? [] : Array.isArray(x) ? x : [x]);

window.Story = (def) => ({
  ...def,
  build(p, broken, narrow, lang) {
    const s = def.build(p, broken, narrow, lang), changes = {};
    let at = 0;
    for (const id in s.items) changes[id] = [];
    const steps = s.steps.map((step) => {
      for (const [delay, id, to, secs = 0.8] of step.do || []) {
        if (!changes[id]) throw new Error(`${def.label}: no item called ${id}`);
        changes[id].push({ at: at + delay, to, secs });
      }
      const out = { at, text: step.text, hot: step.hot };
      at += step.len;
      return out;
    });
    for (const id in changes) changes[id].sort((a, b) => a.at - b.at);
    return { duration: at, steps, items: s.items, changes, liveAt: Math.min(s.live ?? 1, steps.length - 1), breakAt: s.breakAt ?? 1 };
  },
  draw(put, t, m, narrow) {
    const F = narrow ? 13 : 17, small = narrow ? 12 : 14.5;
    for (const id in m.items) {
      const s = { o: 1, c: '', ...m.items[id] };
      for (const { at, to, secs } of m.changes[id]) {
        if (t < at) break;
        const k = ease((t - at) / secs);
        for (const key in to) s[key] = typeof to[key] === 'number' && typeof s[key] === 'number' ? s[key] + (to[key] - s[key]) * k : to[key];
      }
      if (s.o < 0.01) continue;
      const o = +s.o.toFixed(3);
      if (s.t === 'fn') s.draw(put, s, id, t, narrow);
      if (s.t === 'line') put('<' + id, 'path', { d: 'M' + s.pts.map((q) => q.join(' ')).join('L'), class: 'link ' + s.c, opacity: o });
      if (s.t === 'txt') put(id, 'text', { x: s.x, y: s.y, 'font-size': s.big ? F : small, 'text-anchor': s.a || 'middle', class: s.c, opacity: o }, s.text);
      if (s.t === 'tok') {
        const h = narrow ? 21 : 27, w = s.w || s.text.length * h * 0.36 + 14;
        Draw.message(put, '>' + id, s.x, s.y, s.text, w, h, s.c, o);
      }
      if (s.t === 'box') {
        const subs = list(s.sub), left = s.a === 'start', tx = left ? s.x + F * 0.8 : s.x + s.w / 2;
        put((s.under ? '<' : '') + id, 'rect', { x: s.x, y: s.y, width: s.w, height: s.h, rx: 8, class: 'thing ' + s.c, opacity: o, 'data-box': id });
        const on = s.c === 'here' ? ' onhere' : '';
        const top = subs.length || s.top ? s.y + F * 1.55 : s.y + s.h / 2 + F * 0.35;
        if (s.title) put(id + ':t', 'text', { x: tx, y: top, 'font-size': F, 'text-anchor': left ? 'start' : 'middle', class: 'strong ' + (s.c === 'bad' ? 'bad' : '') + on, opacity: o, 'data-in': id }, s.title);
        subs.forEach((line, i) => put(`${id}:${i}`, 'text', { x: tx, y: top + (i + (s.title ? 1 : 0)) * small * 1.5, 'font-size': small, 'text-anchor': left ? 'start' : 'middle', class: (s.mono ? 'mono' : 'soft') + on, opacity: o, 'data-in': id }, line));
      }
    }
  },
});
}

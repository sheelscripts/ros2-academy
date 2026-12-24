// Draws the course robot for the lessons about frames, models and simulation. Sizes are the real ones, in metres.
// x, y: where base_link is on the screen. a: heading in radians, counter-clockwise. k: pixels per metre.
{
const at = (x, y, a, k) => `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${(-a * 180 / Math.PI).toFixed(2)}) scale(${k})`;
const box = (x, y, w, h) => `M${x} ${y}h${w}v${h}h${-w}z`;
const disc = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;
const part = (put, key, d, cls, transform, opacity, moves) => { if (opacity > 0.01) put(key, 'path', { d, class: 'thing ' + cls, transform, opacity: +opacity.toFixed(3), 'vector-effect': 'non-scaling-stroke', ...(moves ? { 'data-moves': 1 } : {}) }); };
window.Rover = {
  // From above. ly, ry: sideways position of the wheels. cx: position of the caster.
  top(put, key, x, y, a, k, { o = 1, c = 'nd', body = 1, wheels = 1, caster = 0, laser = 1, ly = 0.12, ry = -0.12, cx = -0.2, moves = true } = {}) {
    const T = at(x, y, a, k);
    part(put, key + 'body', box(-0.23, -0.1, 0.3, 0.2), c, T, o * body, moves);
    part(put, key + 'lw', box(-0.05, -ly - 0.015, 0.1, 0.03), c, T, o * wheels);
    part(put, key + 'rw', box(-0.05, -ry - 0.015, 0.1, 0.03), c, T, o * wheels);
    part(put, key + 'ca', disc(cx, 0, 0.02), c, T, o * caster);
    part(put, key + 'la', disc(0, 0, 0.03), c, T, o * laser);
  },
  // From the left side. y is the height of the wheel axle on the screen. cz: height of the caster. turn: angle of the wheel.
  side(put, key, x, y, k, { a = 0, o = 1, c = 'nd', r = 0.05, cz = -0.03, turn = 0, wheel = 1, laser = 1, moves = false } = {}) {
    const T = at(x, y, a, k);
    part(put, key + 'body', box(-0.23, -0.07, 0.3, 0.08), c, T, o, moves);
    part(put, key + 'la', box(-0.03, -0.11, 0.06, 0.04), c, T, o * laser);
    part(put, key + 'ca', disc(-0.2, -cz, 0.02), c, T, o);
    part(put, key + 'wh', disc(0, 0, r), c, T, o * wheel);
    part(put, key + 'sp', `M0 0L${(r * Math.sin(turn)).toFixed(4)} ${(-r * Math.cos(turn)).toFixed(4)}`, c, T, o * wheel);
  },
  // The two directions of a frame, seen from above: x is the long arrow, y the short line.
  axes(put, key, x, y, a, size, o = 1, c = '') {
    if (o < 0.01) return;
    const X = [x + size * Math.cos(a), y - size * Math.sin(a)], Y = [x - size * 0.6 * Math.sin(a), y - size * 0.6 * Math.cos(a)];
    const tip = (b) => `${(X[0] - 9 * Math.cos(a + b)).toFixed(1)} ${(X[1] + 9 * Math.sin(a + b)).toFixed(1)}`;
    put(key, 'path', { d: `M${Y.map((v) => v.toFixed(1)).join(' ')}L${x} ${y}L${X.map((v) => v.toFixed(1)).join(' ')}M${tip(0.5)}L${X.map((v) => v.toFixed(1)).join(' ')}L${tip(-0.5)}`, class: 'link ' + c, opacity: +o.toFixed(3) });
  },
  line(put, key, pts, c = '', o = 1) { if (o > 0.01) put(key, 'path', { d: 'M' + pts.map((p) => p.map((v) => v.toFixed(1)).join(' ')).join('L'), class: 'link ' + c, opacity: +o.toFixed(3) }); },
  text(put, key, x, y, str, narrow, c = '', o = 1, anchor = 'middle') { if (o > 0.01) Draw.text(put, key, +x.toFixed(1), +y.toFixed(1), str, narrow ? 12 : 14.5, c, anchor, +o.toFixed(3)); },
};
}

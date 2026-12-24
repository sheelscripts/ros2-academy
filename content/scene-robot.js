{
const { ease, out, along, text, message, clamp } = Draw;
const HOP = 0.45, HALT = 5.9, LIFT = 7.4, GO = 9.4, END = 13; // the robot halts and goes only when a /stop message arrives
const WIDE = { font: 18, small: 16, floor: 330, k: 1, x0: 40, m: 240, nodes: [[24, 24, 196, 56], [402, 24, 196, 56], [780, 24, 196, 56]], msg: [46, 28] };
const NARROW = { font: 13.5, small: 13, floor: 318, k: 0.56, x0: 8, m: 80, nodes: [[4, 10, 124, 44], [252, 10, 124, 44], [252, 118, 124, 44]], msg: [36, 22] };

// Metres left to the box. The robot rolls at 0.3 m/s until it hears "stop".
const left0 = (t) => t < HALT ? 1.9 - 0.3 * t : 0.13 - 0.03 * out((t - HALT) / 0.3);
const rolled = (t) => 1.9 - left0(t) + (t > GO ? 0.24 * (t - GO) ** 2 : 0);
const metres = (t) => t < LIFT + 0.5 ? left0(t) : 3;

SCENES.robot = {
  label: 'A robot drives towards a box. Its sensor node publishes the distance, the safety node publishes stop, and the wheels stop.',
  size: { wide: [1000, 344], narrow: [380, 330] },
  build: () => ({ duration: END, steps: [
    { at: 0, text: 'distance_sensor measures how far away the box is, and publishes it on /distance.' },
    { at: 4.9, text: 'The box is too close, so safety_stop publishes True on /stop. The wheels hear it, and the robot stops.' },
    { at: LIFT, text: 'The box is gone. safety_stop publishes False, and the robot drives on.' },
  ] }),
  draw(put, t, m, narrow) {
    const L = narrow ? NARROW : WIDE, k = L.k, floor = L.floor;
    put('<floor', 'path', { d: `M-2000 ${floor}H4000`, class: 'floor' });

    // Nodes, and the topics between them
    const N = L.nodes, right = (n) => [n[0] + n[2], n[1] + n[3] / 2], left = (n) => [n[0], n[1] + n[3] / 2];
    const paths = [[right(N[0]), left(N[1])], narrow ? [[N[1][0] + N[1][2] / 2, N[1][1] + N[1][3]], [N[2][0] + N[2][2] / 2, N[2][1]]] : [right(N[1]), left(N[2])]];
    ['distance_sensor', 'safety_stop', 'wheels'].forEach((n, i) => {
      const [x, y, w, h] = N[i];
      put('n' + i, 'rect', { x, y, width: w, height: h, rx: 9, class: 'node' });
      text(put, 'nt' + i, x + w / 2, y + h / 2 + L.font * 0.35, n, L.font, 'strong');
    });
    ['/distance', '/stop'].forEach((n, i) => {
      const [a, b] = paths[i];
      put('<p' + i, 'path', { d: `M${a}L${b}`, class: 'wire' });
      if (narrow && i) text(put, 'tn1', a[0] - 26, (a[1] + b[1]) / 2 + 5, n, L.small, 'topicname', 'end');
      else text(put, 'tn' + i, (a[0] + b[0]) / 2, a[1] - L.msg[1] * 0.75, n, L.small, 'topicname');
    });
    const trip = (i) => [along(paths[i], 0.09), along(paths[i], 0.91)]; // keeps messages off the node names
    const stopped = (s) => metres(s) < 0.5;
    for (let s = 0; s < END; s += 0.5) {
      const a = (t - s) / HOP, b = (t - s - HOP) / HOP;
      if (a > 0 && a < 1) message(put, `>a${s}`, ...along(trip(0), ease(a)), metres(s).toFixed(1), ...L.msg);
      if (b > 0 && b < 1) message(put, `>b${s}`, ...along(trip(1), ease(b)), stopped(s) ? 'True' : 'False', L.msg[0] + 6, L.msg[1], stopped(s) ? 'alarm' : '');
    }

    // The box, lifted away once the robot has stopped
    const lift = ease((t - LIFT) / 0.9), W = 118 * k, bx = L.x0 + 232 * k + 1.9 * L.m + 6 * k;
    if (lift < 1) {
      const by = floor - W - lift * 120 * k, o = 1 - clamp(lift * 1.3 - 0.3);
      put('box', 'rect', { x: bx, y: by, width: W, height: W, rx: 4, class: 'carton', opacity: o });
      put('boxs', 'path', { d: `M${bx + W * 0.72} ${by}h${W * 0.28}v${W}h${-W * 0.28}z`, class: 'cartonshade', opacity: o });
      put('boxt', 'path', { d: `M${bx + W * 0.4} ${by}h${W * 0.16}v${W * 0.36}h${-W * 0.16}z`, class: 'tape', opacity: o });
    }

    // The robot
    const x = L.x0 + rolled(t) * L.m, enter = out(t / 0.5), at = (dx, dy) => `translate(${(x + dx * k).toFixed(2)} ${(floor + dy * k).toFixed(2)}) scale(${k})`;
    const halt = t >= HALT && t < GO, reach = lift < 0.3 ? Math.max(0, (bx - x) / k - 232) : 300;
    put('<beam', 'path', { d: `M0 0L${reach} -26V26z`, class: 'beam', transform: at(232, -72), opacity: enter });
    put('shadow', 'ellipse', { cx: 116, cy: 2, rx: 124, ry: 7, class: 'shadow', transform: at(0, 0), opacity: enter });
    put('mast', 'path', { d: 'M74 -118V-166', class: 'mast', transform: at(0, 0), opacity: enter });
    put('lamp', 'circle', { r: 11, cy: -172, cx: 74, class: halt ? 'lamp on' : 'lamp', transform: at(0, 0), opacity: enter });
    put('body', 'path', { d: 'M22 -34V-96Q22 -118 44 -118H176Q196 -118 204 -100L216 -72V-34Q216 -28 210 -28H28Q22 -28 22 -34Z', class: 'body', transform: at(0, 0), opacity: enter });
    put('panel', 'path', { d: 'M22 -58H216V-34Q216 -28 210 -28H28Q22 -28 22 -34Z', class: 'bumper', transform: at(0, 0), opacity: enter });
    put('eye', 'rect', { x: 212, y: -84, width: 20, height: 24, rx: 5, class: 'eye', transform: at(0, 0), opacity: enter });
    put('vent', 'path', { d: 'M48 -98h52M48 -86h52M48 -74h52', class: 'vent', transform: at(0, 0), opacity: enter });
    [64, 174].forEach((wx, i) => {
      const turn = (rolled(t) * L.m / k / 32) * 57.3;
      put('wh' + i, 'circle', { r: 32, class: 'wheel', transform: at(wx, -32), opacity: enter });
      put('sp' + i, 'path', { d: 'M-17 0H17M0 -17V17', class: 'spoke', transform: at(wx, -32) + ` rotate(${turn.toFixed(1)})`, opacity: enter });
      put('hub' + i, 'circle', { r: 6, class: 'hub', transform: at(wx, -32), opacity: enter });
    });
  },
};
}

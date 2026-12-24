{
const { ease, out, along, text, message, clamp } = Draw;
const FLIGHT = 0.9, LIVE = 23, END = 38;
const WIDE = {
  font: 17, small: 14, msg: [40, 25], slot: 42,
  pub: [16, 150, 200, 100], rail: [330, 185, 190, 30], label: [425, 166], type: [425, 242],
  subs: [[660, 22, 284, 150], [660, 250, 284, 150]], stray: [585, 48],
};
const NARROW = {
  font: 14, small: 12, msg: [27, 20], slot: 29,
  pub: [95, 8, 170, 78], rail: [167, 130, 26, 90], label: [204, 172], type: [204, 192],
  subs: [[4, 300, 170, 130], [186, 300, 170, 130]], stray: [60, 258],
};

// Works out, for one subscriber, when each message waits, runs or is dropped.
function listen(msgs, size, work) {
  const waiting = [], all = []; let freeAt = 0;
  const startNext = (now) => { while (waiting.length && freeAt <= now) { const m = waiting.shift(); m.start = Math.max(freeAt, m.arrive); m.end = freeAt = m.start + work; } };
  for (const m of msgs) {
    const mine = { ...m, start: Infinity, end: Infinity, drop: Infinity };
    startNext(mine.arrive);
    all.push(mine);
    if (waiting.length === size) waiting.shift().drop = mine.arrive;
    waiting.push(mine);
    startNext(mine.arrive);
  }
  startNext(Infinity);
  return all;
}

window.SCENES = window.SCENES || {};
SCENES.topics = {
  label: 'distance_sensor publishes messages on the topic /distance. obstacle_monitor and safety_stop each receive a copy.',
  size: { wide: [960, 416], narrow: [360, 438] },
  params: [
    { id: 'rate', label: 'Messages per second', min: 1, max: 5, step: 1, value: 2, format: (v) => `${v}` },
    { id: 'queue', label: 'Queue size in obstacle_monitor', min: 1, max: 5, step: 1, value: 3, format: (v) => `${v}` },
    { id: 'work', label: 'Time obstacle_monitor needs per message', min: 0.1, max: 1.5, step: 0.1, value: 0.2, format: (v) => `${v.toFixed(1)} s` },
  ],
  code(p, broken, lang) {
    const name = broken ? 'distnace' : 'distance', slow = p.work > 0.2;
    return lang === 'py' ? [
      '# distance_sensor.py',
      "self.publisher = self.create_publisher(Float32, 'distance', 10)",
      `self.timer = self.create_timer(${1 / p.rate === 0.5 ? '0.5' : +(1 / p.rate).toFixed(2)}, self.send_distance)`,
      'msg = Float32()',
      'msg.data = self.distance',
      'self.publisher.publish(msg)',
      '',
      '# obstacle_monitor.py',
      'self.subscription = self.create_subscription(',
      `    Float32, '${name}', self.on_distance, ${p.queue})`,
      'def on_distance(self, msg):',
      slow ? `    time.sleep(${p.work.toFixed(1)})  # slow work` : "    self.get_logger().info(f'Clear: {msg.data:.2f} m')",
    ] : [
      '// distance_sensor.cpp',
      'publisher_ = create_publisher<Float32>("distance", 10);',
      `timer_ = create_wall_timer(${Math.round(1000 / p.rate)}ms, [this]() {send_distance();});`,
      'Float32 msg;',
      'msg.data = distance_;',
      'publisher_->publish(msg);',
      '',
      '// obstacle_monitor.cpp',
      'subscription_ = create_subscription<Float32>(',
      `  "${name}", ${p.queue}, [this](const Float32 & msg) {on_distance(msg);});`,
      'void on_distance(const Float32 & msg) {',
      slow ? `  std::this_thread::sleep_for(${Math.round(p.work * 1000)}ms);  // slow work` : '  RCLCPP_INFO(get_logger(), "Clear: %.2f m", msg.data);',
    ];
  },
  build(p, broken) {
    const steps = [
      { at: 0, hot: [1], text: 'distance_sensor starts. It announces: “I will publish decimal numbers on a topic called distance.”' },
      { at: 3.5, hot: [8, 9], text: broken ? 'obstacle_monitor starts, but its code says distnace. Two letters are swapped, and ROS 2 accepts it without complaint.' : 'Two more nodes start. Each one says which topic it wants, and which function to run when a message arrives.' },
      { at: 7.5, hot: broken ? [9] : [1, 9], text: broken ? 'ROS 2 connects only names that match exactly. safety_stop is connected. obstacle_monitor waits on a topic where nobody speaks.' : 'ROS 2 sees that the names and types match, and connects them. The sensor code never mentions its listeners.' },
      { at: 11, hot: [2, 3, 4], text: 'The timer fires. The sensor makes a message and puts the reading inside: 2.0 metres.' },
      { at: 14, hot: [5], text: broken ? 'publish() sends the message. Only safety_stop gets a copy.' : 'publish() sends the message once. ROS 2 delivers a copy to every subscriber.' },
      { at: 17, hot: [9], text: broken ? 'obstacle_monitor’s queue stays empty. There is no error anywhere, which is what makes this mistake hard to find.' : 'Each copy lands in that subscriber’s own queue, a waiting line for messages.' },
      { at: 19.5, hot: [10, 11], text: broken ? 'on_distance never runs in obstacle_monitor, so it never prints a warning.' : 'spin() takes the message out of the queue and calls on_distance with it. This is the callback.' },
      { at: LIVE, hot: broken ? [9] : [2, 5, 10, 11], text: broken ? 'To find this mistake, run: ros2 topic info /distnace. It reports 0 publishers, so the name must be wrong.' : 'Now it repeats. Make obstacle_monitor slower and watch its queue fill: the oldest messages are dropped, while safety_stop carries on.' },
    ];
    const msgs = [{ sent: 14.2, arrive: 16.6, value: 2 }];
    for (let i = 0, v = 1.9; LIVE + i / p.rate < END - 0.2; i++) {
      const sent = LIVE + 0.1 + i / p.rate;
      msgs.push({ sent, arrive: sent + FLIGHT, value: v });
      v = v - 0.1 < 0.19 ? 2 : v - 0.1;
    }
    const intro = { ...msgs[0], start: 19.8, end: 22.4, drop: Infinity };
    const rest = msgs.slice(1);
    return {
      duration: END, steps, liveAt: 7, breakAt: 1, msgs, broken, p,
      subs: [broken ? [] : [intro, ...listen(rest, p.queue, p.work)], [intro, ...listen(rest, 3, 0.12)]],
    };
  },
  draw(put, t, m, narrow) {
    const L = narrow ? NARROW : WIDE, f = L.font, [mw, mh] = L.msg;
    const [px, py, pw, ph] = L.pub, [rx, ry, rw, rh] = L.rail;
    const railIn = narrow ? [rx + rw / 2, ry] : [rx, ry + rh / 2], railOut = narrow ? [rx + rw / 2, ry + rh] : [rx + rw, ry + rh / 2];
    const from = narrow ? [px + pw / 2, py + ph] : [px + pw, py + ph / 2];
    const joined = out((t - 7.8) / 1.2), started = t >= 11.4;

    // The publisher
    put('pub', 'rect', { x: px, y: py, width: pw, height: ph, rx: 10, class: 'node' });
    text(put, 'pubn', px + pw / 2, py + f * 1.8, 'distance_sensor', f, 'strong');
    const next = m.msgs.find((x) => x.sent > t), prev = m.msgs.findLast((x) => x.sent <= t);
    text(put, 'pubs', px + pw / 2, py + f * 3.3, t < 11 ? 'publisher' : `sent ${m.msgs.filter((x) => x.sent <= t).length}`, L.small, 'soft');
    if (started) { // The timer, filling up to the next message
      const a = prev ? prev.sent : 11.4, k = next ? clamp((t - (next === m.msgs[1] ? LIVE : a)) / (next.sent - (next === m.msgs[1] ? LIVE : a))) : 0;
      put('tmb', 'rect', { x: px + 20, y: py + ph - 18, width: pw - 40, height: 6, rx: 3, class: 'track' });
      put('tm', 'rect', { x: px + 20, y: py + ph - 18, width: pw - 40, height: 6, rx: 3, class: 'fillnode', transform: `translate(${(px + 20) * (1 - k)} 0) scale(${k} 1)` });
    }

    // The topic
    const topic = out((t - 1) / 0.8);
    if (topic) {
      put('<w0', 'path', { d: `M${from}L${railIn}`, class: 'wire', opacity: topic });
      put('<rail', 'rect', { x: rx, y: ry, width: rw, height: rh, rx: Math.min(rw, rh) / 2, class: 'topic', opacity: topic });
      const anchor = narrow ? 'start' : 'middle';
      text(put, 'tn', ...L.label, '/distance', f, 'topicname', anchor, topic);
      text(put, 'tt', ...L.type, 'Float32', L.small, 'soft', anchor, topic);
    }

    // The subscribers
    ['obstacle_monitor', 'safety_stop'].forEach((name, s) => {
      const k = out((t - 3.8 - s * 0.35) / 0.7); if (!k) return;
      const [x, y, w, h] = L.subs[s], lost = m.broken && s === 0, size = s ? 3 : m.p.queue, qy = y + f * 2.6, step = L.slot;
      const entry = narrow ? [x + w / 2, y - 4] : [x, qy + mh / 2], slotX = (i) => x + 14 + i * step + mw / 2 + 2;
      put('sub' + s, 'rect', { x, y, width: w, height: h, rx: 10, class: 'node' + (lost && t > 7.5 ? ' off' : ''), opacity: k });
      text(put, 'subn' + s, x + 14, y + f * 1.6, name, f, 'strong', 'start', k);
      for (let i = 0; i < size; i++) put(`slot${s}${i}`, 'rect', { x: slotX(i) - mw / 2 - 1, y: qy - 1, width: mw + 2, height: mh + 2, rx: 6, class: 'slot', opacity: k });
      if (joined && !lost) put('<w' + s + 1, 'path', { d: `M${railOut}L${entry}`, class: 'wire', opacity: joined });
      if (lost && joined) {
        text(put, 'stray', ...L.stray, '/distnace', L.small, 'bad', 'middle', joined);
        put('<stray', 'path', { d: `M${L.stray[0]} ${L.stray[1] + 10}L${entry}`, class: 'wire dashed', opacity: joined });
      }

      const list = m.subs[s], waiting = list.filter((q) => q.arrive <= t && t < Math.min(q.start, q.drop));
      const done = list.filter((q) => q.end <= t).length, dropped = list.filter((q) => q.drop <= t).length, now = list.find((q) => q.start <= t && t < q.end);
      waiting.forEach((q, i) => message(put, `>q${s}-${q.sent}`, slotX(i), qy + mh / 2, q.value.toFixed(1), mw, mh));
      list.filter((q) => q.drop <= t && t < q.drop + 0.5).forEach((q) => {
        const d = (t - q.drop) / 0.5;
        message(put, `>d${s}-${q.sent}`, slotX(0) - out(d) * 70, qy + mh / 2, q.value.toFixed(1), mw, mh, 'lost', 1 - d);
      });
      // The callback
      const cy = qy + mh + f * 1.5, shown = now || list.findLast((q) => q.end <= t), v = shown?.value;
      const says = shown ? (s ? `stop = ${v < 0.45 ? 'True' : 'False'}` : v < 0.45 ? `Too close: ${v.toFixed(1)}` : `Clear: ${v.toFixed(1)}`) : lost && t > 7.5 ? 'nothing arrives' : 'waiting';
      text(put, 'cb' + s, x + 14, cy + (narrow ? 4 : 0), says, L.small, (shown && v < 0.45) || (lost && t > 7.5) ? 'bad' : 'soft', 'start', k);
      const cp = now ? clamp((t - now.start) / (now.end - now.start)) : 0, by = cy + f * 0.7, bw = w - 28;
      put('cbt' + s, 'rect', { x: x + 14, y: by, width: bw, height: 6, rx: 3, class: 'track', opacity: k });
      put('cbf' + s, 'rect', { x: x + 14, y: by, width: bw, height: 6, rx: 3, class: 'fillnode', transform: `translate(${(x + 14) * (1 - cp)} 0) scale(${cp} 1)` });
      if (t >= 11) text(put, 'ct' + s, x + 14, by + f * 1.45, `handled ${done}` + (dropped ? `, dropped ${dropped}` : ''), L.small, dropped ? 'bad' : 'soft', 'start');

      // Copies in flight
      if (!lost) m.msgs.filter((q) => q.sent <= t && t < q.arrive).forEach((q) => {
        const [mx, my] = along([from, railIn, railOut, entry], ease((t - q.sent) / (q.arrive - q.sent)));
        message(put, `>f${s}-${q.sent}`, mx, my, q.value.toFixed(1), mw, mh);
      });
    });
    // The first message being made, before it is sent
    if (t >= 12 && t < 14.2) { const k = out((t - 12) / 0.5); message(put, '>made', from[0], from[1], '2.0', mw, mh, '', k); }
  },
};
}

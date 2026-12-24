{
const PY = 'robot_nodes', CPP = 'robot_nodes_cpp', ABOUT = 'A node that watches the battery of the robot.';
const py = `import rclpy
from rclpy.executors import ExternalShutdownException
from rclpy.node import Node


class BatteryWatch(Node):

    def __init__(self):
        super().__init__('battery_watch')
        self.percent = 40
        self.timer = self.create_timer(1.0, self.check_battery)
        self.get_logger().info('Watching the battery')

    def check_battery(self):
        self.get_logger().debug('The timer fired')
        self.percent = max(0, self.percent - 5)
        if self.percent <= 10:
            self.get_logger().error(f'Battery {self.percent}%, stop now')
        elif self.percent <= 25:
            self.get_logger().warning(f'Battery {self.percent}%, go and charge')
        else:
            self.get_logger().info(f'Battery {self.percent}%')
` + ROS.pyMain('BatteryWatch');
const cpp = `#include <algorithm>
#include <chrono>
#include <memory>

#include "rclcpp/rclcpp.hpp"

using namespace std::chrono_literals;

class BatteryWatch : public rclcpp::Node
{
public:
  BatteryWatch()
  : Node("battery_watch")
  {
    timer_ = create_wall_timer(1s, [this]() {check_battery();});
    RCLCPP_INFO(get_logger(), "Watching the battery");
  }

private:
  void check_battery()
  {
    RCLCPP_DEBUG(get_logger(), "The timer fired");
    percent_ = std::max(0, percent_ - 5);
    if (percent_ <= 10) {
      RCLCPP_ERROR(get_logger(), "Battery %d%%, stop now", percent_);
    } else if (percent_ <= 25) {
      RCLCPP_WARN(get_logger(), "Battery %d%%, go and charge", percent_);
    } else {
      RCLCPP_INFO(get_logger(), "Battery %d%%", percent_);
    }
  }

  rclcpp::TimerBase::SharedPtr timer_;
  int percent_ = 40;
};
` + ROS.cppMain('BatteryWatch');
const L = (lang) => lang === 'py' ? PY : CPP;

LESSONS[9] = {
  goal: 'By the end, you will have a node that wakes up every second, checks the battery, and tells you how serious the problem is.',
  minutes: 45,
  needs: 'You need Lesson 8 and your container from Lesson 3.',
  words: ['node', 'timer', 'callback', 'spin', 'log level'],
  scene: 'nodes',
  sceneNote: 'The slider sets which messages reach your terminal.',
  problem: `<p>You could write a whole robot as one large program: read the battery, drive the wheels, watch the camera. Then the camera code crashes, and the <strong>wheels stop listening too</strong>. And while the program waits for one slow part, every other part waits with it.</p>
    <p>You also need to know what is going on inside. If you print everything, the one line that matters disappears between a thousand others.</p>`,
  analogy: `<p>Think of the crew in a restaurant kitchen. One person cooks, one washes up, one takes orders. Each has a single job. If the dishwasher goes home sick, dinner still reaches the tables.</p>
    <p>A <strong>node</strong> is one member of the crew. A <strong>timer</strong> is the kitchen alarm that says “check the oven now”. The <strong>log</strong> is what they call out, from “just so you know” to “fire!”.</p>`,
  breaks: 'A cook notices smoke without being told. A node notices nothing by itself. It sleeps until a timer fires or a message arrives, runs the matching callback, and goes back to sleep.',
  whenTitle: 'Make a separate node when',
  use: ['The job has a clear name, such as “watch the battery”.', 'You want to start, stop or replace it without touching the rest.', 'It should keep working when another part crashes.'],
  avoid: ['It is only a calculation. Write an ordinary function.', 'Two parts change the same data hundreds of times a second. Keep them together.', 'You would need five nodes to understand one feature. Start with one, and split it when it grows.'],
  mistake: 'Many beginners wait inside a callback, with <code>time.sleep(5)</code>. An ordinary node does one thing at a time, so during those five seconds it hears no messages and runs no other timers. Use a timer instead of sleeping.',
  tree: {
    py: [
      [0, 'robot_ws/src/', '', 'All your packages live here.'],
      [1, `${PY}/`, 'new', 'The package for this lesson.'],
      [2, `${PY}/battery_watch.py`, 'new', 'The node.'],
      [2, 'setup.py', 'changed', 'Gets one line that names your program.'],
      [2, 'package.xml', 'changed', 'Says that you need rclpy.'],
    ],
    cpp: [
      [0, 'robot_ws/src/', '', 'All your packages live here.'],
      [1, `${CPP}/`, 'new', 'The package for this lesson.'],
      [2, 'src/battery_watch.cpp', 'new', 'The node.'],
      [2, 'CMakeLists.txt', 'changed', 'Builds and installs your program.'],
      [2, 'package.xml', 'changed', 'Says that you need rclcpp.'],
    ],
  },
  patternNote: 'Almost every node you write will start like this. Replace the words in capitals.',
  skeleton: {
    py: { lang: 'py', code: `class NODE_CLASS(Node):

    def __init__(self):
        super().__init__('NODE_NAME')
        self.timer = self.create_timer(SECONDS, self.DO_THIS)

    def DO_THIS(self):
        self.get_logger().info('MESSAGE')
` },
    cpp: { lang: 'cpp', code: `class NODE_CLASS : public rclcpp::Node
{
public:
  NODE_CLASS()
  : Node("NODE_NAME")
  {
    timer_ = create_wall_timer(SECONDSs, [this]() {DO_THIS();});
  }

private:
  void DO_THIS()
  {
    RCLCPP_INFO(get_logger(), "MESSAGE");
  }

  rclcpp::TimerBase::SharedPtr timer_;
};
` },
  },
  codeNote: 'The battery is pretend: it starts at 40 percent and loses 5 percent a second, so you see all three kinds of message within half a minute.',
  lineNote: 'Lesson 8 explains the package files the same way.',
  files: {
    py: [{ path: `~/robot_ws/src/${PY}/${PY}/battery_watch.py`, lang: 'py', role: 'The node', code: py }, ...ROS.extras('py', PY, ABOUT, ['battery_watch'], ['rclpy'])],
    cpp: [{ path: `~/robot_ws/src/${CPP}/src/battery_watch.cpp`, lang: 'cpp', role: 'The node', code: cpp }, ...ROS.extras('cpp', CPP, ABOUT, ['battery_watch'], ['rclcpp'])],
  },
  notes: {
    py: [
      ['self.percent = 40', 'The pretend battery starts at 40 percent. self. keeps the value between calls.', 'The callback fails with an AttributeError the first time it runs.'],
      ['self.timer', 'Asks ROS 2 to call check_battery every 1.0 seconds. There are no brackets after check_battery, because you hand the function over and do not run it yet.', 'The node prints one line and then stays silent.'],
      ["self.get_logger().info('Watching", 'Prints one line at the start, so you can see that the node is alive.', 'The node still works, but you see nothing for the first second.'],
      ['def check_battery', 'The callback. ROS 2 runs it each time the timer fires.', 'The create_timer line fails, because there is no such function.'],
      ['self.get_logger().debug', 'A message for you while you are searching for a mistake. It stays hidden until you ask for it.', 'Nothing. You have one clue fewer.'],
      ['self.percent = max', 'Takes 5 away, but never goes below 0. max picks the larger of two numbers.', 'The battery stays at 40 percent forever.'],
      ['if self.percent <= 10', 'Checks for the most serious case first.', 'An empty battery would only be a warning.'],
      ['self.get_logger().error', 'Prints in red: something is broken or about to be.', 'You are not told that the robot has to stop.'],
      ['elif self.percent <= 25', 'Otherwise, checks for a low battery. elif is short for “else if”.', 'You get no warning before it is too late.'],
      ['self.get_logger().warning', 'Prints in yellow: it still works, but look at it soon.', 'You are not told that the battery is low.'],
      ['self.get_logger().info', 'Prints a normal line, with the time and the name of the node.', 'You cannot see that everything is fine.'],
      ...ROS.notes.py,
    ],
    cpp: [
      ['BatteryWatch()', 'The constructor: the setup function that runs once when the node is created.', 'Nothing gets set up.'],
      ['timer_ = ', 'Asks ROS 2 to run check_battery every second. The part in curly brackets is a lambda, a small function without a name.', 'The node prints one line and then stays silent.'],
      ['RCLCPP_INFO(get_logger(), "Watching', 'Prints one line at the start, so you can see that the node is alive.', 'The node still works, but you see nothing for the first second.'],
      ['void check_battery', 'The callback that the timer runs.', 'The lambda has nothing to call, so it does not compile.'],
      ['RCLCPP_DEBUG', 'A message for you while you are searching for a mistake. It stays hidden until you ask for it.', 'Nothing. You have one clue fewer.'],
      ['percent_ = std::max', 'Takes 5 away, but never goes below 0. std::max picks the larger of two numbers.', 'The battery stays at 40 percent forever.'],
      ['if (percent_ <= 10)', 'Checks for the most serious case first.', 'An empty battery would only be a warning.'],
      ['RCLCPP_ERROR', 'Prints in red: something is broken or about to be. %d is replaced by the number, and %% prints one % sign.', 'You are not told that the robot has to stop.'],
      ['} else if (percent_', 'Otherwise, checks for a low battery.', 'You get no warning before it is too late.'],
      ['RCLCPP_WARN', 'Prints in yellow: it still works, but look at it soon.', 'You are not told that the battery is low.'],
      ['RCLCPP_INFO', 'Prints a normal line, with the time and the name of the node.', 'You cannot see that everything is fine.'],
      ['int percent_', 'The pretend battery, starting at 40 percent. int is a whole number.', 'It does not compile, because percent_ is unknown.'],
      ...ROS.notes.cpp,
    ],
  },
  run: Object.fromEntries(['py', 'cpp'].map((l) => [l, [
    ROS.start,
    ROS.create(l, L(l), [l === 'py' ? 'rclpy' : 'rclcpp']),
    ROS.paste,
    ROS.build(L(l)),
    { where: 'box', say: 'Start the node and watch the colours change.', cmd: `ros2 run ${L(l)} battery_watch`, out: '[INFO] [time] [battery_watch]: Watching the battery\n[INFO] [time] [battery_watch]: Battery 35%\n[INFO] [time] [battery_watch]: Battery 30%\n[WARN] [time] [battery_watch]: Battery 25%, go and charge\n…\n[ERROR] [time] [battery_watch]: Battery 10%, stop now' },
    ROS.another('second'),
    { where: 'box', say: 'Leave the node running, and ask ROS 2 about it from the second terminal.', cmd: 'ros2 node list\nros2 node info /battery_watch', out: '/battery_watch\n/battery_watch\n  Subscribers:\n  …\n  Publishers:\n    /parameter_events: rcl_interfaces/msg/ParameterEvent\n    /rosout: rcl_interfaces/msg/Log\n  …', note: 'Your log lines also travel over the topic /rosout, so other tools can read them.' + ' ' + ROS.again },
    { where: 'box', say: 'Stop the node with Ctrl+C. Start it again and ask for the debug messages too.', cmd: `ros2 run ${L(l)} battery_watch --ros-args --log-level battery_watch:=debug`, out: '[INFO] [time] [battery_watch]: Watching the battery\n[DEBUG] [time] [battery_watch]: The timer fired\n[INFO] [time] [battery_watch]: Battery 35%' },
    { where: 'box', say: 'You can start the same program twice, if each copy gets its own name.', cmd: `ros2 run ${L(l)} battery_watch --ros-args -r __node:=spare_battery_watch`, out: '[INFO] [time] [spare_battery_watch]: Watching the battery' },
  ]])),
  errors: [
    { msg: 'The program ends at once, without an error', cause: 'The spin line is missing. Without it, the program reaches its last line and stops before the timer fires.', fix: { py: 'rclpy.spin(node)', cpp: 'rclcpp::spin(std::make_shared<BatteryWatch>());' }, lang: { py: 'py', cpp: 'cpp' }, label: 'This line has to be in main' },
    { msg: { py: "TypeError: 'NoneType' object is not callable", cpp: 'The node starts, but the timer never fires' }, cause: { py: 'There are brackets after the function in create_timer. Python ran it straight away, and gave its empty result to the timer.', cpp: 'The timer was not stored in timer_, so it was deleted as soon as the constructor ended.' }, fix: { py: 'self.timer = self.create_timer(1.0, self.check_battery)', cpp: 'timer_ = create_wall_timer(1s, [this]() {check_battery();});' }, lang: { py: 'py', cpp: 'cpp' }, label: 'What it should look like' },
    { msg: 'ros2 node list shows the same name twice', cause: 'Two running nodes have the same name. ROS 2 allows it, but tools can no longer tell them apart. Often one of them is an old copy in a forgotten terminal.', fix: 'ros2 node list', then: 'Stop the old copy with Ctrl+C in its terminal, or give one of them a new name with -r __node:=NEW_NAME.' },
  ],
  exercise: {
    task: 'Give the node a second timer. Every 3 seconds it logs <code>Still watching</code> at the info level. The battery check should carry on every second.',
    check: { py: `ros2 run ${PY} battery_watch`, cpp: `ros2 run ${CPP} battery_watch` }, checkNote: 'Build, source, and check your answer:', expect: '[INFO] [time] [battery_watch]: Watching the battery\n[INFO] [time] [battery_watch]: Battery 35%\n[INFO] [time] [battery_watch]: Battery 30%\n[WARN] [time] [battery_watch]: Battery 25%, go and charge\n[INFO] [time] [battery_watch]: Still watching',
    hints: ['A node can have as many timers as you like. Each one has its own time and its own callback.', { py: 'Store it under a different name, such as self.alive_timer.', cpp: 'Store it in a second variable, such as alive_timer_, and declare that variable at the bottom of the class.' }, 'Do not count seconds yourself, and do not use sleep.'],
    solution: {
      py: [{ path: `~/robot_ws/src/${PY}/${PY}/battery_watch.py`, lang: 'py', code: py.replace("        self.get_logger().info('Watching", "        self.alive_timer = self.create_timer(3.0, self.say_alive)\n        self.get_logger().info('Watching").replace('    def check_battery', "    def say_alive(self):\n        self.get_logger().info('Still watching')\n\n    def check_battery") }],
      cpp: [{ path: `~/robot_ws/src/${CPP}/src/battery_watch.cpp`, lang: 'cpp', code: cpp.replace('    RCLCPP_INFO(get_logger(), "Watching', '    alive_timer_ = create_wall_timer(3s, [this]() {say_alive();});\n    RCLCPP_INFO(get_logger(), "Watching').replace('  void check_battery()', '  void say_alive()\n  {\n    RCLCPP_INFO(get_logger(), "Still watching");\n  }\n\n  void check_battery()').replace('  int percent_', '  rclcpp::TimerBase::SharedPtr alive_timer_;\n  int percent_') }],
    },
  },
  quiz: [
    { q: 'What does spin do?', a: [['It turns the robot.', 'It has nothing to do with wheels. It is about waiting for events.'], ['It keeps the node alive and runs callbacks when something happens.', 'Yes. Without it, the program ends before the first timer fires.', 1], ['It restarts the node after a crash.', 'ROS 2 does not do that with spin. Lesson 17 shows how launch files can restart nodes.']] },
    { q: 'The camera node crashes. What happens to battery_watch?', a: [['It keeps running, because it is a separate program.', 'Yes. This is the main reason to split a robot into nodes.', 1], ['It crashes too.', 'Only if both nodes run inside one program.'], ['It waits for the camera to come back.', 'It does not even know that the camera node exists.']] },
    { q: 'A wheel motor is getting warm, but still works. Which level fits?', a: [['debug', 'Debug messages are hidden by default, so nobody would see it.'], ['warning', 'Yes. It works, and someone should look at it soon.', 1], ['error', 'Keep error for things that have failed. If everything is an error, people stop reading them.']] },
  ],
  sources: [['About nodes (ROS 2 Jazzy docs)', 'https://docs.ros.org/en/jazzy/Concepts/Basic/About-Nodes.html'], ['Understanding nodes (ROS 2 Jazzy docs)', 'https://docs.ros.org/en/jazzy/Tutorials/Beginner-CLI-Tools/Understanding-ROS2-Nodes/Understanding-ROS2-Nodes.html'], ['Logging and logger configuration (ROS 2 Jazzy docs)', 'https://docs.ros.org/en/jazzy/Tutorials/Demos/Logging-and-logger-configuration.html']],
  cheat: { title: 'Nodes', rows: [['ros2 node list', 'Every node that is running'], ['ros2 node info /NODE', 'What a node sends, receives and offers'], ['ros2 run PACKAGE PROGRAM --ros-args --log-level NODE:=debug', 'Show debug messages from one node'], ['ros2 run PACKAGE PROGRAM --ros-args -r __node:=NEW_NAME', 'Start a program under a different node name']] },
};

const LEVELS = ['debug', 'info', 'warning', 'error'];
SCENES.nodes = Story({
  label: 'A timer wakes a node once a second. The node runs its callback and logs a line. Lines below the chosen level do not reach the terminal.',
  size: { wide: [960, 350], narrow: [360, 480] },
  params: [{ id: 'level', label: 'Lowest level shown', min: 0, max: 3, step: 1, value: 1, format: (v) => LEVELS[v] }],
  code: (p, broken, lang) => lang === 'py'
    ? ['rclpy.init()', 'node = BatteryWatch()', broken ? '# rclpy.spin(node)      (forgotten)' : 'rclpy.spin(node)', '', 'def check_battery(self):', "    self.get_logger().debug('The timer fired')", '    self.percent -= 5', "    self.get_logger().info('Battery 30%')", "    self.get_logger().warning('go and charge')", "    self.get_logger().error('stop now')"]
    : ['rclcpp::init(argc, argv);', 'auto node = std::make_shared<BatteryWatch>();', broken ? '// rclcpp::spin(node);      (forgotten)' : 'rclcpp::spin(node);', '', 'void check_battery() {', '  RCLCPP_DEBUG(get_logger(), "The timer fired");', '  percent_ -= 5;', '  RCLCPP_INFO(get_logger(), "Battery 30%%");', '  RCLCPP_WARN(get_logger(), "go and charge");', '  RCLCPP_ERROR(get_logger(), "stop now");'],
  build(p, broken, narrow) {
    const box = (r, more) => ({ t: 'box', x: r[0], y: r[1], w: r[2], h: r[3], ...more });
    const items = narrow ? {
      timer: box([6, 20, 120, 66], { title: 'Timer', sub: 'every second', o: 0 }), node: box([190, 20, 164, 66], { title: 'battery_watch', sub: 'starting', c: 'nd', o: 0 }),
      wire: { t: 'line', pts: [[126, 53], [190, 53]], o: 0 }, gate: box([90, 158, 180, 58], { title: 'Log filter', sub: `${LEVELS[p.level]} and above`, c: 'on', o: 0 }),
      term: box([6, 290, 348, 140], { a: 'start', title: 'Your terminal', sub: [], mono: 1 }),
    } : {
      timer: box([20, 40, 150, 84], { title: 'Timer', sub: 'every second', o: 0 }), node: box([270, 40, 200, 84], { title: 'battery_watch', sub: 'starting', c: 'nd', o: 0 }),
      wire: { t: 'line', pts: [[170, 82], [270, 82]], o: 0 }, gate: box([280, 208, 180, 74], { title: 'Log filter', sub: `${LEVELS[p.level]} and above`, c: 'on', o: 0 }),
      term: box([600, 40, 340, 242], { a: 'start', title: 'Your terminal', sub: [], mono: 1 }),
    };
    const T = narrow ? [158, 53] : [220, 82], N = narrow ? [272, 122] : [370, 166], G = narrow ? [180, 252] : [530, 245];
    items.note = { t: 'txt', big: 1, x: narrow ? 180 : 480, y: narrow ? 462 : 328, text: '' };
    const steps = [{ len: 5, hot: [0, 1], text: 'The program connects to ROS 2 and creates the node. The node sets its timer.', do: [[0.5, 'node', { o: 1 }], [1.5, 'timer', { o: 1 }], [1.5, 'wire', { o: 1 }], [2.4, 'gate', { o: 1 }]] }];
    if (broken) steps.push(
      { len: 5, hot: [2], text: 'The spin line is missing, so nothing keeps the program alive.', do: [[0.6, 'node', { c: 'bad', sub: 'nothing left to do' }]] },
      { len: 6, hot: [2], text: 'main reaches its end, and the node is gone before the timer fires once. There is no error message, which makes this hard to find.', do: [[0.6, 'node', { o: 0.35, sub: 'ended' }], [0.6, 'timer', { o: 0.35 }], [1.2, 'term', { sub: [`root:/robot_ws# ${''}`] }], [1.2, 'note', { text: 'The program ended', c: 'bad' }]] });
    else {
      steps.push({ len: 5, hot: [2], text: 'spin puts the node to sleep, ready to wake up. A sleeping node uses almost no computing power.', do: [[0.6, 'node', { sub: 'sleeping' }]] });
      const lines = [], EV = [[0, 'debug', 'timer fired', 5], [1, 'info', 'Battery 30%', 7], [2, 'warning', 'go and charge', 8], [3, 'error', 'stop now', 9]], short = { debug: 'DEBUG', info: 'INFO', warning: 'WARN', error: 'ERROR' };
      for (const [lvl, name, say, hot] of EV) {
        const pass = lvl >= p.level, id = 'm' + lvl, tick = 'k' + lvl;
        items[tick] = { t: 'tok', c: 'file', x: T[0], y: T[1], text: 'tick', w: narrow ? 40 : 54, o: 0 };
        items[id] = { t: 'tok', c: lvl > 1 ? 'alarm' : 'file', x: N[0], y: N[1], text: name, w: narrow ? 62 : 84, o: 0 };
        if (pass) lines.push(`[${short[name]}] ${say}`);
        steps.push({ len: 5.5, hot: [4, hot], text: ['The timer fires, and spin runs your callback. A debug line is a note to yourself, hidden unless you ask for it.', 'Info means that all is well.', 'The battery is lower now. A warning means: it works, but look at it soon.', 'An error means that something is broken, or is about to be.'][lvl] + (pass ? '' : ' The filter hides it, because its level is too low.'),
          do: [[0.3, tick, { o: 1 }, 0.2], [1, tick, { o: 0 }, 0.2], [1.1, 'node', { sub: 'running callback' }], [1.4, id, { o: 1 }, 0.2], ...(pass ? [[2.3, id, { o: 0 }, 0.2], [2.7, id, { x: G[0], y: G[1] }, 0.01], [2.8, id, { o: 1 }, 0.2], [3.4, id, { o: 0 }, 0.2], [3.6, 'term', { sub: [...lines] }]] : [[2.6, id, { o: 0 }, 0.4], [2.6, 'note', { text: `${name} is hidden`, c: '' }], [5, 'note', { text: '' }]]), [3.4, 'node', { sub: 'sleeping' }]] });
      }
    }
    return { items, live: 2, breakAt: 1, steps };
  },
});
}

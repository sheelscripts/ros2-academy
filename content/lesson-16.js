{
const PY = 'robot_params', CPP = 'robot_params_cpp', ABOUT = 'A node whose settings can be changed without touching the code.';
const py = `import rclpy
from rcl_interfaces.msg import FloatingPointRange, ParameterDescriptor
from rclpy.executors import ExternalShutdownException
from rclpy.node import Node


class SpeedLimit(Node):

    def __init__(self):
        super().__init__('speed_limit')
        allowed = FloatingPointRange(from_value=0.0, to_value=1.0)
        about = ParameterDescriptor(
            description='Fastest speed in metres per second',
            floating_point_range=[allowed])
        self.declare_parameter('robot_name', 'rover')
        self.declare_parameter('max_speed', 0.3, about)
        self.timer = self.create_timer(1.0, self.report)

    def report(self):
        name = self.get_parameter('robot_name').value
        speed = self.get_parameter('max_speed').value
        self.get_logger().info(f'{name} drives at up to {speed:.2f} m/s')
` + ROS.pyMain('SpeedLimit');
const cpp = `#include <chrono>
#include <memory>
#include <string>

#include "rcl_interfaces/msg/parameter_descriptor.hpp"
#include "rclcpp/rclcpp.hpp"

using namespace std::chrono_literals;

class SpeedLimit : public rclcpp::Node
{
public:
  SpeedLimit()
  : Node("speed_limit")
  {
    rcl_interfaces::msg::ParameterDescriptor about;
    about.description = "Fastest speed in metres per second";
    about.floating_point_range.resize(1);
    about.floating_point_range[0].from_value = 0.0;
    about.floating_point_range[0].to_value = 1.0;
    declare_parameter("robot_name", "rover");
    declare_parameter("max_speed", 0.3, about);
    timer_ = create_wall_timer(1s, [this]() {report();});
  }

private:
  void report()
  {
    const std::string name = get_parameter("robot_name").as_string();
    const double speed = get_parameter("max_speed").as_double();
    RCLCPP_INFO(get_logger(), "%s drives at up to %.2f m/s", name.c_str(), speed);
  }

  rclcpp::TimerBase::SharedPtr timer_;
};
` + ROS.cppMain('SpeedLimit');
const yaml = `speed_limit:
  ros__parameters:
    robot_name: kitchen_rover
    max_speed: 0.5
`;
const L = (l) => l === 'py' ? PY : CPP, DEPS = { py: ['rclpy', 'rcl_interfaces'], cpp: ['rclcpp', 'rcl_interfaces'] }, FOLDERS = [['config', 'robot.yaml']];
const yamlFile = (l) => ({ path: `~/robot_ws/src/${L(l)}/config/robot.yaml`, lang: 'yaml', role: 'The settings', code: yaml, notes: [
  ['speed_limit:', 'The name of the node that these settings are for.', 'ROS 2 does not know who the settings belong to.'],
  ['ros__parameters:', 'A fixed word that ROS 2 looks for, with two _ after ros. Everything below it is a setting.', 'The node stops when it reads the file.'],
  ['robot_name:', 'A setting: its name, a colon, a space and the value.', 'The node uses the value from the code, rover.'],
  ['max_speed:', 'Another setting. The point makes it a decimal number.', 'The node uses the value from the code, 0.3.'],
] });

LESSONS[16] = {
  goal: 'By the end, you will change the speed limit of your robot without opening its code, even while it is running.',
  minutes: 45,
  needs: 'You need Lesson 15.',
  words: ['parameter', 'YAML', 'node', 'field'],
  scene: 'parameters', whenTitle: 'Make it a parameter when',
  sceneNote: 'The slider sets the speed that you ask for with ros2 param set.',
  problem: `<p>Your robot drives at 0.3 metres per second, because that number is in the code. In the hallway it could go faster, and near children it should go slower. Every change means: edit, build, start again.</p>
    <p>Worse, a friend builds the same robot with bigger wheels. Now there are <strong>two copies of your code</strong> that differ in a single number.</p>`,
  analogy: `<p>Think of an oven. The cooking works the same for everything, but it has knobs for temperature and time. You turn a knob; you do not rebuild the oven.</p>
    <p>A <strong>parameter</strong> is a knob on a node. A <strong>YAML file</strong> is the recipe card that says how all the knobs should be set for bread.</p>`,
  breaks: 'Nobody has to tell an oven that a knob was turned. A node only notices if its code looks at the parameter again. If it reads the value once at the start, turning the knob later does nothing.',
  use: ['It depends on the robot or the place: wheel size, speed limit, name of a camera.', 'You want to try several values without building again.', 'The same node should run on two different robots.'],
  avoid: ['The value changes all the time, such as a distance. That is a topic.', 'It never changes, such as the number of seconds in a minute. Write it into the code.', 'It is a password or a secret key. Anyone on the network can read a parameter.'],
  mistake: 'Beginners write <code>max_speed: 1</code> and the node stops at once. 1 is a whole number, and the parameter was declared as a decimal number. ROS 2 does not convert it for you. <strong>Write 1.0.</strong>',
  tree: Object.fromEntries([['py', PY, `${PY}/speed_limit.py`, 'setup.py'], ['cpp', CPP, 'src/speed_limit.cpp', 'CMakeLists.txt']].map(([l, pkg, node, build]) => [l, [
    [0, 'robot_ws/src/', '', 'All your packages live here.'],
    [1, `${pkg}/`, 'new', 'The package for this lesson.'],
    [2, 'config/robot.yaml', 'new', 'The settings for one robot. A second robot would get a second file.'],
    [2, node, 'new', 'The node.'],
    [2, build, 'changed', 'Names your program, and also installs the config folder.'],
    [2, 'package.xml', 'changed', 'Adds rcl_interfaces, which contains the description of a parameter.'],
  ]])),
  patternNote: 'Declare it once, read it whenever you need it. The value in declare_parameter is the default: it counts when nobody says otherwise.',
  skeleton: {
    py: { lang: 'py', code: `self.declare_parameter('NAME', DEFAULT_VALUE)
VALUE = self.get_parameter('NAME').value
` },
    cpp: { lang: 'cpp', code: `declare_parameter("NAME", DEFAULT_VALUE);
const double VALUE = get_parameter("NAME").as_double();   // or as_string, as_bool, as_int
` },
  },
  codeNote: 'The node only reports its settings, so you can concentrate on where they come from.',
  lineNote: 'Lesson 8 explains the package files. One part is new: the line with config in setup.py or CMakeLists.txt copies your settings into the installed package, so other programs can find them.',
  files: {
    py: [{ path: `~/robot_ws/src/${PY}/${PY}/speed_limit.py`, lang: 'py', role: 'The node', code: py }, yamlFile('py'), ...ROS.extras('py', PY, ABOUT, ['speed_limit'], DEPS.py, FOLDERS)],
    cpp: [{ path: `~/robot_ws/src/${CPP}/src/speed_limit.cpp`, lang: 'cpp', role: 'The node', code: cpp }, yamlFile('cpp'), ...ROS.extras('cpp', CPP, ABOUT, ['speed_limit'], DEPS.cpp, FOLDERS)],
  },
  notes: {
    py: [
      ['from rcl_interfaces', 'Brings in the two forms that describe a parameter.', 'NameError: FloatingPointRange is not defined.'],
      ['allowed = ', 'The smallest and the largest value that make sense.', 'The next line has no range to use.'],
      ['about = ', 'A description of the parameter. ros2 param describe shows it.', 'The declare_parameter line below fails.'],
      ['description=', 'A sentence for people. Always say the unit.', 'It works, but others have to guess the unit.'],
      ['floating_point_range', 'Tells ROS 2 to refuse values outside the range. The [ ] are needed because the form expects a list.', 'Somebody can set the speed to 100.'],
      ["self.declare_parameter('robot_name'", 'Announces a setting and gives its default. The default also fixes the type: this one is text.', 'get_parameter fails, because ROS 2 does not know the setting.'],
      ["self.declare_parameter('max_speed'", 'The same for a decimal number, with the description from above.', 'get_parameter fails, because ROS 2 does not know the setting.'],
      ['self.timer', 'Runs report once a second.', 'The node starts and stays silent.'],
      ['def report', 'The callback that the timer runs.', 'The create_timer line fails.'],
      ['name = ', 'Reads the setting as it is right now.', 'The last line has no name to print.'],
      ['speed = ', 'Reads the speed again each second, so a change works at once.', 'The last line has no speed to print.'],
      ['self.get_logger().info', 'Prints both settings.', 'You cannot see which values the node uses.'],
      ...ROS.notes.py,
    ],
    cpp: [
      ['#include "rcl_interfaces', 'Loads the form that describes a parameter.', 'The compiler does not know ParameterDescriptor.'],
      ['SpeedLimit()', 'The constructor: runs once when the node is created.', 'Nothing gets set up.'],
      ['rcl_interfaces::msg', 'Takes an empty description form.', 'The next lines have nothing to fill in.'],
      ['about.description', 'A sentence for people. Always say the unit. ros2 param describe shows it.', 'It works, but others have to guess the unit.'],
      ['about.floating_point_range.resize', 'Makes room for one range. The form expects a list, and it starts empty.', 'The next line writes into nothing, and the program may crash.'],
      ['about.floating_point_range[0].from_value', 'The smallest allowed value.', 'It still works, because the number starts at 0.'],
      ['about.floating_point_range[0].to_value', 'The largest allowed value. ROS 2 refuses anything above it.', 'The largest value would be 0, so the node stops at its own default.'],
      ['declare_parameter("robot_name"', 'Announces a setting and gives its default. The default also fixes the type: this one is text.', 'get_parameter stops the program, because ROS 2 does not know the setting.'],
      ['declare_parameter("max_speed"', 'The same for a decimal number, with the description from above.', 'get_parameter stops the program, because ROS 2 does not know the setting.'],
      ['timer_ = ', 'Runs report once a second.', 'The node starts and stays silent.'],
      ['void report', 'The callback that the timer runs.', 'The lambda has nothing to call, so it does not compile.'],
      ['const std::string name', 'Reads the setting as it is right now. as_string says which type you expect.', 'It does not compile, because name is unknown.'],
      ['const double speed', 'Reads the speed again each second, so a change works at once.', 'It does not compile, because speed is unknown.'],
      ['RCLCPP_INFO', 'Prints both settings. c_str() turns the text into the form that %s needs.', 'You cannot see which values the node uses.'],
      ...ROS.notes.cpp,
    ],
  },
  run: Object.fromEntries(['py', 'cpp'].map((l) => [l, [
    ROS.start,
    { ...ROS.create(l, L(l), DEPS[l]), say: 'Create the package, and a folder for the settings.', cmd: ROS.create(l, L(l), DEPS[l]).cmd + `\nmkdir -p ${L(l)}/config` },
    ROS.paste,
    ROS.build(L(l)),
    { where: 'box', say: 'Start the node without any settings. It uses the defaults from the code. Stop it with Ctrl+C.', cmd: `ros2 run ${L(l)} speed_limit`, out: '[INFO] [time] [speed_limit]: rover drives at up to 0.30 m/s' },
    { where: 'box', say: 'Now with the settings file. Then once more, with one value from the command line on top. The last one mentioned wins.', cmd: `ros2 run ${L(l)} speed_limit --ros-args --params-file src/${L(l)}/config/robot.yaml\nros2 run ${L(l)} speed_limit --ros-args --params-file src/${L(l)}/config/robot.yaml -p max_speed:=0.2`, out: '[INFO] [time] [speed_limit]: kitchen_rover drives at up to 0.50 m/s\n…\n[INFO] [time] [speed_limit]: kitchen_rover drives at up to 0.20 m/s', note: 'Press Ctrl+C to end the first one. Leave the second one running.' },
    ROS.another('second'),
    { where: 'box', say: 'Look at the settings of the running node, and turn a knob.', cmd: 'ros2 param list /speed_limit\nros2 param describe /speed_limit max_speed\nros2 param set /speed_limit max_speed 0.8\nros2 param set /speed_limit max_speed 5.0', out: '  max_speed\n  robot_name\n  …\nParameter name: max_speed\n  Type: double\n  Description: Fastest speed in metres per second\n  …\nSet parameter successful\nSetting parameter failed: …', note: 'The first terminal shows 0.80 at once. The value 5.0 is refused, because it is outside the range. ' + ROS.again },
    { where: 'box', say: 'Happy with the result? Print the settings in the right format for a YAML file. The change itself is lost when the node stops.', cmd: 'ros2 param dump /speed_limit', out: '/speed_limit:\n  ros__parameters:\n    max_speed: 0.8\n    robot_name: kitchen_rover\n    …' },
  ]])),
  errors: [
    { msg: { py: 'InvalidParameterTypeException', cpp: 'InvalidParameterTypeException' }, cause: 'The value has the wrong type. Most often it is a whole number where a decimal number is expected.', fix: { py: `ros2 run ${PY} speed_limit --ros-args -p max_speed:=1.0`, cpp: `ros2 run ${CPP} speed_limit --ros-args -p max_speed:=1.0` }, then: 'The same is true inside a YAML file: write 1.0, not 1.' },
    { msg: 'The settings file has no effect', cause: 'The first line of the file does not match the name of the node. ROS 2 finds nothing for this node, and does not complain.', fix: 'ros2 node list', then: 'The name in the file has to be the same as the one in this list. If you are not sure, write /** instead: it means “every node”.' },
    { msg: { py: 'ParameterNotDeclaredException', cpp: 'ParameterNotDeclaredException' }, cause: 'You read a parameter that was never declared, or the two names are spelled differently.', fix: { py: "self.declare_parameter('max_speed', 0.3)", cpp: 'declare_parameter("max_speed", 0.3);' }, lang: { py: 'py', cpp: 'cpp' }, label: 'This has to come before get_parameter' },
  ],
  exercise: {
    task: 'Add a third parameter called <code>turn_speed</code>. Its default is 0.5 radians per second. The report should end with it, and the settings file should set it to 0.8.',
    check: { py: `ros2 run ${PY} speed_limit --ros-args --params-file src/${PY}/config/robot.yaml`, cpp: `ros2 run ${CPP} speed_limit --ros-args --params-file src/${CPP}/config/robot.yaml` }, checkNote: 'Build, source, and check your answer:', expect: '[INFO] [time] [speed_limit]: kitchen_rover drives at up to 0.50 m/s, turns at up to 0.80 rad/s',
    hints: ['You need three small changes in the node: declare it, read it, print it.', 'The new line in the YAML file starts at the same column as max_speed. Use spaces, never tabs.', 'If you still see 0.50 for the turn speed, compare the spelling in the file with the spelling in the code.'],
    solution: Object.fromEntries([
      ['py', { path: `~/robot_ws/src/${PY}/${PY}/speed_limit.py`, lang: 'py', code: py.replace("        self.timer = ", "        self.declare_parameter('turn_speed', 0.5)\n        self.timer = ").replace("        self.get_logger().info(f'{name} drives at up to {speed:.2f} m/s')", "        turn = self.get_parameter('turn_speed').value\n        self.get_logger().info(\n            f'{name} drives at up to {speed:.2f} m/s, '\n            f'turns at up to {turn:.2f} rad/s')") }],
      ['cpp', { path: `~/robot_ws/src/${CPP}/src/speed_limit.cpp`, lang: 'cpp', code: cpp.replace('    timer_ = ', '    declare_parameter("turn_speed", 0.5);\n    timer_ = ').replace('    RCLCPP_INFO(get_logger(), "%s drives at up to %.2f m/s", name.c_str(), speed);', '    const double turn = get_parameter("turn_speed").as_double();\n    RCLCPP_INFO(\n      get_logger(), "%s drives at up to %.2f m/s, turns at up to %.2f rad/s",\n      name.c_str(), speed, turn);') }],
    ].map(([l, f]) => [l, [f, { path: `~/robot_ws/src/${L(l)}/config/robot.yaml`, lang: 'yaml', code: yaml + '    turn_speed: 0.8\n' }]])),
  },
  quiz: [
    { q: 'The code says 0.3, the YAML file says 0.5, and you add -p max_speed:=0.2 at the end. Which value counts?', a: [['0.3', 'The value in the code is only the default. It counts when nobody says anything else.'], ['0.5', 'It would, but the command line mentions the parameter again after the file.'], ['0.2', 'Yes. The last one mentioned wins.', 1]] },
    { q: 'ros2 param set says “successful”, but the robot carries on as before. Why?', a: [['The node read the value only once, at the start.', 'Yes. The parameter has changed, but the code never looks at it again.', 1], ['A parameter cannot change while the node is running.', 'It can. You did it in this lesson.'], ['You have to build again.', 'Building is only needed when the code changes.']] },
    { q: 'You changed a value with ros2 param set and restart the node. What value does it have?', a: [['The one you set.', 'param set changes only the running node. Nothing is saved.'], ['The one from the file or the code.', 'Yes. To keep a change, write it into the YAML file.', 1], ['No value at all.', 'A declared parameter always has at least its default.']] },
  ],
  sources: [['About parameters (ROS 2 Jazzy docs)', 'https://docs.ros.org/en/jazzy/Concepts/Basic/About-Parameters.html'], ['Understanding parameters (ROS 2 Jazzy docs)', 'https://docs.ros.org/en/jazzy/Tutorials/Beginner-CLI-Tools/Understanding-ROS2-Parameters/Understanding-ROS2-Parameters.html'], ['Using parameters in a class, Python (ROS 2 Jazzy docs)', 'https://docs.ros.org/en/jazzy/Tutorials/Beginner-Client-Libraries/Using-Parameters-In-A-Class-Python.html']],
  cheat: { title: 'Parameters', rows: [['ros2 param list /NODE', 'Every setting of a node'], ['ros2 param get /NODE NAME', 'Read one'], ['ros2 param set /NODE NAME VALUE', 'Change one until the node stops'], ['ros2 param dump /NODE', 'Print them all as YAML'], ['ros2 run PACKAGE PROGRAM --ros-args --params-file FILE.yaml', 'Start with a settings file']] },
};

SCENES.parameters = Story({
  label: 'The speed limit of a node comes from the code, then from a settings file, then from a command. A value outside the allowed range is refused.',
  size: { wide: [960, 350], narrow: [360, 490] },
  params: [{ id: 'v', label: 'Speed you ask for', min: 0.2, max: 1.6, step: 0.2, value: 0.8, format: (v) => `${v.toFixed(1)} m/s` }],
  code: (p, broken, lang) => [
    ...(lang === 'py' ? ["self.declare_parameter('max_speed', 0.3, about)", '', "speed = self.get_parameter('max_speed').value"] : ['declare_parameter("max_speed", 0.3, about);', '', 'speed = get_parameter("max_speed").as_double();']),
    '', '# config/robot.yaml', broken ? 'speed_limiter:            # wrong name' : 'speed_limit:', '  ros__parameters:', '    max_speed: 0.5', '', `# ros2 param set /speed_limit max_speed ${p.v.toFixed(1)}`],
  build(p, broken, narrow) {
    const box = (r, more) => ({ t: 'box', x: r[0], y: r[1], w: r[2], h: r[3], ...more }), v = p.v.toFixed(1), ok = p.v <= 1.0001, was = broken ? '0.3' : '0.5';
    const G = narrow ? { s: [[6, 10], [126, 10], [246, 10]], w: 108, h: 70, n: [60, 220, 240, 96], in: [[60, 98], [180, 98], [300, 98]], to: [[120, 200], [180, 200], [240, 200]], bar: [30, 384, 300], note: [180, 470] }
      : { s: [[20, 14], [20, 116], [20, 218]], w: 220, h: 76, n: [440, 92, 240, 124], in: [[280, 52], [280, 154], [280, 256]], to: [[400, 120], [400, 154], [400, 190]], bar: [430, 284, 460], note: [480, 340] };
    const at = (x) => G.bar[0] + G.bar[2] * Math.min(x, 1.6) / 1.6, items = {
      code: box([...G.s[0], G.w, G.h], { title: 'Code', sub: 'default 0.3', o: 0 }), file: box([...G.s[1], G.w, G.h], { title: narrow ? 'YAML' : 'robot.yaml', sub: broken ? (narrow ? 'other name' : 'for speed_limiter') : '0.5', o: 0 }), cli: box([...G.s[2], G.w, G.h], { title: 'param set', sub: v, o: 0 }),
      node: box(G.n, { title: 'speed_limit', sub: ['max_speed', 'not declared yet'], c: 'nd' }),
      track: { t: 'line', pts: [[G.bar[0], G.bar[1]], [G.bar[0] + G.bar[2], G.bar[1]]], o: 0 }, end: { t: 'line', c: 'bad', pts: [[at(1), G.bar[1] - 20], [at(1), G.bar[1] + 14]], o: 0 },
      lim: { t: 'txt', x: at(1), y: G.bar[1] - 28, text: 'limit 1.0', o: 0 }, dot: { t: 'tok', c: 'file', x: at(0.3), y: G.bar[1], text: '0.3', w: narrow ? 40 : 52, o: 0 }, note: { t: 'txt', big: 1, x: G.note[0], y: G.note[1], text: '' },
    };
    const send = (id, i, text, s, c = '') => { items[id] = { t: 'tok', c, x: G.in[i][0], y: G.in[i][1], text, w: narrow ? 40 : 54, o: 0 }; return [[s, id, { o: 1 }, 0.2], [s + 0.4, id, { x: G.to[i][0], y: G.to[i][1] }, 1], [s + 1.5, id, { o: 0 }, 0.2]]; };
    return { items, live: 2, breakAt: 1, steps: [
      { len: 5.5, hot: [0], text: 'The node declares a parameter. The value in the code is the default, for when nobody says anything else.', do: [[0.4, 'code', { o: 1 }], ...send('a', 0, '0.3', 1), [2.6, 'node', { sub: ['max_speed', '0.3'] }], [2.6, 'track', { o: 1 }], [2.6, 'end', { o: 1 }], [2.6, 'lim', { o: 1 }], [2.6, 'dot', { o: 1 }]] },
      broken ? { len: 6.5, hot: [5], text: 'The file is for speed_limiter, but the node is called speed_limit. ROS 2 finds nothing for this node, and says nothing about it.', do: [[0.4, 'file', { o: 1 }], [1.4, 'file', { c: 'bad' }], [1.6, 'note', { text: 'The file was ignored', c: 'bad' }], [6.2, 'note', { text: '' }]] }
        : { len: 5.5, hot: [5, 6, 7], text: 'You start it with a settings file. The file replaces the default, and the code stays the same.', do: [[0.4, 'file', { o: 1 }], ...send('b', 1, '0.5', 1), [2.6, 'node', { sub: ['max_speed', '0.5'] }], [2.6, 'dot', { x: at(0.5), text: '0.5' }]] },
      { len: 6.5, hot: [9], text: `While it runs, you ask for ${v}. ${ok ? 'That is inside the allowed range, so the node accepts it.' : 'That is above the limit of 1.0, so ROS 2 refuses it and the old value stays.'}`, do: [[0.4, 'cli', { o: 1 }], ...send('c', 2, v, 1, ok ? '' : 'alarm'), [2.6, 'node', { sub: ['max_speed', ok ? v : was], c: ok ? 'on' : 'nd' }], ...(ok ? [[2.6, 'dot', { x: at(p.v), text: v }]] : [[2.6, 'cli', { c: 'bad', sub: 'refused' }]])] },
      { len: 6, hot: [2], text: 'The code reads the parameter again every second, so the change counts from the next reading on. After a restart, the file and the default count again.', do: [[0.6, 'note', { text: `Now driving at up to ${ok ? v : was} m/s`, c: 'strong' }]] },
    ] };
  },
});
}

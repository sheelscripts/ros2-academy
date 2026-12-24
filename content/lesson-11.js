{
const PY = 'robot_messages', CPP = 'robot_messages_cpp', ABOUT = 'The robot measures a distance and sets its speed.';
const DEPS = ['sensor_msgs', 'geometry_msgs'], PROGRAMS = ['range_sensor', 'cruise'];
const top = `import rclpy
from rclpy.executors import ExternalShutdownException
from rclpy.node import Node
`;
const sensorPy = `${top}from sensor_msgs.msg import Range


class RangeSensor(Node):

    def __init__(self):
        super().__init__('range_sensor')
        self.publisher = self.create_publisher(Range, 'range', 10)
        self.timer = self.create_timer(0.5, self.send_range)
        self.distance = 1.95

    def send_range(self):
        msg = Range()
        msg.header.stamp = self.get_clock().now().to_msg()
        msg.header.frame_id = 'front_sensor'
        msg.radiation_type = Range.ULTRASOUND
        msg.field_of_view = 0.5
        msg.min_range = 0.02
        msg.max_range = 4.0
        msg.range = self.distance
        self.publisher.publish(msg)
        self.distance -= 0.1
        if self.distance < 0.2:
            self.distance = 1.95
` + ROS.pyMain('RangeSensor');
const cruisePy = `from geometry_msgs.msg import Twist
${top}from sensor_msgs.msg import Range


class Cruise(Node):

    def __init__(self):
        super().__init__('cruise')
        self.publisher = self.create_publisher(Twist, 'cmd_vel', 10)
        self.subscription = self.create_subscription(
            Range, 'range', self.on_range, 10)

    def on_range(self, msg):
        command = Twist()
        if msg.range < 0.5:
            command.linear.x = 0.0
        else:
            command.linear.x = 0.3
        self.publisher.publish(command)
        self.get_logger().info(
            f'{msg.range:.2f} m ahead, speed {command.linear.x:.2f} m/s')
` + ROS.pyMain('Cruise');
const sensorCpp = `#include <chrono>
#include <memory>

#include "rclcpp/rclcpp.hpp"
#include "sensor_msgs/msg/range.hpp"

using namespace std::chrono_literals;

class RangeSensor : public rclcpp::Node
{
public:
  RangeSensor()
  : Node("range_sensor")
  {
    publisher_ = create_publisher<sensor_msgs::msg::Range>("range", 10);
    timer_ = create_wall_timer(500ms, [this]() {send_range();});
  }

private:
  void send_range()
  {
    sensor_msgs::msg::Range msg;
    msg.header.stamp = now();
    msg.header.frame_id = "front_sensor";
    msg.radiation_type = sensor_msgs::msg::Range::ULTRASOUND;
    msg.field_of_view = 0.5f;
    msg.min_range = 0.02f;
    msg.max_range = 4.0f;
    msg.range = distance_;
    publisher_->publish(msg);
    distance_ -= 0.1f;
    if (distance_ < 0.2f) {
      distance_ = 1.95f;
    }
  }

  rclcpp::Publisher<sensor_msgs::msg::Range>::SharedPtr publisher_;
  rclcpp::TimerBase::SharedPtr timer_;
  float distance_ = 1.95f;
};
` + ROS.cppMain('RangeSensor');
const cruiseCpp = `#include <memory>

#include "geometry_msgs/msg/twist.hpp"
#include "rclcpp/rclcpp.hpp"
#include "sensor_msgs/msg/range.hpp"

class Cruise : public rclcpp::Node
{
public:
  Cruise()
  : Node("cruise")
  {
    publisher_ = create_publisher<geometry_msgs::msg::Twist>("cmd_vel", 10);
    subscription_ = create_subscription<sensor_msgs::msg::Range>(
      "range", 10,
      [this](const sensor_msgs::msg::Range & msg) {on_range(msg);});
  }

private:
  void on_range(const sensor_msgs::msg::Range & msg)
  {
    geometry_msgs::msg::Twist command;
    if (msg.range < 0.5f) {
      command.linear.x = 0.0;
    } else {
      command.linear.x = 0.3;
    }
    publisher_->publish(command);
    RCLCPP_INFO(
      get_logger(), "%.2f m ahead, speed %.2f m/s", msg.range, command.linear.x);
  }

  rclcpp::Publisher<geometry_msgs::msg::Twist>::SharedPtr publisher_;
  rclcpp::Subscription<sensor_msgs::msg::Range>::SharedPtr subscription_;
};
` + ROS.cppMain('Cruise');
const L = (l) => l === 'py' ? PY : CPP;
const fields = [
  ['msg.header.stamp', 'Writes down when the reading was taken. header is a small message inside this message, and the dots lead you to the field.', 'Nothing fails here, but the time stays 0. Tools such as RViz then ignore the reading.'],
  ['msg.header.frame_id', 'Writes down where the reading was taken: at the front sensor. Lesson 21 uses this name.', 'Nothing fails here, but nobody knows which sensor measured it.'],
  ['msg.radiation_type', 'Says that the sensor uses ultrasound. ULTRASOUND is a constant: a name for a fixed number, defined in the message type.', 'The value stays 0, which happens to mean ultrasound.'],
  ['msg.field_of_view', 'The width of the sensor’s cone, in radians. 0.5 radians is about 29 degrees.', 'RViz draws a cone without any width.'],
  ['msg.min_range', 'The shortest distance the sensor can measure, in metres.', 'Readers cannot tell a real reading from a useless one.'],
  ['msg.max_range', 'The longest distance the sensor can measure, in metres.', 'Readers cannot tell a real reading from a useless one.'],
  ['msg.range', 'The reading itself, in metres.', 'The sensor reports 0.0, so the robot never moves.'],
];

LESSONS[11] = {
  goal: 'By the end, your robot will use the same message types as real robots, and you will be able to look up any type yourself.',
  minutes: 50,
  needs: 'You need Lesson 10.',
  words: ['message', 'field', 'interface', 'topic', 'node'],
  scene: 'messages',
  sceneNote: 'The slider moves the obstacle.',
  problem: `<p>In Lesson 10 you sent a single number, 0.45. Is that metres or centimetres? Which sensor measured it, and when? Is 4.0 a real distance, or does it mean “nothing found”? A bare number <strong>answers none of this</strong>.</p>
    <p>And if you make up your own format, no existing tool understands it: not RViz, not Gazebo, and not the thousands of packages that other people have written.</p>`,
  analogy: `<p>A message type is like a printed form. A parcel form has fixed boxes: name, street, weight in kilograms. Everyone fills in the same boxes, so every post office in the country can read it.</p>
    <p>A <strong>field</strong> is one box on the form. Some boxes contain a smaller form, the way “address” contains a street and a city.</p>`,
  breaks: 'A clerk notices when you write your phone number in the weight box. ROS 2 checks only that a number is a number. If you put centimetres into a metres field, nobody complains, and the robot drives into the wall.',
  whenTitle: 'Use a ready-made type when',
  use: ['It describes a common thing: a speed, a position, a camera picture, a battery.', 'You want RViz, Gazebo or navigation to understand it.', 'The names of its fields say exactly what you mean.'],
  avoid: ['You would have to misuse a field, such as putting a temperature into linear.x. Write your own type, as in Lesson 14.', 'You want to send several values as one text and take it apart later. Use a type with fields.', 'You only need one number for an experiment. Float32 is fine for that.'],
  mistake: 'Beginners send everything as <code>std_msgs/String</code> or <code>Float32</code>, because it is easy. The ROS 2 documentation advises against these types for finished code, because their field is called just “data” and tells nobody what it means.',
  tree: {
    py: [
      [0, 'robot_ws/src/', '', 'All your packages live here.'],
      [1, `${PY}/`, 'new', 'The package for this lesson.'],
      [2, `${PY}/range_sensor.py`, 'new', 'Sends distance readings, as a real sensor does.'],
      [2, `${PY}/cruise.py`, 'new', 'Reads the distance and sends a speed.'],
      [2, 'setup.py', 'changed', 'Names both programs.'],
      [2, 'package.xml', 'changed', 'Lists the two message packages you use.'],
    ],
    cpp: [
      [0, 'robot_ws/src/', '', 'All your packages live here.'],
      [1, `${CPP}/`, 'new', 'The package for this lesson.'],
      [2, 'src/range_sensor.cpp', 'new', 'Sends distance readings, as a real sensor does.'],
      [2, 'src/cruise.cpp', 'new', 'Reads the distance and sends a speed.'],
      [2, 'CMakeLists.txt', 'changed', 'Builds both programs.'],
      [2, 'package.xml', 'changed', 'Lists the two message packages you use.'],
    ],
  },
  patternNote: 'Every type follows the same rule: package, kind, name. sensor_msgs/msg/Range is the type Range from the package sensor_msgs.',
  skeleton: {
    py: { lang: 'py', code: `from PACKAGE_msgs.msg import TYPE

msg = TYPE()                      # an empty form
msg.FIELD = VALUE                 # fill in a box
msg.OUTER.INNER = VALUE           # a box inside a smaller form
self.publisher.publish(msg)
` },
    cpp: { lang: 'cpp', code: `#include "PACKAGE_msgs/msg/TYPE_IN_SMALL_LETTERS.hpp"

PACKAGE_msgs::msg::TYPE msg;      // an empty form
msg.FIELD = VALUE;                // fill in a box
msg.OUTER.INNER = VALUE;          // a box inside a smaller form
publisher_->publish(msg);
` },
  },
  codeNote: 'cmd_vel is short for “command velocity”. Almost every wheeled robot listens on this topic for a Twist message, so your cruise node could drive a real one.',
  lineNote: 'Lesson 8 explains the package files the same way.',
  files: {
    py: [
      { path: `~/robot_ws/src/${PY}/${PY}/range_sensor.py`, lang: 'py', role: 'The sensor', code: sensorPy },
      { path: `~/robot_ws/src/${PY}/${PY}/cruise.py`, lang: 'py', role: 'The driver', code: cruisePy },
      ...ROS.extras('py', PY, ABOUT, PROGRAMS, ['rclpy', ...DEPS])],
    cpp: [
      { path: `~/robot_ws/src/${CPP}/src/range_sensor.cpp`, lang: 'cpp', role: 'The sensor', code: sensorCpp },
      { path: `~/robot_ws/src/${CPP}/src/cruise.cpp`, lang: 'cpp', role: 'The driver', code: cruiseCpp },
      ...ROS.extras('cpp', CPP, ABOUT, PROGRAMS, ['rclcpp', ...DEPS])],
  },
  notes: {
    py: [
      ['from sensor_msgs.msg', 'Brings in Range, the standard form for a distance sensor.', 'NameError: Range is not defined.'],
      ['from geometry_msgs.msg', 'Brings in Twist, the standard form for a speed: forwards, sideways and turning.', 'NameError: Twist is not defined.'],
      ['self.publisher = self.create_publisher(Range', 'Will send Range messages on the topic range.', 'The sensor has no way to share its readings.'],
      ['self.publisher = self.create_publisher(Twist', 'Will send Twist messages on the topic cmd_vel.', 'The wheels never hear about a new speed.'],
      ['self.timer', 'Calls send_range twice a second.', 'The sensor never sends anything.'],
      ['            self.distance = 1.95', 'Moves the pretend obstacle back to where it started, so the demo repeats.', 'The distance stays low once it gets there.'],
      ['self.distance = 1.95', 'The pretend obstacle starts almost 2 metres away.', 'The callback fails with an AttributeError.'],
      ['def send_range', 'The callback that the timer runs.', 'The create_timer line fails.'],
      ['msg = Range()', 'Takes an empty form. Every number in it starts at 0.', 'There is nothing to fill in.'],
      ...fields,
      ['self.publisher.publish(msg)', 'Sends the finished form.', 'Nobody receives a reading.'],
      ['self.distance -= 0.1', 'The robot gets 10 cm closer.', 'Every reading is the same.'],
      ['if self.distance < 0.2', 'Checks whether the obstacle has almost been reached.', 'The distance falls below zero.'],
      ['self.subscription', 'Asks for messages, and keeps hold of the subscription.', 'The node never hears about a distance.'],
      ["Range, 'range'", 'The type, the topic, the callback and the queue size. The type has to match the sensor’s exactly.', 'With another type, no message arrives.'],
      ['def on_range', 'The callback. ROS 2 runs it for each reading.', 'The create_subscription line fails.'],
      ['command = Twist()', 'Takes an empty speed form. All six numbers start at 0, which means “stand still”.', 'There is nothing to send to the wheels.'],
      ['if msg.range < 0.5', 'Reads the distance out of the message. Closer than half a metre is too close.', 'The robot never stops.'],
      ['command.linear.x = 0.0', 'Speed 0: stop. linear is a smaller form inside Twist, and x means forwards.', 'Python reports a syntax error, because the if block would be empty.'],
      ['command.linear.x = 0.3', 'Drives forwards at 0.3 metres per second.', 'The robot never moves.'],
      ['self.publisher.publish(command)', 'Sends the speed to the wheels.', 'The decision never leaves this node.'],
      ['self.get_logger().info(', 'Prints the line below in the terminal.', 'The node works, but you cannot see it.'],
      ["f'{msg.range", 'The distance and the chosen speed, with two decimal places each.', 'There is nothing to print.'],
      ...ROS.notes.py,
    ],
    cpp: [
      ['#include "sensor_msgs', 'Loads Range, the standard form for a distance sensor. File names use small letters.', 'The compiler does not know sensor_msgs::msg::Range.'],
      ['#include "geometry_msgs', 'Loads Twist, the standard form for a speed: forwards, sideways and turning.', 'The compiler does not know geometry_msgs::msg::Twist.'],
      ['RangeSensor()', 'The constructor: runs once when the node is created.', 'Nothing gets set up.'],
      ['Cruise()', 'The constructor: runs once when the node is created.', 'Nothing gets set up.'],
      ['publisher_ = create_publisher<sensor', 'Will send Range messages on the topic range.', 'The program crashes when it publishes.'],
      ['publisher_ = create_publisher<geometry', 'Will send Twist messages on the topic cmd_vel.', 'The program crashes when it publishes.'],
      ['timer_ = ', 'Runs send_range twice a second.', 'The sensor never sends anything.'],
      ['void send_range', 'The function that the timer runs.', 'The lambda has nothing to call, so it does not compile.'],
      ['sensor_msgs::msg::Range msg', 'Takes an empty form. Every number in it starts at 0.', 'There is nothing to fill in.'],
      ...fields,
      ['publisher_->publish(msg)', 'Sends the finished form.', 'Nobody receives a reading.'],
      ['distance_ -= ', 'The robot gets 10 cm closer.', 'Every reading is the same.'],
      ['if (distance_', 'Checks whether the obstacle has almost been reached.', 'The distance falls below zero.'],
      ['distance_ = 1.95f', 'Moves the pretend obstacle back to where it started.', 'The distance stays low.'],
      ['rclcpp::Publisher<', 'Declares the variable that holds the publisher.', 'It does not compile, because publisher_ is unknown.'],
      ['float distance_', 'The pretend obstacle starts 2 metres away.', 'It does not compile, because distance_ is unknown.'],
      ['subscription_ = ', 'Asks for Range messages, and keeps hold of the subscription.', 'The node never hears about a distance.'],
      ['"range", 10', 'The topic and the queue size.', 'With another name, no message arrives.'],
      ['[this](const', 'A lambda that passes each message to on_range.', 'It does not compile, because a subscription needs a function to call.'],
      ['void on_range', 'Handles one reading.', 'The lambda has nothing to call, so it does not compile.'],
      ['geometry_msgs::msg::Twist command', 'Takes an empty speed form. All six numbers start at 0, which means “stand still”.', 'There is nothing to send to the wheels.'],
      ['if (msg.range', 'Reads the distance out of the message. Closer than half a metre is too close.', 'The robot never stops.'],
      ['command.linear.x = 0.0', 'Speed 0: stop. linear is a smaller form inside Twist, and x means forwards.', 'Nothing, because the field already starts at 0. The line makes your intention clear.'],
      ['command.linear.x = 0.3', 'Drives forwards at 0.3 metres per second.', 'The robot never moves.'],
      ['publisher_->publish(command)', 'Sends the speed to the wheels.', 'The decision never leaves this node.'],
      ['RCLCPP_INFO(', 'Prints the line below in the terminal.', 'The node works, but you cannot see it.'],
      ['get_logger(), "', 'The text, and the values that fill in the two %.2f places.', 'RCLCPP_INFO has nothing to print, so it does not compile.'],
      ['rclcpp::Subscription<', 'Declares the variable that holds the subscription.', 'If nothing holds it, it is deleted and messages stop.'],
      ...ROS.notes.cpp,
    ],
  },
  run: Object.fromEntries(['py', 'cpp'].map((l) => [l, [
    ROS.start,
    { where: 'box', say: 'Before you write any code, look at the two forms. This command works for every type.', cmd: 'ros2 interface show geometry_msgs/msg/Twist\nros2 interface show sensor_msgs/msg/Range', out: '# This expresses velocity in free space broken into its linear and angular parts.\n\nVector3  linear\n\tfloat64 x\n\tfloat64 y\n\tfloat64 z\nVector3  angular\n\tfloat64 x\n\tfloat64 y\n\tfloat64 z\n…', note: 'float64 and float32 are decimal numbers, stored with more or less precision. The comments that start with # say which unit to use. ROS 2 uses metres, seconds and radians everywhere.' },
    ROS.create(l, L(l), [l === 'py' ? 'rclpy' : 'rclcpp', ...DEPS]),
    ROS.paste,
    ROS.build(L(l)),
    { where: 'box', say: 'Start the sensor in the background, then the driver.', cmd: `ros2 run ${L(l)} range_sensor &\nros2 run ${L(l)} cruise`, out: '[INFO] [time] [cruise]: 1.85 m ahead, speed 0.30 m/s\n[INFO] [time] [cruise]: 1.75 m ahead, speed 0.30 m/s\n…\n[INFO] [time] [cruise]: 0.45 m ahead, speed 0.00 m/s', note: 'When you are finished, press Ctrl+C, then type kill %1 to stop the sensor.' },
    ROS.another('second'),
    { where: 'box', say: 'Look at one whole message, and then at the type of the speed topic.', cmd: 'ros2 topic echo /range --once\nros2 topic type /cmd_vel', out: 'header:\n  stamp:\n    sec: 1766600000\n    nanosec: 123456789\n  frame_id: front_sensor\nradiation_type: 0\nfield_of_view: 0.5\nmin_range: 0.019999999552965164\nmax_range: 4.0\nrange: 1.5499999523162842\nvariance: 0.0\n---\ngeometry_msgs/msg/Twist', note: ROS.again },
  ]])),
  errors: [
    { msg: { py: "Assertion `PyFloat_Check(field)' failed.", cpp: 'class … has no member named …' }, cause: { py: 'You put a whole number, such as 2, into a field for decimal numbers. Python treats 2 and 2.0 as different types.', cpp: 'The field name is wrong. Types have fixed names, and range and Range are not the same.' }, fix: { py: 'msg.range = 2.0', cpp: 'ros2 interface show sensor_msgs/msg/Range' }, lang: { py: 'py', cpp: 'bash' }, label: { py: 'What it should look like' } },
    { msg: 'No messages arrive, although the topic name is right', cause: 'The two nodes use different types on the same topic. ROS 2 does not connect them.', fix: 'ros2 topic info /range --verbose', then: 'Look at the lines that say “Topic type”. They all have to be the same.' },
    { msg: { py: "ModuleNotFoundError: No module named '…_msgs'", cpp: 'fatal error: …_msgs/msg/….hpp: No such file or directory' }, cause: { py: 'The message package is not installed, or its name is misspelled.', cpp: 'The message package is missing from CMakeLists.txt, or the file name has capital letters.' }, fix: 'cd /robot_ws\nrosdep install --from-paths src --ignore-src -y', then: 'This installs what package.xml lists, so add the message package there first.' },
  ],
  exercise: {
    task: 'Make the robot brake gently. Below 0.5 metres it still stops. Between 0.5 and 1 metre it drives at 0.1 metres per second, and turns at 0.5 radians per second to get around the obstacle. Use the field that Twist already has for turning.',
    check: { py: `ros2 run ${PY} range_sensor &\nros2 run ${PY} cruise &\nros2 topic echo /cmd_vel geometry_msgs/msg/Twist`, cpp: `ros2 run ${CPP} range_sensor &\nros2 run ${CPP} cruise &\nros2 topic echo /cmd_vel geometry_msgs/msg/Twist` }, checkNote: 'Build, source, and check your answer. When the distance is between 0.5 and 1 metre, you want to see this:',
    expect: 'linear:\n  x: 0.1\n  y: 0.0\n  z: 0.0\nangular:\n  x: 0.0\n  y: 0.0\n  z: 0.5',
    hints: ['A robot on wheels turns around the axis that points up. That is z.', 'Look at the output of ros2 interface show geometry_msgs/msg/Twist again. Which part is not linear?', { py: 'Add an elif between the if and the else.', cpp: 'Add an else if between the if and the else.' }],
    solution: {
      py: [{ path: `~/robot_ws/src/${PY}/${PY}/cruise.py`, lang: 'py', code: cruisePy.replace('        else:\n', '        elif msg.range < 1.0:\n            command.linear.x = 0.1\n            command.angular.z = 0.5\n        else:\n') }],
      cpp: [{ path: `~/robot_ws/src/${CPP}/src/cruise.cpp`, lang: 'cpp', code: cruiseCpp.replace('    } else {\n', '    } else if (msg.range < 1.0f) {\n      command.linear.x = 0.1;\n      command.angular.z = 0.5;\n    } else {\n') }],
    },
  },
  quiz: [
    { q: 'You want to share the battery level. What do you do first?', a: [['Write a new message type.', 'Look first. sensor_msgs/msg/BatteryState already exists, and other tools understand it.'], ['Search the ready-made types.', 'Yes. ros2 interface list | grep -i battery finds it in a second.', 1], ['Send it as text: "battery=80".', 'Every reader would have to take the text apart, and each would do it a little differently.']] },
    { q: 'Your sensor reports 80 for an obstacle 80 cm away. What happens in cruise?', a: [['ROS 2 reports a wrong unit.', 'ROS 2 does not know about units. It sees a number in a number field.'], ['The robot does not stop, because 80 means 80 metres.', 'Yes. ROS 2 distances are in metres, so the right value is 0.8.', 1], ['ROS 2 converts it for you.', 'It never changes your numbers.']] },
    { q: 'What is msg.header.stamp for?', a: [['It says when the reading was taken.', 'Yes. A reading from two seconds ago is dangerous if you believe that it is new.', 1], ['It counts the messages.', 'That was an old field called seq. ROS 2 no longer has it.'], ['It locks the message so that nobody can change it.', 'Messages are not locked. stamp is a time.']] },
  ],
  sources: [['About interfaces (ROS 2 Jazzy docs)', 'https://docs.ros.org/en/jazzy/Concepts/Basic/About-Interfaces.html'], ['Common message types (GitHub)', 'https://github.com/ros2/common_interfaces/tree/jazzy'], ['Standard units in ROS, REP 103', 'https://www.ros.org/reps/rep-0103.html']],
  cheat: { title: 'Message types', rows: [['ros2 interface show PACKAGE/msg/TYPE', 'Show the fields of a type'], ['ros2 interface list | grep -i WORD', 'Search for a type'], ['ros2 topic type /TOPIC', 'Which type a topic uses'], ['ros2 topic pub --once /cmd_vel geometry_msgs/msg/Twist "{linear: {x: 0.2}}"', 'Send a speed by hand']] },
};

SCENES.messages = Story({
  label: 'A sensor fills in a Range form and sends it on a topic. The cruise node reads the distance and sends a speed.',
  size: { wide: [960, 350], narrow: [360, 480] },
  params: [{ id: 'd', label: 'Real distance', min: 0.2, max: 1.8, step: 0.4, value: 1.4, format: (v) => `${v.toFixed(1)} m` }],
  code: (p, broken, lang) => { const v = broken ? `${(p.d * 100).toFixed(1)}` : p.d.toFixed(1), py = lang === 'py', e = py ? '' : ';', c = py ? '#' : '//';
    return [py ? 'msg = Range()' : 'sensor_msgs::msg::Range msg;', `msg.header.stamp = ${py ? 'self.get_clock().now().to_msg()' : 'now()'}${e}`, `msg.header.frame_id = ${py ? "'front_sensor'" : '"front_sensor"'}${e}`, `msg.range = ${v}${py ? '' : 'f'}${e}${broken ? `      ${c} centimetres!` : ''}`, `${py ? 'self.publisher.' : 'publisher_->'}publish(msg)${e}`, '', py ? 'if msg.range < 0.5:' : 'if (msg.range < 0.5f) {', `    command.linear.x = 0.0${e}`, py ? 'else:' : '} else {', `    command.linear.x = 0.3${e}`]; },
  build(p, broken, narrow) {
    const v = broken ? p.d * 100 : p.d, stop = v < 0.5, crash = broken && p.d < 0.5, box = (r, more) => ({ t: 'box', x: r[0], y: r[1], w: r[2], h: r[3], ...more });
    const G = narrow ? { s: [6, 10, 152, 58], f: [6, 84, 210, 116], c: [6, 262, 152, 58], w: [202, 262, 152, 58], a: [[82, 200], [82, 262]], b: [[158, 291], [202, 291]], m: [82, 231], k: [180, 344], y: 408, x0: 40, x1: 330, note: [180, 468] }
      : { s: [20, 20, 190, 66], f: [20, 104, 270, 128], c: [430, 104, 190, 74], w: [760, 104, 180, 74], a: [[290, 141], [430, 141]], b: [[620, 141], [760, 141]], m: [360, 141], k: [690, 141], y: 286, x0: 80, x1: 880, note: [480, 338] };
    const items = {
      sensor: box(G.s, { title: 'range_sensor', sub: 'measures', c: 'nd' }), form: box(G.f, { a: 'start', title: 'Range', sub: ['stamp', 'frame_id', 'range'], c: 'dim', o: 0 }),
      cruise: box(G.c, { title: 'cruise', sub: 'waiting', c: 'nd', o: 0 }), wheels: box(G.w, { title: 'Wheels', sub: 'standing still', o: 0 }),
      a: { t: 'line', c: 't', pts: G.a, o: 0 }, b: { t: 'line', c: 't', pts: G.b, o: 0 },
      m: { t: 'tok', x: G.m[0], y: G.m[1], text: 'Range', w: narrow ? 52 : 66, o: 0 }, k: { t: 'tok', x: G.k[0], y: G.k[1], text: `Twist ${stop ? '0.0' : '0.3'}`, w: narrow ? 72 : 92, o: 0 },
      road: { t: 'line', pts: [[G.x0 - 20, G.y + 18], [G.x1 + 20, G.y + 18]] }, wall: { t: 'line', c: 'bad', pts: [[G.x1 + 20, G.y - 14], [G.x1 + 20, G.y + 18]] },
      robot: { t: 'tok', c: 'file', x: 0, y: G.y, text: 'robot', w: narrow ? 48 : 62 }, note: { t: 'txt', big: 1, x: G.note[0], y: G.note[1], text: `Obstacle ${p.d.toFixed(1)} m ahead` },
    };
    const per = (G.x1 - G.x0 - 40) / 2; items.robot.x = G.x1 - 24 - p.d * per;
    const shown = `range: ${broken ? v.toFixed(0) : v.toFixed(1)}`;
    return { items, live: 1, breakAt: 1, steps: [
      { len: 4.5, hot: [0], text: 'A message type is an empty form. Range has a box for the time, one for the place, and one for the distance. The real type has a few more.', do: [[0.6, 'form', { o: 1 }]] },
      { len: 5.5, hot: [1, 2, 3], text: broken ? 'The sensor writes the distance in centimetres. ROS 2 sees a number in a number box, and accepts it.' : 'The sensor fills it in: when, where, and how far in metres.', do: [[0.5, 'form', { sub: ['stamp: now', 'frame_id'] }], [1.4, 'form', { sub: ['stamp: now', 'frame_id: front_sensor'] }], [2.3, 'form', { c: broken ? 'bad' : 'on', sub: ['stamp: now', 'frame_id: front_sensor', shown] }]] },
      { len: 5, hot: [4], text: 'The whole form travels as one message on the topic range.', do: [[0.3, 'cruise', { o: 1 }], [0.5, 'a', { o: 1 }], [1, 'm', { o: 1 }, 0.3], [2.6, 'm', { o: 0 }, 0.3], [2.8, 'cruise', { sub: `reads ${broken ? v.toFixed(0) : v.toFixed(1)}` }]] },
      { len: 5, hot: stop ? [6, 7] : [8, 9], text: `cruise compares ${broken ? v.toFixed(0) : v.toFixed(1)} with 0.5 and fills in a second form, a Twist: ${stop ? 'speed 0, stop' : 'speed 0.3 metres per second'}.`, do: [[0.3, 'wheels', { o: 1 }], [0.5, 'b', { o: 1 }], [1.2, 'k', { o: 1 }, 0.3], [2.8, 'k', { o: 0 }, 0.3], [3, 'wheels', { sub: stop ? 'stopped' : 'driving, 0.3 m/s', c: 'on' }]] },
      { len: 6, hot: stop ? [7] : [9], text: crash ? 'The obstacle is closer than half a metre, and the robot still drives on. No error appears anywhere. Always send metres.' : broken ? 'It happens to be safe for now. But cruise will never stop, because it believes that every obstacle is many metres away.' : stop ? 'The robot stands still, because the obstacle is closer than half a metre.' : 'The robot drives on. The next message arrives half a second later, and the decision is made again.', do: stop ? [[0.4, 'note', { text: 'Stopped in time', c: 'strong' }]] : [[0.4, 'robot', { x: crash ? G.x1 - 12 : G.x1 - 24 - Math.max(0.1, p.d - 0.3) * per }, 2.4], [2.4, 'note', crash ? { text: 'Crash', c: 'bad' } : broken ? { text: 'It will not stop', c: 'bad' } : { text: 'Driving, still clear', c: 'strong' }], ...(crash ? [[2.4, 'robot', { c: 'alarm' }]] : [])] },
    ] };
  },
});
}

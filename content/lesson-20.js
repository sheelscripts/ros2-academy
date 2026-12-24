{
const PY = 'robot_debug', CPP = 'robot_debug_cpp', ABOUT = 'A robot with three faults, for practising.', PROGRAMS = ['front_sensor', 'brake'];
const sensorPy = `import rclpy
from rclpy.executors import ExternalShutdownException
from rclpy.node import Node
from rclpy.qos import qos_profile_sensor_data
from std_msgs.msg import Float32


class FrontSensor(Node):

    def __init__(self):
        super().__init__('front_sensor')
        self.distance = 150.0
        self.publisher = self.create_publisher(
            Float32, 'front_range', qos_profile_sensor_data)
        self.timer = self.create_timer(0.5, self.measure)

    def measure(self):
        self.publisher.publish(Float32(data=self.distance))
        self.distance -= 10.0
        if self.distance < 20.0:
            self.distance = 150.0
` + ROS.pyMain('FrontSensor');
const brakePy = `import rclpy
from rclpy.executors import ExternalShutdownException
from rclpy.node import Node
from std_msgs.msg import Float32


class Brake(Node):

    def __init__(self):
        super().__init__('brake')
        self.subscription = self.create_subscription(
            Float32, 'front_distance', self.on_distance, 10)
        self.get_logger().info('Waiting for distances')

    def on_distance(self, msg):
        if msg.data < 0.5:
            self.get_logger().warning(f'{msg.data:.2f} m ahead, braking')
        else:
            self.get_logger().info(f'{msg.data:.2f} m ahead, driving')
` + ROS.pyMain('Brake');
const sensorCpp = `#include <chrono>
#include <memory>

#include "rclcpp/rclcpp.hpp"
#include "std_msgs/msg/float32.hpp"

using namespace std::chrono_literals;
using std_msgs::msg::Float32;

class FrontSensor : public rclcpp::Node
{
public:
  FrontSensor()
  : Node("front_sensor")
  {
    publisher_ = create_publisher<Float32>("front_range", rclcpp::SensorDataQoS());
    timer_ = create_wall_timer(500ms, [this]() {measure();});
  }

private:
  void measure()
  {
    Float32 msg;
    msg.data = distance_;
    publisher_->publish(msg);
    distance_ -= 10.0f;
    if (distance_ < 20.0f) {
      distance_ = 150.0f;
    }
  }

  rclcpp::Publisher<Float32>::SharedPtr publisher_;
  rclcpp::TimerBase::SharedPtr timer_;
  float distance_ = 150.0f;
};
` + ROS.cppMain('FrontSensor');
const brakeCpp = `#include <memory>

#include "rclcpp/rclcpp.hpp"
#include "std_msgs/msg/float32.hpp"

using std_msgs::msg::Float32;

class Brake : public rclcpp::Node
{
public:
  Brake()
  : Node("brake")
  {
    subscription_ = create_subscription<Float32>(
      "front_distance", 10, [this](const Float32 & msg) {on_distance(msg);});
    RCLCPP_INFO(get_logger(), "Waiting for distances");
  }

private:
  void on_distance(const Float32 & msg)
  {
    if (msg.data < 0.5f) {
      RCLCPP_WARN(get_logger(), "%.2f m ahead, braking", msg.data);
    } else {
      RCLCPP_INFO(get_logger(), "%.2f m ahead, driving", msg.data);
    }
  }

  rclcpp::Subscription<Float32>::SharedPtr subscription_;
};
` + ROS.cppMain('Brake');
const L = (l) => l === 'py' ? PY : CPP, DEPS = { py: ['rclpy', 'std_msgs'], cpp: ['rclcpp', 'std_msgs'] };

LESSONS[20] = {
  goal: 'By the end, you will find the fault in a silent robot step by step, instead of guessing.',
  minutes: 75,
  needs: 'You need Lessons 17 and 18, and the desktop from Lesson 3 in your browser.',
  words: ['bag', 'log level', 'Quality of Service', 'remapping', 'topic', 'node'],
  scene: 'debugging', whenTitle: 'Search step by step when',
  sceneNote: 'The slider chooses the hidden fault. Watch at which step it is found.',
  problem: `<p>You start the robot. No error, no warning, and <strong>nothing moves</strong>. The fault could be anywhere: a program that is not running, a wrong name, a wrong rule, a wrong number.</p>
    <p>Most beginners now change something in the code, build, try again, and change the next thing. After an hour there are three new faults, and the old one is still there.</p>`,
  analogy: `<p>A lamp does not light up. You do not take it apart. You ask the simple questions first: Is it plugged in? Is there power? Is the bulb all right? Each answer rules out half of the possibilities.</p>
    <p>With a robot, the questions are: Is the node <strong>running</strong>? Are the two sides <strong>connected</strong>? Do the <strong>rules</strong> fit? Is the <strong>value</strong> right? There is one command for each of them.</p>`,
  breaks: 'A lamp usually has one fault. In a robot, one fault can hide the next: as long as no message arrives, you cannot see that the numbers are wrong. So after each repair, start again with the first question.',
  use: ['Something stays silent, and there is no error message.', 'It worked yesterday, and you do not know what has changed.', 'You want to ask for help. The answers to the four questions are what people will ask you for.'],
  avoid: ['There is an error message. Read it first, from the last line upwards. It often names the file and the line.', 'You are tempted to change several things at once. Then you will not know which one helped.'],
  mistake: 'Many people add log lines everywhere and look at the code for an hour. In ROS 2, you can watch a running robot <strong>from the outside</strong>, without changing a single line. Do that first.',
  tree: {
    py: [
      [0, 'robot_ws/src/', '', 'All your packages live here.'],
      [1, `${PY}/`, 'new', 'A robot with three faults in it.'],
      [2, `${PY}/front_sensor.py`, 'new', 'Measures a pretend distance.'],
      [2, `${PY}/brake.py`, 'new', 'Should brake when something is close.'],
      [2, 'setup.py', 'changed', 'Names both programs.'],
      [2, 'package.xml', 'changed', 'Adds std_msgs.'],
    ],
    cpp: [
      [0, 'robot_ws/src/', '', 'All your packages live here.'],
      [1, `${CPP}/`, 'new', 'A robot with three faults in it.'],
      [2, 'src/front_sensor.cpp', 'new', 'Measures a pretend distance.'],
      [2, 'src/brake.cpp', 'new', 'Should brake when something is close.'],
      [2, 'CMakeLists.txt', 'changed', 'Builds both programs.'],
      [2, 'package.xml', 'changed', 'Adds std_msgs.'],
    ],
  },
  patternNote: 'Four questions, always in this order. The first answer that surprises you is the place to look.',
  skeleton: { lang: 'bash', label: 'The search, step by step', code: `ros2 node list                    # 1. Is it running?
ros2 topic info /TOPIC            # 2. Is there someone on both sides?
ros2 topic info /TOPIC --verbose  # 3. Do the delivery rules fit?
ros2 topic echo /TOPIC            # 4. Are the values right?
` },
  codeNote: 'This robot has three faults on purpose. It builds without a warning, and it runs without an error. Paste the code without studying it, so that you can practise the search.',
  lineNote: 'Lesson 8 explains the package files the same way. If you want to find the faults yourself, read this part afterwards.',
  files: {
    py: [
      { path: `~/robot_ws/src/${PY}/${PY}/front_sensor.py`, lang: 'py', role: 'The sensor', code: sensorPy },
      { path: `~/robot_ws/src/${PY}/${PY}/brake.py`, lang: 'py', role: 'The brake', code: brakePy },
      ...ROS.extras('py', PY, ABOUT, PROGRAMS, DEPS.py)],
    cpp: [
      { path: `~/robot_ws/src/${CPP}/src/front_sensor.cpp`, lang: 'cpp', role: 'The sensor', code: sensorCpp },
      { path: `~/robot_ws/src/${CPP}/src/brake.cpp`, lang: 'cpp', role: 'The brake', code: brakeCpp },
      ...ROS.extras('cpp', CPP, ABOUT, PROGRAMS, DEPS.cpp)],
  },
  notes: {
    py: [
      ['from rclpy.qos', 'Brings in the ready-made delivery rules for sensors, from Lesson 18.', 'NameError in the line that uses them.'],
      ['from std_msgs', 'Brings in Float32, a message with one number.', 'NameError: Float32 is not defined.'],
      ['self.distance = 150.0', 'The pretend distance at the start. Which unit could this be?', 'The first measurement fails with an AttributeError.'],
      ['self.publisher = ', 'Creates the publisher. Its details are on the next line.', 'No distances are sent.'],
      ["Float32, 'front_range'", 'The type, the name of the topic, and the delivery rules. Compare both with the brake.', 'The publisher cannot be created.'],
      ['self.timer', 'Measures twice a second.', 'No distances are sent.'],
      ['def measure', 'The callback that the timer runs.', 'The create_timer line fails.'],
      ['self.publisher.publish', 'Sends the distance.', 'Nobody receives anything.'],
      ['self.distance -= ', 'The pretend obstacle comes closer.', 'The distance never changes.'],
      ['if self.distance < 20', 'Has it come very close?', 'The distance goes below zero.'],
      ['self.subscription = ', 'Subscribes to a topic. Its details are on the next line.', 'The node never asks for messages.'],
      ["Float32, 'front_distance'", 'The type, the name of the topic, the callback, and the delivery rules. 10 means reliable. Compare them with the sensor.', 'The subscription cannot be created.'],
      ["self.get_logger().info('Waiting", 'Shows that the node is alive.', 'You cannot tell a waiting node from a dead one.'],
      ['def on_distance', 'Runs for each distance.', 'The create_subscription line fails.'],
      ['if msg.data < 0.5', 'Closer than 0.5 is too close. The brake thinks in metres.', 'The robot never brakes.'],
      ['self.get_logger().warning', 'Shows that it brakes.', 'You do not see that it brakes.'],
      ['self.get_logger().info', 'Shows that it drives.', 'You do not see which distances arrive.'],
      ...ROS.notes.py,
    ],
    cpp: [
      ['#include "std_msgs', 'Loads Float32, a message with one number.', 'The compiler does not know Float32.'],
      ['using std_msgs', 'Lets you write the short name.', 'You have to write the long name everywhere.'],
      ['FrontSensor()', 'The constructor: runs once when the node is created.', 'Nothing gets set up.'],
      ['publisher_ = ', 'Creates the publisher, with the name of the topic and the delivery rules. Compare both with the brake.', 'The program crashes when it publishes.'],
      ['timer_ = ', 'Measures twice a second.', 'No distances are sent.'],
      ['void measure', 'The function that the timer runs.', 'The lambda has nothing to call, so it does not compile.'],
      ['Float32 msg', 'Takes an empty message.', 'There is nothing to fill in.'],
      ['msg.data = ', 'Fills in the distance.', 'The distance is always 0.'],
      ['publisher_->publish', 'Sends it.', 'Nobody receives anything.'],
      ['distance_ -= ', 'The pretend obstacle comes closer.', 'The distance never changes.'],
      ['if (distance_ < 20', 'Has it come very close?', 'The distance goes below zero.'],
      ['distance_ = 150', 'Then start again from far away.', 'The distance goes below zero.'],
      ['rclcpp::Publisher<', 'Declares the variable that holds the publisher.', 'It does not compile, because publisher_ is unknown.'],
      ['float distance_', 'The pretend distance at the start. Which unit could this be?', 'It does not compile, because distance_ is unknown.'],
      ['Brake()', 'The constructor: runs once when the node is created.', 'Nothing gets set up.'],
      ['subscription_ = ', 'Subscribes to a topic. Its details are on the next line.', 'The node never asks for messages.'],
      ['"front_distance", 10', 'The name of the topic, the delivery rules, and the callback. 10 means reliable. Compare them with the sensor.', 'The subscription cannot be created.'],
      ['RCLCPP_INFO(get_logger(), "Waiting', 'Shows that the node is alive.', 'You cannot tell a waiting node from a dead one.'],
      ['void on_distance', 'Runs for each distance.', 'The lambda has nothing to call, so it does not compile.'],
      ['if (msg.data < 0.5f)', 'Closer than 0.5 is too close. The brake thinks in metres.', 'The robot never brakes.'],
      ['RCLCPP_WARN', 'Shows that it brakes.', 'You do not see that it brakes.'],
      ['RCLCPP_INFO', 'Shows that it drives.', 'You do not see which distances arrive.'],
      ['rclcpp::Subscription<', 'Declares the variable that holds the subscription.', 'If nothing holds it, the subscription disappears at once.'],
      ...ROS.notes.cpp,
    ],
  },
  run: Object.fromEntries(['py', 'cpp'].map((l) => [l, [
    ROS.start,
    ROS.create(l, L(l), DEPS[l]),
    ROS.paste,
    ROS.build(L(l)),
    { where: 'box', say: 'Start both programs. The brake waits, and nothing else happens.', cmd: `ros2 run ${L(l)} front_sensor &\nros2 run ${L(l)} brake`, out: '[INFO] [time] [brake]: Waiting for distances' },
    ROS.another('second'),
    { where: 'box', say: 'Question 1: are both running? Question 2: is there someone on both sides of the topic?', cmd: 'ros2 node list\nros2 topic info /front_distance\nros2 topic list', out: '/brake\n/front_sensor\nType: std_msgs/msg/Float32\nPublisher count: 0\nSubscription count: 1\n/front_distance\n/front_range\n…', note: 'Nobody publishes on /front_distance. The sensor uses another name, /front_range: that is fault 1. ' + ROS.again },
    { where: 'box', say: 'You can test this idea without touching the code. Stop the brake in the first terminal with Ctrl+C, and start it with the other name.', cmd: `ros2 run ${L(l)} brake --ros-args -r front_distance:=front_range`, out: "[INFO] [time] [brake]: Waiting for distances\n[WARN] [time] [brake]: New publisher discovered on topic " + (l === 'py' ? "'front_distance', offering incompatible QoS. No messages will be received from it. Last incompatible policy: RELIABILITY" : "'/front_range', offering incompatible QoS. No messages will be sent to it. Last incompatible policy: RELIABILITY_QOS_POLICY"), note: 'Better: now there is a message. The brake asks for reliable, and the sensor offers best effort. That is fault 2.' },
    { where: 'edit', say: { py: 'Repair fault 2 in brake.py: add the line from rclpy.qos import qos_profile_sensor_data, and replace the 10 in create_subscription with qos_profile_sensor_data.', cpp: 'Repair fault 2 in brake.cpp: replace the 10 in create_subscription with rclcpp::SensorDataQoS().' }[l] },
    { where: 'box', say: 'Stop the brake, build, and start it with the same name as before. Now messages arrive.', cmd: `cd /robot_ws\ncolcon build --packages-select ${L(l)}\nsource install/setup.bash\nros2 run ${L(l)} brake --ros-args -r front_distance:=front_range`, out: '[INFO] [time] [brake]: Waiting for distances\n[INFO] [time] [brake]: 70.00 m ahead, driving\n[INFO] [time] [brake]: 60.00 m ahead, driving\n…', note: 'Does this look right to you? That is question 4, and it is your exercise.' },
    { where: 'box', say: 'See the whole robot as a picture. Open the desktop from Lesson 3 in your browser, then start this in the second terminal. Close the window when you are finished.', cmd: 'rqt_graph', note: 'If you see no nodes, press the refresh button at the top left of the window. Ovals are nodes.' },
    { where: 'box', say: 'Some faults appear once a day. Record what the sensor sends, and stop the recording with Ctrl+C after about ten seconds.', cmd: 'cd /robot_ws\nros2 bag record -o test_drive --topics /front_range', out: "[INFO] [time] [rosbag2_recorder]: Listening for topics...\n[INFO] [time] [rosbag2_recorder]: Subscribed to topic '/front_range'\n…" },
    { where: 'box', say: 'Now stop the sensor, and play the recording. The brake cannot tell the difference.', cmd: 'pkill -f lib/robot_debug.*/front_sensor\nros2 bag info test_drive\nros2 bag play test_drive', out: 'Files:             test_drive_0.mcap\n…\nDuration:          …\nMessages:          20\nTopic information: Topic: /front_range | Type: std_msgs/msg/Float32 | Count: 20 | …' },
    { where: 'box', say: 'If everything seems to be wrong, ask ROS 2 to examine itself.', cmd: 'ros2 doctor', out: 'All … checks passed', note: 'Warnings about newer versions of packages are normal. ros2 doctor --report prints everything about your system, which is useful when you ask others for help.' },
  ]])),
  errors: [
    { msg: 'No error, and nothing happens', cause: 'Two sides are not connected. This is the most common fault in ROS 2, and it never prints an error.', fix: 'ros2 topic list\nros2 topic info /front_range --verbose', then: 'Look for a topic with a publisher but no subscription, and for another one with the opposite.' },
    { msg: 'Output folder \'test_drive\' already exists', cause: 'ros2 bag never writes over an old recording. That is a good thing.', fix: 'ros2 bag record -o test_drive_2 --topics /front_range', then: 'Choose a new name. Without -o, the name contains the date and the time.' },
    { msg: 'Your change has no effect', cause: 'An old copy of the program is still running, you did not build, or this terminal still uses the old build.', fix: 'ros2 node list\npkill -f lib/robot_debug\ncd /robot_ws\ncolcon build\nsource install/setup.bash', then: 'pkill -f stops every program whose path contains these words. Check that the list is empty before you start again.' },
  ],
  exercise: {
    task: 'Find and repair fault 3: the brake reports 60 metres, but the obstacle is much closer, and it never brakes. Use a command to find out which side is wrong. Then repair faults 1 and 3 in the code, so that the robot works without any extra words on the command line. The topic should be called <code>front_distance</code>.',
    check: { py: `ros2 run ${PY} front_sensor &\nros2 run ${PY} brake`, cpp: `ros2 run ${CPP} front_sensor &\nros2 run ${CPP} brake` }, checkNote: 'Stop the old programs, build, source, and check your answer:', expect: '[INFO] [time] [brake]: Waiting for distances\n[INFO] [time] [brake]: 1.40 m ahead, driving\n…\n[WARN] [time] [brake]: 0.40 m ahead, braking',
    hints: ['ros2 topic echo shows what the sensor really sends, before the brake touches it.', 'ROS 2 uses metres everywhere. A distance of 150 that shrinks by 10 looks like another unit.', 'The sensor should follow the rule of ROS 2, so repair it there. Divide by 100 when you fill in the message.'],
    solution: {
      py: [
        { path: `~/robot_ws/src/${PY}/${PY}/front_sensor.py`, lang: 'py', code: sensorPy.replace('front_range', 'front_distance').replace('data=self.distance', 'data=self.distance / 100.0') },
        { path: `~/robot_ws/src/${PY}/${PY}/brake.py`, lang: 'py', code: brakePy.replace('import Node\n', 'import Node\nfrom rclpy.qos import qos_profile_sensor_data\n').replace("            Float32, 'front_distance', self.on_distance, 10)", "            Float32, 'front_distance', self.on_distance,\n            qos_profile_sensor_data)") }],
      cpp: [
        { path: `~/robot_ws/src/${CPP}/src/front_sensor.cpp`, lang: 'cpp', code: sensorCpp.replace('front_range', 'front_distance').replace('msg.data = distance_;', 'msg.data = distance_ / 100.0f;') },
        { path: `~/robot_ws/src/${CPP}/src/brake.cpp`, lang: 'cpp', code: brakeCpp.replace('"front_distance", 10, [this]', '"front_distance", rclcpp::SensorDataQoS(),\n      [this]') }],
    },
  },
  quiz: [
    { q: 'ros2 topic info shows “Publisher count: 1, Subscription count: 0”, although your subscriber is running. What does that tell you?', a: [['The subscriber listens to another name.', 'Yes. Compare it with ros2 topic list.', 1], ['The delivery rules do not fit.', 'Then both would still be counted here. This is about the name.'], ['The publisher has crashed.', 'It is counted, so it is running.']] },
    { q: 'Everything is connected, but the robot reacts to a wall that is far away. Which command comes next?', a: [['ros2 node list', 'You already know that the nodes are running.'], ['ros2 topic echo', 'Yes. Now it is about the values, so look at them.', 1], ['colcon build', 'Building again changes nothing if the code is the same.']] },
    { q: 'Why is a bag useful for a fault that appears only once a day?', a: [['It repairs the fault.', 'It only records. You still have to find the fault.'], ['You can play the same messages as often as you like, without the robot.', 'Yes. A fault that you can repeat is much easier to find.', 1], ['It makes the robot faster.', 'Recording even costs a little time.']] },
  ],
  sources: [['Understanding topics: info, echo and hz (ROS 2 Jazzy docs)', 'https://docs.ros.org/en/jazzy/Tutorials/Beginner-CLI-Tools/Understanding-ROS2-Topics/Understanding-ROS2-Topics.html'], ['Recording and playing back data (ROS 2 Jazzy docs)', 'https://docs.ros.org/en/jazzy/Tutorials/Beginner-CLI-Tools/Recording-And-Playing-Back-Data/Recording-And-Playing-Back-Data.html'], ['Using ros2 doctor (ROS 2 Jazzy docs)', 'https://docs.ros.org/en/jazzy/Tutorials/Beginner-Client-Libraries/Getting-Started-With-Ros2doctor.html'], ['Viewing logs with rqt_console (ROS 2 Jazzy docs)', 'https://docs.ros.org/en/jazzy/Tutorials/Beginner-CLI-Tools/Using-Rqt-Console/Using-Rqt-Console.html']],
  cheat: { title: 'Finding faults', rows: [['ros2 node list', '1. Is it running?'], ['ros2 topic info /TOPIC', '2. Is there someone on both sides?'], ['ros2 topic info /TOPIC --verbose', '3. Do the delivery rules fit?'], ['ros2 topic echo /TOPIC', '4. Are the values right?'], ['rqt_graph', 'A picture of all nodes and topics, in the browser desktop'], ['ros2 run rqt_console rqt_console', 'All log lines in one window, with filters'], ['ros2 bag record -o NAME --topics /TOPIC', 'Record a topic'], ['ros2 bag play NAME', 'Play a recording'], ['ros2 doctor', 'Let ROS 2 examine itself']] },
};

const FAULTS = ['a wrong name', 'wrong rules', 'a wrong unit'];
SCENES.debugging = Story({
  label: 'Four questions are asked in a fixed order: is it running, is it connected, do the rules fit, are the values right. The hidden fault is found at one of them.',
  size: { wide: [960, 370], narrow: [360, 520] }, codeLang: 'bash', codeTitle: 'What you type',
  params: [{ id: 'f', label: 'Hidden fault', min: 1, max: 3, step: 1, value: 2, format: (v) => FAULTS[v - 1] }],
  code: (p, broken) => ['ros2 node list', ...(broken ? ['# front_sensor is missing: start it again'] : []), 'ros2 topic info /front_distance', 'ros2 topic info /front_distance --verbose', 'ros2 topic echo /front_distance'],
  build(p, broken, narrow) {
    const box = (r, more) => ({ t: 'box', x: r[0], y: r[1], w: r[2], h: r[3], ...more }), f = p.f, off = broken ? 1 : 0;
    const Q = ['Is it running?', 'Is it connected?', 'Do the rules fit?', 'Is the value right?'];
    const q = (i) => narrow ? [6, 178 + i * 70, 348, 60] : [16 + i * 235, 186, 222, 92];
    const items = {
      s: box(narrow ? [6, 14, 136, 70] : [90, 24, 220, 84], { title: 'front_sensor', sub: broken ? 'crashed' : 'running', c: broken ? 'bad' : 'nd', o: broken ? 0.6 : 1 }), b: box(narrow ? [218, 14, 136, 70] : [650, 24, 220, 84], { title: 'brake', sub: 'hears nothing', c: 'nd' }),
      l: { t: 'line', c: 't', pts: narrow ? [[142, 49], [218, 49]] : [[310, 66], [650, 66]], o: 0.25 }, name: { t: 'txt', c: 't', x: narrow ? 180 : 480, y: narrow ? 110 : 36, text: '/front_distance' },
      m: { t: 'tok', x: narrow ? 150 : 350, y: narrow ? 49 : 66, text: f === 3 ? '60' : '0.6', w: narrow ? 34 : 56, o: 0 }, note: { t: 'txt', big: 1, x: narrow ? 180 : 480, y: narrow ? 154 : 340, text: '' },
    };
    Q.forEach((t, i) => { items['q' + i] = box(q(i), { title: `${i + 1}. ${t}`, sub: 'not checked yet', c: 'dim' }); });
    const good = (i, text) => [[0.4, 'q' + i, { c: 'on', sub: 'looking …' }], [1.8, 'q' + i, { c: 'nd', sub: text }]], bad = (i, text) => [[0.4, 'q' + i, { c: 'on', sub: 'looking …' }], [1.8, 'q' + i, { c: 'bad', sub: text }]];
    const flow = [[2.4, 'm', { o: 1 }, 0.2], [2.8, 'm', { x: narrow ? 210 : 610 }, 1], [3.9, 'm', { o: 0 }, 0.2]];
    const steps = [{ len: 4.5, hot: [], text: 'The brake hears nothing sensible, and there is no error message. You could guess. Or you could ask four questions, the simplest one first.', do: [] }];
    steps.push(broken ? { len: 6, hot: [0], text: 'ros2 node list shows only the brake. The sensor has crashed, so no other question matters yet.', do: bad(0, 'one is missing') } : { len: 4.5, hot: [0], text: 'ros2 node list shows both nodes. This rules out a crash.', do: good(0, 'yes, both') });
    if (broken) steps.push({ len: 5.5, hot: [1], text: 'You start it again. But a robot can have more than one fault, so you carry on with the questions.', do: [[0.6, 's', { c: 'nd', o: 1, sub: 'running' }], [1, 'q0', { c: 'nd', sub: 'yes, both' }]] });
    if (f === 1) steps.push({ len: 6.5, hot: [1 + off], text: 'ros2 topic info shows a subscription, but no publisher. The sensor uses another name, /front_range. Found at question 2.', do: [...bad(1, 'no publisher'), [2, 'name', { text: narrow ? 'other names' : '/front_range is not /front_distance', c: 'bad' }], [2.4, 'note', { text: 'Found: a wrong name', c: 'strong' }]] });
    else steps.push({ len: 4.5, hot: [1 + off], text: 'ros2 topic info shows one publisher and one subscription. The names are right.', do: good(1, 'one on each side') });
    if (f === 2) steps.push({ len: 6.5, hot: [2 + off], text: 'With --verbose you see the rules. The sensor offers best effort, and the brake asks for reliable. Found at question 3.', do: [...bad(2, narrow ? 'best effort, but reliable is wanted' : 'they do not fit'), [2, 'l', { c: 'bad', o: 1 }], [2.4, 'note', { text: 'Found: wrong rules', c: 'strong' }]] });
    if (f === 3) steps.push({ len: 4.5, hot: [2 + off], text: 'The rules fit, so messages are flowing.', do: [...good(2, 'yes'), [1.8, 'l', { o: 1 }], [1.8, 'b', { sub: 'driving on' }]] },
      { len: 7, hot: [3 + off], text: 'ros2 topic echo shows 60. The sensor means centimetres, and the brake reads metres. Found at question 4.', do: [...bad(3, narrow ? '60, but it should be 0.6' : '60 instead of 0.6'), ...flow, [4.2, 'b', { sub: '60 m? drive on', c: 'bad' }], [4.4, 'note', { text: 'Found: a wrong unit', c: 'strong' }]] });
    const fix = [[0.5, 'l', { c: 't', o: 1 }], [0.5, 'name', { text: '/front_distance', c: 't' }], [0.5, 'b', { c: 'nd', sub: 'listening' }], [0.5, 'q' + f, { c: 'nd', sub: 'repaired' }], ...[1, 2, 3].filter((i) => i > f).map((i) => [3 + i * 0.3, 'q' + i, { c: 'nd', sub: 'yes' }]), [0.6, 'm', { text: '0.6', x: narrow ? 150 : 350 }, 0.01], [1, 'm', { o: 1 }, 0.2], [1.4, 'm', { x: narrow ? 210 : 610 }, 1], [2.6, 'm', { o: 0 }, 0.2], [2.8, 'b', { c: 'on', sub: '0.6 m ahead' }], [2.8, 'note', { text: 'One change, one test', c: 'strong' }]];
    steps.push({ len: 6, hot: [3 + off], text: 'You change exactly one thing and test it. Then you go through the questions once more, because another fault may have been hiding behind this one.', do: fix });
    return { items, live: steps.length - 2, breakAt: 1, steps };
  },
});
}

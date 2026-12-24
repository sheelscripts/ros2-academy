{
const PY = 'robot_qos', CPP = 'robot_qos_cpp', ABOUT = 'Two topics with different delivery rules.', PROGRAMS = ['sender', 'receiver'];
const senderPy = `import rclpy
from rclpy.executors import ExternalShutdownException
from rclpy.node import Node
from rclpy.qos import DurabilityPolicy, QoSProfile, qos_profile_sensor_data
from std_msgs.msg import Float32, String


class Sender(Node):

    def __init__(self):
        super().__init__('sender')
        keep = QoSProfile(depth=1, durability=DurabilityPolicy.TRANSIENT_LOCAL)
        self.plan = self.create_publisher(String, 'floor_plan', keep)
        self.distance = self.create_publisher(
            Float32, 'distance', qos_profile_sensor_data)
        self.timer = self.create_timer(0.1, self.send_distance)
        self.plan.publish(String(data='kitchen, hall, office'))
        self.get_logger().info('Floor plan sent, only once')

    def send_distance(self):
        self.distance.publish(Float32(data=1.5))
` + ROS.pyMain('Sender');
const receiverPy = `import rclpy
from rclpy.executors import ExternalShutdownException
from rclpy.node import Node
from rclpy.qos import DurabilityPolicy, QoSProfile, qos_profile_sensor_data
from std_msgs.msg import Float32, String


class Receiver(Node):

    def __init__(self):
        super().__init__('receiver')
        self.count = 0
        keep = QoSProfile(depth=1, durability=DurabilityPolicy.TRANSIENT_LOCAL)
        self.plan = self.create_subscription(
            String, 'floor_plan', self.on_plan, keep)
        self.distance = self.create_subscription(
            Float32, 'distance', self.on_distance, qos_profile_sensor_data)
        self.timer = self.create_timer(1.0, self.report)

    def on_plan(self, msg):
        self.get_logger().info(f'Floor plan: {msg.data}')

    def on_distance(self, msg):
        self.count += 1

    def report(self):
        self.get_logger().info(f'{self.count} distances in the last second')
        self.count = 0
` + ROS.pyMain('Receiver');
const senderCpp = `#include <chrono>
#include <memory>

#include "rclcpp/rclcpp.hpp"
#include "std_msgs/msg/float32.hpp"
#include "std_msgs/msg/string.hpp"

using namespace std::chrono_literals;
using std_msgs::msg::Float32;
using std_msgs::msg::String;

class Sender : public rclcpp::Node
{
public:
  Sender()
  : Node("sender")
  {
    const auto keep = rclcpp::QoS(1).transient_local();
    plan_ = create_publisher<String>("floor_plan", keep);
    distance_ = create_publisher<Float32>("distance", rclcpp::SensorDataQoS());
    timer_ = create_wall_timer(100ms, [this]() {send_distance();});

    String plan;
    plan.data = "kitchen, hall, office";
    plan_->publish(plan);
    RCLCPP_INFO(get_logger(), "Floor plan sent, only once");
  }

private:
  void send_distance()
  {
    Float32 msg;
    msg.data = 1.5f;
    distance_->publish(msg);
  }

  rclcpp::Publisher<String>::SharedPtr plan_;
  rclcpp::Publisher<Float32>::SharedPtr distance_;
  rclcpp::TimerBase::SharedPtr timer_;
};
` + ROS.cppMain('Sender');
const receiverCpp = `#include <chrono>
#include <memory>

#include "rclcpp/rclcpp.hpp"
#include "std_msgs/msg/float32.hpp"
#include "std_msgs/msg/string.hpp"

using namespace std::chrono_literals;
using std_msgs::msg::Float32;
using std_msgs::msg::String;

class Receiver : public rclcpp::Node
{
public:
  Receiver()
  : Node("receiver")
  {
    const auto keep = rclcpp::QoS(1).transient_local();
    plan_ = create_subscription<String>(
      "floor_plan", keep, [this](const String & msg) {
        RCLCPP_INFO(get_logger(), "Floor plan: %s", msg.data.c_str());
      });
    distance_ = create_subscription<Float32>(
      "distance", rclcpp::SensorDataQoS(), [this](const Float32 &) {count_++;});
    timer_ = create_wall_timer(1s, [this]() {report();});
  }

private:
  void report()
  {
    RCLCPP_INFO(get_logger(), "%d distances in the last second", count_);
    count_ = 0;
  }

  rclcpp::Subscription<String>::SharedPtr plan_;
  rclcpp::Subscription<Float32>::SharedPtr distance_;
  rclcpp::TimerBase::SharedPtr timer_;
  int count_ = 0;
};
` + ROS.cppMain('Receiver');
const L = (l) => l === 'py' ? PY : CPP, DEPS = { py: ['rclpy', 'std_msgs'], cpp: ['rclcpp', 'std_msgs'] };

LESSONS[18] = {
  goal: 'By the end, you will know why a subscriber can hear nothing although all the names are right, and you will choose the right delivery rules yourself.',
  minutes: 60,
  needs: 'You need Lessons 10 and 17.',
  words: ['Quality of Service', 'publisher', 'subscriber', 'queue', 'topic'],
  scene: 'qos', whenTitle: 'Think about the rules when',
  sceneNote: 'The slider sets how many of five messages the network loses.',
  problem: `<p>Your robot leaves the room, and the Wi-Fi gets weak. Some messages get lost. For camera pictures that hardly matters, because the next one arrives in a moment. For “the kitchen is closed” it matters a lot.</p>
    <p>Then there is the floor plan. It is sent once, when the robot starts. A node that starts ten seconds later <strong>never sees it</strong>. And sometimes a subscriber hears nothing at all, although both sides use the same name and type.</p>`,
  analogy: `<p>Think of the post. A leaflet goes into the letter box, and nobody checks whether you got it. A registered letter is delivered again until you sign for it. A notice on the board in the hallway stays there, so people who move in later can read it too.</p>
    <p>These are three delivery rules: <strong>best effort</strong>, <strong>reliable</strong>, and <strong>transient local</strong>. In ROS 2, such rules are called Quality of Service, or QoS.</p>`,
  breaks: 'With the post, the sender decides alone. In ROS 2, both sides state their rules. If the receiver asks for more than the sender offers, they are not connected at all, and not a single message arrives.',
  use: ['<b>Reliable</b>, the default: commands, states, anything where each message counts.', '<b>Best effort</b>: fast sensor data, where only the newest value is interesting.', '<b>Transient local</b>: something that is sent rarely and that latecomers need, such as a map.'],
  avoid: ['Reliable for camera pictures over weak Wi-Fi. Old pictures are sent again while new ones wait.', 'Best effort for a stop command. It may be exactly the one that gets lost.', 'A long queue “to be safe”. Your robot then reacts to old news.'],
  mistake: 'The classic: the sensor sends with best effort, your subscriber uses the default, reliable, and <strong>nothing arrives</strong>. The receiver asks for more than the sender offers. For sensor topics, use the ready-made sensor rules on your side too.',
  tree: {
    py: [
      [0, 'robot_ws/src/', '', 'All your packages live here.'],
      [1, `${PY}/`, 'new', 'The package for this lesson.'],
      [2, `${PY}/sender.py`, 'new', 'Sends a floor plan once, and a distance ten times a second.'],
      [2, `${PY}/receiver.py`, 'new', 'Receives both, with matching rules.'],
      [2, 'setup.py', 'changed', 'Names both programs.'],
      [2, 'package.xml', 'changed', 'Adds std_msgs.'],
    ],
    cpp: [
      [0, 'robot_ws/src/', '', 'All your packages live here.'],
      [1, `${CPP}/`, 'new', 'The package for this lesson.'],
      [2, 'src/sender.cpp', 'new', 'Sends a floor plan once, and a distance ten times a second.'],
      [2, 'src/receiver.cpp', 'new', 'Receives both, with matching rules.'],
      [2, 'CMakeLists.txt', 'changed', 'Builds both programs.'],
      [2, 'package.xml', 'changed', 'Adds std_msgs.'],
    ],
  },
  patternNote: 'Until now, you wrote 10 in this place. That was short for: reliable, not kept for latecomers, queue of 10.',
  skeleton: {
    py: { lang: 'py', code: `# the default: reliable, queue of 10
self.create_publisher(TYPE, 'TOPIC', 10)

# fast sensor data: best effort
self.create_publisher(TYPE, 'TOPIC', qos_profile_sensor_data)

# rare and important: reliable, and kept for latecomers
KEEP = QoSProfile(depth=1, durability=DurabilityPolicy.TRANSIENT_LOCAL)
self.create_publisher(TYPE, 'TOPIC', KEEP)
` },
    cpp: { lang: 'cpp', code: `// the default: reliable, queue of 10
create_publisher<TYPE>("TOPIC", 10);

// fast sensor data: best effort
create_publisher<TYPE>("TOPIC", rclcpp::SensorDataQoS());

// rare and important: reliable, and kept for latecomers
create_publisher<TYPE>("TOPIC", rclcpp::QoS(1).transient_local());
` },
  },
  codeNote: 'One topic of each kind, side by side.',
  lineNote: 'Lesson 8 explains the package files the same way.',
  files: {
    py: [
      { path: `~/robot_ws/src/${PY}/${PY}/sender.py`, lang: 'py', role: 'The sender', code: senderPy },
      { path: `~/robot_ws/src/${PY}/${PY}/receiver.py`, lang: 'py', role: 'The receiver', code: receiverPy },
      ...ROS.extras('py', PY, ABOUT, PROGRAMS, DEPS.py)],
    cpp: [
      { path: `~/robot_ws/src/${CPP}/src/sender.cpp`, lang: 'cpp', role: 'The sender', code: senderCpp },
      { path: `~/robot_ws/src/${CPP}/src/receiver.cpp`, lang: 'cpp', role: 'The receiver', code: receiverCpp },
      ...ROS.extras('cpp', CPP, ABOUT, PROGRAMS, DEPS.cpp)],
  },
  notes: {
    py: [
      ['from rclpy.qos', 'Brings in the delivery rules, and a ready-made set for sensors.', 'NameError in the lines that use them.'],
      ['from std_msgs', 'Brings in two simple message types: a number and a text.', 'NameError: Float32 is not defined.'],
      ['keep = ', 'Your own rules: keep the last message for nodes that start later. depth=1 means that one is enough.', 'The line that uses keep fails with a NameError.'],
      ['self.plan = self.create_publisher', 'A publisher with those rules.', 'The floor plan cannot be sent.'],
      ['self.distance = self.create_publisher', 'A publisher for fast data. Its details are on the next line.', 'No distances are sent.'],
      ["Float32, 'distance', qos_profile", 'The type, the name, and the ready-made sensor rules: best effort, with a short queue.', 'The publisher cannot be created.'],
      ['self.timer = self.create_timer(0.1', 'Sends a distance ten times a second.', 'No distances are sent.'],
      ['self.plan.publish', 'Sends the floor plan once, at the start.', 'Nobody ever sees the plan.'],
      ["self.get_logger().info('Floor plan sent", 'Shows that it was sent.', 'It works, but looks as if it hangs.'],
      ['def send_distance', 'The callback that the timer runs.', 'The create_timer line fails.'],
      ['self.distance.publish', 'Fills in and sends one pretend distance.', 'No distances are sent.'],
      ['self.count = 0', 'How many distances have arrived since the last report.', 'The counting fails, or the number keeps growing.'],
      ['self.plan = self.create_subscription', 'Subscribes to the floor plan and keeps hold of the subscription.', 'You never see the plan.'],
      ["String, 'floor_plan'", 'The type, the name, the callback, and the rules. The sender uses the same rules.', 'The subscription cannot be created.'],
      ['self.distance = self.create_subscription', 'Subscribes to the distances.', 'The count stays at 0.'],
      ["Float32, 'distance', self", 'The type, the name, the callback, and the sensor rules.', 'The subscription cannot be created.'],
      ['self.timer = ', 'Reports once a second.', 'You do not see how many arrive.'],
      ['def on_plan', 'Runs when the floor plan arrives.', 'The create_subscription line fails.'],
      ["self.get_logger().info(f'Floor", 'Prints the plan.', 'It arrives, but you do not see it.'],
      ['def on_distance', 'Runs for each distance.', 'The create_subscription line fails.'],
      ['self.count += 1', 'Counts it.', 'The count stays at 0.'],
      ['def report', 'The callback that the timer runs.', 'The create_timer line fails.'],
      ['self.get_logger().info', 'Prints how many arrived.', 'You do not see how many arrive.'],
      ...ROS.notes.py,
    ],
    cpp: [
      ['#include "std_msgs', 'Loads a simple message type.', 'The compiler does not know the type.'],
      ['using std_msgs', 'Lets you write the short name.', 'You have to write the long name everywhere.'],
      ['Sender()', 'The constructor: runs once when the node is created.', 'Nothing gets set up.'],
      ['Receiver()', 'The constructor: runs once when the node is created.', 'Nothing gets set up.'],
      ['const auto keep', 'Your own rules: keep the last message for nodes that start later. The 1 means that one is enough.', 'It does not compile, because keep is unknown.'],
      ['plan_ = create_publisher', 'A publisher with those rules.', 'The program crashes when it sends the plan.'],
      ['distance_ = create_publisher', 'A publisher for fast data, with the ready-made sensor rules: best effort, with a short queue.', 'The program crashes when it sends a distance.'],
      ['timer_ = create_wall_timer(100ms', 'Sends a distance ten times a second.', 'No distances are sent.'],
      ['String plan;', 'Takes an empty text message.', 'There is nothing to fill in.'],
      ['plan.data', 'Fills in the floor plan.', 'The plan is empty.'],
      ['plan_->publish', 'Sends the floor plan once, at the start.', 'Nobody ever sees the plan.'],
      ['RCLCPP_INFO(get_logger(), "Floor plan sent', 'Shows that it was sent.', 'It works, but looks as if it hangs.'],
      ['void send_distance', 'The function that the timer runs.', 'The lambda has nothing to call, so it does not compile.'],
      ['Float32 msg;', 'Takes an empty number message.', 'There is nothing to fill in.'],
      ['msg.data', 'Fills in a pretend distance.', 'The distance is always 0.'],
      ['distance_->publish', 'Sends it.', 'No distances are sent.'],
      ['rclcpp::Publisher<', 'Declares the variable that holds a publisher.', 'It does not compile, because the variable is unknown.'],
      ['plan_ = create_subscription', 'Subscribes to the floor plan and keeps hold of the subscription.', 'You never see the plan.'],
      ['"floor_plan", keep', 'The name, the rules, and a lambda that runs when the plan arrives. The sender uses the same rules.', 'The subscription cannot be created.'],
      ['RCLCPP_INFO(get_logger(), "Floor plan: ', 'Prints the plan.', 'It arrives, but you do not see it.'],
      ['});', 'Ends the lambda and the create_subscription call.', 'The compiler expects more code and stops.'],
      ['distance_ = create_subscription', 'Subscribes to the distances.', 'The count stays at 0.'],
      ['"distance", rclcpp', 'The name, the sensor rules, and a lambda that counts each message.', 'The subscription cannot be created.'],
      ['timer_ = ', 'Reports once a second.', 'You do not see how many arrive.'],
      ['void report', 'The function that the timer runs.', 'The lambda has nothing to call, so it does not compile.'],
      ['RCLCPP_INFO', 'Prints how many arrived.', 'You do not see how many arrive.'],
      ['count_ = 0', 'Starts counting again.', 'The number keeps growing.'],
      ['rclcpp::Subscription<', 'Declares the variable that holds a subscription.', 'If nothing holds it, the subscription disappears at once.'],
      ['int count_', 'How many distances have arrived since the last report.', 'It does not compile, because count_ is unknown.'],
      ...ROS.notes.cpp,
    ],
  },
  run: Object.fromEntries(['py', 'cpp'].map((l) => [l, [
    ROS.start,
    ROS.create(l, L(l), DEPS[l]),
    ROS.paste,
    ROS.build(L(l)),
    { where: 'box', say: 'Start the sender. The floor plan is now on its way, and nobody is listening.', cmd: `ros2 run ${L(l)} sender`, out: '[INFO] [time] [sender]: Floor plan sent, only once' },
    ROS.another('second'),
    { where: 'box', say: 'Wait a few seconds, then start the receiver. It is late, and still gets the plan. Stop it with Ctrl+C.', cmd: `ros2 run ${L(l)} receiver`, out: '[INFO] [time] [receiver]: Floor plan: kitchen, hall, office\n[INFO] [time] [receiver]: 10 distances in the last second', note: 'The first counts can be 0 or a little lower, because the two programs first have to find each other.' },
    { where: 'box', say: 'Ask for the rules of a topic. This is the command to remember from this lesson.', cmd: 'ros2 topic info /distance --verbose', out: 'Type: std_msgs/msg/Float32\n\nPublisher count: 1\n\nNode name: sender\n…\nQoS profile:\n  Reliability: BEST_EFFORT\n  History (Depth): …\n  Durability: VOLATILE\n  …', note: ROS.again },
    { where: 'box', say: 'Now ask for more than the sender offers. Nothing arrives, but at least there is a warning. Press Ctrl+C.', cmd: 'ros2 topic echo /distance --qos-reliability reliable', out: "[WARN] [time] […]: New publisher discovered on topic '/distance', offering incompatible QoS. No messages will be received from it. Last incompatible policy: RELIABILITY" },
    { where: 'box', say: 'The other way round works. The floor plan is offered to latecomers, but this listener does not ask for old messages, so it stays silent. Press Ctrl+C.', cmd: 'ros2 topic echo /floor_plan --qos-durability volatile', note: 'There is no warning this time, because the two sides are connected. There is simply nothing new to hear.' },
  ]])),
  errors: [
    { msg: 'New publisher discovered on topic …, offering incompatible QoS', cause: 'Your subscriber asks for more than the publisher offers. The last word of the message says which rule it is: RELIABILITY or DURABILITY.', fix: { py: "self.create_subscription(Float32, 'distance', self.on_distance, qos_profile_sensor_data)", cpp: 'create_subscription<Float32>("distance", rclcpp::SensorDataQoS(), callback);' }, lang: { py: 'py', cpp: 'cpp' }, label: 'Ask for what the sensor offers' },
    { msg: 'A late node never gets the map', cause: 'Both sides have to use transient local. If only the subscriber does, they are not connected. If only the publisher does, old messages are not sent.', fix: 'ros2 topic info /floor_plan --verbose', then: 'You want to see “Durability: TRANSIENT_LOCAL” twice: once for the publisher, and once for your subscriber.' },
    { msg: 'The robot reacts seconds too late', cause: 'Messages arrive faster than your callback can handle them, and a long queue keeps the old ones.', fix: 'ros2 topic hz /distance', then: 'Compare this rate with the time your callback needs. A queue of 1 always holds the newest message only.' },
  ],
  exercise: {
    task: 'Add a third topic called <code>charging_spot</code>, of type String. The sender announces it once, when it starts: <code>next to the door</code>. Every node that needs to charge should learn it, no matter when it starts. Decide which rules it needs, and let the receiver print it.',
    check: { py: `ros2 run ${PY} receiver`, cpp: `ros2 run ${CPP} receiver` }, checkNote: 'Build, source, start the sender, wait five seconds, and check in the second terminal:', expect: '[INFO] [time] [receiver]: Floor plan: kitchen, hall, office\n[INFO] [time] [receiver]: Charging spot: next to the door',
    hints: ['It is sent once, and latecomers need it. Which of the two topics does it resemble?', 'Both programs change. You can use the same rules object for two topics.', { py: 'The new publisher and the new subscription each need their own variable, such as self.spot.', cpp: 'The new publisher and the new subscription each need their own variable, such as spot_, declared at the bottom of the class.' }],
    solution: {
      py: [
        { path: `~/robot_ws/src/${PY}/${PY}/sender.py`, lang: 'py', code: senderPy.replace('        self.distance = ', "        self.spot = self.create_publisher(String, 'charging_spot', keep)\n        self.distance = ").replace("        self.get_logger()", "        self.spot.publish(String(data='next to the door'))\n        self.get_logger()") },
        { path: `~/robot_ws/src/${PY}/${PY}/receiver.py`, lang: 'py', code: receiverPy.replace('        self.distance = ', "        self.spot = self.create_subscription(\n            String, 'charging_spot', self.on_spot, keep)\n        self.distance = ").replace('    def on_distance', "    def on_spot(self, msg):\n        self.get_logger().info(f'Charging spot: {msg.data}')\n\n    def on_distance") }],
      cpp: [
        { path: `~/robot_ws/src/${CPP}/src/sender.cpp`, lang: 'cpp', code: senderCpp.replace('    distance_ = ', '    spot_ = create_publisher<String>("charging_spot", keep);\n    distance_ = ').replace('    RCLCPP_INFO', '    String spot;\n    spot.data = "next to the door";\n    spot_->publish(spot);\n    RCLCPP_INFO').replace('  rclcpp::Publisher<Float32>', '  rclcpp::Publisher<String>::SharedPtr spot_;\n  rclcpp::Publisher<Float32>') },
        { path: `~/robot_ws/src/${CPP}/src/receiver.cpp`, lang: 'cpp', code: receiverCpp.replace('    distance_ = ', '    spot_ = create_subscription<String>(\n      "charging_spot", keep, [this](const String & msg) {\n        RCLCPP_INFO(get_logger(), "Charging spot: %s", msg.data.c_str());\n      });\n    distance_ = ').replace('  rclcpp::Subscription<Float32>', '  rclcpp::Subscription<String>::SharedPtr spot_;\n  rclcpp::Subscription<Float32>') }],
    },
  },
  quiz: [
    { q: 'The publisher is reliable. The subscriber asks only for best effort. Do they connect?', a: [['Yes.', 'Yes. The publisher offers more than the subscriber asks for, and that is fine.', 1], ['No, both must be the same.', 'They only have to be compatible. The offer must be at least as good as the wish.'], ['Only on the same computer.', 'The rule is the same everywhere.']] },
    { q: 'A laser scanner sends 20 scans a second over Wi-Fi. Which rules fit?', a: [['Reliable, with a queue of 100', 'When the Wi-Fi gets weak, the robot would work through old scans.'], ['The sensor rules: best effort', 'Yes. A lost scan does not matter, because the next one comes in 50 milliseconds.', 1], ['Transient local', 'Latecomers do not need an old scan.']] },
    { q: 'Names and types match, but nothing arrives. What do you type first?', a: [['ros2 topic info /TOPIC --verbose', 'Yes. It shows the rules of both sides next to each other.', 1], ['colcon build', 'Building again does not change the rules.'], ['ros2 topic list', 'You already know that the name is right.']] },
  ],
  sources: [['About Quality of Service settings (ROS 2 Jazzy docs)', 'https://docs.ros.org/en/jazzy/Concepts/Intermediate/About-Quality-of-Service-Settings.html'], ['Using QoS for networks that lose messages (ROS 2 Jazzy docs)', 'https://docs.ros.org/en/jazzy/Tutorials/Demos/Quality-of-Service.html']],
  cheat: { title: 'Quality of Service', rows: [['ros2 topic info /TOPIC --verbose', 'The delivery rules of both sides'], ['ros2 topic echo /TOPIC --qos-reliability best_effort', 'Listen with a rule of your choice'], ['ros2 topic hz /TOPIC', 'How many messages arrive per second?']] },
};

SCENES.qos = Story({
  label: 'Five messages cross a weak network twice. Reliable delivery sends lost messages again. Best effort does not.',
  size: { wide: [960, 370], narrow: [360, 510] },
  params: [{ id: 'l', label: 'Lost on the way', min: 0, max: 4, step: 1, value: 2, format: (v) => `${v} of 5` }],
  code: (p, broken, lang) => lang === 'py'
    ? ['# commands: every message counts', "self.create_publisher(String, 'command', 10)", "self.create_subscription(String, 'command', self.on_command, 10)", '', '# camera: only the newest one counts', "self.create_publisher(Image, 'picture', qos_profile_sensor_data)", `self.create_subscription(Image, 'picture', self.on_picture, ${broken ? '10' : 'qos_profile_sensor_data'})`]
    : ['// commands: every message counts', 'create_publisher<String>("command", 10);', 'create_subscription<String>("command", 10, on_command);', '', '// camera: only the newest one counts', 'create_publisher<Image>("picture", rclcpp::SensorDataQoS());', `create_subscription<Image>("picture", ${broken ? '10' : 'rclcpp::SensorDataQoS()'}, on_picture);`],
  build(p, broken, narrow) {
    const box = (r, more) => ({ t: 'box', x: r[0], y: r[1], w: r[2], h: r[3], ...more }), Y = narrow ? [30, 262] : [36, 196];
    const x0 = narrow ? 34 : 262, x1 = narrow ? 326 : 698, mid = (x0 + x1) / 2, lane = (i) => Y[i] + (narrow ? 118 : 46), items = { note: { t: 'txt', big: 1, x: narrow ? 180 : 480, y: narrow ? 496 : 356, text: '' } };
    [['command', 'reliable', 'reliable'], ['picture', 'best effort', broken ? 'wants reliable' : 'best effort']].forEach(([name, a, b], i) => {
      items['n' + i] = { t: 'txt', c: 't', x: narrow ? 180 : 480, y: Y[i] - 12, text: `/${name}`, o: 1 };
      items['a' + i] = box(narrow ? [6, Y[i], 162, 62] : [16, Y[i], 196, 92], { title: 'Sender', sub: a, c: 'nd' });
      items['b' + i] = box(narrow ? [192, Y[i], 162, 62] : [748, Y[i], 196, 92], { title: 'Receiver', sub: narrow ? b : [b, 'got 0'], c: 'nd' });
      items['l' + i] = { t: 'line', c: 't', pts: [[x0 - (narrow ? 14 : 50), lane(i)], [x1 + (narrow ? 14 : 50), lane(i)]], o: 0.5 };
      if (narrow) items['g' + i] = { t: 'txt', x: 180, y: Y[i] + 160, text: 'got 0' };
    });
    const got = (i, n, s, extra = '') => narrow ? [s, 'g' + i, { text: `got ${n}${extra}` }] : [s, 'b' + i, { sub: [items['b' + i].sub[0], `got ${n}${extra}`] }];
    const W = narrow ? 30 : 38, lost = (k) => k >= 1 && k <= p.l, run = (i) => {
      const out = []; let n = 0;
      for (let k = 0; k < 5; k++) {
        const id = `t${i}${k}`, s = 0.3 + k * 1.1; items[id] = { t: 'tok', x: x0, y: lane(i), text: `${k + 1}`, w: W, o: 0 };
        out.push([s, id, { o: 1 }, 0.15]);
        if (lost(k)) out.push([s + 0.2, id, { x: mid }, 0.6], [s + 0.8, id, { c: 'alarm', text: 'x' }], [s + 1.1, id, { o: 0 }, 0.2]);
        else out.push([s + 0.2, id, { x: x1 }, 1.2], [s + 1.4, id, { o: 0 }, 0.15], got(i, ++n, s + 1.45));
      }
      return out;
    };
    const again = []; for (let k = 1; k <= p.l; k++) { const id = 'r' + k, s = 0.4 + (k - 1) * 0.9; items[id] = { t: 'tok', x: x0, y: lane(0), text: `${k + 1}`, w: W, o: 0 }; again.push([s, id, { o: 1 }, 0.15], [s + 0.2, id, { x: x1 }, 1.1], [s + 1.3, id, { o: 0 }, 0.15], got(0, 5 - p.l + k, s + 1.35)); }
    const steps = [
      { len: 8, hot: [1, 2], text: `Five commands cross a weak network. ${p.l ? `${p.l} of them get${p.l === 1 ? 's' : ''} lost.` : 'This time, none gets lost.'}`, do: run(0) },
      { len: Math.max(4.5, 2.5 + p.l * 0.9), hot: [1, 2], text: p.l ? 'The receiver notices the gap, and the sender sends the missing ones again. All five arrive, but some are late.' : 'Nothing was lost, so nothing has to be sent again. Move the slider to change that.', do: again },
    ];
    if (broken) steps.push(
      { len: 5.5, hot: [5, 6], text: 'Now the camera. The sender offers best effort, but the receiver asks for reliable. That is more than it can get.', do: [[0.5, 'b1', { c: 'bad' }], [0.5, 'l1', { c: 'bad', o: 1 }]] },
      { len: 6.5, hot: [6], text: 'ROS 2 does not connect the two at all. Not a single picture arrives, even on a perfect network. The only hint is one line of warning.', do: [[0.5, 'note', { text: 'Not connected', c: 'bad' }]] });
    else steps.push(
      { len: 8, hot: [5, 6], text: `The camera sends five pictures with best effort. ${p.l ? 'Lost ones stay lost, and nobody waits for them.' : 'With a good network, they all arrive too.'}`, do: run(1) },
      { len: 6, hot: [1, 5], text: 'Reliable makes sure that everything arrives. Best effort makes sure that nothing gets held up. Which one is better depends on the data.', do: [[0.5, 'note', { text: `Commands: 5 of 5. Pictures: ${5 - p.l} of 5.`, c: 'strong' }]] });
    return { items, live: 0, breakAt: 2, steps };
  },
});
}

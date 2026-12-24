{
const PKG = { py: 'robot_monitor', cpp: 'robot_monitor_cpp' }, ABOUT = 'Reports whether the sensors and the commands still arrive.', DEPS = { py: ['rclpy', 'diagnostic_msgs', 'geometry_msgs', 'sensor_msgs'], cpp: ['rclcpp', 'diagnostic_msgs', 'geometry_msgs', 'sensor_msgs'] };
const codePy = `from diagnostic_msgs.msg import DiagnosticArray, DiagnosticStatus, KeyValue
from geometry_msgs.msg import TwistStamped
import rclpy
from rclpy.executors import ExternalShutdownException
from rclpy.node import Node
from rclpy.qos import qos_profile_sensor_data
from sensor_msgs.msg import LaserScan


class Health(Node):

    def __init__(self):
        super().__init__('health')
        self.counts = {'scan': 0, 'cmd_vel': 0}
        self.scan_sub = self.create_subscription(
            LaserScan, 'scan', lambda msg: self.count('scan'),
            qos_profile_sensor_data)
        self.command_sub = self.create_subscription(
            TwistStamped, 'cmd_vel', lambda msg: self.count('cmd_vel'), 10)
        self.publisher = self.create_publisher(
            DiagnosticArray, '/diagnostics', 10)
        self.timer = self.create_timer(2.0, self.on_timer)

    def count(self, topic):
        self.counts[topic] += 1

    def on_timer(self):
        report = DiagnosticArray()
        report.header.stamp = self.get_clock().now().to_msg()
        for topic, count in self.counts.items():
            rate = count / 2.0
            status = DiagnosticStatus(name=topic, hardware_id='rover')
            if rate > 0.0:
                status.level = DiagnosticStatus.OK
                status.message = 'Messages arrive'
            else:
                status.level = DiagnosticStatus.ERROR
                status.message = 'Nothing arrives'
                self.get_logger().error(f'{topic}: nothing arrives')
            status.values = [KeyValue(key='per second', value=f'{rate:.1f}')]
            report.status.append(status)
            self.counts[topic] = 0
        self.publisher.publish(report)
` + ROS.pyMain('Health'), codeCpp = `#include <chrono>
#include <map>
#include <memory>
#include <string>

#include "diagnostic_msgs/msg/diagnostic_array.hpp"
#include "geometry_msgs/msg/twist_stamped.hpp"
#include "rclcpp/rclcpp.hpp"
#include "sensor_msgs/msg/laser_scan.hpp"

using namespace std::chrono_literals;
using diagnostic_msgs::msg::DiagnosticArray;
using diagnostic_msgs::msg::DiagnosticStatus;
using geometry_msgs::msg::TwistStamped;
using sensor_msgs::msg::LaserScan;

class Health : public rclcpp::Node
{
public:
  Health()
  : Node("health")
  {
    scan_sub_ = create_subscription<LaserScan>(
      "scan", rclcpp::SensorDataQoS(), [this](const LaserScan &) {++counts_["scan"];});
    command_sub_ = create_subscription<TwistStamped>(
      "cmd_vel", 10, [this](const TwistStamped &) {++counts_["cmd_vel"];});
    publisher_ = create_publisher<DiagnosticArray>("/diagnostics", 10);
    timer_ = rclcpp::create_timer(this, get_clock(), 2s, [this]() {on_timer();});
  }

private:
  void on_timer()
  {
    DiagnosticArray report;
    report.header.stamp = now();
    for (auto & [topic, count] : counts_) {
      const double rate = count / 2.0;
      DiagnosticStatus status;
      status.name = topic;
      status.hardware_id = "rover";
      if (rate > 0.0) {
        status.level = DiagnosticStatus::OK;
        status.message = "Messages arrive";
      } else {
        status.level = DiagnosticStatus::ERROR;
        status.message = "Nothing arrives";
        RCLCPP_ERROR(get_logger(), "%s: nothing arrives", topic.c_str());
      }
      diagnostic_msgs::msg::KeyValue value;
      value.key = "per second";
      value.value = std::to_string(rate);
      status.values.push_back(value);
      report.status.push_back(status);
      count = 0;
    }
    publisher_->publish(report);
  }

  std::map<std::string, int> counts_ = {{"scan", 0}, {"cmd_vel", 0}};
  rclcpp::Subscription<LaserScan>::SharedPtr scan_sub_;
  rclcpp::Subscription<TwistStamped>::SharedPtr command_sub_;
  rclcpp::Publisher<DiagnosticArray>::SharedPtr publisher_;
  rclcpp::TimerBase::SharedPtr timer_;
};
` + ROS.cppMain('Health');
const P = { py: `~/robot_ws/src/${PKG.py}/robot_monitor/health.py`, cpp: `~/robot_ws/src/${PKG.cpp}/src/health.cpp` };
LESSONS[37] = {
  goal: 'By the end, your robot will say by itself when something is missing, you will be able to look at what happened before a failure, and you will know which of the big tools you need, and which you do not.',
  minutes: 60,
  needs: 'You need Lessons 20 and 31.',
  words: ['diagnostics', 'bag', 'topic', 'callback', 'timer', 'health check'],
  scene: 'monitor', whenTitle: 'Watch something when',
  sceneNote: 'The slider sets how often the health node reports.',
  problem: `<p>“Your robot has been standing in the corridor since this morning,” says the voice on the phone. The computer is on, all programs are running, and nothing shows an error. Only the cable to the lidar is loose. Your safety node did the right thing, and stopped. <strong>But nobody told you.</strong></p>`,
  analogy: `<p>Think of the dashboard of a car. The lamps show how it is now: oil, engine, battery. The workshop also reads the memory, and sees what happened last week. And the police read the tachograph of a lorry: every second of the journey.</p>
    <p>A robot has all three. <strong>Diagnostics</strong> are the lamps. The <strong>log</strong> is the memory: lines of text with a time. And a <strong>bag</strong> from Lesson 20 is the tachograph: it records all the messages, so that you can play them again.</p>`,
  breaks: 'A car has the same few lamps for everybody, chosen by the maker. On your robot, you decide what gets a lamp. If you choose too many, people stop looking. And a lamp only helps if somebody sees it, so a robot far away has to send its state to you.',
  use: ['The robot would stand still, or do something wrong, without it.', 'You could do something about it if you knew.', 'It fails silently. A program that crashes is easy to notice, and a sensor that sends nothing is not.'],
  avoid: ['Nobody would do anything if the lamp went on.', 'You would record everything for ever. A camera fills a memory card within hours. Record a few topics, or only the last minutes.', 'It is personal. A camera sees people. Do not record what you do not need.'],
  mistake: 'Beginners read about Kubernetes, Prometheus and Grafana, and set them all up for one robot. Then they look after the tools, and not after the robot. The table at the end of the commands says when each one is worth it. <strong>Begin with diagnostics, logs and a bag.</strong>',
  tree: ROS.both((l) => [
    [0, 'robot_ws/src/', '', 'All your packages live here.'],
    [1, `${PKG[l]}/`, 'new', 'The package that watches the others.'],
    [2, l === 'py' ? 'robot_monitor/health.py' : 'src/health.cpp', 'new', 'Counts messages, and reports.'],
    [2, l === 'py' ? 'setup.py' : 'CMakeLists.txt', 'changed', 'Names the program.'],
    [2, 'package.xml', 'changed', 'Lists what you need.'],
  ]),
  patternNote: 'A report consists of one or more lines. Each one has a name, a level and a sentence for people. Every ROS robot uses the same message, so finished tools can read it.',
  skeleton: {
    py: { lang: 'py', code: `status = DiagnosticStatus(name='WHAT', hardware_id='WHICH ROBOT')
status.level = DiagnosticStatus.OK        # or WARN, or ERROR
status.message = 'ONE SENTENCE FOR PEOPLE'
report.status.append(status)
` },
    cpp: { lang: 'cpp', code: `DiagnosticStatus status;
status.name = "WHAT";
status.hardware_id = "WHICH ROBOT";
status.level = DiagnosticStatus::OK;      // or WARN, or ERROR
status.message = "ONE SENTENCE FOR PEOPLE";
report.status.push_back(status);
` },
  },
  codeNote: 'The node does not look into the messages. It only counts them, and every two seconds it asks: has anything come at all? That finds a loose cable, a crashed driver and a wrong topic name, all with the same few lines.',
  lineNote: 'You know the end of the program from Lesson 9.',
  files: ROS.both((l) => [
    { path: P[l], lang: l, role: 'Counts and reports', code: l === 'py' ? codePy : codeCpp },
    ...ROS.extras(l, PKG[l], ABOUT, ['health'], DEPS[l]),
  ]),
  notes: {
    py: [
      ['from diagnostic_msgs', 'Brings in the messages for reports.', 'NameError: DiagnosticArray is not defined.'], ['from geometry_msgs', 'Brings in the message for speeds.', 'NameError: TwistStamped is not defined.'], ['from rclpy.qos', 'Brings in the delivery rules for sensors.', 'NameError in the line that uses them.'], ['from sensor_msgs', 'Brings in the message of a lidar.', 'NameError: LaserScan is not defined.'],
      ['self.counts = ', 'One counter for each topic, starting at 0.', 'The first message fails with an AttributeError.'], ['self.scan_sub = ', 'Listens to the lidar.', 'The lidar always counts as dead.'], ["LaserScan, 'scan'", 'The type, the topic, and a tiny function that only counts.', 'The subscription cannot be created.'], ['qos_profile_sensor_data)', 'The rules for sensors. They fit both kinds of senders.', 'With the default, no message may arrive, and you get a false alarm.'], ['self.command_sub = ', 'Listens to the commands for the wheels.', 'The commands always count as missing.'], ["TwistStamped, 'cmd_vel'", 'The type, the topic, the function and the queue.', 'The subscription cannot be created.'], ['self.publisher = ', 'Sends the reports.', 'Nobody gets a report.'], ["DiagnosticArray, '/diagnostics'", 'The type, and the topic on which all ROS robots report.', 'Finished tools do not find your report.'], ['self.timer = ', 'Reports every two seconds.', 'It counts, but never reports.'],
      ['def count', 'Runs for each message, whatever is in it.', 'The first message fails with an AttributeError.'], ['self.counts[topic] += 1', 'One more.', 'Everything always counts as dead.'], ['def on_timer', 'Runs every two seconds.', 'The create_timer line fails.'], ['report = ', 'An empty report.', 'There is nothing to fill.'], ['report.header', 'Puts the time on it.', 'Nobody can see later when it happened.'], ['for topic, count', 'One line in the report for each topic.', 'The report stays empty.'], ['rate = ', 'How many per second? It has counted for two seconds.', 'The next line fails.'], ['status = ', 'A new line, with its name and the name of the robot.', 'There is nothing to fill.'],
      ['if rate > 0.0', 'Has anything come at all?', 'It says that all is well, always.'], ['status.level = DiagnosticStatus.OK', 'The green lamp.', 'It works, because 0 is the default.'], ["status.message = 'Messages", 'A sentence for people.', 'The report has no sentence.'], ['status.level = DiagnosticStatus.ERROR', 'The red lamp.', 'It looks green, although nothing comes.'], ["status.message = 'Nothing", 'A sentence for people.', 'The report has no sentence.'], ['self.get_logger', 'Also writes it into the log, with a time.', 'After the fact, you cannot see when it began.'], ['status.values = ', 'Numbers, for those who want to know more.', 'The report works, but without the number.'], ['report.status.append', 'Adds the line to the report.', 'The report stays empty.'], ['self.counts[topic] = 0', 'Begins to count from 0 again.', 'It says for ever that all is well, because something came once.'], ['self.publisher.publish', 'Sends the report.', 'Nobody gets a report.'], ...ROS.notes.py,
    ],
    cpp: [
      ['#include <map>', 'Loads std::map, a list with names.', 'The compiler does not know std::map.'], ['#include "diagnostic_msgs', 'Loads the messages for reports.', 'The compiler does not know DiagnosticArray.'], ['#include "geometry_msgs', 'Loads the message for speeds.', 'The compiler does not know TwistStamped.'], ['#include "sensor_msgs', 'Loads the message of a lidar.', 'The compiler does not know LaserScan.'], ['using ', 'Lets you write the short name.', 'You have to write the long name everywhere.'],
      ['Health()', 'The constructor: runs once when the node is created.', 'Nothing gets set up.'], ['scan_sub_ = ', 'Listens to the lidar.', 'The lidar always counts as dead.'], ['"scan", rclcpp', 'The topic, the rules for sensors, and a tiny function that only counts.', 'The subscription cannot be created.'], ['command_sub_ = ', 'Listens to the commands for the wheels.', 'The commands always count as missing.'], ['"cmd_vel", 10', 'The topic, the queue, and the function that counts.', 'The subscription cannot be created.'], ['publisher_ = ', 'Sends the reports, on the topic on which all ROS robots report.', 'The program crashes when it sends.'], ['timer_ = ', 'Reports every two seconds.', 'It counts, but never reports.'],
      ['void on_timer', 'Runs every two seconds.', 'It does not compile.'], ['DiagnosticArray report', 'An empty report.', 'There is nothing to fill.'], ['report.header', 'Puts the time on it.', 'Nobody can see later when it happened.'], ['for (auto &', 'One line in the report for each topic. With the &, count is the real counter, and not a copy.', 'The report stays empty.'], ['const double rate', 'How many per second? It has counted for two seconds.', 'It does not compile.'], ['DiagnosticStatus status', 'A new line for the report.', 'There is nothing to fill.'], ['status.name', 'What is this line about?', 'Nobody knows what the lamp means.'], ['status.hardware_id', 'Which robot is it?', 'With several robots, you do not know which one it is.'],
      ['if (rate > 0.0', 'Has anything come at all?', 'It says that all is well, always.'], ['status.level = DiagnosticStatus::OK', 'The green lamp.', 'It works, because 0 is the default.'], ['status.message = "Messages', 'A sentence for people.', 'The report has no sentence.'], ['status.level = DiagnosticStatus::ERROR', 'The red lamp.', 'It looks green, although nothing comes.'], ['status.message = "Nothing', 'A sentence for people.', 'The report has no sentence.'], ['RCLCPP_ERROR', 'Also writes it into the log, with a time.', 'After the fact, you cannot see when it began.'],
      ['diagnostic_msgs::msg::KeyValue', 'A number, for those who want to know more.', 'It does not compile.'], ['value.key', 'What does the number mean?', 'The number has no name.'], ['value.value', 'The number, as a text.', 'The number is empty.'], ['status.values', 'Adds the number to the line.', 'The report works, but without the number.'], ['report.status', 'Adds the line to the report.', 'The report stays empty.'], ['count = 0', 'Begins to count from 0 again.', 'It says for ever that all is well, because something came once.'], ['publisher_->publish', 'Sends the report.', 'Nobody gets a report.'],
      ['std::map<', 'One counter for each topic, starting at 0.', 'It does not compile.'], ['rclcpp::Subscription', 'Holds a subscription.', 'If nothing holds it, it disappears at once.'], ['rclcpp::Publisher', 'Holds the publisher.', 'It does not compile.'], ...ROS.notes.cpp,
    ],
  },
  run: ROS.both((l) => [
    ROS.start, ROS.create(l, PKG[l], DEPS[l]), ROS.paste, ROS.build(PKG[l]),
    { where: 'box', say: 'Start it. There is no robot, so it complains, and it is right.', cmd: `ros2 run ${PKG[l]} health`, out: '[ERROR] [time] [health]: scan: nothing arrives\n[ERROR] [time] [health]: cmd_vel: nothing arrives\n[ERROR] [time] [health]: scan: nothing arrives\n…' },
    ROS.another('second'),
    { where: 'box', say: 'Pretend to be a lidar. In the first terminal, the lines about scan stop.', cmd: "ros2 topic pub -r 10 /scan sensor_msgs/msg/LaserScan '{range_max: 10.0, ranges: [5.0]}' > /dev/null" },
    ROS.another('third'),
    { where: 'box', say: 'Read the report.', cmd: 'ros2 topic echo /diagnostics --once', out: 'header:\n  …\nstatus:\n- level: "\\0"\n  name: scan\n  message: Messages arrive\n  hardware_id: rover\n  values:\n  - key: per second\n    value: \'10.0\'\n- level: "\\x02"\n  name: cmd_vel\n  message: Nothing arrives\n  …', note: '\\0 means OK, \\x01 WARN, and \\x02 ERROR. In C++, cmd_vel comes first, and the number has more digits. ' + ROS.again },
    { where: 'box', say: 'Now the tachograph. Record two topics, wait a few seconds, and stop with Ctrl+C.', cmd: 'cd /robot_ws\nros2 bag record -o trouble --topics /scan /diagnostics' },
    { where: 'box', say: 'What is in it? You can play it again with ros2 bag play, as in Lesson 20, and look at a failure as often as you want.', cmd: 'ros2 bag info trouble', out: 'Files:             trouble_0.mcap\n…\nTopic information: Topic: /diagnostics | Type: diagnostic_msgs/msg/DiagnosticArray | Count: 4 | …\n                   Topic: /scan | Type: sensor_msgs/msg/LaserScan | Count: 90 | …', note: 'Your counts will be different. The folder trouble is not for Git. When you no longer need it, you can delete it.' },
    { where: 'edit', say: `The big tools, and when they are worth it. You do not need to install any of them now.<br>
      <strong>Foxglove</strong>, or RViz: look at topics and bags as pictures. From the first day on.<br>
      <strong>Prometheus and Grafana</strong>: collect numbers over months, and draw curves. When you have several robots, and ask “since when?”.<br>
      <strong>Ansible</strong>: set up the computers of many robots in the same way. When you have done it by hand for the third time.<br>
      <strong>Kubernetes</strong>: spread containers over many computers. Useful for services in a data centre. For a single robot, it is almost always too much.<br>
      <strong>Fleet tools</strong>, such as Open-RMF: let robots of different makers share corridors and lifts. When several robots work in one building.` },
  ]),
  errors: [
    { msg: 'WARNING: topic [/diagnostics] does not appear to be published yet', cause: 'You were too quick, or health is not running. After the start, it needs a moment, and then two seconds until the first report.', fix: 'ros2 node list\nros2 topic echo /diagnostics --once', then: 'You want to see /health in the first list. Then try the second line again.' },
    { msg: 'It reports “nothing arrives”, but ros2 topic echo shows messages', cause: 'The node listens to another name, or the two do not agree on the delivery rules (QoS, Lesson 13).', fix: 'ros2 topic info /scan --verbose', then: 'You want to see one publisher and one subscription called health, both with the same type.' },
    { msg: "[ERROR] [ros2bag]: Output folder 'trouble' already exists.", cause: 'There is already a recording called trouble. ros2 bag never overwrites one.', fix: 'ros2 bag record -o trouble_2 --topics /scan /diagnostics', then: 'Without -o, it uses the date and the time as the name.' },
  ],
  exercise: {
    task: 'A lidar with a bad cable often sends a little, but not enough. Add a yellow lamp: if <strong>fewer than 5 messages per second</strong> arrive, report WARN, with the sentence “Too slow”.',
    check: "ros2 topic pub -r 2 /scan sensor_msgs/msg/LaserScan '{range_max: 10.0, ranges: [5.0]}' > /dev/null &\nsleep 6\nros2 topic echo /diagnostics --once | grep -A 2 'x01'\nkill %1", checkNote: 'Build, source, and start health again. Stop your pretend lidar, because this one sends only twice per second:', expect: '- level: "\\x01"\n  name: scan\n  message: Too slow',
    hints: ['There are three cases now: enough, too few, and nothing.', { py: 'DiagnosticStatus.WARN is the yellow lamp. In Python, a second question is written with elif.', cpp: 'DiagnosticStatus::WARN is the yellow lamp. In C++, a second question is written with else if.' }, 'Change the first question to 5.0, and put the new one between the two that are already there.'],
    solution: {
      py: [{ path: P.py, lang: 'py', code: codePy.replace('if rate > 0.0:', 'if rate >= 5.0:').replace("'Messages arrive'\n", "'Messages arrive'\n            elif rate > 0.0:\n                status.level = DiagnosticStatus.WARN\n                status.message = 'Too slow'\n") }],
      cpp: [{ path: P.cpp, lang: 'cpp', code: codeCpp.replace('if (rate > 0.0) {', 'if (rate >= 5.0) {').replace('"Messages arrive";\n', '"Messages arrive";\n      } else if (rate > 0.0) {\n        status.level = DiagnosticStatus::WARN;\n        status.message = "Too slow";\n') }],
    },
  },
  quiz: [
    { q: 'The robot stopped yesterday at 14:07, and nobody was there. What helps most?', a: [['The lamps of today.', 'They only show how it is now.'], ['A bag, or the log, from yesterday.', 'Yes. The log says when it began, and the bag shows what the robot saw.', 1], ['Starting the robot again.', 'Then the traces may be gone as well.']] },
    { q: 'Why does health count messages, and not simply check whether the lidar driver is running?', a: [['A program can run and still send nothing.', 'Yes. What counts is what arrives, and not what exists.', 1], ['Counting is faster.', 'The speed does not matter here.'], ['ROS 2 cannot see which nodes are running.', 'It can, with ros2 node list. But that does not answer the important question.']] },
    { q: 'You have one robot at home. Which tools do you need?', a: [['Kubernetes, Prometheus and Grafana.', 'They solve problems that you do not have yet.'], ['Diagnostics, logs, and sometimes a bag.', 'Yes. If one day you have ten robots, the others are still there.', 1], ['None. You can see the robot.', 'You see that it stands still, but not why.']] },
  ],
  sources: [['How ROS robots report their state (REP 107)', 'https://www.ros.org/reps/rep-0107.html'], ['Logging (ROS 2 Jazzy docs)', 'https://docs.ros.org/en/jazzy/Concepts/Intermediate/About-Logging.html'], ['Recording and playing back (ROS 2 Jazzy docs)', 'https://docs.ros.org/en/jazzy/Tutorials/Beginner-CLI-Tools/Recording-And-Playing-Back-Data/Recording-And-Playing-Back-Data.html'], ['Prometheus, overview', 'https://prometheus.io/docs/introduction/overview/'], ['Kubernetes, overview', 'https://kubernetes.io/docs/concepts/overview/'], ['Ansible, introduction', 'https://docs.ansible.com/ansible/latest/getting_started/introduction.html'], ['Open-RMF', 'https://www.open-rmf.org/']],
  cheat: { title: 'Monitoring', rows: [['ros2 topic echo /diagnostics', 'What do the parts report?'], ['ros2 topic hz /scan', 'How many messages per second?'], ['ros2 bag record -o NAME --topics TOPICS', 'Record some topics'], ['ros2 bag info NAME', 'What is in the recording?']] },
};

SCENES.monitor = Story({
  label: 'Bars show how many lidar messages arrive in each period. The cable comes loose after 9 seconds, and the health node reports it at the end of the first empty period.',
  size: { wide: [960, 400], narrow: [360, 560] },
  params: [{ id: 'w', label: 'Report every', min: 1, max: 6, step: 1, value: 2, format: (v) => `${v} s` }],
  code: (p, broken, lang) => lang === 'py'
    ? ['def count(self, topic):', '    self.counts[topic] += 1', `def on_timer(self):        # every ${p.w} s`, broken ? '    # nobody asks for the rate' : "    if rate > 0.0: status.level = OK", broken ? '' : '    else: status.level = ERROR', '    self.counts[topic] = 0']
    : ['[this](const LaserScan &) {', '  ++counts_["scan"];}', `void on_timer() {          // every ${p.w} s`, broken ? '  // nobody asks for the rate' : '  if (rate > 0.0) {status.level = OK;}', broken ? '' : '  else {status.level = ERROR;}', '  count = 0; }'],
  build(p, broken, narrow) {
    const box = (r, more) => ({ t: 'box', x: r[0], y: r[1], w: r[2], h: r[3], ...more }), w = p.w, T = 18, fail = 9;
    const gx = narrow ? 24 : 50, gw = narrow ? 316 : 860, y0 = narrow ? 300 : 280, gh = narrow ? 120 : 140, X = (t) => gx + t / T * gw, first = Math.ceil(fail / w) * w + w, seen = first;
    const rate = (i) => Math.max(0, Math.min(w, fail - i * w)) / w * 10;
    const items = {
      lid: box(narrow ? [10, 10, 164, 62] : [50, 14, 230, 70], { title: 'lidar', sub: '10 messages per second', c: 'nd' }), h: box(narrow ? [186, 10, 164, 62] : [365, 14, 230, 70], { title: broken ? 'nobody' : 'health', sub: broken ? 'watches' : 'counts', c: broken ? 'dim' : 'nd' }), you: box(narrow ? [98, 84, 164, 62] : [680, 14, 230, 70], { title: 'You', sub: 'do something else', c: '' }),
      ax: { t: 'line', pts: [[gx, y0], [gx + gw, y0]] }, t0: { t: 'txt', x: gx, y: y0 + 24, a: 'start', text: '0 s' }, t1: { t: 'txt', x: gx + gw, y: y0 + 24, a: 'end', text: `${T} s` },
      g: { t: 'fn', n: 0, draw(put, s) {
        for (let i = 0; i * w < s.n; i++) { const a = X(i * w) + 2, b = X(Math.min(T, (i + 1) * w)) - 2, done = s.n >= (i + 1) * w, r = done ? rate(i) : Math.max(0, Math.min(s.n, fail) - i * w) / w * 10, h = r / 10 * gh; if (h > 0.5) put('bar' + i, 'rect', { x: a.toFixed(1), y: (y0 - h).toFixed(1), width: Math.max(1, b - a).toFixed(1), height: h.toFixed(1), class: 'thing ' + (done ? 'nd' : 'on') }); else if (done && !broken) Rover.line(put, 'z' + i, [[a, y0 - 3], [b, y0 - 3]], 'bad', 1); }
        if (s.n >= fail) { Rover.line(put, '<f', [[X(fail), y0 + 6], [X(fail), y0 - gh - 8]], 'bad', 1); Rover.text(put, 'ft', X(fail), y0 + 24, 'cable loose', narrow, 'bad'); }
        if (s.n > 0 && s.n < T) Rover.line(put, 'now', [[X(s.n), y0], [X(s.n), y0 - gh - 8]], '', 0.6);
      } },
      note: { t: 'txt', big: 1, x: narrow ? 180 : 480, y: narrow ? 372 : 350, text: '' }, n2: { t: 'txt', x: narrow ? 180 : 480, y: narrow ? 400 : 378, text: '' } };
    const late = seen - fail, sp = 0.42;
    return { items, live: 1, breakAt: 1, steps: [
      { len: 0.6 + fail * sp + 1, hot: [0, 1], text: broken ? 'The lidar sends ten messages per second. Nobody counts them, because everything seems to work.' : `The lidar sends ten messages per second. health counts them, and reports every ${w} s. Each bar is one report: ten per second.`, do: [[0.4, 'g', { n: fail - 0.01 }, fail * sp]] },
      { len: 0.6 + (T - fail) * sp + 1.6, hot: broken ? [3] : [2, 4, 5], text: broken ? 'A cable comes loose. The driver keeps running, so there is no error anywhere. The robot stops, and nobody knows why.' : `A cable comes loose. The driver keeps running, but no messages come. At the end of the first empty period, health raises the alarm, ${late} s later.`, do: [[0.3, 'g', { n: T }, (T - fail) * sp], [0.4, 'lid', { c: 'bad', sub: 'sends nothing' }], ...(broken ? [] : [[0.3 + late * sp, 'h', { c: 'bad', sub: 'ERROR: scan' }], [0.6 + late * sp, 'you', { c: 'on', sub: 'look at the cable' }]])] },
      { len: 6, hot: broken ? [3] : [], text: broken ? 'Hours later, somebody calls. The slider changes nothing, because a report that nobody makes cannot come sooner.' : w <= 2 ? 'You learn it quickly. But a very short period also has a price: if a single message is late, you get a false alarm.' : 'With a longer period, there are fewer false alarms, but you learn it later. Choose what fits the danger.', do: [[0.4, 'note', broken ? { text: 'You notice it hours later', c: 'bad' } : { text: `You know it after ${late} s`, c: 'strong' }], ...(broken ? [[0.6, 'you', { c: 'bad', sub: 'get a phone call' }]] : [])] }] };
  },
});
}

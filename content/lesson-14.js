{
const IF = 'robot_interfaces', PY = 'robot_speed', CPP = 'robot_speed_cpp', ABOUT = 'Sets the speed of the robot and reports its status.';
const msg = `# What the robot is doing right now
float32 speed      # metres per second
float32 battery    # percent, 0 to 100
`;
const srv = `# The fastest speed the robot accepts, in metres per second
float32 MAX_SPEED=0.5

float32 speed      # wanted speed, metres per second
---
bool accepted
string reason
`;
const action = `# Goal
float32 distance   # metres, forwards
---
# Result
float32 driven     # metres
---
# Feedback
float32 remaining  # metres
`;
const ifCmake = `cmake_minimum_required(VERSION 3.8)
project(${IF})

find_package(ament_cmake REQUIRED)
find_package(rosidl_default_generators REQUIRED)

rosidl_generate_interfaces(\${PROJECT_NAME}
  "msg/RobotStatus.msg"
  "srv/SetSpeed.srv"
  "action/DriveDistance.action"
)

ament_export_dependencies(rosidl_default_runtime)
ament_package()
`;
const ifXml = `<?xml version="1.0"?>
<package format="3">
  <name>${IF}</name>
  <version>0.0.1</version>
  <description>The message, service and action types of my robot.</description>
  <maintainer email="you@example.com">Your Name</maintainer>
  <license>Apache-2.0</license>

  <buildtool_depend>ament_cmake</buildtool_depend>
  <buildtool_depend>rosidl_default_generators</buildtool_depend>
  <exec_depend>rosidl_default_runtime</exec_depend>
  <member_of_group>rosidl_interface_packages</member_of_group>

  <export>
    <build_type>ament_cmake</build_type>
  </export>
</package>
`;
const py = `import rclpy
from rclpy.executors import ExternalShutdownException
from rclpy.node import Node
from ${IF}.msg import RobotStatus
from ${IF}.srv import SetSpeed


class SpeedControl(Node):

    def __init__(self):
        super().__init__('speed_control')
        self.speed = 0.0
        self.battery = 80.0
        self.publisher = self.create_publisher(RobotStatus, 'robot_status', 10)
        self.timer = self.create_timer(1.0, self.send_status)
        self.service = self.create_service(
            SetSpeed, 'set_speed', self.on_set_speed)

    def send_status(self):
        msg = RobotStatus()
        msg.speed = self.speed
        msg.battery = self.battery
        self.publisher.publish(msg)

    def on_set_speed(self, request, response):
        limit = SetSpeed.Request.MAX_SPEED
        response.accepted = 0.0 <= request.speed <= limit
        if response.accepted:
            self.speed = request.speed
            response.reason = 'ok'
        else:
            response.reason = f'choose a speed from 0 to {limit}'
        self.get_logger().info(f'{request.speed:.2f} m/s: {response.reason}')
        return response
` + ROS.pyMain('SpeedControl');
const cpp = `#include <chrono>
#include <memory>

#include "rclcpp/rclcpp.hpp"
#include "${IF}/msg/robot_status.hpp"
#include "${IF}/srv/set_speed.hpp"

using namespace std::chrono_literals;
using ${IF}::msg::RobotStatus;
using ${IF}::srv::SetSpeed;

class SpeedControl : public rclcpp::Node
{
public:
  SpeedControl()
  : Node("speed_control")
  {
    publisher_ = create_publisher<RobotStatus>("robot_status", 10);
    timer_ = create_wall_timer(1s, [this]() {send_status();});
    service_ = create_service<SetSpeed>(
      "set_speed",
      [this](
        const std::shared_ptr<SetSpeed::Request> request,
        std::shared_ptr<SetSpeed::Response> response) {
        on_set_speed(*request, *response);
      });
  }

private:
  void send_status()
  {
    RobotStatus msg;
    msg.speed = speed_;
    msg.battery = battery_;
    publisher_->publish(msg);
  }

  void on_set_speed(const SetSpeed::Request & request, SetSpeed::Response & response)
  {
    const float limit = SetSpeed::Request::MAX_SPEED;
    response.accepted = request.speed >= 0.0f && request.speed <= limit;
    if (response.accepted) {
      speed_ = request.speed;
      response.reason = "ok";
    } else {
      response.reason = "choose a speed from 0 to 0.5";
    }
    RCLCPP_INFO(get_logger(), "%.2f m/s: %s", request.speed, response.reason.c_str());
  }

  rclcpp::Publisher<RobotStatus>::SharedPtr publisher_;
  rclcpp::TimerBase::SharedPtr timer_;
  rclcpp::Service<SetSpeed>::SharedPtr service_;
  float speed_ = 0.0f;
  float battery_ = 80.0f;
};
` + ROS.cppMain('SpeedControl');
const L = (l) => l === 'py' ? PY : CPP, DEPS = { py: ['rclpy', IF], cpp: ['rclcpp', IF] };

const types = [
  { path: `~/robot_ws/src/${IF}/msg/RobotStatus.msg`, lang: 'ini', role: 'Your message type', code: msg, notes: [
    ['# What', 'A comment that says what this type is for. ros2 interface show prints it.', 'It works, but others have to guess.'],
    ['float32 speed', 'One field: first its type, then its name. The unit goes in a comment, because ROS 2 does not check units.', 'The status does not say how fast the robot is.'],
    ['float32 battery', 'A second field. Names use small letters, numbers and _.', 'The status does not say how full the battery is.'],
  ] },
  { path: `~/robot_ws/src/${IF}/srv/SetSpeed.srv`, lang: 'ini', role: 'Your service type', code: srv, notes: [
    ['# The fastest', 'A comment for people.', 'Nothing breaks.'],
    ['float32 MAX_SPEED', 'A constant: a fixed value with a name. The = makes the difference, and constants use capital letters.', 'Every program that needs the limit has to invent its own.'],
    ['float32 speed', 'The question: the speed that the client wants.', 'The client cannot say how fast.'],
    ['---', 'Three dashes separate the question from the answer. A service type has exactly one such line.', 'The build stops, because the type has no answer.'],
    ['bool accepted', 'The first part of the answer: true or false.', 'The client does not learn whether it worked.'],
    ['string reason', 'The second part: a text for people.', 'The client hears “no” without a reason.'],
  ] },
  { path: `~/robot_ws/src/${IF}/action/DriveDistance.action`, lang: 'ini', role: 'Your action type', code: action, notes: [
    ['# ', 'A comment that names the part.', 'Nothing breaks, but the three parts are easy to mix up.'],
    ['float32 distance', 'The goal: how far to drive.', 'The client cannot say how far.'],
    ['---', 'An action type has two of these lines, between goal, result and feedback, in this order.', 'The build stops, because a part is missing.'],
    ['float32 driven', 'The result: how far the robot really got.', 'After a cancel, nobody knows where the robot is.'],
    ['float32 remaining', 'The feedback: how far it still has to go.', 'Nobody sees any progress.'],
  ] },
  { path: `~/robot_ws/src/${IF}/CMakeLists.txt`, lang: 'cmake', role: 'Turns your types into code', code: ifCmake, notes: [
    ['cmake_minimum_required', 'The oldest version of CMake that can read this file.', 'CMake warns or stops.'],
    ['project', 'The name of the package.', 'PROJECT_NAME below is empty.'],
    ['find_package(ament_cmake', 'Loads the ROS 2 additions to CMake.', 'ament_package is an unknown command.'],
    ['find_package(rosidl', 'Loads the generator: the tool that writes Python and C++ code from your types.', 'rosidl_generate_interfaces is an unknown command.'],
    ['rosidl_generate_interfaces', 'Runs the generator on the files listed below.', 'It builds without errors, but your types do not exist.'],
    ['"msg/', 'Your message type.', 'RobotStatus does not exist. This is the line people forget when they add a type.'],
    ['"srv/', 'Your service type.', 'SetSpeed does not exist.'],
    ['"action/', 'Your action type.', 'DriveDistance does not exist.'],
    ['ament_export_dependencies', 'Tells packages that use yours what they need at run time.', 'Other packages may not find everything they need.'],
    ['ament_package', 'Registers the package with ROS 2. It has to be the last line.', "Package 'robot_interfaces' not found."],
  ] },
  { path: `~/robot_ws/src/${IF}/package.xml`, lang: 'xml', role: 'The label of the types package', code: ifXml, notes: [
    ['<buildtool_depend>rosidl', 'Says that the generator is needed for building.', 'It works for you, but may fail on a new computer.'],
    ['<exec_depend>', 'Says that the generated code needs this package when it runs.', 'It works for you, but may fail on a new computer.'],
    ['<member_of_group>', 'Marks this package as one that contains types.', 'The build stops and asks for exactly this line.'],
    ['<buildtool_depend>ament', 'The tool that builds this package. Packages with types always use ament_cmake, even if all your nodes are in Python.', 'It may fail on a computer that does not have the tool.'],
    ['<', 'An ordinary line, explained in Lesson 8.', 'See Lesson 8.'],
  ] },
];

LESSONS[14] = {
  goal: 'By the end, your robot will have its own message, service and action types, and a node that uses them.',
  minutes: 60,
  needs: 'You need Lessons 11 to 13.',
  words: ['interface', 'field', 'message', 'service', 'action', 'package'],
  scene: 'interfaces', whenTitle: 'Write your own type when',
  sceneNote: 'The slider sets how many fields your type has.',
  problem: `<p>You want to publish the speed and the battery together, as one status. No ready-made type has exactly those two fields. You could use two topics, but then the values arrive <strong>at different moments</strong>. You could misuse a type and hide the battery in <code>linear.z</code>, and nobody would ever understand your robot again.</p>`,
  analogy: `<p>Think of a company that prints its own forms. Somebody writes down which boxes the form has. The printer makes copies in every language the company needs. All departments then use the same form.</p>
    <p>Your <code>.msg</code> file is that description. The printer is called <strong>rosidl</strong>: it reads your file and writes the Python and C++ code. You never write that code yourself.</p>`,
  breaks: 'An office can use up its old forms. ROS 2 cannot: a node built with yesterday’s version of a type does not understand today’s. After each change, build every package that uses it again.',
  use: ['Several values belong together and should arrive together.', 'You searched the ready-made types, and none fits.', 'Clear field names save everyone from guessing.'],
  avoid: ['A ready-made type fits. RViz and other packages know those, and yours are unknown to them.', 'You want one type for everything, with twenty fields of which most stay empty. Make several small ones.', 'You are only trying something out with a single number.'],
  mistake: 'Beginners put the types into the same package as their nodes. That is awkward in Python, because types need ament_cmake. It also means that anyone who wants your types has to install your nodes. Keep types in a <strong>package of their own</strong>, usually with a name that ends in _interfaces or _msgs.',
  tree: Object.fromEntries([['py', PY, `${PY}/speed_control.py`, 'setup.py'], ['cpp', CPP, 'src/speed_control.cpp', 'CMakeLists.txt']].map(([l, pkg, node, build]) => [l, [
    [0, 'robot_ws/src/', '', 'All your packages live here.'],
    [1, `${IF}/`, 'new', 'A package that contains only types. Python and C++ nodes share it.'],
    [2, 'msg/RobotStatus.msg', 'new', 'A message type. File names start with a capital letter and contain no _.'],
    [2, 'srv/SetSpeed.srv', 'new', 'A service type: question and answer.'],
    [2, 'action/DriveDistance.action', 'new', 'An action type: goal, result and feedback. You use it in Lesson 15.'],
    [2, 'CMakeLists.txt', 'changed', 'Lists the three files for the generator.'],
    [2, 'package.xml', 'changed', 'Marks this as a package with types.'],
    [1, `${pkg}/`, 'new', 'The package with the node that uses the types.'],
    [2, node, 'new', 'The node.'],
    [2, build, 'changed', 'Names your program.'],
    [2, 'package.xml', 'changed', `Lists ${IF}, so colcon builds that one first.`],
  ]])),
  patternNote: 'Three kinds of file, and the number of --- lines tells them apart: none, one, or two.',
  skeleton: { lang: 'text', label: 'The three kinds of type', code: `Name.msg          Name.srv          Name.action

TYPE field        TYPE question     TYPE goal
TYPE field        ---               ---
                  TYPE answer       TYPE result
                                    ---
                                    TYPE feedback
` },
  codeNote: 'Field types you will use most: bool (true or false), int32 (whole number), float32 and float64 (decimal numbers), and string (text). Add [] for a list, such as float32[]. Another message type works as a field too.',
  files: {
    py: [...types, { path: `~/robot_ws/src/${PY}/${PY}/speed_control.py`, lang: 'py', role: 'The node that uses them', code: py }, ...ROS.extras('py', PY, ABOUT, ['speed_control'], DEPS.py)],
    cpp: [...types, { path: `~/robot_ws/src/${CPP}/src/speed_control.cpp`, lang: 'cpp', role: 'The node that uses them', code: cpp }, ...ROS.extras('cpp', CPP, ABOUT, ['speed_control'], DEPS.cpp)],
  },
  notes: {
    py: [
      [`from ${IF}.msg`, 'Brings in your own message type, exactly like a ready-made one.', 'NameError: RobotStatus is not defined.'],
      [`from ${IF}.srv`, 'Brings in your own service type.', 'NameError: SetSpeed is not defined.'],
      ['self.speed = 0.0', 'The robot stands still at first.', 'The first status fails with an AttributeError.'],
      ['self.battery', 'A pretend battery at 80 percent.', 'The first status fails with an AttributeError.'],
      ['self.publisher = ', 'Will send your own type on the topic robot_status.', 'Nobody can see the status.'],
      ['self.timer', 'Sends the status once a second.', 'The status is never sent.'],
      ['self.service', 'Opens the service and keeps hold of it.', 'Nobody can change the speed.'],
      ["SetSpeed, 'set_speed'", 'The type, the name, and the function that answers.', 'The service cannot be created.'],
      ['def send_status', 'The callback that the timer runs.', 'The create_timer line fails.'],
      ['msg = RobotStatus()', 'Takes an empty form of your own type.', 'There is nothing to fill in.'],
      ['msg.speed', 'Fills in your first field.', 'The status always says 0.'],
      ['msg.battery', 'Fills in your second field.', 'The status always says 0.'],
      ['self.publisher.publish', 'Sends the status.', 'Nobody receives it.'],
      ['def on_set_speed', 'Answers one request.', 'The create_service line fails.'],
      ['limit = ', 'Reads the constant from the type. Client and server share the same number.', 'The next line has no limit to compare with.'],
      ['response.accepted = ', 'True if the wanted speed lies between 0 and the limit.', 'The answer is always False.'],
      ['if response.accepted', 'Goes on only if the speed is allowed.', 'The robot accepts any speed, even 100 metres per second.'],
      ['self.speed = request.speed', 'Takes over the new speed.', 'The server says yes, but nothing changes.'],
      ["response.reason = 'ok'", 'A short reason for people.', 'The reason stays empty.'],
      ["response.reason = f'", 'Says what would be allowed.', 'The client hears “no” without a reason.'],
      ['self.get_logger().info', 'Prints the request and the decision.', 'You cannot follow what the server does.'],
      ['return response', 'Sends the answer back.', 'The client never gets an answer.'],
      ...ROS.notes.py,
    ],
    cpp: [
      [`#include "${IF}/msg`, 'Loads your own message type. RobotStatus becomes robot_status in the file name.', 'The compiler does not know RobotStatus.'],
      [`#include "${IF}/srv`, 'Loads your own service type.', 'The compiler does not know SetSpeed.'],
      [`using ${IF}`, 'Lets you write the short name.', 'You have to write the long name everywhere.'],
      ['SpeedControl()', 'The constructor: runs once when the node is created.', 'Nothing gets set up.'],
      ['publisher_ = ', 'Will send your own type on the topic robot_status.', 'The program crashes when it publishes.'],
      ['timer_ = ', 'Sends the status once a second.', 'The status is never sent.'],
      ['service_ = ', 'Opens the service and keeps hold of it.', 'Nobody can change the speed.'],
      ['"set_speed"', 'The name of the service.', 'It does not compile.'],
      ['[this](', 'Starts a lambda with two inputs, listed on the next lines.', 'It does not compile.'],
      ['const std::shared_ptr<SetSpeed::Request>', 'The question from the client.', 'You cannot see what the client wants.'],
      ['std::shared_ptr<SetSpeed::Response>', 'The empty answer, for you to fill in.', 'You cannot answer.'],
      ['on_set_speed(*request', 'Passes both to on_set_speed.', 'The client gets an empty answer.'],
      ['});', 'Ends the lambda and the create_service call.', 'The compiler expects more code and stops.'],
      ['void send_status', 'The function that the timer runs.', 'The lambda has nothing to call, so it does not compile.'],
      ['RobotStatus msg', 'Takes an empty form of your own type.', 'There is nothing to fill in.'],
      ['msg.speed', 'Fills in your first field.', 'The status always says 0.'],
      ['msg.battery', 'Fills in your second field.', 'The status always says 0.'],
      ['publisher_->publish', 'Sends the status.', 'Nobody receives it.'],
      ['void on_set_speed', 'Answers one request. The response has no const, because you change it.', 'The lambda has nothing to call, so it does not compile.'],
      ['const float limit', 'Reads the constant from the type. Client and server share the same number.', 'The next line has no limit to compare with.'],
      ['response.accepted = ', 'True if the wanted speed lies between 0 and the limit. && means “and”.', 'The answer is always false.'],
      ['if (response.accepted)', 'Goes on only if the speed is allowed.', 'The robot accepts any speed, even 100 metres per second.'],
      ['speed_ = request.speed', 'Takes over the new speed.', 'The server says yes, but nothing changes.'],
      ['response.reason = "ok"', 'A short reason for people.', 'The reason stays empty.'],
      ['response.reason = "choose', 'Says what would be allowed.', 'The client hears “no” without a reason.'],
      ['RCLCPP_INFO', 'Prints the request and the decision.', 'You cannot follow what the server does.'],
      ['rclcpp::Publisher<', 'Declares the variable that holds the publisher.', 'It does not compile, because publisher_ is unknown.'],
      ['rclcpp::Service<', 'Declares the variable that holds the service.', 'If nothing holds it, the service disappears at once.'],
      ['float speed_', 'The robot stands still at first.', 'It does not compile, because speed_ is unknown.'],
      ['float battery_', 'A pretend battery at 80 percent.', 'It does not compile, because battery_ is unknown.'],
      ...ROS.notes.cpp,
    ],
  },
  run: Object.fromEntries(['py', 'cpp'].map((l) => [l, [
    ROS.start,
    { where: 'box', say: 'Create the package for the types, with one folder for each kind. This package is the same for Python and C++, so skip this step if you already have it.', cmd: `cd /robot_ws/src\nros2 pkg create --build-type ament_cmake --license Apache-2.0 ${IF}\nmkdir -p ${IF}/msg ${IF}/srv ${IF}/action` },
    { where: 'edit', say: `On your Mac, create the three type files in ~/robot_ws/src/${IF}, and replace its CMakeLists.txt and package.xml with the code above.` },
    { where: 'box', say: 'Build the types, and ask ROS 2 whether it knows them.', cmd: `cd /robot_ws\ncolcon build --packages-select ${IF}\nsource install/setup.bash\nros2 interface show ${IF}/msg/RobotStatus`, out: 'Summary: 1 package finished\n# What the robot is doing right now\nfloat32 speed      # metres per second\nfloat32 battery    # percent, 0 to 100' },
    { ...ROS.create(l, L(l), DEPS[l]), say: 'Now create the package for the node.' },
    ROS.paste,
    ROS.build(L(l)),
    { where: 'box', say: 'Start the node and leave it running.', cmd: `ros2 run ${L(l)} speed_control`, note: 'It prints nothing until somebody asks for a speed.' },
    ROS.another('second'),
    { where: 'box', say: 'Ask for one good speed and one that is too fast. Then look at the status.', cmd: `ros2 service call /set_speed ${IF}/srv/SetSpeed "{speed: 0.3}"\nros2 service call /set_speed ${IF}/srv/SetSpeed "{speed: 2.0}"\nros2 topic echo /robot_status --once`, out: `response:\n${IF}.srv.SetSpeed_Response(accepted=True, reason='ok')\n…\nresponse:\n${IF}.srv.SetSpeed_Response(accepted=False, reason='choose a speed from 0 to 0.5')\nspeed: 0.30000001192092896\nbattery: 80.0\n---`, note: ROS.again },
  ]])),
  errors: [
    { msg: { py: `ModuleNotFoundError: No module named '${IF}'`, cpp: `Could not find a package configuration file provided by "${IF}"` }, cause: 'The types are not built yet, or this terminal does not know about them.', fix: `cd /robot_ws\ncolcon build --packages-select ${IF}\nsource install/setup.bash`, then: 'If you build everything at once, colcon finds the right order by itself, as long as package.xml lists the types package.' },
    { msg: { py: "ModuleNotFoundError: No module named 'robot_interfaces.msg'", cpp: 'fatal error: robot_interfaces/msg/robot_status.hpp: No such file or directory' }, cause: 'The package exists, but this type is not in it. The file is missing from the list in CMakeLists.txt, or you did not build again after adding it. If your package has other messages, Python says “cannot import name” instead.', fix: 'ros2 interface list | grep robot_interfaces', then: 'This shows which types were really built.' },
    { msg: 'The build stops at your .msg or .srv file', cause: 'The rules for names are strict. A file name such as robot_status.msg is not allowed, and neither is a field name such as maxSpeed.', fix: `cd /robot_ws/src/${IF}\nls msg srv action`, then: 'File names look like RobotStatus, field names like max_speed, and constants like MAX_SPEED.' },
  ],
  exercise: {
    task: 'Add a third field to RobotStatus: <code>bool moving</code>. It is true when the speed is greater than zero. Change the node so that it fills in the new field, and build whatever needs building.',
    check: `ros2 service call /set_speed ${IF}/srv/SetSpeed "{speed: 0.3}"\nros2 topic echo /robot_status --once`, checkNote: 'Restart the node, and check your answer in a new terminal:', expect: 'speed: 0.30000001192092896\nbattery: 80.0\nmoving: true\n---',
    hints: ['Two files change: the type and the node.', { py: `Build both packages: ${IF} and ${PY}.`, cpp: `Build both packages: ${IF} and ${CPP}.` }, 'A terminal that was open before the change still knows the old type. Source it again, or open a new one.'],
    solution: Object.fromEntries([['py', { path: `~/robot_ws/src/${PY}/${PY}/speed_control.py`, lang: 'py', code: py.replace('        msg.battery = self.battery\n', '        msg.battery = self.battery\n        msg.moving = self.speed > 0.0\n') }], ['cpp', { path: `~/robot_ws/src/${CPP}/src/speed_control.cpp`, lang: 'cpp', code: cpp.replace('    msg.battery = battery_;\n', '    msg.battery = battery_;\n    msg.moving = speed_ > 0.0f;\n') }]].map(([l, f]) => [l, [{ path: `~/robot_ws/src/${IF}/msg/RobotStatus.msg`, lang: 'ini', code: msg + 'bool moving        # true when speed is above zero\n' }, f]])),
  },
  quiz: [
    { q: 'A file contains two lines with ---. What is it?', a: [['A message type.', 'A message has only one part, so it needs no --- at all.'], ['A service type.', 'A service has two parts, so there is only one --- between them.'], ['An action type.', 'Yes. Goal, result and feedback are three parts, with two lines between them.', 1]] },
    { q: 'You added a field to your message. The publisher shows it, but an old subscriber hears nothing. Why?', a: [['It was built with the old version of the type.', 'Yes. Build and restart every program that uses the type.', 1], ['Messages may have only two fields.', 'There is no such limit.'], ['The topic is full.', 'A topic does not fill up. The two programs no longer agree on the form.']] },
    { q: 'All your nodes are in Python. Which build type does the types package need?', a: [['ament_python', 'It cannot run the generator that makes code from your types.'], ['ament_cmake', 'Yes. The generator needs CMake, and it makes the Python code for you.', 1], ['It does not need one.', 'Every package has a build type.']] },
  ],
  sources: [['Custom msg and srv files (ROS 2 Jazzy docs)', 'https://docs.ros.org/en/jazzy/Tutorials/Beginner-Client-Libraries/Custom-ROS2-Interfaces.html'], ['Creating an action type (ROS 2 Jazzy docs)', 'https://docs.ros.org/en/jazzy/Tutorials/Intermediate/Creating-an-Action.html'], ['About interfaces: field types and naming rules (ROS 2 Jazzy docs)', 'https://docs.ros.org/en/jazzy/Concepts/Basic/About-Interfaces.html']],
  cheat: { title: 'Your own types', rows: [[`ros2 interface package ${IF}`, 'List the types in a package'], [`ros2 interface show ${IF}/srv/SetSpeed`, 'Show one of them'], [`colcon build --packages-up-to ${PY}`, 'Build a package and everything it needs']] },
};

const F = [['float32 speed', '0.3'], ['float32 battery', '80.0'], ['bool moving', 'true']];
SCENES.interfaces = Story({
  label: 'The generator reads a type file and writes a Python class and a C++ header. A Python node and a C++ node can then exchange the message.',
  size: { wide: [960, 350], narrow: [360, 490] }, codeLang: 'cmake', codeTitle: 'The files behind it',
  params: [{ id: 'n', label: 'Fields in your type', min: 1, max: 3, step: 1, value: 2, format: (v) => `${v}` }],
  code: (p, broken) => ['# msg/RobotStatus.msg', ...F.slice(0, p.n).map((f) => f[0]), ...Array(3 - p.n).fill(''), '', '# CMakeLists.txt', 'rosidl_generate_interfaces(${PROJECT_NAME}', broken ? '  # "msg/RobotStatus.msg" is missing' : '  "msg/RobotStatus.msg"', ')'],
  build(p, broken, narrow) {
    const box = (r, more) => ({ t: 'box', x: r[0], y: r[1], w: r[2], h: r[3], ...more });
    const G = narrow ? { f: [80, 8, 200, 92], g: [80, 134, 200, 54], p: [6, 226, 164, 54], h: [190, 226, 164, 54], a: [6, 330, 164, 82], b: [190, 330, 164, 82], fg: [[180, 100], [180, 134]], gp: [[120, 188], [120, 208], [88, 208], [88, 226]], gh: [[240, 188], [240, 208], [272, 208], [272, 226]], pa: [[88, 280], [88, 330]], hb: [[272, 280], [272, 330]], t: [[88, 440], [272, 440]], n: [180, 478] }
      : { f: [16, 90, 200, 110], g: [276, 110, 170, 70], p: [510, 34, 190, 70], h: [510, 186, 190, 70], a: [764, 10, 182, 112], b: [764, 170, 182, 112], fg: [[216, 145], [276, 145]], gp: [[446, 145], [478, 145], [478, 69], [510, 69]], gh: [[446, 145], [478, 145], [478, 221], [510, 221]], pa: [[700, 69], [764, 69]], hb: [[700, 221], [764, 221]], t: [[855, 134], [855, 158]], n: [480, 326] };
    const values = F.slice(0, p.n).map(([f, v]) => `${f.split(' ')[1]}: ${v}`);
    const items = {
      f: box(G.f, { title: 'RobotStatus.msg', sub: F.slice(0, p.n).map((x) => x[0]), o: 0 }), g: box(G.g, { title: 'rosidl', sub: 'writes the code', c: 'on', o: 0 }),
      p: box(G.p, { title: 'Python class', sub: 'made for you', c: 'dim', o: 0 }), h: box(G.h, { title: 'C++ header', sub: 'made for you', c: 'dim', o: 0 }),
      a: box(G.a, { title: 'Python node', sub: 'sends', c: 'nd', o: 0 }), b: box(G.b, { title: 'C++ node', sub: 'listens', c: 'nd', o: 0 }),
      fg: { t: 'line', c: broken ? 'bad' : '', pts: G.fg, o: 0 }, gp: { t: 'line', pts: G.gp, o: 0 }, gh: { t: 'line', pts: G.gh, o: 0 }, pa: { t: 'line', pts: G.pa, o: 0 }, hb: { t: 'line', pts: G.hb, o: 0 },
      m: { t: 'tok', x: G.t[0][0], y: G.t[0][1], text: 'RobotStatus', w: narrow ? 92 : 118, o: 0 }, note: { t: 'txt', big: 1, x: G.n[0], y: G.n[1], text: '' },
    };
    const first = { len: 4.5, hot: [0, 1, 2, 3], text: `You describe the form in a small text file: ${p.n} field${p.n > 1 ? 's' : ''}, each with a type and a name.`, do: [[0.5, 'f', { o: 1 }]] };
    if (broken) return { items, live: 1, breakAt: 1, steps: [first,
      { len: 5.5, hot: [6, 7], text: 'You forget to list the file in CMakeLists.txt. The generator reads only what is listed, so it does nothing, and the build still says “finished”.', do: [[0.4, 'g', { o: 1, sub: 'nothing to do' }], [0.8, 'fg', { o: 1 }]] },
      { len: 6.5, hot: [7], text: 'The package exists, but the type does not. Both nodes stop at their first mention of RobotStatus. Add the file to the list and build again.', do: [[0.4, 'a', { o: 1, c: 'bad', sub: 'no such module' }], [0.8, 'b', { o: 1, c: 'bad', sub: 'no such file' }], [0.8, 'note', { text: 'RobotStatus was never made', c: 'bad' }]] }] };
    return { items, live: 3, breakAt: 1, steps: [first,
      { len: 5.5, hot: [6, 7], text: 'colcon build starts the generator, rosidl. It reads your file and writes the same form in both languages.', do: [[0.4, 'g', { o: 1 }], [0.7, 'fg', { o: 1 }], [1.6, 'gp', { o: 1 }], [1.6, 'gh', { o: 1 }], [2, 'p', { o: 1 }], [2, 'h', { o: 1 }]] },
      { len: 4.5, hot: [], text: 'Your nodes load it like any ready-made type.', do: [[0.4, 'pa', { o: 1 }], [0.4, 'hb', { o: 1 }], [0.7, 'a', { o: 1 }], [0.7, 'b', { o: 1 }]] },
      { len: 6, hot: [1, 2, 3], text: 'A Python node fills in the form, and a C++ node reads it. Neither knows which language the other one uses.', do: [[0.4, 'a', { sub: values }], [1.4, 'm', { o: 1 }, 0.3], [1.9, 'm', { x: G.t[1][0], y: G.t[1][1] }, 1.4], [3.5, 'm', { o: 0 }, 0.3], [3.7, 'b', { sub: values }], [3.7, 'note', { text: 'Same form, two languages', c: 'strong' }]] }] };
  },
});
}

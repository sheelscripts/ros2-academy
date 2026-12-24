{
const GZ = 'robot_gazebo', MODEL = 'robot_description', PY = 'robot_drive', CPP = 'robot_drive_cpp', ABOUT = 'Drives the rover a given distance.';
const DEPS = { py: ['rclpy', 'geometry_msgs', 'nav_msgs'], cpp: ['rclcpp', 'geometry_msgs', 'nav_msgs'] }, L = (l) => l === 'py' ? PY : CPP;
const nodePy = `import math

import rclpy
from geometry_msgs.msg import Twist
from nav_msgs.msg import Odometry
from rclpy.executors import ExternalShutdownException
from rclpy.node import Node


class DriveDistance(Node):

    def __init__(self):
        super().__init__('drive_distance')
        self.goal = self.declare_parameter('distance', 1.0).value
        self.start = None
        self.publisher = self.create_publisher(Twist, 'cmd_vel', 10)
        self.subscription = self.create_subscription(
            Odometry, 'odom', self.on_odom, 10)

    def on_odom(self, msg):
        here = msg.pose.pose.position
        if self.start is None:
            self.start = here
        driven = math.hypot(here.x - self.start.x, here.y - self.start.y)
        command = Twist()
        if driven < self.goal:
            command.linear.x = 0.2
        self.publisher.publish(command)
        self.get_logger().info(
            f'Driven {driven:.2f} m', throttle_duration_sec=1.0)
` + ROS.pyMain('DriveDistance');
const nodeCpp = `#include <cmath>
#include <memory>
#include <optional>

#include "geometry_msgs/msg/twist.hpp"
#include "nav_msgs/msg/odometry.hpp"
#include "rclcpp/rclcpp.hpp"

using geometry_msgs::msg::Twist;
using nav_msgs::msg::Odometry;

class DriveDistance : public rclcpp::Node
{
public:
  DriveDistance()
  : Node("drive_distance")
  {
    goal_ = declare_parameter("distance", 1.0);
    publisher_ = create_publisher<Twist>("cmd_vel", 10);
    subscription_ = create_subscription<Odometry>(
      "odom", 10, [this](const Odometry & msg) {on_odom(msg);});
  }

private:
  void on_odom(const Odometry & msg)
  {
    const auto here = msg.pose.pose.position;
    if (!start_) {
      start_ = here;
    }
    const double driven = std::hypot(here.x - start_->x, here.y - start_->y);
    Twist command;
    if (driven < goal_) {
      command.linear.x = 0.2;
    }
    publisher_->publish(command);
    RCLCPP_INFO_THROTTLE(
      get_logger(), *get_clock(), 1000, "Driven %.2f m", driven);
  }

  double goal_;
  std::optional<geometry_msgs::msg::Point> start_;
  rclcpp::Publisher<Twist>::SharedPtr publisher_;
  rclcpp::Subscription<Odometry>::SharedPtr subscription_;
};
` + ROS.cppMain('DriveDistance');
const same = [
  { path: `~/robot_ws/src/${MODEL}/urdf/gazebo.xacro`, lang: 'xml', role: 'The motor, for Gazebo', code: `<?xml version="1.0"?>
<robot xmlns:xacro="http://www.ros.org/wiki/xacro">
  <gazebo reference="caster">
    <mu1>0.01</mu1>
    <mu2>0.01</mu2>
  </gazebo>

  <gazebo>
    <plugin filename="gz-sim-diff-drive-system" name="gz::sim::systems::DiffDrive">
      <left_joint>left_wheel_joint</left_joint>
      <right_joint>right_wheel_joint</right_joint>
      <wheel_separation>\${body_width + 2*wheel_gap + wheel_width}</wheel_separation>
      <wheel_radius>\${wheel_radius}</wheel_radius>
      <topic>/cmd_vel</topic>
      <odom_topic>/odom</odom_topic>
      <tf_topic>/tf</tf_topic>
      <frame_id>odom</frame_id>
      <child_frame_id>base_link</child_frame_id>
      <odom_publish_frequency>30</odom_publish_frequency>
    </plugin>
    <plugin filename="gz-sim-joint-state-publisher-system" name="gz::sim::systems::JointStatePublisher">
      <topic>/joint_states</topic>
    </plugin>
  </gazebo>
</robot>
`, notes: [
    ['<?xml', 'Says that this is an XML file.', 'Most programs still read the file, but it is not tidy XML.'],
    ['<robot xmlns', 'A Xacro file that is included by another one. It needs no name of its own.', 'The file cannot be read.'], ['</robot>', 'The end of this file.', 'The file cannot be read.'],
    ['<gazebo reference', 'Something that only Gazebo needs to know about the support. RViz ignores it.', 'The support rubs on the floor like a wheel that is blocked.'],
    ['<mu1>', 'Friction, forwards. 0.01 is as slippery as ice, because the support should slide.', 'The support slows the robot down, and it no longer drives as it should.'], ['<mu2>', 'Friction, sideways.', 'The robot has trouble turning.'],
    ['<gazebo>', 'Something that only Gazebo needs to know about the whole robot.', 'The plugins do not belong anywhere.'], ['</gazebo>', 'The end of this block.', 'The file cannot be read.'],
    ['<plugin filename="gz-sim-diff', 'Loads the plugin for robots with two driven wheels. It reads speeds, turns the wheels, and counts how far they have turned.', 'The robot does not react to anything.'],
    ['<left_joint>', 'Which joint is the left wheel?', 'Nothing turns the left wheel.'], ['<right_joint>', 'Which joint is the right wheel?', 'Nothing turns the right wheel.'],
    ['<wheel_separation>', 'The distance between the wheels, calculated from your sizes. The plugin needs it for turning.', 'The plugin assumes 1 metre, and the robot turns four times too fast.'],
    ['<wheel_radius>', 'The radius, also from your sizes. The plugin needs it to turn metres into wheel turns.', 'The plugin assumes 0.2 metres, and the robot drives four times too slowly.'],
    ['<topic>/cmd_vel', 'It listens for speeds here. cmd_vel is the usual name, and means “velocity command”.', 'The plugin chooses a long name of its own, and your commands do not arrive.'],
    ['<odom_topic>', 'It reports here where the robot should be now.', 'The plugin chooses a long name of its own.'], ['<tf_topic>', 'The same as a transform, for TF2.', 'The plugin chooses a long name of its own.'],
    ['<frame_id>', 'The frame where the robot started.', 'The frame gets a longer name, and TF2 does not find odom.'], ['<child_frame_id>', 'The frame that moves.', 'The frame gets a longer name, and does not fit your robot.'],
    ['<odom_publish_frequency>', 'It reports 30 times a second.', 'It reports 50 times a second.'], ['</plugin>', 'The end of this plugin.', 'The file cannot be read.'],
    ['<plugin filename="gz-sim-joint', 'Reports how far each joint has turned. It replaces the window with the sliders from Lesson 24.', 'TF2 does not know where the wheels are.'],
    ['<topic>/joint_states', 'It reports here.', 'The plugin chooses a long name of its own.'],
  ] },
  { path: `~/robot_ws/src/${MODEL}/urdf/robot.urdf.xacro`, lang: 'xml', skip: true, role: 'The robot, with one new line at the end', code: ROS.rover(['gazebo.xacro']) },
  { path: `~/robot_ws/src/${GZ}/config/bridge.yaml`, lang: 'yaml', role: 'The list for the interpreter', code: ROS.bridge('clock', 'cmd_vel', 'odom', 'tf', 'joint_states'), notes: [
    ['- ros_topic_name', 'Each entry begins with a dash. This is the name of the topic in ROS 2.', 'The bridge stops, because the entry is not complete.'], ['gz_topic_name', 'The name in Gazebo. Here, both are the same.', 'The bridge uses the ROS 2 name for both.'],
    ['ros_type_name', 'The message type in ROS 2.', 'The bridge does not know how to translate, and skips the entry.'], ['gz_type_name', 'The type in Gazebo. The documentation of the bridge has a table of the pairs that fit together.', 'The bridge does not know how to translate, and skips the entry.'],
    ['direction: GZ_TO_ROS', 'Only from Gazebo to ROS 2.', 'It translates in both directions. That works, but costs time.'], ['direction: ROS_TO_GZ', 'Only from ROS 2 to Gazebo. Commands go this way.', 'It translates in both directions. That works, but costs time.'],
  ] },
  { path: `~/robot_ws/src/${GZ}/launch/sim.launch.py`, lang: 'py', skip: true, role: 'The launch file, now with the list', code: ROS.sim(1) },
  ...ROS.data(GZ, 'The simulated world of the rover.', 'worlds launch config', ['launch_ros', 'robot_description', 'robot_state_publisher', 'ros_gz_bridge', 'ros_gz_sim', 'xacro']),
];
const tree = (l) => [
  [0, 'robot_ws/src/', '', 'All your packages live here.'], [1, `${MODEL}/`, '', 'Your robot.'],
  [2, 'urdf/gazebo.xacro', 'new', 'What only Gazebo needs to know: the motor.'], [2, 'urdf/robot.urdf.xacro', 'changed', 'One new line includes gazebo.xacro.'],
  [1, `${GZ}/`, '', 'The simulator package.'], [2, 'config/bridge.yaml', 'new', 'The topics to translate.'], [2, 'launch/sim.launch.py', 'changed', 'The bridge now reads the list.'], [2, 'CMakeLists.txt', 'changed', 'Installs the folder config as well.'],
  [1, `${L(l)}/`, 'new', 'Your own node that drives.'], [2, l === 'py' ? `${PY}/drive_distance.py` : 'src/drive_distance.cpp', 'new', 'Drives one metre, and stops.'], [2, l === 'py' ? 'setup.py' : 'CMakeLists.txt', 'changed', 'Names the program.'], [2, 'package.xml', 'changed', 'Lists what it needs.'],
];

LESSONS[27] = {
  goal: 'By the end, you will drive your robot with the keyboard, and then write a program that drives one metre and stops.',
  minutes: 90,
  needs: 'You need Lessons 10, 21 and 26.',
  words: ['differential drive', 'odometry', 'radian', 'plugin', 'bridge', 'frame'],
  scene: 'drive', whenTitle: 'Drive with /cmd_vel when',
  sceneNote: 'The first slider sets how fast the robot drives, and the second one how fast it turns.',
  problem: `<p>Your robot stands in the room, and does nothing. It has two wheels, but no steering wheel and no motor. How do you say “drive forward, and turn a little to the left”?</p>
    <p>And the second question: after ten seconds of driving, <strong>where is it now</strong>? Nobody tells it. There is no GPS in a living room.</p>`,
  analogy: `<p>Think of a rowing boat. If you pull equally hard on both oars, it goes straight on. If you pull harder on the right, it turns left. If you pull one forwards and one backwards, it turns on the spot. A robot with two wheels works in the same way. This is called <strong>differential drive</strong>.</p>
    <p>Now close your eyes, and count your strokes. “Twenty strokes, so about forty metres.” This is <strong>odometry</strong>: you work out where you are from what you have done.</p>`,
  breaks: 'A rower feels when an oar slips. The robot does not. If a wheel spins on a smooth floor, it counts metres that never happened. In a clean simulator, odometry is almost perfect. On a real floor, the error grows with every metre.',
  use: ['The robot has wheels, and you want to say how fast it should move, and not how each wheel should turn.', 'You want to use finished programs, such as the keyboard control or the navigation of ROS 2. They all publish on /cmd_vel.', 'You need the position for a short distance.'],
  avoid: ['You want to drive to a place. That is a long job with a result, so use an action, as in Lesson 13.', 'You need the exact position for a long time. Then the robot has to look at its surroundings as well, for example with a lidar and a map.'],
  mistake: 'The robot <strong>carries on with the last command</strong>. If your program crashes, this plugin keeps on driving. So send commands again and again, send a zero at the end, and for a real robot, choose a motor controller that stops by itself when it hears nothing. The one in Lesson 29 does.',
  tree: { py: tree('py'), cpp: tree('cpp') },
  patternNote: 'Send a speed again and again, and read the position in between.',
  skeleton: {
    py: { lang: 'py', code: `self.publisher = self.create_publisher(Twist, 'cmd_vel', 10)
self.create_subscription(Odometry, 'odom', self.on_odom, 10)

def on_odom(self, msg):
    here = msg.pose.pose.position          # where am I?
    command = Twist()                      # a new command is always zero: stop
    if NOT_THERE_YET:
        command.linear.x = METRES_PER_SECOND
        command.angular.z = RADIANS_PER_SECOND
    self.publisher.publish(command)
` },
    cpp: { lang: 'cpp', code: `publisher_ = create_publisher<Twist>("cmd_vel", 10);
subscription_ = create_subscription<Odometry>("odom", 10, CALLBACK);

void on_odom(const Odometry & msg)
{
  const auto here = msg.pose.pose.position;   // where am I?
  Twist command;                              // a new command is always zero: stop
  if (NOT_THERE_YET) {
    command.linear.x = METRES_PER_SECOND;
    command.angular.z = RADIANS_PER_SECOND;
  }
  publisher_->publish(command);
}
` },
  },
  codeNote: 'The robot itself needs no program in Python or C++ to drive. The plugin does that. Your own node only sends speeds and reads the position. In robot.urdf.xacro, only the last block is new: it includes gazebo.xacro. In the launch file, the bridge now reads bridge.yaml, because five topics on one line would be hard to read.',
  lineNote: 'You know the robot file from Lesson 23, the launch file from Lesson 26, and the package files from Lessons 8 and 17.',
  files: {
    py: [{ path: `~/robot_ws/src/${PY}/${PY}/drive_distance.py`, lang: 'py', role: 'Your node', code: nodePy }, ...same, ...ROS.extras('py', PY, ABOUT, ['drive_distance'], DEPS.py)],
    cpp: [{ path: `~/robot_ws/src/${CPP}/src/drive_distance.cpp`, lang: 'cpp', role: 'Your node', code: nodeCpp }, ...same, ...ROS.extras('cpp', CPP, ABOUT, ['drive_distance'], DEPS.cpp)],
  },
  notes: {
    py: [
      ['import math', 'Loads math, for the distance between two points.', 'NameError: math is not defined.'], ['from geometry_msgs', 'Brings in Twist: one speed for driving, and one for turning.', 'NameError: Twist is not defined.'], ['from nav_msgs', 'Brings in Odometry: where the robot believes it is.', 'NameError: Odometry is not defined.'],
      ['self.goal = ', 'How far should it drive? A parameter, as in Lesson 16.', 'The if line has nothing to compare with.'], ['self.start = None', 'We do not know yet where we start.', 'The first message fails with an AttributeError.'],
      ['self.publisher = ', 'Creates the publisher for speeds.', 'There is nothing to send with.'], ['self.subscription = ', 'Subscribes to the position. The details are on the next line.', 'The node never learns where it is.'], ["Odometry, 'odom'", 'The type, the topic, the callback, and the length of the queue.', 'The subscription cannot be created.'],
      ['def on_odom', 'Runs 30 times a second, for each position.', 'The create_subscription line fails.'], ['here = ', 'The position is hidden two levels deep, because the message also says how certain it is.', 'The next lines have no position.'],
      ['if self.start is None', 'Is this the first message?', 'The start would move along with the robot, and the distance would always be 0.'], ['self.start = here', 'Then remember this place as the start.', 'The next line fails, because there is no start.'],
      ['driven = ', 'The straight distance from the start to here.', 'The robot does not know when to stop.'], ['command = Twist', 'A new command. All values are 0, and that means “stop”.', 'There is nothing to send.'],
      ['if driven', 'Not there yet?', 'The robot never stops.'], ['command.linear.x', 'Then drive forward at 0.2 metres per second.', 'The robot never starts.'], ['self.publisher.publish', 'Sends the command every time, also the zero. That is what stops the robot.', 'The robot does not move.'],
      ['self.get_logger().info', 'Prints how far it is.', 'You do not see how far it is.'], ["f'Driven", 'The text. throttle_duration_sec prints it only once a second.', 'Your terminal fills with 30 lines a second.'], ...ROS.notes.py,
    ],
    cpp: [
      ['#include <cmath>', 'Loads math, for the distance between two points.', 'The compiler may not know std::hypot.'], ['#include <optional>', 'Loads a box that may still be empty.', 'The compiler does not know std::optional.'], ['#include "geometry_msgs', 'Loads Twist: one speed for driving, and one for turning.', 'The compiler does not know Twist.'], ['#include "nav_msgs', 'Loads Odometry: where the robot believes it is.', 'The compiler does not know Odometry.'],
      ['using geometry_msgs', 'Lets you write the short name.', 'You have to write the long name everywhere.'], ['using nav_msgs', 'Lets you write the short name.', 'You have to write the long name everywhere.'],
      ['DriveDistance()', 'The constructor: runs once when the node is created.', 'Nothing gets set up.'], ['goal_ = ', 'How far should it drive? A parameter, as in Lesson 16.', 'The if line compares with a random number.'], ['publisher_ = ', 'Creates the publisher for speeds.', 'The program crashes when it sends.'], ['subscription_ = ', 'Subscribes to the position. The details are on the next line.', 'The node never learns where it is.'], ['"odom", 10', 'The topic, the length of the queue, and the function to run.', 'The subscription cannot be created.'],
      ['void on_odom', 'Runs 30 times a second, for each position.', 'The lambda has nothing to call, so it does not compile.'], ['const auto here', 'The position is hidden two levels deep, because the message also says how certain it is.', 'The next lines have no position.'],
      ['if (!start_)', 'Is the box still empty? Then this is the first message.', 'The start would move along with the robot, and the distance would always be 0.'], ['start_ = here', 'Remember this place as the start.', 'The next line crashes, because there is no start.'],
      ['const double driven', 'The straight distance from the start to here.', 'The robot does not know when to stop.'], ['Twist command', 'A new command. All values are 0, and that means “stop”.', 'There is nothing to send.'], ['if (driven', 'Not there yet?', 'The robot never stops.'], ['command.linear.x', 'Then drive forward at 0.2 metres per second.', 'The robot never starts.'],
      ['publisher_->publish', 'Sends the command every time, also the zero. That is what stops the robot.', 'The robot does not move.'], ['RCLCPP_INFO_THROTTLE', 'Prints a line, but not every time.', 'You do not see how far it is.'], ['get_logger(), *get_clock(), 1000', 'At most once in 1000 milliseconds, and the text.', 'It does not compile.'],
      ['double goal_', 'How far to drive.', 'It does not compile, because goal_ is unknown.'], ['std::optional', 'The start. Empty until the first message.', 'It does not compile, because start_ is unknown.'], ['rclcpp::Publisher', 'Declares the variable that holds the publisher.', 'It does not compile, because publisher_ is unknown.'], ['rclcpp::Subscription', 'Declares the variable that holds the subscription.', 'If nothing holds it, the subscription disappears at once.'], ...ROS.notes.cpp,
    ],
  },
  run: Object.fromEntries(['py', 'cpp'].map((l) => [l, [
    ROS.start,
    { where: 'box', say: 'Create the package for your node, and the folder for the list.', cmd: `cd /robot_ws/src\nros2 pkg create --build-type ament_${l === 'py' ? 'python' : 'cmake'} --license Apache-2.0 ${L(l)} --dependencies ${DEPS[l].join(' ')}\nmkdir -p ${GZ}/config` },
    ROS.paste, ROS.build(MODEL, GZ, L(l)),
    { where: 'box', say: 'Open the desktop from Lesson 3 in your browser. Then start the simulation.', cmd: `ros2 launch ${GZ} sim.launch.py`, out: '…\n[parameter_bridge-5] [INFO] [time] [ros_gz_bridge]: Creating ROS->GZ Bridge: [/cmd_vel (geometry_msgs/msg/Twist) -> /cmd_vel (gz.msgs.Twist)] (Lazy 0)\n…\n[create-4] [INFO] [time] [ros_gz_sim]: Entity creation successful.' },
    ROS.another('second'),
    { where: 'box', say: 'Drive with the keyboard. i is forward, a comma is back, j and l turn, and k stops. Press z a few times first, to make it slower. Your terminal has to be the active window, and not the simulator.', cmd: 'ros2 run teleop_twist_keyboard teleop_twist_keyboard', out: 'Moving around:\n   u    i    o\n   j    k    l\n   m    ,    .\n…\ncurrently:\tspeed 0.5\tturn 1.0' },
    { where: 'box', say: 'Press k, and stop the program with Ctrl+C. Where does the robot believe it is, and where is it really? The first answer comes from counting wheel turns, and the second one from the simulator.', cmd: 'ros2 topic echo /odom --once --field pose.pose.position\ngz model -m rover -p', note: 'Both should be nearly the same. If you have pushed against the wall, they are not: the wheels were turning, but the robot was not moving. ' + ROS.again },
    { where: 'box', say: 'Now your own program. Make sure that there is a metre of space ahead, or restart the simulation.', cmd: `ros2 run ${L(l)} drive_distance`, out: '[INFO] [time] [drive_distance]: Driven 0.00 m\n[INFO] [time] [drive_distance]: Driven 0.12 m\n…\n[INFO] [time] [drive_distance]: Driven 1.01 m\n[INFO] [time] [drive_distance]: Driven 1.01 m', note: 'It is one centimetre too far, because the robot only learns that it has arrived when it is already there. This is quite normal.' },
    { where: 'box', say: 'Stop it with Ctrl+C, and try half a metre.', cmd: `ros2 run ${L(l)} drive_distance --ros-args -p distance:=0.5` },
  ]])),
  errors: [
    { msg: 'You send speeds, and the robot does not move', cause: 'The command gets lost on its way: your node, the bridge, the plugin. Test it from the end.', fix: "gz topic -t /cmd_vel -m gz.msgs.Twist -p 'linear: {x: 0.2}'", then: 'This talks to Gazebo directly, without ROS 2. If the robot drives now, the plugin is fine, and the fault is in the bridge or in the name of a topic. If not, look at gazebo.xacro.' },
    { msg: 'The robot turns the wrong way', cause: 'The left and the right wheel are swapped in the plugin, or the axis of a wheel points to the other side.', fix: '<left_joint>left_wheel_joint</left_joint>\n<right_joint>right_wheel_joint</right_joint>', lang: 'xml', label: 'gazebo.xacro', then: 'Test it with j on the keyboard. The robot should turn left, seen from above, so against the clock.' },
    { msg: 'The robot does not stop after your program has ended', cause: 'That is how this plugin works: the last command stays valid. Perhaps your program ended before it could send a zero.', fix: "ros2 topic pub --once /cmd_vel geometry_msgs/msg/Twist '{}'", then: 'Empty brackets mean: everything is 0. On a real robot, the motor controller should stop by itself.' },
  ],
  exercise: {
    task: 'Your robot can only drive forward. Change the program so that a negative distance drives <strong>backwards</strong>. With <code>distance:=-0.5</code>, it should go back half a metre and stop.',
    check: { py: `ros2 run ${PY} drive_distance --ros-args -p distance:=-0.5`, cpp: `ros2 run ${CPP} drive_distance --ros-args -p distance:=-0.5` }, checkNote: 'Build, source, and check your answer. In the simulator, the robot rolls back:', expect: '[INFO] [time] [drive_distance]: Driven 0.00 m\n…\n[INFO] [time] [drive_distance]: Driven 0.51 m\n[INFO] [time] [drive_distance]: Driven 0.51 m',
    hints: ['hypot always gives a positive number. So compare it with the distance without its sign.', { py: 'abs(x) removes the sign.', cpp: 'std::abs(x) removes the sign.' }, { py: 'math.copysign(0.2, x) gives 0.2 or -0.2, with the sign of x.', cpp: 'std::copysign(0.2, x) gives 0.2 or -0.2, with the sign of x.' }],
    solution: {
      py: [{ path: `~/robot_ws/src/${PY}/${PY}/drive_distance.py`, lang: 'py', code: nodePy.replace('driven < self.goal', 'driven < abs(self.goal)').replace('command.linear.x = 0.2', 'command.linear.x = math.copysign(0.2, self.goal)') }],
      cpp: [{ path: `~/robot_ws/src/${CPP}/src/drive_distance.cpp`, lang: 'cpp', code: nodeCpp.replace('driven < goal_', 'driven < std::abs(goal_)').replace('command.linear.x = 0.2', 'command.linear.x = std::copysign(0.2, goal_)') }],
    },
  },
  quiz: [
    { q: 'The right wheel turns faster than the left one, and both turn forwards. Where does the robot go?', a: [['In a curve to the left.', 'Yes. Think of the boat: if you pull harder on the right, it turns left.', 1], ['In a curve to the right.', 'It is the other way round. The faster side is on the outside of the curve.'], ['Straight on, but faster.', 'For that, both wheels have to turn equally fast.']] },
    { q: 'The robot pushes against a wall, and its wheels keep on slipping. What does /odom say?', a: [['The robot stands still.', 'Odometry does not see the wall. It only counts wheel turns.'], ['The robot drives on.', 'Yes. This is why you cannot trust odometry alone.', 1], ['Nothing, the topic stops.', 'The plugin carries on reporting.']] },
    { q: 'Why does the program publish a command on every message, even when it has arrived?', a: [['Without the zero, the robot would carry on with the last command.', 'Yes. Stopping is a command, too.', 1], ['Otherwise the topic would be deleted.', 'The topic stays as long as somebody uses it.'], ['It makes the position more precise.', 'The commands have nothing to do with measuring.']] },
  ],
  sources: [['Moving a robot (Gazebo Harmonic docs)', 'https://gazebosim.org/docs/harmonic/moving_robot/'], ['The DiffDrive plugin (Gazebo Sim 8 reference)', 'https://gazebosim.org/api/sim/8/classgz_1_1sim_1_1systems_1_1DiffDrive.html'], ['ros_gz_bridge, all message types and the YAML file', 'https://github.com/gazebosim/ros_gz/tree/jazzy/ros_gz_bridge'], ['Names of the usual frames (REP 105)', 'https://www.ros.org/reps/rep-0105.html']],
  cheat: { title: 'Driving', rows: [['ros2 run teleop_twist_keyboard teleop_twist_keyboard', 'Drive with the keyboard'], ["ros2 topic pub --once /cmd_vel geometry_msgs/msg/Twist '{}'", 'Stop the robot'], ['ros2 topic echo /odom --once --field pose.pose.position', 'Where does the robot believe it is?']] },
};

SCENES.drive = Story({
  label: 'A robot seen from above follows a speed command. A dashed outline shows where the robot believes it is.',
  size: { wide: [960, 400], narrow: [360, 580] }, codeLang: 'xml', codeTitle: 'The command, and the plugin in gazebo.xacro',
  params: [{ id: 'v', label: 'Drive', min: 0, max: 0.5, step: 0.1, value: 0.4, format: (v) => `${(+v).toFixed(1)} m/s` }, { id: 'w', label: 'Turn', min: -1, max: 1, step: 0.2, value: 0.4, format: (v) => `${(+v).toFixed(1)} rad/s` }],
  code: (p, broken) => [`linear.x = ${(+p.v).toFixed(1)}   angular.z = ${(+p.w).toFixed(1)}`, '', '<wheel_separation>${body_width + 2*wheel_gap + wheel_width}</wheel_separation>', broken ? '<wheel_radius>0.10</wheel_radius>   <!-- typed by hand -->' : '<wheel_radius>${wheel_radius}</wheel_radius>'],
  build(p, broken, narrow) {
    const box = (r, more) => ({ t: 'box', x: r[0], y: r[1], w: r[2], h: r[3], ...more }), v = +p.v, w = Math.abs(p.w) < 0.01 ? 0 : +p.w, r = broken ? 0.1 : 0.05, share = broken ? 0.5 : 1;
    const left = (v - w * 0.12) / r, right = (v + w * 0.12) / r, k = narrow ? 125 : 165, X = narrow ? 60 : 80, Y = narrow ? 164 : 200, T0 = 9.6, D = 3;
    const pose = (t, s) => { const a = w * s * t, V = v * s; return w ? [V / (w * s) * Math.sin(a), V / (w * s) * (1 - Math.cos(a)), a] : [V * t, 0, 0]; };
    const F = (n) => (Math.abs(n) < 0.05 ? 0 : n).toFixed(1), end = pose(D, share), think = pose(D, 1), G = (n) => (Math.abs(n) < 0.005 ? 0 : n).toFixed(2), still = !v && !w;
    const items = {
      c: box(narrow ? [10, 318, 340, 50] : [590, 20, 354, 64], { title: 'Command on /cmd_vel', sub: `drive ${F(v)} m/s, turn ${F(w)} rad/s`, c: 'tp' }),
      l: box(narrow ? [10, 384, 164, 54] : [590, 112, 168, 72], { title: 'Left wheel', sub: '0.0 rad/s', c: 'dim' }), r: box(narrow ? [186, 384, 164, 54] : [776, 112, 168, 72], { title: 'Right wheel', sub: '0.0 rad/s', c: 'dim' }),
      o: box(narrow ? [10, 454, 164, 72] : [590, 212, 168, 92], { title: 'Believed, /odom', sub: ['x 0.00', 'y 0.00'], c: 'nd' }), g: box(narrow ? [186, 454, 164, 72] : [776, 212, 168, 92], { title: 'In reality', sub: ['x 0.00', 'y 0.00'], c: '' }),
      note: { t: 'txt', big: 1, x: narrow ? 180 : 767, y: narrow ? 560 : 356, text: '' },
      map: { t: 'fn', draw(put, s, id, t, nar) {
        const dt = Math.max(0, Math.min(D, (t - T0) * D / 5)), S = (q) => [X + q[0] * k, Y - q[1] * k], real = pose(dt, share), ghost = pose(dt, 1);
        Rover.axes(put, '<odom', X, Y, 0, 40); const trail = (key, sh, c) => Rover.line(put, key, Array.from({ length: 25 }, (_, i) => S(pose(dt * i / 24, sh))), c, dt > 0 ? 1 : 0);
        trail('<real', share, ''); const g = S(ghost), b = S(real);
        if (broken) { trail('<ghost', 1, 'bad'); Rover.top(put, 'g', g[0], g[1], ghost[2], k, { c: 'bad', o: dt > 0.05 ? 0.75 : 0, laser: 0 }); }
        Rover.top(put, 'b', b[0], b[1], real[2], k, { c: 'on' });
      } } };
    return { items, live: 2, breakAt: 1, steps: [
      { len: 4.5, hot: [0], text: 'You send two numbers: how fast to drive, and how fast to turn. A positive turn goes to the left.', do: [[0.4, 'c', { c: 'on' }], [2.6, 'c', { c: 'tp' }]] },
      { len: 5, hot: [2, 3], text: broken ? 'The plugin works out how fast each wheel has to turn. But it was told that the wheels are 10 cm in radius, and in reality they are 5 cm. So it turns them half as fast as it should.' : `The plugin works out how fast each wheel has to turn. ${w ? `The ${w > 0 ? 'right' : 'left'} wheel is on the outside of the curve, so it has to be faster.` : 'Without a turn, both are equal.'}`, do: [[0.6, 'l', { c: broken ? 'bad' : 'nd', sub: `${F(left)} rad/s` }], [0.6, 'r', { c: broken ? 'bad' : 'nd', sub: `${F(right)} rad/s` }]] },
      { len: 6, hot: [0], text: still ? 'Both numbers are 0. The robot stands still, and that is a command, too.' : broken ? 'After three seconds, the robot has moved only half as far as it believes. The dashed outline is what /odom reports.' : 'The robot drives for three seconds. At the same time, the plugin counts the wheel turns, and works out the position from them.',
        do: [[5.2, 'o', { sub: [`x ${G(think[0])}`, `y ${G(think[1])}`] }], [5.2, 'g', { sub: [`x ${G(end[0])}`, `y ${G(end[1])}`], c: broken && !still ? 'bad' : 'nd' }]] },
      { len: 5.5, hot: [3], text: broken ? 'There is no error message. You only notice it if you compare the belief with reality, for example with a tape measure.' : 'Belief and reality agree, because the wheels do not slip and the sizes are right. On a real floor, a small error grows with every metre.', do: [[0.3, 'note', still ? { text: 'It stands still', c: 'strong' } : broken ? { text: 'It believes something wrong', c: 'bad' } : { text: 'Belief = reality', c: 'strong' }]] }] };
  },
});
}

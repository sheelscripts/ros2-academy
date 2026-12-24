{
const PKG = { py: 'robot_avoider', cpp: 'robot_avoider_cpp' }, ABOUT = 'Drives forward, and turns away from obstacles.', DEPS = { py: ['rclpy', 'geometry_msgs', 'sensor_msgs'], cpp: ['rclcpp', 'geometry_msgs', 'sensor_msgs'] }, UP = 'robot_bringup', GZ = 'robot_gazebo';
const codePy = `import math

from geometry_msgs.msg import TwistStamped
import rclpy
from rclpy.executors import ExternalShutdownException
from rclpy.node import Node
from rclpy.qos import qos_profile_sensor_data
from sensor_msgs.msg import LaserScan


def decide(front, left, right, turning, near=0.6, clear=0.9):
    """Return 0 for forward, 1 for a left turn, and -1 for a right turn."""
    if turning != 0 and front < clear:
        return turning
    if front < near:
        return 1 if left > right else -1
    return 0


class Avoider(Node):

    def __init__(self):
        super().__init__('avoider')
        self.speed = self.declare_parameter('speed', 0.25).value
        self.turn_speed = self.declare_parameter('turn_speed', 0.8).value
        self.turning = 0
        self.publisher = self.create_publisher(
            TwistStamped, 'cmd_vel_wanted', 10)
        self.subscription = self.create_subscription(
            LaserScan, 'scan', self.on_scan, qos_profile_sensor_data)

    def on_scan(self, scan):
        front = self.nearest(scan, -0.5, 0.5)
        left = self.nearest(scan, 0.5, 1.5)
        right = self.nearest(scan, -1.5, -0.5)
        before = self.turning
        self.turning = decide(front, left, right, before)
        if self.turning != before:
            words = {0: 'forward', 1: 'turning left', -1: 'turning right'}
            self.get_logger().info(
                f'{front:.2f} m ahead: {words[self.turning]}')
        command = TwistStamped()
        command.header.stamp = self.get_clock().now().to_msg()
        if self.turning == 0:
            command.twist.linear.x = self.speed
        else:
            command.twist.angular.z = self.turning * self.turn_speed
        self.publisher.publish(command)

    def nearest(self, scan, low, high):
        nearest = math.inf
        for i, distance in enumerate(scan.ranges):
            angle = scan.angle_min + i * scan.angle_increment
            if low <= angle <= high and distance < nearest:
                nearest = distance
        return nearest
` + ROS.pyMain('Avoider'), codeCpp = `#include <limits>
#include <memory>

#include "geometry_msgs/msg/twist_stamped.hpp"
#include "rclcpp/rclcpp.hpp"
#include "sensor_msgs/msg/laser_scan.hpp"

using geometry_msgs::msg::TwistStamped;
using sensor_msgs::msg::LaserScan;

// Returns 0 for forward, 1 for a left turn, and -1 for a right turn.
int decide(
  double front, double left, double right, int turning, double near = 0.6, double clear = 0.9)
{
  if (turning != 0 && front < clear) {
    return turning;
  }
  if (front < near) {
    return left > right ? 1 : -1;
  }
  return 0;
}

class Avoider : public rclcpp::Node
{
public:
  Avoider()
  : Node("avoider")
  {
    speed_ = declare_parameter("speed", 0.25);
    turn_speed_ = declare_parameter("turn_speed", 0.8);
    publisher_ = create_publisher<TwistStamped>("cmd_vel_wanted", 10);
    subscription_ = create_subscription<LaserScan>(
      "scan", rclcpp::SensorDataQoS(), [this](const LaserScan & scan) {on_scan(scan);});
  }

private:
  void on_scan(const LaserScan & scan)
  {
    const double front = nearest(scan, -0.5, 0.5);
    const double left = nearest(scan, 0.5, 1.5);
    const double right = nearest(scan, -1.5, -0.5);
    const int before = turning_;
    turning_ = decide(front, left, right, before);
    if (turning_ != before) {
      const char * word =
        turning_ == 0 ? "forward" : turning_ == 1 ? "turning left" : "turning right";
      RCLCPP_INFO(get_logger(), "%.2f m ahead: %s", front, word);
    }
    TwistStamped command;
    command.header.stamp = now();
    if (turning_ == 0) {
      command.twist.linear.x = speed_;
    } else {
      command.twist.angular.z = turning_ * turn_speed_;
    }
    publisher_->publish(command);
  }

  double nearest(const LaserScan & scan, double low, double high)
  {
    double nearest = std::numeric_limits<double>::infinity();
    for (size_t i = 0; i < scan.ranges.size(); ++i) {
      const double angle = scan.angle_min + i * scan.angle_increment;
      if (angle >= low && angle <= high && scan.ranges[i] < nearest) {
        nearest = scan.ranges[i];
      }
    }
    return nearest;
  }

  double speed_;
  double turn_speed_;
  int turning_ = 0;
  rclcpp::Publisher<TwistStamped>::SharedPtr publisher_;
  rclcpp::Subscription<LaserScan>::SharedPtr subscription_;
};
` + ROS.cppMain('Avoider'), yaml = `avoider:
  ros__parameters:
    speed: 0.25
    turn_speed: 0.8
safety_stop:
  ros__parameters:
    stop_distance: 0.3
`, launch = `from launch import LaunchDescription
from launch.actions import DeclareLaunchArgument, IncludeLaunchDescription
from launch.conditions import IfCondition
from launch.substitutions import LaunchConfiguration, PathJoinSubstitution
from launch_ros.actions import Node, SetParameter, SetRemap
from launch_ros.substitutions import FindPackageShare


def generate_launch_description():
    sim = LaunchConfiguration('sim')
    settings = PathJoinSubstitution(
        [FindPackageShare('robot_bringup'), 'config', 'robot.yaml'])
    simulation = PathJoinSubstitution(
        [FindPackageShare('robot_gazebo'), 'launch', 'sim.launch.py'])
    return LaunchDescription([
        DeclareLaunchArgument('sim', default_value='true'),
        DeclareLaunchArgument('gui', default_value='true'),
        IncludeLaunchDescription(
            simulation, condition=IfCondition(sim),
            launch_arguments={'world': 'arena.sdf',
                              'gui': LaunchConfiguration('gui')}.items()),
        SetParameter('use_sim_time', sim),
        SetRemap('cmd_vel', '/diff_drive/cmd_vel'),
        Node(package='robot_avoider', executable='avoider',
             parameters=[settings]),
        Node(package='robot_safety', executable='safety_stop',
             parameters=[settings]),
        Node(package='robot_monitor', executable='health'),
    ])
`;
const P = { py: `~/robot_ws/src/${PKG.py}/robot_avoider/avoider.py`, cpp: `~/robot_ws/src/${PKG.cpp}/src/avoider.cpp` }, X = (l) => l === 'cpp' ? '_cpp' : '';
const bring = (l) => ROS.data(UP, 'Starts the whole robot.', 'launch config', ['launch_ros', PKG[l], GZ, 'robot_monitor' + X(l), 'robot_safety' + X(l)])[1];
LESSONS[38] = {
  goal: 'By the end, your robot will drive through a room by itself, go around obstacles, watch its own state, and prove with a test drive that it does all that.',
  minutes: 120,
  needs: 'You need Lessons 29, 31 and 37. This is the final project, so take your time.',
  words: ['node', 'topic', 'launch file', 'parameter', 'lidar', 'integration test'],
  scene: 'avoid', whenTitle: 'Build a robot like this when',
  sceneNote: 'The slider sets at which distance the robot begins to turn.',
  problem: `<p>You have everything: a robot model, a world, wheels that listen, a lidar, a safety node, a health node, tests. Each part works on its own table. But <strong>nothing drives by itself yet</strong>. And to see all of it together, you would have to open six terminals.</p>`,
  analogy: `<p>Think of an orchestra again. All the musicians can play their part. Now three things are missing: one more musician who carries the melody, the score for the whole piece, and a dress rehearsal.</p>
    <p>The melody is a new node that decides where to go. The score is one single launch file. And the dress rehearsal is a test that lets the whole robot drive, and checks whether it arrives without a scratch.</p>`,
  breaks: 'An orchestra has a conductor who hears everything and reacts. A launch file only starts everybody. After that, nobody conducts. The nodes find their way together because each one keeps to its topics.',
  use: ['The robot should wander about: to clean, to measure, or to show that everything works.', 'You need a robot that is easy to understand, before you add maps and routes.'],
  avoid: ['It should go to a certain place. Then you need a map, a position and a route. The finished tool for that is called Nav2.', 'There are stairs, glass doors or low tables. A flat lidar sees none of them.', 'People could get hurt. This safety node is a good exercise, but it is not a certified safety system.'],
  mistake: 'It is tempting to put the decision, the brake and the wheels into one large node. Then a mistake in the decision also breaks the brake. <strong>The brake must work without knowing who is driving.</strong> That is why the avoider only wishes, and the safety node has the last word.',
  tree: ROS.both((l) => [
    [0, 'robot_ws/src/', '', 'All your packages live here.'],
    [1, `${PKG[l]}/`, 'new', 'The node that decides where to go.'],
    [1, 'robot_bringup/', 'new', 'Starts the whole robot. “Bringup” is the usual word for this.'],
    [2, 'launch/robot.launch.py', 'new', 'The score: everything with one command.'],
    [2, 'config/robot.yaml', 'new', 'All the numbers that you may want to change.'],
    [2, 'test/test_drive.py', 'new', 'The dress rehearsal.'],
    [1, 'robot_gazebo/', '', 'The simulation from Lesson 29.'],
    [2, 'worlds/arena.sdf', 'new', 'A room with four walls and three boxes.'],
    [2, 'launch/sim.launch.py', 'changed', 'Can now start any world, also without a window.'],
    [1, `robot_safety${X(l)}/`, '', 'The brake from Lesson 31.'],
    [1, `robot_monitor${X(l)}/`, '', 'The lamps from Lesson 37.'],
  ]),
  patternNote: 'Almost every robot program has these three steps, again and again. Here, it happens for every scan.',
  skeleton: { lang: 'text', label: 'Sense, think, act', code: `WHENEVER A SCAN COMES:
  sense:  How far is it ahead, to the left, to the right?
  think:  Forward, or turn? And in which direction?
  act:    Send this wish.
` },
  codeNote: 'The robot begins to turn at 0.6 m, and drives on when there are 0.9 m of space. The two numbers are different on purpose. With only one, it would turn a little, drive a little, and tremble like that in front of each box. In sim.launch.py, only two things are new: the options world and gui. arena.sdf is long, but there is nothing new in it: it is your wall from Lesson 25, seven times.',
  lineNote: 'You know the end of the program from Lesson 9, and the simulation from Lessons 25 to 29.',
  files: ROS.both((l) => [
    { path: P[l], lang: l, role: 'Decides where to go', code: l === 'py' ? codePy : codeCpp },
    { path: `~/robot_ws/src/${UP}/launch/robot.launch.py`, lang: 'py', role: 'Starts the whole robot', code: l === 'py' ? launch : launch.replace(/'(robot_avoider|robot_safety|robot_monitor)'/g, "'$1_cpp'"), notes: [
      ['from ', 'Brings in what the lines below use.', 'NameError in the lines that use it.'], ['def generate_launch_description', 'The function that ros2 launch looks for.', 'ros2 launch stops.'], ['sim = ', 'Is this a simulation?', 'NameError: sim is not defined.'], ['settings = ', 'The file with all the numbers.', 'The nodes do not get their numbers.'], ["[FindPackageShare('robot_bringup')", 'Its path.', 'It does not run, because the path has no parts.'], ['simulation = ', 'The launch file for the simulation.', 'There is nothing to include.'], ["[FindPackageShare('robot_gazebo')", 'Its path.', 'It does not run, because the path has no parts.'], ['return LaunchDescription', 'Hands over the list of things to start.', 'ros2 launch has nothing to start.'],
      ["DeclareLaunchArgument('sim'", 'With sim:=false, you could start the same nodes on a real robot.', 'Asking for sim stops with an error.'], ["DeclareLaunchArgument('gui'", 'With gui:=false, Gazebo works without a window. The test needs that.', 'Asking for gui stops with an error.'], ['IncludeLaunchDescription', 'Starts the simulation.', 'There is no world and no robot.'], ['simulation, condition', 'But only if sim is true.', 'A real robot would start Gazebo.'], ["launch_arguments={'world'", 'In the arena.', 'It takes the room from Lesson 25.'], ["'gui':", 'Passes on whether you want a window.', 'There is always a window.'],
      ['SetParameter(', 'All the nodes below use the clock of the simulator, if there is one.', 'The commands carry the wrong time, and the controller ignores them.'], ['SetRemap(', 'For all the nodes below, cmd_vel means the topic of the controller from Lesson 29.', 'The safe speeds go to a topic that nobody listens to.'], ["Node(package='robot_avoider", 'The one who decides.', 'The robot stands still.'], ["Node(package='robot_safety", 'The one who brakes.', 'The robot stands still, because nobody passes the wishes on.'], ["Node(package='robot_monitor", 'The one who watches.', 'It drives, but does not report.'], ['parameters=', 'Gives this node its numbers.', 'It uses the defaults from the code.'],
    ] },
    { path: `~/robot_ws/src/${UP}/config/robot.yaml`, lang: 'yaml', role: 'The numbers', code: yaml, notes: [
      ['avoider:', 'The settings of this node.', 'It uses the defaults from the code.'], ['safety_stop:', 'The settings of this node.', 'It uses the defaults from the code.'], ['ros__parameters:', 'The fixed word from Lesson 16.', 'The file cannot be read.'], ['speed:', 'How fast it drives, in metres per second.', 'It uses the default from the code.'], ['turn_speed:', 'How fast it turns, in radians per second. 0.8 is about 46 degrees.', 'It uses the default from the code.'], ['stop_distance:', 'Where the brake stops the robot. It must be smaller than 0.6, or the avoider never gets its turn.', 'It uses the default from the code.'],
    ] },
    { path: `~/robot_ws/src/${UP}/test/test_drive.py`, lang: 'py', role: 'The test drive', code: `import math
import subprocess
import time
import unittest

from launch import LaunchDescription
from launch.actions import IncludeLaunchDescription
from launch.substitutions import PathJoinSubstitution
from launch_ros.substitutions import FindPackageShare
import launch_testing.actions
from nav_msgs.msg import Odometry
import rclpy
from rclpy.qos import qos_profile_sensor_data
from sensor_msgs.msg import LaserScan


def generate_test_description():
    robot = PathJoinSubstitution(
        [FindPackageShare('robot_bringup'), 'launch', 'robot.launch.py'])
    return LaunchDescription([
        IncludeLaunchDescription(
            robot, launch_arguments={'gui': 'false'}.items()),
        launch_testing.actions.ReadyToTest()])


class TestDrive(unittest.TestCase):

    def setUp(self):
        rclpy.init()
        self.node = rclpy.create_node('test_drive')
        self.driven = 0.0
        self.last = None
        self.closest = math.inf
        self.node.create_subscription(Odometry, 'odom', self.on_odom, 10)
        self.node.create_subscription(
            LaserScan, 'scan', self.on_scan, qos_profile_sensor_data)

    def tearDown(self):
        # Gazebo does not always stop by itself, and would disturb the next start.
        subprocess.run(['pkill', '-KILL', '-f', 'gz sim.*arena.sdf'], check=False)
        self.node.destroy_node()
        rclpy.shutdown()

    def on_odom(self, msg):
        here = msg.pose.pose.position
        if self.last is not None:
            self.driven += math.hypot(here.x - self.last.x, here.y - self.last.y)
        self.last = here

    def on_scan(self, scan):
        self.closest = min(self.closest, min(scan.ranges))

    def test_drives_without_touching_anything(self):
        end = time.time() + 120
        while self.driven < 5.0 and time.time() < end:
            rclpy.spin_once(self.node, timeout_sec=0.1)
        print(f'Driven {self.driven:.1f} m, closest {self.closest:.2f} m')
        self.assertGreaterEqual(self.driven, 5.0, 'The robot got stuck')
        self.assertGreater(self.closest, 0.2, 'The robot came too close')
`, notes: [
      ['import ', 'Loads a tool that the test uses.', 'NameError in the lines that use it.'], ['from ', 'Brings in what the lines below use.', 'NameError in the lines that use it.'], ['def generate_test_description', 'What has to be started? You know this from Lesson 31.', 'The test does not know what to start.'], ['robot = ', 'The launch file for the whole robot. The test uses the same one as you.', 'There is nothing to test.'], ['[FindPackageShare', 'Its path.', 'It does not run, because the path has no parts.'], ['return LaunchDescription', 'Hands over the list.', 'Nothing is started.'], ['IncludeLaunchDescription', 'Starts the robot.', 'Nothing moves.'], ['robot, launch_arguments', 'Without a window, so that it also runs on a computer without a screen.', 'It needs a screen.'], ['launch_testing.actions', 'Starts the test.', 'The test never begins.'],
      ['class TestDrive', 'A group of tests.', 'The functions do not belong together.'], ['def setUp', 'Runs before the test.', 'There is nothing to listen with.'], ['rclpy.init', 'Connects to ROS 2.', 'Creating the node fails.'], ['self.node = ', 'The test is a node as well.', 'It cannot listen.'], ['self.driven = ', 'How far has it driven?', 'The first message fails.'], ['self.last = None', 'Where was it a moment ago? Nowhere yet.', 'The first message fails.'], ['self.closest = math', 'What was the smallest distance? We begin with infinity.', 'The first scan fails.'], ["self.node.create_subscription(Odometry", 'Listens to the position.', 'The distance stays 0.'], ['self.node.create_subscription(', 'Listens to the lidar.', 'It does not notice how close it was.'], ["LaserScan, 'scan'", 'The type, the topic, the callback, and the rules for sensors.', 'The subscription cannot be created.'],
      ['def tearDown', 'Runs after the test, even if it has failed.', 'Leftovers stay behind.'], ['# ', 'A comment for people.', 'Nothing breaks.'], ['subprocess.run', 'Runs a command, as you would in the terminal. This one ends every Gazebo with this world, by force. In a test, that is all right, because there is nothing to save.', 'Sometimes Gazebo keeps running after the test. When you start the robot again, there are two worlds, and the robot sees walls that are not there.'], ['self.node.destroy', 'Closes the node.', 'Leftovers stay behind.'], ['rclpy.shutdown', 'Disconnects from ROS 2.', 'Usually nothing visible.'], ['def on_odom', 'Runs for each position.', 'The create_subscription line fails.'], ['here = ', 'Where is it now?', 'There is nothing to compare.'], ['if self.last is not', 'Only from the second position on is there a distance.', 'The first message fails.'], ['self.driven += ', 'Adds the small piece since the last position.', 'The distance stays 0.'], ['self.last = here', 'Remembers it for the next time.', 'It measures nothing.'], ['def on_scan', 'Runs for each scan.', 'The create_subscription line fails.'], ['self.closest = min', 'Keeps the smallest distance of the whole drive.', 'It always says that the distance was infinite.'],
      ['def test_drives', 'The test itself.', 'Nothing is tested.'], ['end = ', 'It gives up after two minutes.', 'If the robot gets stuck, the test never ends.'], ['while self.driven', 'Until it has driven 5 metres, or the time is up.', 'It looks once, and is too early.'], ['rclpy.spin_once', 'Lets the callbacks run.', 'It hears nothing.'], ['print(', 'Shows the two numbers, also when all is well.', 'You only see “passed”.'], ['self.assertGreaterEqual', 'Did it get far enough? A robot that stands still would otherwise be perfectly safe.', 'A robot that never moves would pass.'], ['self.assertGreater(', 'Did it keep its distance?', 'A robot that scrapes along the walls would pass.'],
    ] },
    { path: `~/robot_ws/src/${UP}/CMakeLists.txt`, lang: 'cmake', role: 'Installs the folders, and knows the test', code: `cmake_minimum_required(VERSION 3.8)
project(robot_bringup)

find_package(ament_cmake REQUIRED)

install(DIRECTORY launch config
  DESTINATION share/\${PROJECT_NAME})

if(BUILD_TESTING)
  find_package(launch_testing_ament_cmake REQUIRED)
  add_launch_test(test/test_drive.py TIMEOUT 200)
endif()

ament_package()
`, notes: [
      ['cmake_minimum', 'Which version of CMake is needed at least.', 'CMake warns, and may behave differently.'], ['project', 'The name of the package.', 'CMake stops.'], ['find_package(ament', 'Finds the build tools of ROS 2.', 'The last line fails.'], ['install(', 'Copies the two folders to the place where ros2 launch looks.', 'ros2 launch does not find the file.'], ['DESTINATION', 'The place.', 'CMake stops with an error.'], ['if(BUILD_TESTING)', 'Only when tests are wanted. That is the normal case.', 'The test is prepared even where nobody needs it.'], ['find_package(launch', 'Finds the tool for tests that start nodes.', 'add_launch_test is unknown.'], ['add_launch_test', 'Knows the test. It may take 200 seconds, because the normal limit of 60 is too short for a drive.', 'colcon test finds 0 tests.'], ['endif', 'The end of the if.', 'CMake stops with an error.'], ['ament_package', 'Finishes the package. It always comes last.', 'Other packages do not find yours.'],
    ] },
    { ...bring(l), code: bring(l).code.replace('\n  <export>', `\n${['launch_testing_ament_cmake', 'launch_testing_ros', 'nav_msgs', 'rclpy', 'sensor_msgs'].map((d) => `  <test_depend>${d}</test_depend>`).join('\n')}\n\n  <export>`) },
    { path: `~/robot_ws/src/${GZ}/worlds/arena.sdf`, lang: 'xml', skip: true, role: 'Four walls and three boxes', code: `<?xml version="1.0"?>
<sdf version="1.10">
  <world name="arena">
    <plugin filename="gz-sim-physics-system" name="gz::sim::systems::Physics"/>
    <plugin filename="gz-sim-user-commands-system" name="gz::sim::systems::UserCommands"/>
    <plugin filename="gz-sim-scene-broadcaster-system" name="gz::sim::systems::SceneBroadcaster"/>
    <plugin filename="gz-sim-sensors-system" name="gz::sim::systems::Sensors">
      <render_engine>ogre2</render_engine>
    </plugin>

    <light type="directional" name="sun">
      <pose>0 0 10 0 0 0</pose>
      <diffuse>0.8 0.8 0.8 1</diffuse>
      <direction>-0.5 0.1 -0.9</direction>
    </light>

    <model name="floor">
      <static>true</static>
      <link name="link">
        <collision name="collision">
          <geometry>
            <plane><normal>0 0 1</normal></plane>
          </geometry>
        </collision>
        <visual name="visual">
          <geometry>
            <plane><normal>0 0 1</normal><size>6 6</size></plane>
          </geometry>
          <material>
            <ambient>0.7 0.7 0.7 1</ambient>
            <diffuse>0.7 0.7 0.7 1</diffuse>
          </material>
        </visual>
      </link>
    </model>

    <model name="north">
      <static>true</static>
      <pose>2 0 0.25 0 0 0</pose>
      <link name="link">
        <collision name="collision">
          <geometry>
            <box><size>0.1 4.1 0.5</size></box>
          </geometry>
        </collision>
        <visual name="visual">
          <geometry>
            <box><size>0.1 4.1 0.5</size></box>
          </geometry>
          <material>
            <ambient>0.8 0.6 0.4 1</ambient>
            <diffuse>0.8 0.6 0.4 1</diffuse>
          </material>
        </visual>
      </link>
    </model>

    <model name="south">
      <static>true</static>
      <pose>-2 0 0.25 0 0 0</pose>
      <link name="link">
        <collision name="collision">
          <geometry>
            <box><size>0.1 4.1 0.5</size></box>
          </geometry>
        </collision>
        <visual name="visual">
          <geometry>
            <box><size>0.1 4.1 0.5</size></box>
          </geometry>
          <material>
            <ambient>0.8 0.6 0.4 1</ambient>
            <diffuse>0.8 0.6 0.4 1</diffuse>
          </material>
        </visual>
      </link>
    </model>

    <model name="west">
      <static>true</static>
      <pose>0 2 0.25 0 0 0</pose>
      <link name="link">
        <collision name="collision">
          <geometry>
            <box><size>4.1 0.1 0.5</size></box>
          </geometry>
        </collision>
        <visual name="visual">
          <geometry>
            <box><size>4.1 0.1 0.5</size></box>
          </geometry>
          <material>
            <ambient>0.8 0.6 0.4 1</ambient>
            <diffuse>0.8 0.6 0.4 1</diffuse>
          </material>
        </visual>
      </link>
    </model>

    <model name="east">
      <static>true</static>
      <pose>0 -2 0.25 0 0 0</pose>
      <link name="link">
        <collision name="collision">
          <geometry>
            <box><size>4.1 0.1 0.5</size></box>
          </geometry>
        </collision>
        <visual name="visual">
          <geometry>
            <box><size>4.1 0.1 0.5</size></box>
          </geometry>
          <material>
            <ambient>0.8 0.6 0.4 1</ambient>
            <diffuse>0.8 0.6 0.4 1</diffuse>
          </material>
        </visual>
      </link>
    </model>

    <model name="box_1">
      <static>true</static>
      <pose>1 0.9 0.15 0 0 0</pose>
      <link name="link">
        <collision name="collision">
          <geometry>
            <box><size>0.3 0.3 0.3</size></box>
          </geometry>
        </collision>
        <visual name="visual">
          <geometry>
            <box><size>0.3 0.3 0.3</size></box>
          </geometry>
          <material>
            <ambient>0.2 0.6 0.4 1</ambient>
            <diffuse>0.2 0.6 0.4 1</diffuse>
          </material>
        </visual>
      </link>
    </model>

    <model name="box_2">
      <static>true</static>
      <pose>-0.9 0.8 0.15 0 0 0</pose>
      <link name="link">
        <collision name="collision">
          <geometry>
            <box><size>0.3 0.3 0.3</size></box>
          </geometry>
        </collision>
        <visual name="visual">
          <geometry>
            <box><size>0.3 0.3 0.3</size></box>
          </geometry>
          <material>
            <ambient>0.2 0.6 0.4 1</ambient>
            <diffuse>0.2 0.6 0.4 1</diffuse>
          </material>
        </visual>
      </link>
    </model>

    <model name="box_3">
      <static>true</static>
      <pose>0.6 -1 0.15 0 0 0</pose>
      <link name="link">
        <collision name="collision">
          <geometry>
            <box><size>0.3 0.3 0.3</size></box>
          </geometry>
        </collision>
        <visual name="visual">
          <geometry>
            <box><size>0.3 0.3 0.3</size></box>
          </geometry>
          <material>
            <ambient>0.2 0.6 0.4 1</ambient>
            <diffuse>0.2 0.6 0.4 1</diffuse>
          </material>
        </visual>
      </link>
    </model>
  </world>
</sdf>
` },
    { path: `~/robot_ws/src/${GZ}/launch/sim.launch.py`, lang: 'py', skip: true, role: 'The simulation, with two options', code: `from launch import LaunchDescription
from launch.actions import DeclareLaunchArgument, IncludeLaunchDescription
from launch.conditions import IfCondition
from launch.substitutions import (
    Command, LaunchConfiguration, PathJoinSubstitution)
from launch_ros.actions import Node
from launch_ros.parameter_descriptions import ParameterValue
from launch_ros.substitutions import FindPackageShare


def generate_launch_description():
    model = PathJoinSubstitution(
        [FindPackageShare('robot_description'), 'urdf', 'robot.urdf.xacro'])
    world = PathJoinSubstitution(
        [FindPackageShare('robot_gazebo'), 'worlds', LaunchConfiguration('world')])
    bridge = PathJoinSubstitution(
        [FindPackageShare('robot_gazebo'), 'config', 'bridge.yaml'])
    gazebo = PathJoinSubstitution(
        [FindPackageShare('ros_gz_sim'), 'launch', 'gz_sim.launch.py'])
    description = ParameterValue(Command(['xacro ', model]), value_type=str)
    return LaunchDescription([
        DeclareLaunchArgument('world', default_value='room.sdf'),
        DeclareLaunchArgument('gui', default_value='true'),
        IncludeLaunchDescription(
            gazebo, launch_arguments={'gz_args': ['-s -r ', world]}.items()),
        IncludeLaunchDescription(
            gazebo, launch_arguments={'gz_args': '-g'}.items(),
            condition=IfCondition(LaunchConfiguration('gui'))),
        Node(
            package='robot_state_publisher',
            executable='robot_state_publisher',
            parameters=[{'robot_description': description,
                         'use_sim_time': True}]),
        Node(
            package='ros_gz_sim', executable='create',
            arguments=['-topic', 'robot_description',
                       '-name', 'rover', '-z', '0.1']),
        Node(
            package='ros_gz_bridge', executable='parameter_bridge',
            parameters=[{'config_file': bridge, 'use_sim_time': True}]),
        Node(
            package='controller_manager', executable='spawner',
            arguments=['joint_state_broadcaster', 'diff_drive',
                       '--controller-ros-args', '-r diff_drive/odom:=odom']),
    ])
` },
    ...ROS.extras(l, PKG[l], ABOUT, ['avoider'], DEPS[l]),
  ]),
  notes: {
    py: [
      ['import math', 'Loads math, for infinity.', 'NameError: math is not defined.'], ['from geometry_msgs', 'Brings in the speed with a time on it.', 'NameError: TwistStamped is not defined.'], ['from rclpy.qos', 'Brings in the delivery rules for sensors.', 'NameError in the line that uses them.'], ['from sensor_msgs', 'Brings in the message of a lidar.', 'NameError: LaserScan is not defined.'],
      ['def decide', 'The whole intelligence of this robot, without any ROS 2. So you could test it as in Lesson 31.', 'The first scan fails with a NameError.'], ['"""', 'Says what the function does.', 'Nothing breaks, but it is harder to read.'], ['if turning != 0 and', 'Already turning, and still not enough space?', 'It stops turning too early, and trembles in front of the box.'], ['return turning', 'Then carry on in the same direction. If it changed its mind, it could swing to and fro in a corner for ever.', 'It decides anew each time.'], ['if front < near', 'Is something too close?', 'It never turns, and the brake stops it in front of the first wall.'], ['return 1 if', 'Turn to the side with more space.', 'It does not turn.'], ['return 0', 'The way is free: forward.', 'The function returns None, and the robot does not drive.'],
      ['self.speed = ', 'A parameter. The number comes from robot.yaml.', 'The first scan fails with an AttributeError.'], ['self.turn_speed = ', 'A parameter as well.', 'The first turn fails with an AttributeError.'], ['self.turning = 0', 'At first, it drives straight on.', 'The first scan fails with an AttributeError.'], ['self.publisher = ', 'It only sends wishes. The topic is on the next line.', 'The robot stands still.'], ["TwistStamped, 'cmd_vel_wanted'", 'The topic that your safety node listens to.', 'The publisher cannot be created.'], ['self.subscription = ', 'Listens to the lidar.', 'It never decides anything.'], ["LaserScan, 'scan'", 'The type, the topic, the callback, and the rules for sensors.', 'The subscription cannot be created.'],
      ['def on_scan', 'Runs for each scan: sense, think, act.', 'The create_subscription line fails.'], ['front = ', 'Sense: 0.5 radians to each side, about 30 degrees.', 'It does not know what is ahead.'], ['left = ', 'Left counts as positive, as always in ROS.', 'It does not know where there is space.'], ['right = ', 'And right as negative.', 'It does not know where there is space.'], ['before = ', 'What did it do a moment ago?', 'The next line fails.'], ['self.turning = decide', 'Think.', 'It drives straight on for ever.'], ['if self.turning != before', 'Only if something changes.', 'It writes ten lines per second into the log.'], ['words = ', 'Words for the three numbers.', 'The next line fails.'], ['self.get_logger', 'Writes into the log what it has decided. The text is on the next line.', 'You do not see why it turns.'], ["f'{front", 'The distance with two decimals, and the word.', 'There is no text.'],
      ['command = ', 'Act: an empty command.', 'There is nothing to send.'], ['command.header', 'Puts the time on it.', 'Here nothing, because the safety node sends a command of its own.'], ['if self.turning == 0', 'Forward, or turn? Never both. That is easy to understand, and it keeps its distance.', 'It would drive and turn at the same time.'], ['command.twist.linear', 'Forward.', 'It never drives.'], ['command.twist.angular', 'Turn. The sign says in which direction.', 'It never turns.'], ['self.publisher.publish', 'Sends the wish.', 'The robot stands still.'],
      ['def nearest', 'The smallest distance between two angles, as in Lesson 28.', 'The first scan fails with an AttributeError.'], ['nearest = math.inf', 'We begin with infinity.', 'The first comparison fails.'], ['for i, distance', 'Goes through all rays.', 'It looks at nothing.'], ['angle = ', 'The direction of this ray.', 'It does not know which ray is where.'], ['if low <= angle', 'In this direction, and closer than everything before?', 'It mixes up the directions.'], ['nearest = distance', 'Then remember it.', 'It stays at infinity.'], ['return nearest', 'Hands back the answer.', 'The function returns None, and the comparison fails.'], ...ROS.notes.py,
    ],
    cpp: [
      ['#include <limits>', 'Loads the special value infinity.', 'The compiler does not know std::numeric_limits.'], ['#include "geometry_msgs', 'Loads the speed with a time on it.', 'The compiler does not know TwistStamped.'], ['#include "sensor_msgs', 'Loads the message of a lidar.', 'The compiler does not know LaserScan.'], ['using ', 'Lets you write the short name.', 'You have to write the long name everywhere.'], ['// ', 'A comment for people.', 'Nothing breaks.'],
      ['int decide(', 'The whole intelligence of this robot, without any ROS 2. So you could test it as in Lesson 31.', 'It does not compile.'], ['double front, double left', 'The three distances, what it is doing now, and the two limits.', 'It does not compile.'], ['if (turning != 0 &&', 'Already turning, and still not enough space?', 'It stops turning too early, and trembles in front of the box.'], ['return turning', 'Then carry on in the same direction. If it changed its mind, it could swing to and fro in a corner for ever.', 'It decides anew each time.'], ['if (front < near', 'Is something too close?', 'It never turns, and the brake stops it in front of the first wall.'], ['return left', 'Turn to the side with more space.', 'It does not turn.'], ['return 0;', 'The way is free: forward.', 'The function returns a random number.'],
      ['Avoider()', 'The constructor: runs once when the node is created.', 'Nothing gets set up.'], ['speed_ = ', 'A parameter. The number comes from robot.yaml.', 'It drives at a random speed.'], ['turn_speed_ = ', 'A parameter as well.', 'It turns at a random speed.'], ['publisher_ = ', 'It only sends wishes, on the topic that your safety node listens to.', 'The program crashes when it sends.'], ['subscription_ = ', 'Listens to the lidar.', 'It never decides anything.'], ['"scan", rclcpp', 'The topic, the rules for sensors, and the function to run.', 'The subscription cannot be created.'],
      ['void on_scan', 'Runs for each scan: sense, think, act.', 'It does not compile.'], ['const double front', 'Sense: 0.5 radians to each side, about 30 degrees.', 'It does not compile.'], ['const double left', 'Left counts as positive, as always in ROS.', 'It does not compile.'], ['const double right', 'And right as negative.', 'It does not compile.'], ['const int before', 'What did it do a moment ago?', 'It does not compile.'], ['turning_ = decide', 'Think.', 'It drives straight on for ever.'], ['if (turning_ != before', 'Only if something changes.', 'It writes ten lines per second into the log.'], ['const char * word', 'A word for the number. The choice is on the next line.', 'It does not compile.'], ['turning_ == 0 ?', 'If 0, then this, and otherwise ask again.', 'It does not compile.'], ['RCLCPP_INFO', 'Writes into the log what it has decided.', 'You do not see why it turns.'],
      ['TwistStamped command', 'Act: an empty command.', 'There is nothing to send.'], ['command.header', 'Puts the time on it.', 'Here nothing, because the safety node sends a command of its own.'], ['if (turning_ == 0', 'Forward, or turn? Never both. That is easy to understand, and it keeps its distance.', 'It would drive and turn at the same time.'], ['command.twist.linear', 'Forward.', 'It never drives.'], ['command.twist.angular', 'Turn. The sign says in which direction.', 'It never turns.'], ['publisher_->publish', 'Sends the wish.', 'The robot stands still.'],
      ['double nearest(', 'The smallest distance between two angles, as in Lesson 28.', 'It does not compile.'], ['double nearest = ', 'We begin with infinity.', 'It does not compile.'], ['for (size_t', 'Goes through all rays.', 'It looks at nothing.'], ['const double angle', 'The direction of this ray.', 'It does not compile.'], ['if (angle >= low', 'In this direction, and closer than everything before?', 'It mixes up the directions.'], ['nearest = scan', 'Then remember it.', 'It stays at infinity.'], ['return nearest', 'Hands back the answer.', 'The function returns a random number.'], ['double ', 'A number that the node remembers.', 'It does not compile.'], ['int turning_', 'What is it doing now? 0 means forward.', 'It does not compile.'], ['rclcpp::Publisher', 'Holds the publisher.', 'It does not compile.'], ['rclcpp::Subscription', 'Holds the subscription.', 'If nothing holds it, it disappears at once.'], ...ROS.notes.cpp,
    ],
  },
  run: ROS.both((l) => [
    ROS.start, ROS.create(l, PKG[l], DEPS[l]),
    { where: 'box', say: 'Create the package that starts everything, and its folders.', cmd: `cd /robot_ws/src\nros2 pkg create --build-type ament_cmake --license Apache-2.0 ${UP}\nmkdir -p ${UP}/launch ${UP}/config ${UP}/test` },
    ROS.paste, ROS.build(PKG[l], GZ, UP),
    { where: 'box', say: 'Open the desktop from Lesson 3 in your browser. Then start the whole robot, with one command.', cmd: `ros2 launch ${UP} robot.launch.py`, out: '…\n[avoider-7] [INFO] [time] [avoider]: 0.60 m ahead: turning left\n[avoider-7] [INFO] [time] [avoider]: 2.22 m ahead: forward\n…', note: 'It drives! In the first seconds, health reports that nothing arrives, because Gazebo is still starting. That is correct.' },
    ROS.another('second'),
    { where: 'box', say: 'Who belongs to your robot now?', cmd: 'ros2 node list\nros2 param get /avoider speed', out: '/avoider\n/controller_manager\n…\n/health\n…\n/safety_stop\nDouble value is: 0.25' },
    { where: 'box', say: 'Now switch off the brain while it is driving. Does the robot stop?', cmd: `pkill -f lib/${PKG[l]}/avoider\nsleep 2\nros2 topic echo /diff_drive/cmd_vel --once --field twist.linear.x`, out: '0.0\n---', note: 'After half a second without a wish, the safety node stops the robot. In the first terminal, you can see that the avoider has ended.' },
    { where: 'box', say: 'Stop everything with Ctrl+C in the first terminal. Then comes the dress rehearsal. It takes about a minute, and you will not see a window.', cmd: `cd /robot_ws\nbash tools/check.sh ${UP}\ngrep -rhom 1 "Driven.*m$" log/latest_test/${UP}/stdout.log`, out: '…\nSummary: 2 tests, 0 errors, 0 failures, 0 skipped\n== All checks passed\nDriven 5.0 m, closest 0.41 m', note: 'Your second number may be a little different. The simulation is not exactly the same each time.' },
    { where: 'mac', say: 'It drives, and it has proved it. Save it in Git, and give it a number, as in Lesson 35.', cmd: 'cd ~/robot_ws\ngit add src tools\ngit status\ngit commit -m "The robot avoids obstacles"\ngit push\ngit tag -a v1.1.0 -m "The robot avoids obstacles"\ngit push origin v1.1.0', note: 'The image from Lesson 32 still contains only the safety node. To pack the other packages as well, add their COPY lines, and their names after colcon build.' },
  ]),
  errors: [
    { msg: { py: "package 'robot_monitor' not found, searching: […]", cpp: "package 'robot_monitor_cpp' not found, searching: […]" }, cause: 'One of the packages from the earlier lessons has not been built, or this terminal does not know it yet.', fix: ROS.both((l) => `cd /robot_ws\ncolcon build --packages-select robot_safety${X(l)} robot_monitor${X(l)}\nsource install/setup.bash`) },
    { msg: 'Everything is running, but the robot does not move', cause: 'Follow the command, one station after the other. Does a scan come? Does the avoider wish for something? Does the safety node let it through?', fix: 'ros2 topic hz /scan\nros2 topic echo /cmd_vel_wanted --once --field twist\nros2 topic echo /diff_drive/cmd_vel --once --field twist', then: 'The first station that is silent is the one with the mistake. If a wish goes in and 0 comes out, the safety node thinks that something is close, or that the scan is too old.' },
    { msg: 'AssertionError: … The robot got stuck', cause: 'It has not driven 5 metres in two minutes. Either the simulation is very slow, because something else needs the computer, or the robot really is stuck.', fix: `ros2 launch ${UP} robot.launch.py`, then: 'Watch it in the window. At the bottom right, Gazebo shows how fast it runs. 100 % is real time.' },
  ],
  exercise: {
    task: 'Your robot turns rather late. Make the distance at which it begins to turn a <strong>parameter</strong> called <code>turn_distance</code>, and set it to 0.8 in <code>robot.yaml</code>. It should drive on when there are 0.3 m more than that. Then let the test drive decide whether it is still a good robot.',
    check: 'ros2 param get /avoider turn_distance', checkNote: 'Build, source, and start the robot. In a second terminal:', expect: 'Double value is: 0.8',
    hints: ['The function decide already has the two limits: near and clear. You only have to pass them on.', 'Declare the parameter in the same way as speed.', 'near is the parameter, and clear is the parameter plus 0.3.'],
    solution: {
      py: [{ path: P.py, lang: 'py', code: codePy.replace("        self.turning = 0\n", "        self.turn_distance = self.declare_parameter('turn_distance', 0.6).value\n        self.turning = 0\n").replace('decide(front, left, right, before)', 'decide(\n            front, left, right, before,\n            self.turn_distance, self.turn_distance + 0.3)') }],
      cpp: [{ path: P.cpp, lang: 'cpp', code: codeCpp.replace('    publisher_ = ', '    turn_distance_ = declare_parameter("turn_distance", 0.6);\n    publisher_ = ').replace('decide(front, left, right, before)', 'decide(front, left, right, before, turn_distance_, turn_distance_ + 0.3)').replace('  double turn_speed_;\n', '  double turn_speed_;\n  double turn_distance_;\n') }],
    },
  },
  quiz: [
    { q: 'Why are the two limits, 0.6 and 0.9, different?', a: [['So that the robot does not tremble between turning and driving.', 'Yes. Once it has begun to turn, it carries on until there is really enough space.', 1], ['Because the lidar measures inaccurately.', 'The lidar is not perfect, but that is not the main reason. Even with perfect numbers, it would tremble.'], ['0.9 is for the left, and 0.6 for the right.', 'Both are for the space ahead.']] },
    { q: 'You want to use the same software on a real robot. What do you have to replace?', a: [['Everything.', 'Then all the work with topics would have been for nothing.'], ['The simulation: a driver for the real lidar, and the hardware part of ros2_control for the real motors.', 'Yes. The avoider, the brake and the lamps do not notice the difference.', 1], ['Only the launch file.', 'With sim:=false, there is no Gazebo. But then somebody else has to send /scan and turn the wheels.']] },
    { q: 'The test drive passes. Can the robot now drive among people?', a: [['Yes. It keeps its distance.', 'In this room, with these boxes. People move, and a flat lidar does not see everything.'], ['No. It has shown that it works in this one simulated room.', 'Yes. The next steps are more tests, then a real robot with a stop button, slowly, and with somebody next to it.', 1], ['Only if it drives more slowly.', 'That helps, but it does not replace a proper safety system.']] },
  ],
  sources: [['Launch files for large projects (ROS 2 Jazzy docs)', 'https://docs.ros.org/en/jazzy/Tutorials/Intermediate/Launch/Using-ROS2-Launch-For-Large-Projects.html'], ['Tests that start nodes (ROS 2 Jazzy docs)', 'https://docs.ros.org/en/jazzy/Tutorials/Intermediate/Testing/Integration.html'], ['Worlds in Gazebo Harmonic', 'https://gazebosim.org/docs/harmonic/sdf_worlds/'], ['Nav2, for maps and routes', 'https://docs.nav2.org/']],
  cheat: { title: 'The whole robot', rows: [['ros2 launch robot_bringup robot.launch.py', 'Start everything'], ['ros2 launch robot_bringup robot.launch.py gui:=false', 'The same, without a window'], ['bash tools/check.sh robot_bringup', 'The test drive']] },
};

// The same decisions as in the code above, in the same arena, 20 times a second.
const WALLS = [[1.95, -2, 1.95, 2], [-1.95, -2, -1.95, 2], [-2, 1.95, 2, 1.95], [-2, -1.95, 2, -1.95]], BOXES = [[1, 0.9], [-0.9, 0.8], [0.6, -1]], B = 0.15;
const LINES = [...WALLS, ...BOXES.flatMap(([x, y]) => [[x - B, y - B, x + B, y - B], [x + B, y - B, x + B, y + B], [x + B, y + B, x - B, y + B], [x - B, y + B, x - B, y - B]])];
const ray = (x, y, a) => { const c = Math.cos(a), s = Math.sin(a); let best = 10; for (const [x1, y1, x2, y2] of LINES) { const t = x1 === x2 ? (x1 - x) / c : (y1 - y) / s, h = x1 === x2 ? y + t * s : x + t * c, [lo, hi] = x1 === x2 ? [y1, y2] : [x1, x2]; if (t > 0 && t < best && h >= Math.min(lo, hi) && h <= Math.max(lo, hi)) best = t; } return best; };
const drive = (near, broken) => {
  const see = (x, y, a, lo, hi) => { let best = 10; for (let b = lo; b <= hi + 1e-9; b += 0.05) best = Math.min(best, ray(x, y, a + b)); return best; };
  let x = 0, y = 0, a = 0, turn = 0; const path = [];
  for (let i = 0; i <= 800; i++) {
    const f = see(x, y, a, -0.5, 0.5), l = see(x, y, a, 0.5, 1.5), r = see(x, y, a, -1.5, -0.5);
    if (!broken) turn = turn && f < near + 0.3 ? turn : f < near ? (l > r ? 1 : -1) : 0;
    const v = turn ? 0 : 0.25 * Math.max(0, Math.min(1, (f - 0.3) / 0.7));
    path.push({ x, y, a, f, turn, v }); x += v * Math.cos(a) / 20; y += v * Math.sin(a) / 20; a += turn * 0.8 / 20;
  }
  return path;
};
SCENES.avoid = Story({
  label: 'The robot drives through a room from above. It turns away from walls and boxes. If it never turns, the safety node stops it in front of the wall.',
  size: { wide: [960, 420], narrow: [360, 590] },
  params: [{ id: 'd', label: 'Turn when closer than', min: 0.4, max: 0.9, step: 0.1, value: 0.6, format: (v) => `${(+v).toFixed(1)} m` }],
  code: (p, broken, lang) => { const n = (+p.d).toFixed(1), c = (+p.d + 0.3).toFixed(1); return lang === 'py'
    ? [`if turning != 0 and front < ${c}: return turning`, broken ? '# the line with “near” was deleted' : `if front < ${n}: return 1 if left > right else -1`, 'return 0                      # forward', '', '# robot_safety, a node of its own', 'speed = safe_speed(wanted, nearest)']
    : [`if (turning != 0 && front < ${c}) {return turning;}`, broken ? '// the line with “near” was deleted' : `if (front < ${n}) {return left > right ? 1 : -1;}`, 'return 0;                     // forward', '', '// robot_safety, a node of its own', 'speed = safe_speed(wanted, nearest);']; },
  build(p, broken, narrow) {
    const path = drive(+p.d, broken), k = narrow ? 82 : 98, cx = narrow ? 180 : 214, cy = narrow ? 176 : 210, R = 2.02 * k, last = path.length - 1;
    const t1 = broken ? 400 : path.findIndex((s) => s.turn), t2 = broken ? 800 : path.findIndex((s, i) => i > t1 && !s.turn);
    const box = (x, y, w, h, title, sub, c) => ({ t: 'box', x, y, w, h, title, sub, c }), bx = narrow ? 14 : 460, bw = narrow ? 116 : 170, by = (i) => narrow ? 362 + i * 50 : 40 + i * 92, bh = narrow ? 40 : 66, F = (v) => v.toFixed(2);
    const items = {
      room: { t: 'fn', n: 0, draw(put, s, id, t, nar) {
        const i = Math.min(last, Math.max(0, s.n)), j = Math.floor(i), P0 = path[j], P1 = path[Math.min(last, j + 1)], q = i - j, m = (a, b) => a + (b - a) * q, x = m(P0.x, P1.x), y = m(P0.y, P1.y), a = m(P0.a, P1.a);
        put('<w', 'rect', { x: cx - 1.95 * k, y: cy - 1.95 * k, width: 3.9 * k, height: 3.9 * k, class: 'thing dim' });
        BOXES.forEach(([u, v], n) => put('<b' + n, 'rect', { x: cx + (u - B) * k, y: cy - (v + B) * k, width: 2 * B * k, height: 2 * B * k, class: 'thing ac' }));
        const pts = []; for (let n = 0; n <= j; n += 5) pts.push([cx + path[n].x * k, cy - path[n].y * k]); if (pts.length > 1) Rover.line(put, '<path', pts, 't', 0.8);
        const X = cx + x * k, Y = cy - y * k; for (const b of [-0.5, -0.25, 0, 0.25, 0.5]) { const d = ray(x, y, a + b); Rover.line(put, '<ray' + b, [[X, Y], [X + d * Math.cos(a + b) * k, Y - d * Math.sin(a + b) * k]], P0.f < +p.d ? 'bad' : 'sv', 0.45); }
        Rover.top(put, 'r', X, Y, a, k, { c: 'on' });
        const say = (n, str, c) => Rover.text(put, 'v' + n, bx + bw + (nar ? 14 : 22), by(n) + bh / 2 + 5, str, nar, c || '', 1, 'start');
        say(0, `${F(P0.f)} m ahead`); say(1, P0.turn ? `turn ${P0.turn > 0 ? 'left' : 'right'}` : 'forward, 0.25 m/s'); say(2, P0.turn ? 'may turn' : `${F(P0.v)} m/s are safe`, !P0.turn && P0.v < 0.005 ? 'bad' : ''); say(3, `${(i / 20).toFixed(0)} s`);
      } },
      s0: box(bx, by(0), bw, bh, 'lidar', '', 'nd'), s1: box(bx, by(1), bw, bh, 'avoider', '', 'nd'), s2: box(bx, by(2), bw, bh, 'safety_stop', '', 'nd'), s3: box(bx, by(3), bw, bh, 'Time', '', ''),
      note: { t: 'txt', big: 1, x: narrow ? 180 : 680, y: narrow ? 580 : 408, text: '' } };
    const end = path[last], metres = path.reduce((s, q) => s + q.v / 20, 0), least = Math.min(...path.map((q) => q.f));
    const steps = [{ len: 6, hot: broken ? [0, 2] : [0, 2], text: 'The robot drives forward at 0.25 m/s. With every scan, it asks again: how far is it ahead?', do: [[0.3, 'room', { n: Math.round(t1 * (broken ? 0.4 : 0.8)) }, 4.8]] }];
    if (broken) steps.push({ len: 6, hot: [1], text: 'The wall comes closer. But the avoider never turns, because this line is missing. It keeps wishing for 0.25 m/s.', do: [[0.3, 'room', { n: t1 }, 5], [2, 's1', { c: 'bad' }]] },
      { len: 6, hot: [5], text: `The safety node does not know who is driving, and it does not have to. It lets less and less through, and the robot stands still, ${F(end.f)} m in front of the wall.`, do: [[0.3, 'room', { n: last }, 4.6], [1, 's2', { c: 'on' }], [4.8, 'note', { text: 'Stuck, but nothing is broken', c: 'bad' }]] });
    else steps.push({ len: 5.5, hot: [1], text: `At ${F(path[t1].f)} m, it is too close. There is more space on the ${path[t1].turn > 0 ? 'left' : 'right'}, so it stops, and turns there.`, do: [[0.2, 'room', { n: t1 }, 1.4], [1.6, 's1', { c: 'on' }], [1.8, 'room', { n: t2 }, 3.2]] },
      { len: 11, hot: [0, 1, 2], text: 'With enough space ahead, it drives on. And so on: sense, think, act. Nobody has told it the way.', do: [[0.2, 's1', { c: 'nd' }], [0.3, 'room', { n: last }, 10]] },
      { len: 5, hot: [], text: `In ${last / 20} s, it has driven ${metres.toFixed(1)} m, and never came closer than ${F(least)} m to anything ahead. Move the slider, and it takes another way.`, do: [[0.4, 'note', { text: 'It drives by itself', c: 'strong' }]] });
    return { items, live: 1, breakAt: 1, steps };
  },
});
}

{
const DEPS = { py: ['rclpy', 'geometry_msgs', 'sensor_msgs'], cpp: ['rclcpp', 'geometry_msgs', 'sensor_msgs'] }, ABOUT = 'Slows the robot down in front of a wall, and stops it.';
const PKG = { py: 'robot_safety', cpp: 'robot_safety_cpp' }, D = (l) => `~/robot_ws/src/${PKG[l]}`;
const rulesPy = `import math


def nearest_ahead(ranges, angle_min, angle_increment, half_width=0.5):
    """Return the smallest distance in front of the robot, in metres."""
    nearest = math.inf
    for i, distance in enumerate(ranges):
        angle = angle_min + i * angle_increment
        if abs(angle) <= half_width and distance < nearest:
            nearest = distance
    return nearest


def safe_speed(wanted, nearest, stop=0.3, slow=1.0):
    """Return the speed that is safe at this distance, in metres per second."""
    if wanted <= 0.0:
        return wanted
    if not nearest > stop:
        return 0.0
    if nearest >= slow:
        return wanted
    return wanted * (nearest - stop) / (slow - stop)
`, rulesCpp = `#pragma once

#include <cmath>
#include <limits>
#include <vector>

// Returns the smallest distance in front of the robot, in metres.
inline double nearest_ahead(
  const std::vector<float> & ranges, double angle_min, double angle_increment,
  double half_width = 0.5)
{
  double nearest = std::numeric_limits<double>::infinity();
  for (size_t i = 0; i < ranges.size(); ++i) {
    const double angle = angle_min + i * angle_increment;
    if (std::abs(angle) <= half_width && ranges[i] < nearest) {
      nearest = ranges[i];
    }
  }
  return nearest;
}

// Returns the speed that is safe at this distance, in metres per second.
inline double safe_speed(double wanted, double nearest, double stop = 0.3, double slow = 1.0)
{
  if (wanted <= 0.0) {
    return wanted;
  }
  if (!(nearest > stop)) {
    return 0.0;
  }
  if (nearest >= slow) {
    return wanted;
  }
  return wanted * (nearest - stop) / (slow - stop);
}
`, testPy = `import math

from robot_safety.rules import nearest_ahead, safe_speed


def test_free_way_keeps_the_speed():
    assert safe_speed(0.4, 5.0) == 0.4


def test_close_wall_stops_the_robot():
    assert safe_speed(0.4, 0.2) == 0.0


def test_halfway_means_half_speed():
    assert math.isclose(safe_speed(0.4, 0.65), 0.2)


def test_backwards_is_always_allowed():
    assert safe_speed(-0.2, 0.1) == -0.2


def test_broken_measurement_stops_the_robot():
    assert safe_speed(0.4, math.nan) == 0.0


def test_only_looks_ahead():
    behind, right, ahead, left = 0.1, 0.2, 3.0, 0.2
    ranges = [behind, right, ahead, left]
    assert nearest_ahead(ranges, -math.pi, math.pi / 2) == ahead
`, testCpp = `#include <gtest/gtest.h>

#include <cmath>
#include <vector>

#include "robot_safety_cpp/rules.hpp"

TEST(SafeSpeed, FreeWayKeepsTheSpeed)
{
  EXPECT_DOUBLE_EQ(safe_speed(0.4, 5.0), 0.4);
}

TEST(SafeSpeed, CloseWallStopsTheRobot)
{
  EXPECT_DOUBLE_EQ(safe_speed(0.4, 0.2), 0.0);
}

TEST(SafeSpeed, HalfwayMeansHalfSpeed)
{
  EXPECT_NEAR(safe_speed(0.4, 0.65), 0.2, 1e-9);
}

TEST(SafeSpeed, BackwardsIsAlwaysAllowed)
{
  EXPECT_DOUBLE_EQ(safe_speed(-0.2, 0.1), -0.2);
}

TEST(SafeSpeed, BrokenMeasurementStopsTheRobot)
{
  EXPECT_DOUBLE_EQ(safe_speed(0.4, std::nan("")), 0.0);
}

TEST(NearestAhead, OnlyLooksAhead)
{
  const std::vector<float> ranges = {0.1, 0.2, 3.0, 0.2};
  EXPECT_NEAR(nearest_ahead(ranges, -M_PI, M_PI / 2), 3.0, 1e-6);
}
`, nodeTest = `import time
import unittest

from geometry_msgs.msg import TwistStamped
import launch
import launch_ros.actions
import launch_testing.actions
import pytest
import rclpy
from sensor_msgs.msg import LaserScan


@pytest.mark.launch_test
def generate_test_description():
    return launch.LaunchDescription([
        launch_ros.actions.Node(
            package='robot_safety', executable='safety_stop'),
        launch_testing.actions.ReadyToTest()])


class TestSafetyStop(unittest.TestCase):

    def setUp(self):
        rclpy.init()
        self.node = rclpy.create_node('test_safety_stop')
        self.speeds = []
        self.wanted = self.node.create_publisher(TwistStamped, 'cmd_vel_wanted', 10)
        self.scan = self.node.create_publisher(LaserScan, 'scan', 10)
        self.node.create_subscription(
            TwistStamped, 'cmd_vel',
            lambda msg: self.speeds.append(msg.twist.linear.x), 10)

    def tearDown(self):
        self.node.destroy_node()
        rclpy.shutdown()

    def wait_for(self, speed, distance=None):
        """Pretend to see something, and wait until the node sends this speed."""
        end = time.time() + 10
        while time.time() < end:
            if distance is not None:
                command = TwistStamped()
                command.twist.linear.x = 0.4
                self.wanted.publish(command)
                self.scan.publish(LaserScan(ranges=[distance]))
            rclpy.spin_once(self.node, timeout_sec=0.1)
            if self.speeds and abs(self.speeds[-1] - speed) < 0.001:
                return
        self.fail(f'Never saw {speed} m/s, only {self.speeds[-5:]}')

    def test_drives_stops_and_survives_silence(self):
        self.wait_for(0.4, distance=5.0)
        self.wait_for(0.0, distance=0.2)
        self.wait_for(0.4, distance=5.0)
        self.wait_for(0.0)
`;
const needs = (l, list) => ROS.xml(PKG[l], ABOUT, l, DEPS[l]).replace('\n\n  <export>', `\n\n${list.map((d) => `  <test_depend>${d}</test_depend>`).join('\n')}\n\n  <export>`);
const nodeNotes = [
  ['import time', 'Loads time, for the time limit.', 'NameError: time is not defined.'], ['import unittest', 'Loads the test tool that comes with Python.', 'NameError: unittest is not defined.'], ['import launch_ros', 'Lets the test start a node.', 'NameError: launch_ros is not defined.'], ['import launch_testing', 'Lets the launch file say “now the tests may begin”.', 'NameError: launch_testing is not defined.'], ['import launch', 'Loads the launch system from Lesson 17.', 'NameError: launch is not defined.'], ['import pytest', 'Loads pytest, which looks for tests and runs them.', 'NameError: pytest is not defined.'], ['import rclpy', 'Loads ROS 2.', 'NameError: rclpy is not defined.'],
  ['from geometry_msgs', 'Brings in the message for speeds.', 'NameError: TwistStamped is not defined.'], ['from sensor_msgs', 'Brings in the message of a lidar.', 'NameError: LaserScan is not defined.'], ['@pytest.mark', 'Tells pytest that this file starts nodes of its own.', 'pytest finds no launch test, and skips this part without a word.'],
  ['def generate_test_description', 'Like generate_launch_description in Lesson 17: what has to be started?', 'The test does not know what to start.'], ['return launch', 'Hands over the list.', 'Nothing is started.'], ['launch_ros.actions.Node', 'Your real node, not a copy.', 'There is nothing to test.'], ['package=', 'Its package and its name.', 'It does not know what to start.'], ['launch_testing.actions', 'Starts the tests.', 'The tests never begin.'],
  ['class TestSafetyStop', 'A group of tests.', 'The functions do not belong together, and self does not exist.'], ['def setUp', 'Runs before each test.', 'There is no node to talk with.'], ['rclpy.init', 'Connects the test to ROS 2.', 'Creating the node fails.'], ['self.node = ', 'The test is a node as well, so that it can send and listen.', 'It cannot send or listen.'], ['self.speeds = ', 'A list for all the speeds that come out.', 'The test has nothing to look at.'], ['self.wanted = ', 'Pretends to be the driver.', 'Nobody asks for a speed.'], ['self.scan = ', 'Pretends to be the lidar.', 'The node sees nothing.'],
  ['self.node.create_subscription', 'Listens to what your node sends.', 'The test hears nothing.'], ["TwistStamped, 'cmd_vel'", 'The type and the topic.', 'The subscription cannot be created.'], ['lambda msg', 'Writes each speed into the list.', 'The list stays empty.'],
  ['def tearDown', 'Runs after each test, even if it has failed.', 'The next test finds leftovers of this one.'], ['self.node.destroy', 'Closes the node.', 'Leftovers stay behind.'], ['rclpy.shutdown', 'Disconnects from ROS 2.', 'A second test could not call init again.'],
  ['def wait_for', 'A helper: wait until a certain speed comes. It gives up after 10 seconds.', 'You would have to write these lines four times.'], ['"""', 'Says what the function does.', 'Nothing breaks, but the style check complains.'], ['end = ', 'When does it give up?', 'The loop does not know when to stop.'], ['while time', 'Tries until the time is up.', 'It looks once, and is too early.'], ['if distance', 'Should it pretend to see something? In the last step, it stays silent.', 'It cannot test silence.'],
  ['command = ', 'An empty command.', 'There is nothing to send.'], ['command.twist', 'Always asks for 0.4 m/s.', 'It asks for 0, and the test means nothing.'], ['self.wanted.publish', 'Sends the wish.', 'Nobody asks for a speed.'], ['self.scan.publish', 'Sends a scan with one single ray, straight ahead.', 'The node sees nothing.'], ['rclpy.spin_once', 'Lets the callbacks run, for a tenth of a second.', 'The list stays empty.'], ['if self.speeds', 'Is the newest speed the right one? Decimal numbers are never compared with ==.', 'It never notices that the speed is right.'], ['return', 'Then this step has passed.', 'It waits for 10 seconds, and then fails.'], ['self.fail', 'The time is up. The text shows the last speeds, so that you can see what happened instead.', 'A mistake goes unnoticed.'],
  ['def test_drives', 'The test itself. Its name begins with test_, and that is how it is found.', 'Nothing gets tested.'], ['self.wait_for(0.4', 'The way is free, so the full speed must come out.', 'Nobody checks that the robot can drive at all. A robot that always stops would pass.'], ['self.wait_for(0.0, distance', 'A wall is close, so 0 must come out.', 'The most important case is not tested.'], ['self.wait_for(0.0)', 'Nobody sends anything any more. The robot has to stop, because it is blind.', 'A broken cable to the lidar would go unnoticed.'],
];
const files = {
  py: [
    { path: `${D('py')}/robot_safety/rules.py`, lang: 'py', role: 'The rules, without any ROS 2', code: rulesPy },
    { path: `${D('py')}/robot_safety/safety_stop.py`, lang: 'py', role: 'The node that uses the rules', code: `from geometry_msgs.msg import TwistStamped
import rclpy
from rclpy.duration import Duration
from rclpy.executors import ExternalShutdownException
from rclpy.node import Node
from rclpy.qos import qos_profile_sensor_data
from robot_safety.rules import nearest_ahead, safe_speed
from sensor_msgs.msg import LaserScan


class SafetyStop(Node):

    def __init__(self):
        super().__init__('safety_stop')
        self.stop = self.declare_parameter('stop_distance', 0.3).value
        self.wanted = TwistStamped()
        self.nearest = 0.0
        self.wanted_time = None
        self.scan_time = None
        self.publisher = self.create_publisher(TwistStamped, 'cmd_vel', 10)
        self.wanted_sub = self.create_subscription(
            TwistStamped, 'cmd_vel_wanted', self.on_wanted, 10)
        self.scan_sub = self.create_subscription(
            LaserScan, 'scan', self.on_scan, qos_profile_sensor_data)
        self.timer = self.create_timer(0.1, self.on_timer)

    def on_wanted(self, msg):
        self.wanted = msg
        self.wanted_time = self.get_clock().now()

    def on_scan(self, scan):
        self.nearest = nearest_ahead(
            scan.ranges, scan.angle_min, scan.angle_increment)
        self.scan_time = self.get_clock().now()

    def is_fresh(self, time):
        if time is None:
            return False
        return self.get_clock().now() - time < Duration(seconds=0.5)

    def on_timer(self):
        command = TwistStamped()
        command.header.stamp = self.get_clock().now().to_msg()
        if self.is_fresh(self.wanted_time) and self.is_fresh(self.scan_time):
            command.twist.linear.x = safe_speed(
                self.wanted.twist.linear.x, self.nearest, self.stop)
            command.twist.angular.z = self.wanted.twist.angular.z
        self.publisher.publish(command)
` + ROS.pyMain('SafetyStop') },
    { path: `${D('py')}/test/test_rules.py`, lang: 'py', role: 'Tests for the rules', code: testPy },
    { path: `${D('py')}/test/test_node.py`, lang: 'py', role: 'A test for the running node', code: nodeTest, notes: nodeNotes },
    { path: `${D('py')}/setup.py`, lang: 'py', skip: true, role: 'Names the program, and the test tool', code: ROS.setupPy('robot_safety', ABOUT, ['safety_stop']).replace('    entry_points', "    extras_require={'test': ['pytest']},\n    entry_points") },
    { path: `${D('py')}/package.xml`, lang: 'xml', skip: true, role: 'Also lists what the tests need', code: needs('py', ['ament_copyright', 'ament_flake8', 'ament_pep257', 'launch_testing', 'python3-pytest']) },
  ],
  cpp: [
    { path: `${D('cpp')}/include/robot_safety_cpp/rules.hpp`, lang: 'cpp', role: 'The rules, without any ROS 2', code: rulesCpp },
    { path: `${D('cpp')}/src/safety_stop.cpp`, lang: 'cpp', role: 'The node that uses the rules', code: `#include <chrono>
#include <memory>
#include <optional>

#include "geometry_msgs/msg/twist_stamped.hpp"
#include "rclcpp/rclcpp.hpp"
#include "robot_safety_cpp/rules.hpp"
#include "sensor_msgs/msg/laser_scan.hpp"

using namespace std::chrono_literals;
using geometry_msgs::msg::TwistStamped;
using sensor_msgs::msg::LaserScan;

class SafetyStop : public rclcpp::Node
{
public:
  SafetyStop()
  : Node("safety_stop")
  {
    stop_ = declare_parameter("stop_distance", 0.3);
    publisher_ = create_publisher<TwistStamped>("cmd_vel", 10);
    wanted_sub_ = create_subscription<TwistStamped>(
      "cmd_vel_wanted", 10, [this](const TwistStamped & msg) {on_wanted(msg);});
    scan_sub_ = create_subscription<LaserScan>(
      "scan", rclcpp::SensorDataQoS(), [this](const LaserScan & scan) {on_scan(scan);});
    timer_ = rclcpp::create_timer(this, get_clock(), 100ms, [this]() {on_timer();});
  }

private:
  void on_wanted(const TwistStamped & msg)
  {
    wanted_ = msg;
    wanted_time_ = now();
  }

  void on_scan(const LaserScan & scan)
  {
    nearest_ = nearest_ahead(scan.ranges, scan.angle_min, scan.angle_increment);
    scan_time_ = now();
  }

  bool is_fresh(const std::optional<rclcpp::Time> & time)
  {
    return time && now() - *time < rclcpp::Duration(500ms);
  }

  void on_timer()
  {
    TwistStamped command;
    command.header.stamp = now();
    if (is_fresh(wanted_time_) && is_fresh(scan_time_)) {
      command.twist.linear.x = safe_speed(wanted_.twist.linear.x, nearest_, stop_);
      command.twist.angular.z = wanted_.twist.angular.z;
    }
    publisher_->publish(command);
  }

  double stop_;
  double nearest_ = 0.0;
  TwistStamped wanted_;
  std::optional<rclcpp::Time> wanted_time_;
  std::optional<rclcpp::Time> scan_time_;
  rclcpp::Publisher<TwistStamped>::SharedPtr publisher_;
  rclcpp::Subscription<TwistStamped>::SharedPtr wanted_sub_;
  rclcpp::Subscription<LaserScan>::SharedPtr scan_sub_;
  rclcpp::TimerBase::SharedPtr timer_;
};
` + ROS.cppMain('SafetyStop') },
    { path: `${D('cpp')}/test/test_rules.cpp`, lang: 'cpp', role: 'Tests for the rules', code: testCpp },
    { path: `${D('cpp')}/test/test_node.py`, lang: 'py', role: 'A test for the running node (always Python)', code: nodeTest.replace('import pytest\n', '').replace('@pytest.mark.launch_test\n', '').replace("'robot_safety'", "'robot_safety_cpp'"), notes: nodeNotes },
    { path: `${D('cpp')}/CMakeLists.txt`, lang: 'cmake', role: 'Builds the program and the tests', code: `cmake_minimum_required(VERSION 3.8)
project(robot_safety_cpp)

find_package(ament_cmake REQUIRED)
find_package(rclcpp REQUIRED)
find_package(geometry_msgs REQUIRED)
find_package(sensor_msgs REQUIRED)

add_executable(safety_stop src/safety_stop.cpp)
target_include_directories(safety_stop PRIVATE include)
ament_target_dependencies(safety_stop rclcpp geometry_msgs sensor_msgs)

install(TARGETS
  safety_stop
  DESTINATION lib/robot_safety_cpp)

if(BUILD_TESTING)
  find_package(ament_cmake_gtest REQUIRED)
  find_package(launch_testing_ament_cmake REQUIRED)
  ament_add_gtest(test_rules test/test_rules.cpp)
  target_include_directories(test_rules PRIVATE include)
  add_launch_test(test/test_node.py)
endif()

ament_package()
`, notes: [
      ['cmake_minimum', 'Which version of CMake is needed at least.', 'CMake warns, and may behave differently.'], ['project', 'The name of the package.', 'CMake stops.'], ['find_package(ament_cmake REQUIRED', 'Finds the build tools of ROS 2.', 'The lines with ament fail.'], ['find_package(ament_cmake_gtest', 'Finds the test tool for C++.', 'ament_add_gtest is unknown.'], ['find_package(launch_testing', 'Finds the tool for tests that start nodes.', 'add_launch_test is unknown.'], ['find_package', 'Finds a library that you use.', 'The compiler does not find its header.'],
      ['add_executable', 'Builds the program.', 'There is no program.'], ['target_include_directories(safety', 'Where is rules.hpp?', 'The compiler does not find rules.hpp.'], ['ament_target_dependencies', 'Connects the program with the libraries.', 'The compiler does not find the headers.'], ['install(TARGETS', 'Copies the program to the place where ros2 run looks.', 'ros2 run does not find it.'], ['safety_stop', 'The program to install.', 'Nothing is installed.'], ['DESTINATION', 'The folder for it.', 'CMake stops with an error.'],
      ['if(BUILD_TESTING)', 'Only when tests are wanted. That is the normal case.', 'The tests are built even where nobody needs them.'], ['ament_add_gtest', 'Builds the test program, and tells colcon test about it.', 'The test is never built, and nobody notices.'], ['target_include_directories(test', 'Where is rules.hpp?', 'The test cannot be compiled.'], ['add_launch_test', 'Tells colcon test about the test for the node.', 'The test never runs, and nobody notices.'], ['endif', 'The end of the if.', 'CMake stops with an error.'], ['ament_package', 'Finishes the package. It always comes last.', 'Other packages do not find yours.'],
    ] },
    { path: `${D('cpp')}/package.xml`, lang: 'xml', skip: true, role: 'Also lists what the tests need', code: needs('cpp', ['ament_cmake_gtest', 'launch_testing_ament_cmake']) },
  ],
};
const tree = {
  py: [[0, 'robot_ws/src/', '', 'All your packages live here.'], [1, 'robot_safety/', 'new', 'The package that this whole part of the course is about.'], [2, 'robot_safety/rules.py', 'new', 'Two small functions that decide. They know nothing about ROS 2.'], [2, 'robot_safety/safety_stop.py', 'new', 'The node. It passes messages to the rules, and the answer to the wheels.'], [2, 'test/test_rules.py', 'new', 'Six tests for the rules. They take a fraction of a second.'], [2, 'test/test_node.py', 'new', 'One test that starts the real node.'], [2, 'test/test_flake8.py', 'made', 'Checks the style. ros2 pkg create makes it, together with test_pep257.py and test_copyright.py.'], [2, 'setup.py', 'changed', 'Names the program and the test tool.'], [2, 'package.xml', 'changed', 'Also lists what the tests need.']],
  cpp: [[0, 'robot_ws/src/', '', 'All your packages live here.'], [1, 'robot_safety_cpp/', 'new', 'The package that this whole part of the course is about.'], [2, 'include/robot_safety_cpp/rules.hpp', 'new', 'Two small functions that decide. They know nothing about ROS 2.'], [2, 'src/safety_stop.cpp', 'new', 'The node. It passes messages to the rules, and the answer to the wheels.'], [2, 'test/test_rules.cpp', 'new', 'Six tests for the rules. They take a fraction of a second.'], [2, 'test/test_node.py', 'new', 'One test that starts the real node.'], [2, 'CMakeLists.txt', 'changed', 'Builds the program and the tests.'], [2, 'package.xml', 'changed', 'Also lists what the tests need.']],
};

LESSONS[31] = {
  goal: 'By the end, you will have a node that stops the robot in front of walls, and seven tests that prove it, without a robot and without a simulator.',
  minutes: 90,
  needs: 'You need Lessons 28 and 30.',
  words: ['unit test', 'integration test', 'node', 'lidar', 'parameter', 'timer'],
  scene: 'testing', whenTitle: 'Write a test when',
  sceneNote: 'The slider sets the distance to the wall.',
  problem: `<p>You write a node that stops the robot in front of a wall. You try it out in Gazebo, and it works. A month later, you change one line, to make it “a bit smoother”. You try it at one distance, and it looks good. At another distance, <strong>the robot no longer stops</strong>.</p>
    <p>To try out everything by hand after every change would take an hour. So nobody does it.</p>`,
  analogy: `<p>Before a plane takes off, the pilots go through a list. Not because they are bad pilots, but because people forget. Each line of the list is short and has a clear answer: yes or no.</p>
    <p>A <strong>unit test</strong> checks one single part on the workbench: does this switch work? An <strong>integration test</strong> starts the real engine, and looks whether the parts work together. You want many of the first kind, because they are quick, and a few of the second.</p>`,
  breaks: 'The list of the pilots is the same for every plane, and has been improved for decades. You write your own list, and it only finds what you have thought of. Passed tests do not prove that there are no mistakes. They prove that the mistakes you have thought of are not there.',
  use: ['A mistake would be dangerous or expensive. For a robot, that means everything that has to do with stopping.', 'You have just found a bug. Write a test that shows it, then repair it. It will never come back unnoticed.', 'A function makes decisions with numbers. That is where most mistakes hide: exactly at the limit, at zero, and with broken values.'],
  avoid: ['You only want to know whether ROS 2 itself works. Others have tested that already.', 'You are trying out an idea that you will throw away tomorrow.', 'The question is “does it look good?”. Then look at it, in RViz or Gazebo.'],
  mistake: 'Beginners put everything into the callback of the node. Then every test needs ROS 2, messages and waiting. <strong>Pull the decision out</strong> into a plain function: numbers in, number out. You can test that a thousand times a second.',
  tree,
  patternNote: 'Every test has three parts: prepare, do, compare.',
  skeleton: {
    py: { lang: 'py', code: `def test_WHAT_SHOULD_HAPPEN():
    value = PREPARE_SOMETHING
    result = FUNCTION(value)
    assert result == WHAT_YOU_EXPECT
` },
    cpp: { lang: 'cpp', code: `TEST(GROUP, WhatShouldHappen)
{
  const auto value = PREPARE_SOMETHING;
  const auto result = FUNCTION(value);
  EXPECT_EQ(result, WHAT_YOU_EXPECT);
}
` },
  },
  codeNote: 'The node sits between the driver and the wheels. Others send their wish to /cmd_vel_wanted, and only this node sends to /cmd_vel. It uses TwistStamped, because the controller from Lesson 29 expects it. If no wish or no scan has come for half a second, it sends 0.',
  lineNote: 'You know the end of the node from Lesson 9, and package.xml from Lesson 8.',
  files,
  notes: {
    py: [
      ['import math', 'Loads math, for infinity and “not a number”.', 'NameError: math is not defined.'],
      ['def nearest_ahead', 'Takes the plain numbers of a scan, and not the message. half_width=0.5 means about 30 degrees to each side.', 'The node cannot be started, because it imports this function.'], ['"""', 'Says what the function does.', 'Nothing breaks, but it is harder to read.'], ['nearest = math.inf', 'We begin with infinity.', 'The first comparison fails.'], ['for i, distance', 'Goes through all rays, as in Lesson 28.', 'It looks at nothing, and always says that the way is free.'], ['angle = ', 'The direction of this ray.', 'It does not know what is ahead.'], ['if abs(angle)', 'Is it ahead, and closer than everything before?', 'The robot also stops for things beside it.'], ['nearest = distance', 'Then remember it.', 'nearest stays at infinity.'], ['return nearest', 'Hands back the answer.', 'The function returns None, and the next one fails.'],
      ['def safe_speed', 'The heart of the package: wish and distance go in, and a safe speed comes out.', 'The node cannot be started, because it imports this function.'], ['if wanted <= 0.0', 'Does the robot want to stop or drive backwards?', 'A robot in front of a wall could never get away from it again.'], ['return wanted * ', 'In between, it gets slower the closer it is. Halfway means half the speed.', 'The function returns None in between, and the node fails.'], ['return wanted', 'Then the wish is all right as it is.', 'The function carries on, and slows down when it should not.'],
      ['if not nearest > stop', 'Too close? It is written in this strange way for a reason. A broken measurement is “nan”, which means “not a number”, and every comparison with nan is false. With “not”, the robot stops in this case as well.', 'The last line would calculate a negative speed, and the robot would jump backwards.'], ['return 0.0', 'Stop.', 'The robot does not stop.'], ['if nearest >= slow', 'Is there plenty of space?', 'With plenty of space, the last line would make the robot faster than you wished.'],
      ['from geometry_msgs', 'Brings in the speed with a time on it.', 'NameError: TwistStamped is not defined.'], ['from rclpy.duration', 'Brings in a length of time.', 'NameError: Duration is not defined.'], ['from rclpy.qos', 'Brings in the delivery rules for sensors.', 'NameError in the line that uses them.'], ['from robot_safety.rules', 'Brings in your two functions, from the file next door.', 'NameError: safe_speed is not defined.'], ['from sensor_msgs', 'Brings in the message of a lidar.', 'NameError: LaserScan is not defined.'],
      ['self.stop = ', 'At which distance does it stop? A parameter, as in Lesson 16.', 'The timer fails with an AttributeError.'], ['self.wanted = msg', 'Remembers the newest wish.', 'The robot never drives.'], ['self.wanted = ', 'Before the first wish comes: 0.', 'It works until somebody reads it too early.'], ['self.nearest = 0.0', 'Before the first scan comes: assume a wall. That is the safe side.', 'It works until somebody reads it too early.'], ['self.nearest = nearest_ahead', 'Asks the first rule. The numbers are on the next line.', 'The node does not see any walls.'], ['scan.ranges', 'The plain numbers from the message.', 'The function has nothing to work with.'],
      ['self.wanted_time = None', 'No wish has come yet.', 'The first check fails with an AttributeError.'], ['self.scan_time = None', 'No scan has come yet.', 'The first check fails with an AttributeError.'], ['self.wanted_time = ', 'When did the wish come?', 'The wish counts as too old, and the robot never drives.'], ['self.scan_time = ', 'When did the scan come?', 'The scan counts as too old, and the robot never drives.'],
      ['self.publisher = ', 'The only door to the wheels.', 'The robot does not move.'], ['self.wanted_sub = ', 'Listens to the wishes.', 'The robot never drives.'], ["TwistStamped, 'cmd_vel_wanted'", 'The type, the topic, the callback and the queue.', 'The subscription cannot be created.'], ['self.scan_sub = ', 'Listens to the lidar.', 'The robot never drives, because it is blind.'], ["LaserScan, 'scan'", 'The type, the topic, the callback, and the rules for sensors.', 'The subscription cannot be created.'], ['self.timer = ', 'Sends ten times a second, whether something has come or not.', 'Nothing is sent, and the controller stops the robot.'],
      ['def on_wanted', 'Runs for each wish.', 'The create_subscription line fails.'], ['def on_scan', 'Runs for each scan.', 'The create_subscription line fails.'], ['def is_fresh', 'Did it come within the last half second?', 'The timer fails with an AttributeError.'], ['if time is None', 'Has nothing come at all?', 'Subtracting None fails.'], ['return False', 'Then it is not fresh.', 'The next line fails.'], ['return self.get_clock', 'Now, minus then: is that less than half a second?', 'Nothing ever counts as fresh.'],
      ['def on_timer', 'Runs ten times a second.', 'The create_timer line fails.'], ['command = ', 'An empty command: 0, so stop. Everything that goes wrong ends here.', 'There is nothing to send.'], ['command.header', 'Puts the time on it.', 'The controller takes the command for a very old one.'], ['if self.is_fresh', 'Only if both are fresh does the robot get a speed.', 'It drives on although the lidar has failed.'], ['command.twist.linear', 'Asks the second rule. The numbers are on the next line.', 'The robot does not drive forward.'], ['self.wanted.twist', 'The wish, the distance and the limit.', 'The function has nothing to work with.'], ['command.twist.angular', 'Turning is allowed, even in front of a wall. That is how the robot gets away.', 'The robot cannot turn.'], ['self.publisher.publish', 'Sends the command.', 'The robot does not move.'],
      ['from robot_safety', 'Brings in what is to be tested.', 'NameError in every test.'], ['def test_free', 'Plenty of space: nothing changes.', 'A robot that always stands still would pass all the other tests.'], ['assert safe_speed(0.4, 5.0)', 'assert means: this must be true. Otherwise the test has failed.', 'The test checks nothing.'], ['def test_close', 'The most important test of all.', 'Nobody notices when the robot no longer stops.'], ['assert safe_speed(0.4, 0.2)', '20 cm away: 0.', 'The test checks nothing.'], ['def test_halfway', '0.65 is halfway between 0.3 and 1.0.', 'Nobody notices a mistake in the formula.'], ['assert math.isclose', 'Compares decimal numbers. They are almost never exactly equal.', 'The test checks nothing.'], ['def test_backwards', 'Getting away from the wall must work.', 'Nobody notices when the robot gets trapped.'], ['assert safe_speed(-0.2', 'Backwards stays backwards.', 'The test checks nothing.'], ['def test_broken', 'Sensors do send broken values.', 'Nobody notices when a broken value lets the robot drive on.'], ['assert safe_speed(0.4, math.nan', 'nan: stop.', 'The test checks nothing.'], ['def test_only', 'Things beside or behind the robot do not count.', 'Nobody notices when the directions get mixed up.'], ['behind, right', 'Four rays, with names that you can read.', 'The next line fails.'], ['ranges = ', 'A tiny scan: a quarter turn between two rays.', 'There is nothing to test with.'], ['assert nearest_ahead', 'Only the 3 metres ahead count.', 'The test checks nothing.'], ...ROS.notes.py,
    ],
    cpp: [
      ['#pragma once', 'Makes sure that this file is loaded only once.', 'If two files load it, the compiler says that the function exists twice.'], ['#include <cmath>', 'Loads math, such as std::abs and “not a number”.', 'The compiler may not know std::abs.'], ['#include <limits>', 'Loads the special value infinity.', 'The compiler does not know std::numeric_limits.'], ['#include <vector>', 'Loads std::vector, a list.', 'The compiler does not know std::vector.'], ['// ', 'A comment for people.', 'Nothing breaks.'],
      ['inline double nearest_ahead', 'Takes the plain numbers of a scan, and not the message. inline allows a function to stand in a header.', 'The node cannot be compiled, because it uses this function.'], ['const std::vector<float> & ranges', 'The distances, the first angle, and the step between two rays.', 'It does not compile.'], ['double half_width', 'How far to the side does “ahead” reach? 0.5 is about 30 degrees.', 'It does not compile.'], ['double nearest = std', 'We begin with infinity.', 'It does not compile, because nearest is unknown.'], ['for (size_t', 'Goes through all rays, as in Lesson 28.', 'It looks at nothing, and always says that the way is free.'], ['const double angle', 'The direction of this ray.', 'It does not know what is ahead.'], ['if (std::abs(angle)', 'Is it ahead, and closer than everything before?', 'The robot also stops for things beside it.'], ['nearest = ranges', 'Then remember it.', 'nearest stays at infinity.'], ['return nearest', 'Hands back the answer.', 'The function returns a random number.'],
      ['inline double safe_speed', 'The heart of the package: wish and distance go in, and a safe speed comes out.', 'The node cannot be compiled, because it uses this function.'], ['if (wanted <= 0.0', 'Does the robot want to stop or drive backwards?', 'A robot in front of a wall could never get away from it again.'], ['return wanted * ', 'In between, it gets slower the closer it is. Halfway means half the speed.', 'The function returns a random number in between.'], ['return wanted', 'Then the wish is all right as it is.', 'The function carries on, and slows down when it should not.'],
      ['if (!(nearest > stop))', 'Too close? It is written in this strange way for a reason. A broken measurement is “nan”, which means “not a number”, and every comparison with nan is false. With the ! in front, the robot stops in this case as well.', 'The last line would calculate a negative speed, and the robot would jump backwards.'], ['return 0.0', 'Stop.', 'The robot does not stop.'], ['if (nearest >= slow', 'Is there plenty of space?', 'With plenty of space, the last line would make the robot faster than you wished.'],
      ['#include <optional>', 'Loads a box that may still be empty.', 'The compiler does not know std::optional.'], ['#include "geometry_msgs', 'Loads the speed with a time on it.', 'The compiler does not know TwistStamped.'], ['#include "robot_safety_cpp', 'Loads your two functions.', 'The compiler does not know safe_speed.'], ['#include "sensor_msgs', 'Loads the message of a lidar.', 'The compiler does not know LaserScan.'], ['using geometry_msgs', 'Lets you write the short name.', 'You have to write the long name everywhere.'], ['using sensor_msgs', 'Lets you write the short name.', 'You have to write the long name everywhere.'],
      ['SafetyStop()', 'The constructor: runs once when the node is created.', 'Nothing gets set up.'], ['stop_ = ', 'At which distance does it stop? A parameter, as in Lesson 16.', 'The robot stops at a random distance.'], ['publisher_ = ', 'The only door to the wheels.', 'The program crashes when it sends.'], ['wanted_sub_ = ', 'Listens to the wishes.', 'The robot never drives.'], ['"cmd_vel_wanted"', 'The topic, the queue, and the function to run.', 'The subscription cannot be created.'], ['scan_sub_ = ', 'Listens to the lidar.', 'The robot never drives, because it is blind.'], ['"scan", rclcpp', 'The topic, the rules for sensors, and the function to run.', 'The subscription cannot be created.'], ['timer_ = rclcpp::create_timer', 'Runs ten times a second, whether something has come or not. This kind of timer follows the clock of the simulator, if there is one.', 'Nothing is sent, and the controller stops the robot.'],
      ['void on_wanted', 'Runs for each wish.', 'It does not compile.'], ['wanted_ = msg', 'Remembers the newest wish.', 'The robot never drives.'], ['wanted_time_ = now', 'When did the wish come?', 'The wish counts as too old, and the robot never drives.'], ['void on_scan', 'Runs for each scan.', 'It does not compile.'], ['nearest_ = nearest_ahead', 'Asks the first rule, with the plain numbers from the message.', 'The node does not see any walls.'], ['scan_time_ = now', 'When did the scan come?', 'The scan counts as too old, and the robot never drives.'], ['bool is_fresh', 'Did it come within the last half second?', 'It does not compile.'], ['return time &&', 'Is there a time at all, and is it less than half a second ago?', 'The compiler warns, and the answer is random.'],
      ['void on_timer', 'Runs ten times a second.', 'It does not compile.'], ['TwistStamped command', 'An empty command: 0, so stop. Everything that goes wrong ends here.', 'There is nothing to send.'], ['command.header', 'Puts the time on it.', 'The controller takes the command for a very old one.'], ['if (is_fresh', 'Only if both are fresh does the robot get a speed.', 'It drives on although the lidar has failed.'], ['command.twist.linear', 'Asks the second rule.', 'The robot does not drive forward.'], ['command.twist.angular', 'Turning is allowed, even in front of a wall. That is how the robot gets away.', 'The robot cannot turn.'], ['publisher_->publish', 'Sends the command.', 'The robot does not move.'],
      ['double stop_', 'Where it stops.', 'It does not compile.'], ['double nearest_', 'The distance ahead. Before the first scan: assume a wall. That is the safe side.', 'It does not compile.'], ['TwistStamped wanted_', 'The newest wish.', 'It does not compile.'], ['std::optional<', 'A time that is empty until something has come.', 'It does not compile.'], ['rclcpp::Publisher', 'Holds the publisher.', 'It does not compile.'], ['rclcpp::Subscription', 'Holds a subscription.', 'If nothing holds it, it disappears at once.'],
      ['#include <gtest', 'Loads GoogleTest, the test tool for C++.', 'The compiler does not know TEST.'], ['TEST(SafeSpeed, Free', 'Plenty of space: nothing changes.', 'A robot that always stands still would pass all the other tests.'], ['EXPECT_DOUBLE_EQ(safe_speed(0.4, 5.0)', 'EXPECT means: this must be true. Otherwise the test has failed.', 'The test checks nothing.'], ['TEST(SafeSpeed, Close', 'The most important test of all.', 'Nobody notices when the robot no longer stops.'], ['EXPECT_DOUBLE_EQ(safe_speed(0.4, 0.2)', '20 cm away: 0.', 'The test checks nothing.'], ['TEST(SafeSpeed, Half', '0.65 is halfway between 0.3 and 1.0.', 'Nobody notices a mistake in the formula.'], ['EXPECT_NEAR(safe', 'Compares decimal numbers. The last number says how far apart they may be.', 'The test checks nothing.'], ['TEST(SafeSpeed, Back', 'Getting away from the wall must work.', 'Nobody notices when the robot gets trapped.'], ['EXPECT_DOUBLE_EQ(safe_speed(-0.2', 'Backwards stays backwards.', 'The test checks nothing.'], ['TEST(SafeSpeed, Broken', 'Sensors do send broken values.', 'Nobody notices when a broken value lets the robot drive on.'], ['EXPECT_DOUBLE_EQ(safe_speed(0.4, std::nan', 'nan: stop.', 'The test checks nothing.'], ['TEST(Nearest', 'Things beside or behind the robot do not count.', 'Nobody notices when the directions get mixed up.'], ['const std::vector<float> ranges', 'A tiny scan with four rays: behind, right, ahead, left.', 'There is nothing to test with.'], ['EXPECT_NEAR(nearest', 'Only the 3 metres ahead count.', 'The test checks nothing.'], ...ROS.notes.cpp,
    ],
  },
  run: ROS.both((l) => [
    ROS.start, ROS.create(l, PKG[l], DEPS[l]),
    ...(l === 'cpp' ? [{ where: 'box', say: 'Create the folder for the tests.', cmd: 'mkdir -p /robot_ws/src/robot_safety_cpp/test' }] : []),
    ROS.paste,
    { where: 'box', say: 'Build and test, with the script from Lesson 30.', cmd: `cd /robot_ws\nbash tools/check.sh ${PKG[l]}`, out: `== Build: ${PKG[l]}\n…\n== Test: ${PKG[l]}\n…\nSummary: ${l === 'py' ? '10 tests, 0 errors, 0 failures, 1 skipped' : '9 tests, 0 errors, 0 failures, 0 skipped'}\n== All checks passed`, note: l === 'py' ? 'There are more than the seven that you wrote. ros2 pkg create added three: two for the style, and one for the copyright lines, which is skipped. A warning about fork() comes from the style check, and is harmless.' : 'There are more than the seven that you wrote, because colcon also counts each test program as a whole.' },
    { where: 'edit', say: `Now break it on purpose. In ${l === 'py' ? 'rules.py, change <code>if not nearest &gt; stop:</code> to <code>if nearest &lt; stop:</code>' : 'rules.hpp, change <code>if (!(nearest &gt; stop))</code> to <code>if (nearest &lt; stop)</code>'}, and save. It looks simpler, and seems to mean the same.` },
    { where: 'box', say: 'Test again.', cmd: `bash tools/check.sh ${PKG[l]}`, out: l === 'py' ? '…\n- robot_safety.test.test_rules test_broken_measurement_stops_the_robot\n  <<< failure message\n    assert nan == 0.0\n     +  where nan = safe_speed(0.4, nan)\n…\nSummary: 10 tests, 0 errors, 1 failure, 1 skipped' : '…\n- robot_safety_cpp.SafeSpeed BrokenMeasurementStopsTheRobot\n…\n  Which is: nan\n…', note: 'By hand, you would hardly have found this. A broken value from the lidar would have become a broken speed.' },
    { where: 'edit', say: 'Change the line back, and save.' },
    { where: 'box', say: 'Test once more. Then save your work with Git, from a Mac terminal, as in Lesson 4.', cmd: `bash tools/check.sh ${PKG[l]}`, out: '…\n== All checks passed' },
    { where: 'box', say: 'Now see it at work. Start the simulation from Lesson 29.', cmd: 'ros2 launch robot_gazebo sim.launch.py' },
    ROS.another('second'),
    { where: 'box', say: 'Start your node. It has to send to the controller.', cmd: `ros2 run ${PKG[l]} safety_stop --ros-args -p use_sim_time:=true -r cmd_vel:=/diff_drive/cmd_vel` },
    ROS.another('third'),
    { where: 'box', say: 'Drive with the keyboard straight at the wall: keep the key i pressed. The robot gets slower, and stops by itself.', cmd: 'ros2 run teleop_twist_keyboard teleop_twist_keyboard --ros-args -p stamped:=true -r cmd_vel:=/cmd_vel_wanted', note: 'While you hold a key, your Mac sends it again and again. When you let go, no more wishes come, and your node stops the robot after half a second.' },
  ]),
  errors: [
    { msg: 'Summary: 0 tests, 0 errors, 0 failures, 0 skipped', cause: 'Nothing was found, and nothing was tested. That is not a success. In Python, the word pytest is missing in setup.py, or a file does not begin with test_. In C++, the test is missing in CMakeLists.txt.', fix: ROS.safety('ls /robot_ws/src/robot_safety/test\ngrep -n "test" /robot_ws/src/robot_safety/setup.py').py, then: 'In C++, look into CMakeLists.txt instead of setup.py. Always read the number of tests, and not only the number of failures.' },
    { msg: { py: "ModuleNotFoundError: No module named 'robot_safety.rules'", cpp: 'fatal error: robot_safety_cpp/rules.hpp: No such file or directory' }, cause: { py: 'The file rules.py is in the wrong folder. The folder robot_safety exists twice: one inside the other.', cpp: 'The header is in the wrong folder, or target_include_directories is missing in CMakeLists.txt.' }, fix: { py: 'ls /robot_ws/src/robot_safety/robot_safety', cpp: 'ls /robot_ws/src/robot_safety_cpp/include/robot_safety_cpp' } },
    { msg: 'Never saw 0.4 m/s, only [0.0, 0.0, 0.0, 0.0, 0.0]', cause: 'The node runs, but it does not hear the test. Perhaps a topic has another name, or a second robot is sending on the same channel.', fix: 'grep ROS_DOMAIN_ID /robot_ws/tools/check.sh', then: 'The line in check.sh gives the tests a channel of their own. If you run the tests without the script, stop your simulation first.' },
  ],
  exercise: {
    task: 'Your robot should never be faster than 0.5 m/s, whatever somebody wishes for. <strong>Write the test first</strong>, and watch it fail. Then change the rule, until all tests pass.',
    check: ROS.safety('bash /robot_ws/tools/check.sh robot_safety'), expect: { py: 'Summary: 11 tests, 0 errors, 0 failures, 1 skipped\n== All checks passed', cpp: 'Summary: 10 tests, 0 errors, 0 failures, 0 skipped\n== All checks passed' },
    hints: ['The test: a wish of 2.0, with 5 metres of space, has to give 0.5.', { py: 'Give safe_speed one more value with a default: limit=0.5.', cpp: 'Give safe_speed one more value with a default: double limit = 0.5.' }, { py: 'min(a, b) gives the smaller one of two numbers. Use it at the very beginning of the function.', cpp: 'std::min(a, b) gives the smaller one of two numbers. It needs #include <algorithm>.' }],
    solution: {
      py: [{ path: `${D('py')}/robot_safety/rules.py`, lang: 'py', code: rulesPy.replace('stop=0.3, slow=1.0)', 'stop=0.3, slow=1.0, limit=0.5)').replace('    if wanted <= 0.0', '    wanted = min(wanted, limit)\n    if wanted <= 0.0') }, { path: `${D('py')}/test/test_rules.py`, lang: 'py', code: testPy + '\n\ndef test_never_faster_than_the_limit():\n    assert safe_speed(2.0, 5.0) == 0.5\n' }],
      cpp: [{ path: `${D('cpp')}/include/robot_safety_cpp/rules.hpp`, lang: 'cpp', code: rulesCpp.replace('#include <cmath>', '#include <algorithm>\n#include <cmath>').replace('inline double safe_speed(double wanted, double nearest, double stop = 0.3, double slow = 1.0)\n{\n', 'inline double safe_speed(\n  double wanted, double nearest, double stop = 0.3, double slow = 1.0, double limit = 0.5)\n{\n  wanted = std::min(wanted, limit);\n') }, { path: `${D('cpp')}/test/test_rules.cpp`, lang: 'cpp', code: testCpp + '\nTEST(SafeSpeed, NeverFasterThanTheLimit)\n{\n  EXPECT_DOUBLE_EQ(safe_speed(2.0, 5.0), 0.5);\n}\n' }],
    },
  },
  quiz: [
    { q: 'All tests have passed. What do you know for certain?', a: [['The software has no mistakes.', 'Tests only find what somebody has thought of.'], ['Every case that you have written down still works.', 'Yes. That is not everything, but it is a lot, and you get it after every change.', 1], ['The robot is safe.', 'For that, you also need brakes, a stop button, and people who watch.']] },
    { q: 'Why are the rules in a file of their own, without ROS 2?', a: [['Because ROS 2 forbids rules inside a node.', 'It would work. It would only be hard to test.'], ['Then you can test them in a moment, without nodes, messages and waiting.', 'Yes. And you can read them without knowing ROS 2.', 1], ['Then the node runs faster.', 'The difference is far too small to notice.']] },
    { q: 'You find a bug on the robot. What do you do first?', a: [['Repair it quickly, and deliver.', 'Then nobody notices if it comes back next month.'], ['Write a test that fails because of this bug.', 'Yes. Then repair it. When the test passes, you know that you have found the real cause.', 1], ['Restart the robot.', 'It may help for today. The bug is still there.']] },
  ],
  sources: [['Testing, an overview (ROS 2 Jazzy docs)', 'https://docs.ros.org/en/jazzy/Tutorials/Intermediate/Testing/Testing-Main.html'], ['Tests with Python (ROS 2 Jazzy docs)', 'https://docs.ros.org/en/jazzy/Tutorials/Intermediate/Testing/Python.html'], ['Tests with C++ and GTest (ROS 2 Jazzy docs)', 'https://docs.ros.org/en/jazzy/Tutorials/Intermediate/Testing/Cpp.html'], ['Tests that start nodes (ROS 2 Jazzy docs)', 'https://docs.ros.org/en/jazzy/Tutorials/Intermediate/Testing/Integration.html'], ['What a lidar sends when it sees nothing, or something broken (REP 117)', 'https://www.ros.org/reps/rep-0117.html']],
  cheat: { title: 'Tests', rows: [['colcon test --packages-select PACKAGE', 'Run the tests of one package'], ['colcon test-result --verbose', 'Show what has failed'], ['colcon test --event-handlers console_direct+', 'Show everything while the tests run']] },
};

SCENES.testing = Story({
  label: 'A graph shows the safe speed for every distance to the wall. Three tests check single points on it.',
  size: { wide: [960, 400], narrow: [360, 590] },
  params: [{ id: 'd', label: 'Distance to the wall', min: 0.1, max: 1.4, step: 0.05, value: 0.65, format: (v) => `${(+v).toFixed(2)} m` }],
  code: (p, broken, lang) => lang === 'py'
    ? ['def safe_speed(wanted, nearest, stop=0.3, slow=1.0):', broken ? '    # the line with “stop” was deleted' : '    if not nearest > stop: return 0.0', '    if nearest >= slow: return wanted', '    return wanted * (nearest - stop) / (slow - stop)', '', 'assert safe_speed(0.4, 0.2) == 0.0']
    : ['double safe_speed(double wanted, double nearest, ...) {', broken ? '  // the line with “stop” was deleted' : '  if (!(nearest > stop)) {return 0.0;}', '  if (nearest >= slow) {return wanted;}', '  return wanted * (nearest - stop) / (slow - stop); }', '', 'EXPECT_DOUBLE_EQ(safe_speed(0.4, 0.2), 0.0);'],
  build(p, broken, narrow) {
    const box = (r, more) => ({ t: 'box', x: r[0], y: r[1], w: r[2], h: r[3], ...more }), f = (d) => d >= 1 ? 0.4 : !broken && d <= 0.3 ? 0 : 0.4 * (d - 0.3) / 0.7, v = f(p.d), F = (n) => (Math.abs(n) < 0.005 ? 0 : n).toFixed(2);
    const gx = narrow ? 54 : 90, gw = narrow ? 290 : 440, y0 = narrow ? 200 : 260, kv = narrow ? 340 : 440, X = (d) => gx + d / 1.5 * gw, Y = (s) => y0 - s * kv;
    const rows = [['Free way: 5.0 m', 0.4, f(5)], ['Halfway: 0.65 m', 0.2, f(0.65)], ['Close wall: 0.2 m', 0, f(0.2)]], ok = (r) => Math.abs(r[1] - r[2]) < 1e-9;
    const T = (i) => narrow ? [10, 296 + i * 72, 340, 62] : [600, 40 + i * 92, 344, 76];
    const items = {
      ax: { t: 'line', pts: [[gx, Y(0.45)], [gx, Y(broken ? -0.14 : -0.02)]] }, ay: { t: 'line', pts: [[gx, y0], [gx + gw, y0]] },
      tx: { t: 'txt', x: gx + gw, y: y0 + (broken ? 24 : 24), a: 'end', text: 'distance to the wall' }, ty: { t: 'txt', x: gx, y: Y(0.45) - 10, a: 'start', text: 'speed that comes out' },
      z: { t: 'txt', x: gx - 10, y: y0 + 5, a: 'end', text: '0' }, m: { t: 'txt', x: gx - 10, y: Y(0.4) + 5, a: 'end', text: '0.4' },
      g: { t: 'fn', n: 0, o: 0, d: 0.1, draw(put, s) {
        const pts = Array.from({ length: 76 }, (_, i) => i / 50).filter((d) => d <= s.n * 1.5).map((d) => [X(d), Y(f(d))]); if (pts.length > 1) Rover.line(put, '<curve', pts, broken ? 'bad' : 'ac', 1);
        if (s.o > 0.01) { const c = f(s.d); Rover.line(put, '<drop', [[X(s.d), y0], [X(s.d), Y(c)]], '', s.o * 0.6); put('dot', 'circle', { cx: X(s.d).toFixed(1), cy: Y(c).toFixed(1), r: narrow ? 6 : 8, class: 'thing on', opacity: s.o }); }
      } },
      val: { t: 'txt', big: 1, x: narrow ? 180 : 310, y: narrow ? 272 : 366, text: '' },
      note: { t: 'txt', big: 1, x: narrow ? 180 : 772, y: narrow ? 550 : 350, text: '' },
    };
    rows.forEach((r, i) => { items['t' + i] = box(T(i), { title: r[0], sub: `expected ${F(r[1])}`, c: 'dim' }); });
    const failed = rows.filter((r) => !ok(r)).length;
    return { items, live: 1, breakAt: 1, steps: [
      { len: 5.5, hot: [0, 1, 2, 3], text: broken ? 'Somebody has deleted one line that seemed useless. The formula still gives a number for every distance.' : 'The rule gives a speed for every distance: full speed far away, slower and slower near the wall, and 0 from 0.3 m on.', do: [[0.4, 'g', { n: 1 }, 3]] },
      { len: 6, hot: p.d >= 1 ? [2] : p.d <= 0.3 && !broken ? [1] : [3], text: `The wall is ${(+p.d).toFixed(2)} m away, and the robot wants 0.40 m/s. The rule says ${F(v)} m/s. ${v < -0.001 ? 'That is negative. The robot would jump backwards.' : v === 0 ? 'The robot stops.' : v < 0.399 ? 'The robot slows down.' : 'Nothing has to change.'}`, do: [[0.3, 'g', { o: 1 }], [0.5, 'g', { d: +p.d }, 1.4], [2, 'val', { text: `${(+p.d).toFixed(2)} m gives ${F(v)} m/s`, c: v < -0.001 ? 'bad' : 'strong' }]] },
      { len: 6.5, hot: [5], text: 'You cannot try out every distance. So the tests pick a few points that matter, and compare them with what you expect.', do: rows.map((r, i) => [0.6 + i * 1.3, 't' + i, { c: ok(r) ? 'nd' : 'bad', sub: `expected ${F(r[1])}, got ${F(r[2])}` }]) },
      { len: 5, hot: broken ? [1] : [], text: broken ? 'One test has failed, and its name says what is wrong. You notice it at your desk, and not when the robot hits the wall.' : 'All three have passed. From now on, you can change the rule without fear, because the tests watch over it.', do: [[0.3, 'note', failed ? { text: `${failed} test has failed`, c: 'bad' } : { text: 'All tests have passed', c: 'strong' }]] }] };
  },
});
}

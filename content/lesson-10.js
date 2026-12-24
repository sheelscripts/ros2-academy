{
const PKG = 'robot_topics', CPP = 'robot_topics_cpp';

const setupPy = String.raw`from setuptools import find_packages, setup

package_name = 'robot_topics'

setup(
    name=package_name,
    version='0.0.1',
    packages=find_packages(exclude=['test']),
    data_files=[
        ('share/ament_index/resource_index/packages', ['resource/' + package_name]),
        ('share/' + package_name, ['package.xml']),
    ],
    install_requires=['setuptools'],
    zip_safe=True,
    maintainer='Your Name',
    maintainer_email='you@example.com',
    description='The robot shares its distance reading on a topic.',
    license='Apache-2.0',
    entry_points={
        'console_scripts': [
            'distance_sensor = robot_topics.distance_sensor:main',
            'obstacle_monitor = robot_topics.obstacle_monitor:main',
            'safety_stop = robot_topics.safety_stop:main',
        ],
    },
)
`;

const cmake = String.raw`cmake_minimum_required(VERSION 3.8)
project(robot_topics_cpp)

find_package(ament_cmake REQUIRED)
find_package(rclcpp REQUIRED)
find_package(std_msgs REQUIRED)

add_executable(distance_sensor src/distance_sensor.cpp)
ament_target_dependencies(distance_sensor rclcpp std_msgs)

add_executable(obstacle_monitor src/obstacle_monitor.cpp)
ament_target_dependencies(obstacle_monitor rclcpp std_msgs)

add_executable(safety_stop src/safety_stop.cpp)
ament_target_dependencies(safety_stop rclcpp std_msgs)

install(TARGETS
  distance_sensor
  obstacle_monitor
  safety_stop
  DESTINATION lib/robot_topics_cpp)

ament_package()
`;

const pyMain = (cls) => String.raw`

def main():
    rclpy.init()
    node = ${cls}()
    try:
        rclpy.spin(node)
    except (KeyboardInterrupt, ExternalShutdownException):
        pass
    finally:
        node.destroy_node()
        rclpy.try_shutdown()


if __name__ == '__main__':
    main()
`;
const pyTop = `import rclpy
from rclpy.executors import ExternalShutdownException
from rclpy.node import Node
`;
const cppMain = (cls) => String.raw`
int main(int argc, char ** argv)
{
  rclcpp::init(argc, argv);
  rclcpp::spin(std::make_shared<${cls}>());
  rclcpp::shutdown();
  return 0;
}
`;

const files = {
  py: [
    { path: `src/${PKG}/${PKG}/distance_sensor.py`, lang: 'py', role: 'Publisher', code: pyTop + String.raw`from std_msgs.msg import Float32


class DistanceSensor(Node):

    def __init__(self):
        super().__init__('distance_sensor')
        self.publisher = self.create_publisher(Float32, 'distance', 10)
        self.timer = self.create_timer(0.5, self.send_distance)
        self.distance = 2.0

    def send_distance(self):
        msg = Float32()
        msg.data = self.distance
        self.publisher.publish(msg)
        self.get_logger().info(f'Sent {msg.data:.2f} m')
        self.distance -= 0.1
        if self.distance < 0.2:
            self.distance = 2.0
` + pyMain('DistanceSensor') },
    { path: `src/${PKG}/${PKG}/obstacle_monitor.py`, lang: 'py', role: 'Subscriber', code: pyTop + String.raw`from std_msgs.msg import Float32


class ObstacleMonitor(Node):

    def __init__(self):
        super().__init__('obstacle_monitor')
        self.subscription = self.create_subscription(
            Float32, 'distance', self.on_distance, 10)

    def on_distance(self, msg):
        if msg.data < 0.5:
            self.get_logger().warning(f'Too close: {msg.data:.2f} m')
        else:
            self.get_logger().info(f'Clear: {msg.data:.2f} m')
` + pyMain('ObstacleMonitor') },
    { path: `src/${PKG}/${PKG}/safety_stop.py`, lang: 'py', role: 'Both in one node', code: pyTop + String.raw`from std_msgs.msg import Bool, Float32


class SafetyStop(Node):

    def __init__(self):
        super().__init__('safety_stop')
        self.publisher = self.create_publisher(Bool, 'stop', 10)
        self.subscription = self.create_subscription(
            Float32, 'distance', self.on_distance, 10)

    def on_distance(self, msg):
        stop = Bool()
        stop.data = msg.data < 0.5
        self.publisher.publish(stop)
        self.get_logger().info(f'{msg.data:.2f} m, stop = {stop.data}')
` + pyMain('SafetyStop') },
    { path: `src/${PKG}/setup.py`, lang: 'py', skip: true, role: 'Names your programs', code: setupPy },
    { path: `src/${PKG}/package.xml`, lang: 'xml', skip: true, role: 'Lists what you need', code: String.raw`<?xml version="1.0"?>
<package format="3">
  <name>robot_topics</name>
  <version>0.0.1</version>
  <description>The robot shares its distance reading on a topic.</description>
  <maintainer email="you@example.com">Your Name</maintainer>
  <license>Apache-2.0</license>

  <depend>rclpy</depend>
  <depend>std_msgs</depend>

  <export>
    <build_type>ament_python</build_type>
  </export>
</package>
` },
  ],
  cpp: [
    { path: `src/${CPP}/src/distance_sensor.cpp`, lang: 'cpp', role: 'Publisher', code: String.raw`#include <chrono>
#include <memory>

#include "rclcpp/rclcpp.hpp"
#include "std_msgs/msg/float32.hpp"

using namespace std::chrono_literals;

class DistanceSensor : public rclcpp::Node
{
public:
  DistanceSensor()
  : Node("distance_sensor")
  {
    publisher_ = create_publisher<std_msgs::msg::Float32>("distance", 10);
    timer_ = create_wall_timer(500ms, [this]() {send_distance();});
  }

private:
  void send_distance()
  {
    std_msgs::msg::Float32 msg;
    msg.data = distance_;
    publisher_->publish(msg);
    RCLCPP_INFO(get_logger(), "Sent %.2f m", msg.data);
    distance_ -= 0.1f;
    if (distance_ < 0.2f) {
      distance_ = 2.0f;
    }
  }

  rclcpp::Publisher<std_msgs::msg::Float32>::SharedPtr publisher_;
  rclcpp::TimerBase::SharedPtr timer_;
  float distance_ = 2.0f;
};
` + cppMain('DistanceSensor') },
    { path: `src/${CPP}/src/obstacle_monitor.cpp`, lang: 'cpp', role: 'Subscriber', code: String.raw`#include <memory>

#include "rclcpp/rclcpp.hpp"
#include "std_msgs/msg/float32.hpp"

class ObstacleMonitor : public rclcpp::Node
{
public:
  ObstacleMonitor()
  : Node("obstacle_monitor")
  {
    subscription_ = create_subscription<std_msgs::msg::Float32>(
      "distance", 10,
      [this](const std_msgs::msg::Float32 & msg) {on_distance(msg);});
  }

private:
  void on_distance(const std_msgs::msg::Float32 & msg)
  {
    if (msg.data < 0.5f) {
      RCLCPP_WARN(get_logger(), "Too close: %.2f m", msg.data);
    } else {
      RCLCPP_INFO(get_logger(), "Clear: %.2f m", msg.data);
    }
  }

  rclcpp::Subscription<std_msgs::msg::Float32>::SharedPtr subscription_;
};
` + cppMain('ObstacleMonitor') },
    { path: `src/${CPP}/src/safety_stop.cpp`, lang: 'cpp', role: 'Both in one node', code: String.raw`#include <memory>

#include "rclcpp/rclcpp.hpp"
#include "std_msgs/msg/bool.hpp"
#include "std_msgs/msg/float32.hpp"

class SafetyStop : public rclcpp::Node
{
public:
  SafetyStop()
  : Node("safety_stop")
  {
    publisher_ = create_publisher<std_msgs::msg::Bool>("stop", 10);
    subscription_ = create_subscription<std_msgs::msg::Float32>(
      "distance", 10,
      [this](const std_msgs::msg::Float32 & msg) {on_distance(msg);});
  }

private:
  void on_distance(const std_msgs::msg::Float32 & msg)
  {
    std_msgs::msg::Bool stop;
    stop.data = msg.data < 0.5f;
    publisher_->publish(stop);
    RCLCPP_INFO(
      get_logger(), "%.2f m, stop = %s", msg.data, stop.data ? "true" : "false");
  }

  rclcpp::Publisher<std_msgs::msg::Bool>::SharedPtr publisher_;
  rclcpp::Subscription<std_msgs::msg::Float32>::SharedPtr subscription_;
};
` + cppMain('SafetyStop') },
    { path: `src/${CPP}/CMakeLists.txt`, lang: 'cmake', skip: true, role: 'Builds your programs', code: cmake },
    { path: `src/${CPP}/package.xml`, lang: 'xml', skip: true, role: 'Lists what you need', code: String.raw`<?xml version="1.0"?>
<package format="3">
  <name>robot_topics_cpp</name>
  <version>0.0.1</version>
  <description>The robot shares its distance reading on a topic.</description>
  <maintainer email="you@example.com">Your Name</maintainer>
  <license>Apache-2.0</license>

  <buildtool_depend>ament_cmake</buildtool_depend>
  <depend>rclcpp</depend>
  <depend>std_msgs</depend>

  <export>
    <build_type>ament_cmake</build_type>
  </export>
</package>
` },
  ],
};

// Each note: [start of the code line, what it does, what breaks without it].
// A start with leading spaces must match the indentation too. The first matching note wins, so put longer matches first.
const notes = {
  py: [
    ['import rclpy', 'Loads rclpy, the library that lets Python talk to ROS 2.', 'Every line that starts with rclpy fails with a NameError.'],
    ['from rclpy.executors', 'Brings in the signal that ROS 2 raises when something else shuts your program down.', 'The except line further down fails with a NameError when the program stops.'],
    ['from rclpy.node', 'Brings in Node, the ready-made class that every Python node is built on.', 'Python does not know what Node means, so your class cannot be created.'],
    ['from std_msgs.msg import Bool', 'Brings in two message types: Bool holds True or False, and Float32 holds one decimal number.', 'You have nothing to put your data in, so you cannot send or receive it.'],
    ['from std_msgs.msg', 'Brings in the message type Float32, a box that holds one decimal number.', 'You have nothing to put the distance in, so you cannot send or receive it.'],
    ['class ', 'Defines your own kind of node. The name in brackets is inheritance: your class starts with everything Node can already do.', 'Without (Node), create_publisher, create_subscription and get_logger do not exist.'],
    ['def __init__', 'The setup function. Python runs it once, when the node is created. self means "this particular node".', 'Nothing gets set up, so the node has no name, publishers or subscriptions.'],
    ['super().__init__(', 'Runs Node’s own setup and gives the node its name on the ROS 2 network.', 'ROS 2 never registers the node, and the next line fails.'],
    ["self.publisher = self.create_publisher(Bool", 'Creates a publisher for True/False messages on the topic named stop. It can hold up to 10 messages.', 'The node can hear distances but cannot tell the wheels to stop.'],
    ['self.publisher = self.create_publisher', 'Creates a publisher. The three values are the message type, the topic name, and the queue size: how many messages to keep if they cannot be sent at once.', 'The node has no way to send anything.'],
    ['self.timer = self.create_timer', 'Asks ROS 2 to call send_distance every 0.5 seconds. Notice there are no brackets after send_distance: you hand over the function, you do not run it.', 'The node starts and then sits silent, because nothing tells it to send.'],
    ['            self.distance = 2.0', 'Moves the pretend robot back to 2 metres, so the demo repeats.', 'The distance stays low once it gets there.'],
    ['self.distance = 2.0', 'Sets the pretend sensor reading to 2 metres. self. keeps the value between function calls.', 'The first line that uses self.distance fails with an AttributeError.'],
    ['self.subscription = self.create_subscription', 'Creates a subscription and keeps hold of it. The values it needs are on the next line.', 'The node never asks for messages, so it never receives any.'],
    ["Float32, 'distance', self.on_distance", 'The message type, the topic name, the function to call for each message, and the queue size. Type and name must match the publisher exactly.', 'With a different name, no messages arrive and you see no error.'],
    ['def send_distance', 'The function that the timer calls. A function that somebody else calls for you is called a callback.', 'The create_timer line fails, because there is no function to call.'],
    ['def on_distance', 'The callback. ROS 2 runs it each time a message arrives, and passes the message in as msg.', 'The create_subscription line fails, because there is no function to call.'],
    ['msg = Float32()', 'Makes a new, empty message.', 'There is no box to put the number in.'],
    ['msg.data = self.distance', 'Puts the reading inside. Float32 has one field, and its name is data.', 'You send 0.0 every time, because an empty Float32 contains 0.0.'],
    ['self.publisher.publish(msg)', 'Sends the message to everyone subscribed to the topic.', 'The code runs and logs, but nobody receives anything.'],
    ['self.publisher.publish(stop)', 'Sends the answer on the stop topic.', 'The decision is made but never leaves this node.'],
    ['stop = Bool()', 'Makes an empty True/False message.', 'There is no box to put the decision in.'],
    ['stop.data = ', 'Compares the distance with 0.5. The result is True when an obstacle is closer than half a metre.', 'stop stays False, so the robot never stops.'],
    ["self.get_logger().warning", 'Prints a yellow warning in the terminal, with the node name and time.', 'The robot still works, but you cannot see the danger.'],
    ['self.get_logger().info', 'Prints a line in the terminal, with the node name and time. :.2f means "two decimal places".', 'The node still works, but you cannot see what it is doing.'],
    ['self.distance -= 0.1', 'Takes 0.1 away, as if the robot has driven 10 cm closer.', 'Every message says 2.00.'],
    ['if self.distance < 0.2', 'Checks whether the pretend robot has nearly reached the obstacle.', 'The distance keeps falling below zero, which makes no sense.'],
    ['if msg.data < 0.5', 'Reads the number out of the message and checks whether it is under half a metre.', 'You cannot treat near and far readings differently.'],
    ['else:', 'Runs when the check above was not true.', 'You would only hear about close obstacles.'],
    ['def main', 'The starting point. setup.py points at this function.', 'ros2 run has nothing to start.'],
    ['rclpy.init()', 'Connects this program to ROS 2.', 'Creating the node fails, because ROS 2 has not been started.'],
    ['node = ', 'Creates your node, which runs __init__.', 'There is a class but no actual node.'],
    ['try:', 'Starts a block that can end early without printing a frightening error.', 'Python reports a syntax error, because except needs a try.'],
    ['rclpy.spin(node)', 'Keeps the program alive and runs callbacks as timers fire and messages arrive.', 'The program ends straight away. This is the line people forget most.'],
    ['except (', 'Catches Ctrl+C, and a shutdown request from elsewhere.', 'Pressing Ctrl+C prints a long error, even though nothing is wrong.'],
    ['pass', 'Means "do nothing". Stopping is expected, so there is nothing to fix.', 'Python reports a syntax error, because the block would be empty.'],
    ['finally:', 'Runs the clean-up below, however the program ended.', 'Clean-up is skipped if something goes wrong.'],
    ['node.destroy_node()', 'Closes the node’s publishers, subscriptions and timers.', 'Usually nothing visible: Python cleans up later. Doing it yourself is tidier.'],
    ['rclpy.try_shutdown()', 'Disconnects from ROS 2, and does nothing if that already happened.', 'Usually nothing visible in a small program, but the connection is not closed cleanly.'],
    ['if __name__', 'True only when you run this file directly with Python.', 'ros2 run still works. Running the file directly does nothing.'],
    ['main()', 'Starts the program when the file is run directly.', 'Running the file directly does nothing.'],
  ],
  cpp: [
    ['#include <chrono>', 'Loads C++ tools for time, needed for 500ms.', 'The compiler does not understand 500ms.'],
    ['#include <memory>', 'Loads shared pointers. A shared pointer holds an object and deletes it when nobody uses it any more.', 'std::make_shared may not be found by the compiler.'],
    ['#include "rclcpp/rclcpp.hpp"', 'Loads rclcpp, the library that lets C++ talk to ROS 2. A .hpp file is a header: a list of what a library offers.', 'Every line that mentions rclcpp fails to compile.'],
    ['#include "std_msgs/msg/bool.hpp"', 'Loads the Bool message type, which holds true or false.', 'The compiler does not know std_msgs::msg::Bool.'],
    ['#include "std_msgs/msg/float32.hpp"', 'Loads the Float32 message type, which holds one decimal number.', 'The compiler does not know std_msgs::msg::Float32.'],
    ['using namespace std::chrono_literals', 'Lets you write 500ms instead of a longer expression.', '500ms fails to compile.'],
    ['class ', 'Defines your own kind of node. ": public rclcpp::Node" is inheritance: your class starts with everything Node can already do.', 'Without it, create_publisher, create_subscription and get_logger do not exist.'],
    ['public:', 'Everything below can be used from outside the class.', 'The constructor becomes private, so main cannot create the node.'],
    [': Node("', 'Runs Node’s own setup and gives the node its name on the ROS 2 network.', 'It does not compile, because Node needs a name.'],
    ['publisher_ = create_publisher', 'Creates a publisher. The message type goes in < >, then come the topic name and the queue size.', 'The publisher pointer stays empty, and the program crashes when it publishes.'],
    ['timer_ = create_wall_timer', 'Asks ROS 2 to run send_distance every 500 milliseconds. [this]() {...} is a lambda: a small unnamed function that can use this object.', 'The node starts and then sits silent, because nothing tells it to send.'],
    ['subscription_ = create_subscription', 'Creates a subscription for Float32 messages and keeps hold of it.', 'The node never asks for messages, so it never receives any.'],
    ['"distance", 10,', 'The topic name and the queue size. The name must match the publisher exactly.', 'With a different name, no messages arrive and you see no error.'],
    ['[this](const', 'A lambda: a small unnamed function. ROS 2 calls it for each message, and it passes the message to on_distance.', 'It does not compile, because a subscription needs a function to call.'],
    ['private:', 'Everything below can only be used inside this class.', 'It still works, but other code could change values it should not touch.'],
    ['void send_distance', 'The function that the timer calls. void means it gives nothing back.', 'The lambda above has nothing to call, so it does not compile.'],
    ['void on_distance', 'The callback that handles each message. const & means "let me read the original, without copying or changing it".', 'The lambda above has nothing to call, so it does not compile.'],
    ['std_msgs::msg::Float32 msg;', 'Makes a new message.', 'There is no box to put the number in.'],
    ['std_msgs::msg::Bool stop;', 'Makes a new true/false message.', 'There is no box to put the decision in.'],
    ['msg.data = distance_', 'Puts the reading inside. Float32 has one field, and its name is data.', 'You send 0.0 every time.'],
    ['stop.data = ', 'Compares the distance with 0.5. The result is true when an obstacle is closer than half a metre.', 'stop stays false, so the robot never stops.'],
    ['publisher_->publish', 'Sends the message to everyone subscribed to the topic. -> means "use the object this pointer holds".', 'The code runs and logs, but nobody receives anything.'],
    ['RCLCPP_WARN', 'Prints a yellow warning. %.2f is replaced by the number, with two decimal places.', 'The robot still works, but you cannot see the danger.'],
    ['RCLCPP_INFO', 'Prints a line in the terminal, with the node name and time.', 'The node still works, but you cannot see what it is doing.'],
    ['get_logger(), "', 'The logger to use, the text, and the values that fill in %.2f and %s. The ? : part picks one of two words.', 'RCLCPP_INFO has nothing to print, so it does not compile.'],
    ['distance_ -= 0.1f', 'Takes 0.1 away, as if the robot has driven 10 cm closer. The f marks a float number.', 'Every message says 2.00.'],
    ['if (distance_ < 0.2f)', 'Checks whether the pretend robot has nearly reached the obstacle.', 'The distance keeps falling below zero, which makes no sense.'],
    ['distance_ = 2.0f', 'Moves the pretend robot back to 2 metres.', 'The distance stays low once it gets there.'],
    ['if (msg.data < 0.5f)', 'Reads the number out of the message and checks whether it is under half a metre.', 'You cannot treat near and far readings differently.'],
    ['} else {', 'Runs when the check above was not true.', 'You would only hear about close obstacles.'],
    ['rclcpp::Publisher<', 'Declares the variable that holds the publisher. The underscore at the end is a common way to mark a variable that belongs to the class.', 'It does not compile, because publisher_ is unknown.'],
    ['rclcpp::TimerBase', 'Declares the variable that holds the timer.', 'If nothing holds the timer, it is deleted and never fires.'],
    ['rclcpp::Subscription<', 'Declares the variable that holds the subscription.', 'If nothing holds the subscription, it is deleted and messages stop.'],
    ['float distance_', 'The pretend sensor reading, starting at 2 metres.', 'It does not compile, because distance_ is unknown.'],
    ['int main', 'The starting point of every C++ program.', 'The program cannot be linked, because it has no beginning.'],
    ['rclcpp::init', 'Connects this program to ROS 2.', 'The program stops with an error when it creates the node.'],
    ['rclcpp::spin', 'Creates your node, keeps the program alive, and runs callbacks as timers fire and messages arrive.', 'The program ends straight away. This is the line people forget most.'],
    ['rclcpp::shutdown', 'Disconnects from ROS 2.', 'Usually nothing visible in a small program, but the connection is not closed cleanly.'],
    ['return 0;', 'Tells the computer that the program ended without an error.', 'Nothing: C++ adds this to main for you.'],
    ['DistanceSensor()', 'The constructor: the setup function that runs once when the node is created.', 'Nothing gets set up.'],
    ['ObstacleMonitor()', 'The constructor: the setup function that runs once when the node is created.', 'Nothing gets set up.'],
    ['SafetyStop()', 'The constructor: the setup function that runs once when the node is created.', 'Nothing gets set up.'],
  ],
};

const out = (pkg, yes, no, close) => ({
  build: `Starting >>> ${pkg}\nFinished <<< ${pkg}\n\nSummary: 1 package finished`,
  pub: '[INFO] [time] [distance_sensor]: Sent 2.00 m\n[INFO] [time] [distance_sensor]: Sent 1.90 m\n[INFO] [time] [distance_sensor]: Sent 1.80 m',
  sub: `[INFO] [time] [obstacle_monitor]: Clear: 1.70 m\n[INFO] [time] [obstacle_monitor]: Clear: 1.60 m\n…\n[WARN] [time] [obstacle_monitor]: Too close: ${close} m`,
  both: `[INFO] [time] [safety_stop]: 1.70 m, stop = ${no}\n…\n[INFO] [time] [safety_stop]: 0.40 m, stop = ${yes}`,
  cli: '/distance\n/parameter_events\n/rosout\n/stop\nType: std_msgs/msg/Float32\nPublisher count: 1\nSubscription count: 1\ndata: 0.8999999761581421\n---',
});

const start = [
  { where: 'mac', say: 'Start the container you made in Lesson 3, and step inside it.', cmd: 'docker start robot-course\ndocker exec -it robot-course bash' },
];
const second = (pkg) => ({ where: 'mac', say: 'Open a second Mac terminal and step into the same container. A new terminal knows nothing yet, so load ROS 2 and your workspace again.', cmd: 'docker exec -it robot-course bash' });

const run = (pkg, create, out) => [
  ...start,
  { where: 'box', say: 'Create an empty package.', cmd: `cd /robot_ws/src\n${create}` },
  { where: 'edit', say: `On your Mac, open ~/robot_ws in your editor. Create the files from “The complete code”, and replace the generated versions of the ones that already exist. The container sees the same folder.` },
  { where: 'box', say: 'Build it, then load the result. “source” tells this terminal where your new programs are.', cmd: `cd /robot_ws\ncolcon build --packages-select ${pkg}\nsource install/setup.bash`, out: out.build },
  { where: 'box', say: 'Start the publisher and leave it running.', cmd: `ros2 run ${pkg} distance_sensor`, out: out.pub, note: 'Your terminal shows a long number where this page shows [time].' },
  second(pkg),
  { where: 'box', say: 'In that second terminal, start the subscriber.', cmd: `source /opt/ros/jazzy/setup.bash\nsource /robot_ws/install/setup.bash\nros2 run ${pkg} obstacle_monitor`, out: out.sub, note: pkg === CPP ? 'Why does 0.50 count as too close? The computer stores it as 0.4999…, and the screen rounds it. Decimal numbers in code are rarely exact.' : 'Your first number depends on when you start the subscriber. It only hears messages sent after it connects.' },
  { where: 'box', say: 'Press Ctrl+C in the second terminal to stop the subscriber. Then start the node that listens and speaks.', cmd: `ros2 run ${pkg} safety_stop`, out: out.both },
  { where: 'box', say: 'Open a third terminal the same way as the second. These commands let you look at topics without writing any code.', cmd: 'source /opt/ros/jazzy/setup.bash\nros2 topic list\nros2 topic info /distance\nros2 topic echo /distance --once', out: out.cli, note: '“Unknown topic” right after starting? ROS 2 needs a second or two to discover what is running, so try again. The long decimal is normal too: a Float32 stores 0.9 as the nearest value it can.' },
  { where: 'mac', say: 'Finished for today? Press Ctrl+C, type exit, then stop the container. Your code stays on your Mac.', cmd: 'docker stop robot-course' },
];

window.LESSONS = window.LESSONS || {};
window.LESSONS[10] = {
  goal: 'By the end, your robot will share its distance reading with any part of the program that needs it, and stop before it hits something.',
  minutes: 60,
  needs: 'You need Lesson 9 and your container from Lesson 3.',
  scene: 'topics', chooser: true, whenTitle: 'Use a topic when',
  sceneNote: 'Time is slowed down here: on a real robot, each message usually arrives within a few milliseconds.',
  patternNote: 'Most topic code you write will be this pattern. Replace the words in capitals.',
  lineNote: 'Lesson 8 explains the package files the same way.',
  words: ['node', 'topic', 'message', 'publisher', 'subscriber', 'callback', 'queue'],
  primer: {
    py: [
      ['Function', 'def greet():', 'A named set of instructions. The indented lines below it belong to it.'],
      ['Class', 'class Robot:', 'A plan for making objects. Each object keeps its own data and has its own functions.'],
      ['self', 'self.speed = 2', 'The object itself. self.speed means “the speed that belongs to this robot”.'],
      ['Inheritance', 'class Robot(Node):', 'Robot starts with everything Node can already do, and then adds its own parts.'],
      ['Callback', 'create_timer(1.0, self.greet)', 'A function you hand over so that something else can call it later.'],
    ],
    cpp: [
      ['Type', 'float speed = 2.0f;', 'C++ needs to know what kind of value each variable holds. float is a decimal number.'],
      ['Header', '#include "rclcpp/rclcpp.hpp"', 'Loads the list of things a library offers.'],
      ['Class', 'class Robot : public rclcpp::Node', 'A plan for making objects. This one starts with everything Node can already do.'],
      ['Shared pointer', 'std::make_shared<Robot>()', 'Creates an object and deletes it when nobody uses it any more. Use -> to reach inside.'],
      ['Lambda', '[this]() {greet();}', 'A small unnamed function that you hand over so something else can call it later.'],
      ['Compiling', 'colcon build', 'Turns your text into a program. After each change to C++ code, you build again.'],
    ],
  },
  problem: `<p>Your robot has a distance sensor. The screen wants the reading. The safety code wants it. Next month, the navigation code will want it too.</p>
    <p>The obvious solution is for the sensor code to call each of them, one after another. Now the sensor has to know about every other part. Adding a part means editing the sensor. If the screen freezes, the sensor waits for it, and <strong>the safety code hears about the wall too late</strong>.</p>
    <p>You need the sensor to say its reading once, without knowing who is listening.</p>`,
  analogy: `<p>A topic works like a radio station. The presenter speaks on one frequency. Anyone tuned to that frequency hears it. The presenter does not know who is listening, and does not stop if nobody is.</p>
    <p>The <b class="c-node">presenter</b> is a publisher. The <b class="c-topic">frequency</b> is the topic name. Each <b class="c-node">radio</b> is a subscriber.</p>`,
  breaks: 'A radio plays sound the moment it arrives. A subscriber has a queue, so messages can wait a short time. Also, a radio frequency has one station, while several nodes can publish on the same topic.',
  use: ['Data flows continuously: sensor readings, camera images, speed, position.', 'More than one part of the robot may want it.', 'The sender does not need a reply.'],
  avoid: ['You need an answer, such as “did the gripper close?” Use a service.', 'The job takes a while and you want progress, such as “drive to the kitchen”. Use an action.', 'It is a setting that rarely changes, such as the maximum speed. Use a parameter.'],
  mistake: 'Beginners often publish a command such as “take a photo” on a topic. If the camera node has not started yet, the message is lost and nobody tells you. Use a service, because it gives you an answer.',
  tree: {
    py: [
      [0, 'robot_ws/', '', 'Your workspace: one folder for all your ROS 2 work.'],
      [1, 'src/', '', 'The code you write. You only ever edit files in here.'],
      [2, 'robot_topics/', 'new', 'Your package: a folder that ROS 2 can build and run.'],
      [3, 'package.xml', 'changed', 'The package’s name, licence, and the other packages it needs.'],
      [3, 'setup.py', 'changed', 'Tells Python how to install the package. entry_points gives each program the name you use with ros2 run.'],
      [3, 'setup.cfg', 'made', 'Puts your programs in the folder where ros2 run looks. Leave it alone.'],
      [3, 'resource/robot_topics', 'made', 'An empty marker file that lets ROS 2 find the package. Do not delete it.'],
      [3, 'robot_topics/', 'made', 'Your Python code. It has the same name as the package.'],
      [4, '__init__.py', 'made', 'An empty file that tells Python this folder can be imported.'],
      [4, 'distance_sensor.py', 'new', 'The publisher. It sends a pretend distance twice a second.'],
      [4, 'obstacle_monitor.py', 'new', 'The subscriber. It prints a warning when something is close.'],
      [4, 'safety_stop.py', 'new', 'Subscribes to distance and publishes stop.'],
      [3, 'test/', 'made', 'Style checks that ROS 2 adds for you. Lesson 31 covers them.'],
      [1, 'build/, install/, log/', 'made', 'Made by colcon build. Never edit these. You can delete them and build again.'],
    ],
    cpp: [
      [0, 'robot_ws/', '', 'Your workspace: one folder for all your ROS 2 work.'],
      [1, 'src/', '', 'The code you write. You only ever edit files in here.'],
      [2, 'robot_topics_cpp/', 'new', 'Your package: a folder that ROS 2 can build and run.'],
      [3, 'package.xml', 'changed', 'The package’s name, licence, and the other packages it needs.'],
      [3, 'CMakeLists.txt', 'changed', 'The build recipe. It turns each .cpp file into a program and installs it where ros2 run looks.'],
      [3, 'include/robot_topics_cpp/', 'made', 'For your own header files. This lesson does not need any.'],
      [3, 'src/', 'made', 'Your C++ code.'],
      [4, 'distance_sensor.cpp', 'new', 'The publisher. It sends a pretend distance twice a second.'],
      [4, 'obstacle_monitor.cpp', 'new', 'The subscriber. It prints a warning when something is close.'],
      [4, 'safety_stop.cpp', 'new', 'Subscribes to distance and publishes stop.'],
      [1, 'build/, install/, log/', 'made', 'Made by colcon build. Never edit these. You can delete them and build again.'],
    ],
  },
  skeleton: {
    py: { lang: 'py', code: `class MyNode(Node):

    def __init__(self):
        super().__init__('NODE_NAME')

        # To send:
        self.publisher = self.create_publisher(TYPE, 'TOPIC', 10)
        self.timer = self.create_timer(SECONDS, self.send)

        # To receive:
        self.subscription = self.create_subscription(
            TYPE, 'TOPIC', self.on_message, 10)

    def send(self):
        msg = TYPE()
        msg.data = VALUE
        self.publisher.publish(msg)

    def on_message(self, msg):
        # use msg.data here
        pass
` },
    cpp: { lang: 'cpp', code: `class MyNode : public rclcpp::Node
{
public:
  MyNode() : Node("NODE_NAME")
  {
    // To send:
    publisher_ = create_publisher<TYPE>("TOPIC", 10);
    timer_ = create_wall_timer(TIME, [this]() {send();});

    // To receive:
    subscription_ = create_subscription<TYPE>(
      "TOPIC", 10, [this](const TYPE & msg) {on_message(msg);});
  }

private:
  void send() { TYPE msg; msg.data = VALUE; publisher_->publish(msg); }
  void on_message(const TYPE & msg) { /* use msg.data here */ }

  rclcpp::Publisher<TYPE>::SharedPtr publisher_;
  rclcpp::TimerBase::SharedPtr timer_;
  rclcpp::Subscription<TYPE>::SharedPtr subscription_;
};
` },
  },
  codeNote: { py: 'Start with Python. When this makes sense, switch to C++ at the top of the page to see the same robot written the other way.', cpp: 'The idea is identical in C++. What changes: you state the type of every variable, you hold publishers and subscriptions in shared pointers, you hand over callbacks as lambdas, and you list programs in CMakeLists.txt instead of setup.py. Python and C++ nodes can talk to each other on the same topic.' },
  files, notes,
  run: {
    py: run(PKG, `ros2 pkg create --build-type ament_python --license Apache-2.0 ${PKG} --dependencies rclpy std_msgs`, out(PKG, 'True', 'False', '0.40')),
    cpp: run(CPP, `ros2 pkg create --build-type ament_cmake --license Apache-2.0 ${CPP} --dependencies rclcpp std_msgs`, out(CPP, 'true', 'false', '0.50')),
  },
  errors: [
    { msg: { py: "Package 'robot_topics' not found", cpp: "Package 'robot_topics_cpp' not found" }, cause: 'This terminal does not know about your workspace. Each new terminal starts empty.', fix: 'source /robot_ws/install/setup.bash', then: 'If it still fails, check that colcon build finished without errors.' },
    { msg: { py: 'No executable found', cpp: 'No executable found' }, cause: { py: 'The package was found, but not the program. Usually its line is missing from entry_points in setup.py, or you have not built since adding it.', cpp: 'The package was found, but not the program. Usually it is missing from install(TARGETS …) in CMakeLists.txt, or you have not built since adding it.' }, fix: 'cd /robot_ws && colcon build && source install/setup.bash' },
    { msg: { py: 'No error, but the subscriber prints nothing', cpp: 'No error, but the subscriber prints nothing' }, cause: 'The topic names do not match, or the publisher is not running. ROS 2 treats distance and distnace as two different topics, and both are allowed.', fix: 'ros2 topic info /distance', then: 'You want to see at least 1 publisher and 1 subscription. If either is 0, run ros2 topic list and look for a misspelled name.' },
  ],
  exercise: {
    task: 'Write a node called <code>speed_adviser</code>. It listens to <code>distance</code> and publishes a <code>Float32</code> on a new topic called <code>speed</code>: 0.0 when the distance is under 0.5 m, 0.2 when it is under 1 m, and 0.5 otherwise.',
    checkNote: 'Check your answer while distance_sensor is running:',
    check: 'ros2 topic echo /speed',
    hints: [
      'This node listens and speaks, so start from a copy of safety_stop. Which two names and which message type have to change?',
      'Work out the speed with if, elif and else (else if in C++). Check the smallest distance first.',
      { py: 'Add a fourth line to entry_points in setup.py. Then build again, and source again.', cpp: 'Add add_executable and ament_target_dependencies lines to CMakeLists.txt, and add the program to install(TARGETS …). Then build again.' },
    ],
    solution: {
      py: [
        { path: `src/${PKG}/${PKG}/speed_adviser.py`, lang: 'py', code: pyTop + String.raw`from std_msgs.msg import Float32


class SpeedAdviser(Node):

    def __init__(self):
        super().__init__('speed_adviser')
        self.publisher = self.create_publisher(Float32, 'speed', 10)
        self.subscription = self.create_subscription(
            Float32, 'distance', self.on_distance, 10)

    def on_distance(self, msg):
        speed = Float32()
        if msg.data < 0.5:
            speed.data = 0.0
        elif msg.data < 1.0:
            speed.data = 0.2
        else:
            speed.data = 0.5
        self.publisher.publish(speed)
        self.get_logger().info(f'{msg.data:.2f} m, speed = {speed.data:.1f}')
` + pyMain('SpeedAdviser') },
        { path: `src/${PKG}/setup.py`, lang: 'py', code: setupPy.replace("safety_stop:main',\n", "safety_stop:main',\n            'speed_adviser = robot_topics.speed_adviser:main',\n") },
      ],
      cpp: [
        { path: `src/${CPP}/src/speed_adviser.cpp`, lang: 'cpp', code: String.raw`#include <memory>

#include "rclcpp/rclcpp.hpp"
#include "std_msgs/msg/float32.hpp"

class SpeedAdviser : public rclcpp::Node
{
public:
  SpeedAdviser()
  : Node("speed_adviser")
  {
    publisher_ = create_publisher<std_msgs::msg::Float32>("speed", 10);
    subscription_ = create_subscription<std_msgs::msg::Float32>(
      "distance", 10,
      [this](const std_msgs::msg::Float32 & msg) {on_distance(msg);});
  }

private:
  void on_distance(const std_msgs::msg::Float32 & msg)
  {
    std_msgs::msg::Float32 speed;
    if (msg.data < 0.5f) {
      speed.data = 0.0f;
    } else if (msg.data < 1.0f) {
      speed.data = 0.2f;
    } else {
      speed.data = 0.5f;
    }
    publisher_->publish(speed);
    RCLCPP_INFO(get_logger(), "%.2f m, speed = %.1f", msg.data, speed.data);
  }

  rclcpp::Publisher<std_msgs::msg::Float32>::SharedPtr publisher_;
  rclcpp::Subscription<std_msgs::msg::Float32>::SharedPtr subscription_;
};
` + cppMain('SpeedAdviser') },
        { path: `src/${CPP}/CMakeLists.txt`, lang: 'cmake', code: cmake
          .replace('install(TARGETS', 'add_executable(speed_adviser src/speed_adviser.cpp)\nament_target_dependencies(speed_adviser rclcpp std_msgs)\n\ninstall(TARGETS')
          .replace('  safety_stop\n', '  safety_stop\n  speed_adviser\n') },
      ],
    },
  },
  quiz: [
    { q: 'distance_sensor is publishing, and no other node is running. What happens?', a: [
      ['It waits until a subscriber appears.', 'A publisher never waits for listeners. That is what keeps it independent of the other parts.'],
      ['It keeps publishing, and nobody receives the messages.', 'Yes. The publisher neither knows nor cares whether anyone is listening.', 1],
      ['It stops with an error.', 'Having no subscribers is completely normal, so there is no error.'],
    ] },
    { q: 'Your subscriber listens to “distnace”, but the publisher uses “distance”. What do you see?', a: [
      ['An error that names the wrong topic.', 'ROS 2 cannot know that it is a typing mistake. Any name is allowed.'],
      ['ROS 2 corrects the name.', 'Names must match exactly. ROS 2 never guesses.'],
      ['No error, and no messages.', 'Yes. This is why ros2 topic list and ros2 topic info are the first things to check.', 1],
    ] },
    { q: 'You want to ask the robot “is your battery healthy?” and wait for the answer. What fits best?', a: [
      ['A topic, because it is fast.', 'Speed is not the issue. A topic goes one way and has no built-in reply.'],
      ['A service, because you need one answer to one question.', 'Yes. A service is a request with a reply. Lesson 12 covers it.', 1],
      ['An action, because the battery changes over time.', 'An action suits long jobs with progress. This question is answered at once.'],
    ] },
  ],
  sources: [
    ['Python publisher and subscriber (ROS 2 Jazzy docs)', 'https://docs.ros.org/en/jazzy/Tutorials/Beginner-Client-Libraries/Writing-A-Simple-Py-Publisher-And-Subscriber.html'],
    ['C++ publisher and subscriber (ROS 2 Jazzy docs)', 'https://docs.ros.org/en/jazzy/Tutorials/Beginner-Client-Libraries/Writing-A-Simple-Cpp-Publisher-And-Subscriber.html'],
    ['Understanding topics (ROS 2 Jazzy docs)', 'https://docs.ros.org/en/jazzy/Tutorials/Beginner-CLI-Tools/Understanding-ROS2-Topics/Understanding-ROS2-Topics.html'],
    ['Quality of Service settings (ROS 2 Jazzy docs)', 'https://docs.ros.org/en/jazzy/Concepts/Intermediate/About-Quality-of-Service-Settings.html'],
    ['Official ros image (Docker Hub)', 'https://hub.docker.com/_/ros'],
  ],
};
}

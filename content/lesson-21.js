{
const PY = 'robot_frames', CPP = 'robot_frames_cpp', ABOUT = 'Moves the frames of a pretend robot, and asks where things are.', PROGRAMS = ['drive_circle', 'look_ahead'];
const DEPS = { py: ['rclpy', 'geometry_msgs', 'tf2_ros', 'tf2_geometry_msgs'], cpp: ['rclcpp', 'geometry_msgs', 'tf2_ros', 'tf2_geometry_msgs'] }, L = (l) => l === 'py' ? PY : CPP;
const drivePy = `import math

import rclpy
from geometry_msgs.msg import TransformStamped
from rclpy.executors import ExternalShutdownException
from rclpy.node import Node
from tf2_ros import TransformBroadcaster


class DriveCircle(Node):

    def __init__(self):
        super().__init__('drive_circle')
        self.angle = 0.0
        self.broadcaster = TransformBroadcaster(self)
        self.timer = self.create_timer(0.05, self.move)

    def move(self):
        self.angle += 0.01
        t = TransformStamped()
        t.header.stamp = self.get_clock().now().to_msg()
        t.header.frame_id = 'odom'
        t.child_frame_id = 'base_link'
        t.transform.translation.x = math.sin(self.angle)
        t.transform.translation.y = 1.0 - math.cos(self.angle)
        t.transform.rotation.z = math.sin(self.angle / 2)
        t.transform.rotation.w = math.cos(self.angle / 2)
        self.broadcaster.sendTransform(t)
` + ROS.pyMain('DriveCircle');
const aheadPy = `import rclpy
import tf2_geometry_msgs  # noqa: F401
from geometry_msgs.msg import PointStamped
from rclpy.executors import ExternalShutdownException
from rclpy.node import Node
from tf2_ros import Buffer, TransformException, TransformListener


class LookAhead(Node):

    def __init__(self):
        super().__init__('look_ahead')
        self.buffer = Buffer()
        self.listener = TransformListener(self.buffer, self)
        self.timer = self.create_timer(1.0, self.find)

    def find(self):
        seen = PointStamped()
        seen.header.frame_id = 'laser'
        seen.point.x = 1.0
        try:
            point = self.buffer.transform(seen, 'odom')
        except TransformException as problem:
            self.get_logger().warning(f'Not yet: {problem}')
            return
        self.get_logger().info(
            f'1 m ahead is x={point.point.x:.2f} y={point.point.y:.2f} in odom')
` + ROS.pyMain('LookAhead');
const driveCpp = `#include <chrono>
#include <cmath>
#include <memory>

#include "geometry_msgs/msg/transform_stamped.hpp"
#include "rclcpp/rclcpp.hpp"
#include "tf2_ros/transform_broadcaster.h"

using namespace std::chrono_literals;

class DriveCircle : public rclcpp::Node
{
public:
  DriveCircle()
  : Node("drive_circle"), broadcaster_(*this)
  {
    timer_ = create_wall_timer(50ms, [this]() {move();});
  }

private:
  void move()
  {
    angle_ += 0.01;
    geometry_msgs::msg::TransformStamped t;
    t.header.stamp = now();
    t.header.frame_id = "odom";
    t.child_frame_id = "base_link";
    t.transform.translation.x = std::sin(angle_);
    t.transform.translation.y = 1.0 - std::cos(angle_);
    t.transform.rotation.z = std::sin(angle_ / 2);
    t.transform.rotation.w = std::cos(angle_ / 2);
    broadcaster_.sendTransform(t);
  }

  tf2_ros::TransformBroadcaster broadcaster_;
  rclcpp::TimerBase::SharedPtr timer_;
  double angle_ = 0.0;
};
` + ROS.cppMain('DriveCircle');
const aheadCpp = `#include <chrono>
#include <memory>

#include "geometry_msgs/msg/point_stamped.hpp"
#include "rclcpp/rclcpp.hpp"
#include "tf2_geometry_msgs/tf2_geometry_msgs.hpp"
#include "tf2_ros/buffer.h"
#include "tf2_ros/transform_listener.h"

using namespace std::chrono_literals;

class LookAhead : public rclcpp::Node
{
public:
  LookAhead()
  : Node("look_ahead"), buffer_(get_clock()), listener_(buffer_)
  {
    timer_ = create_wall_timer(1s, [this]() {find();});
  }

private:
  void find()
  {
    geometry_msgs::msg::PointStamped seen;
    seen.header.frame_id = "laser";
    seen.point.x = 1.0;
    try {
      const auto point = buffer_.transform(seen, "odom");
      RCLCPP_INFO(get_logger(), "1 m ahead is x=%.2f y=%.2f in odom", point.point.x, point.point.y);
    } catch (const tf2::TransformException & problem) {
      RCLCPP_WARN(get_logger(), "Not yet: %s", problem.what());
    }
  }

  tf2_ros::Buffer buffer_;
  tf2_ros::TransformListener listener_;
  rclcpp::TimerBase::SharedPtr timer_;
};
` + ROS.cppMain('LookAhead');

LESSONS[21] = {
  goal: 'By the end, you will ask ROS 2 “where is this thing?”, and get the answer from the point of view of any part of the robot.',
  minutes: 75,
  needs: 'You need Lessons 10 and 20.',
  words: ['frame', 'transform', 'radian', 'odometry', 'lidar', 'node'],
  scene: 'frames', whenTitle: 'Use TF2 when',
  sceneNote: 'The slider turns the robot.',
  problem: `<p>The laser scanner says: there is something 1.0 metre ahead. Ahead of <strong>what</strong>? The scanner sits 10 centimetres in front of the middle of the robot. The robot itself stands somewhere in the room, and it is turned to the left.</p>
    <p>To know where the thing is in the room, you have to add, turn and add again. With an arm, a camera and a gripper, there are twenty such steps, and they change all the time. If you do this by hand, one wrong sign sends the robot into the wall.</p>`,
  analogy: `<p>You are on a train and call a friend: “My bag is one metre to my left.” Your friend at the station needs two more facts: where you sit in the train, and where the train is. Each fact is simple. Only the chain gives the answer.</p>
    <p>Each point of view is a <strong>frame</strong>: you, the train, the station. Each fact is a <strong>transform</strong>. <strong>TF2</strong> is the part of ROS 2 that collects all these facts and works out the chain for you.</p>`,
  breaks: 'Your friend only needs an answer for this moment. TF2 also remembers the last ten seconds. That matters, because a measurement is a little old when it arrives, and the robot has moved on since then.',
  use: ['A sensor is not in the middle of the robot. That is nearly always the case.', 'You want to know where something is in the room, and not only where it is for the robot.', 'Several nodes need the same positions. They all ask TF2, and nobody calculates twice.'],
  avoid: ['The value has no position, such as a battery level.', 'Both values are already in the same frame. Then you can simply subtract them.'],
  mistake: 'Many beginners add the 10 centimetres in their own code. It works until someone moves the scanner. Say it <strong>once</strong>, as a transform, and let every program ask for it.',
  tree: {
    py: [
      [0, 'robot_ws/src/', '', 'All your packages live here.'], [1, `${PY}/`, 'new', 'The package for this lesson.'],
      [2, `${PY}/drive_circle.py`, 'new', 'Says where the pretend robot is, 20 times a second.'], [2, `${PY}/look_ahead.py`, 'new', 'Asks where a point is in the room.'],
      [2, 'setup.py', 'changed', 'Names both programs.'], [2, 'package.xml', 'changed', 'Lists the TF2 packages.'],
    ],
    cpp: [
      [0, 'robot_ws/src/', '', 'All your packages live here.'], [1, `${CPP}/`, 'new', 'The package for this lesson.'],
      [2, 'src/drive_circle.cpp', 'new', 'Says where the pretend robot is, 20 times a second.'], [2, 'src/look_ahead.cpp', 'new', 'Asks where a point is in the room.'],
      [2, 'CMakeLists.txt', 'changed', 'Builds both programs.'], [2, 'package.xml', 'changed', 'Lists the TF2 packages.'],
    ],
  },
  patternNote: 'One side says where a frame is. The other side asks. They never talk to each other directly.',
  skeleton: {
    py: { lang: 'py', code: `# say where a frame is
t = TransformStamped()
t.header.stamp = self.get_clock().now().to_msg()
t.header.frame_id = 'PARENT'
t.child_frame_id = 'CHILD'
t.transform.translation.x = METRES
self.broadcaster.sendTransform(t)

# ask
try:
    answer = self.buffer.transform(SOMETHING_WITH_A_HEADER, 'TARGET_FRAME')
except TransformException as problem:
    self.get_logger().warning(f'{problem}')
` },
    cpp: { lang: 'cpp', code: `// say where a frame is
geometry_msgs::msg::TransformStamped t;
t.header.stamp = now();
t.header.frame_id = "PARENT";
t.child_frame_id = "CHILD";
t.transform.translation.x = METRES;
broadcaster_.sendTransform(t);

// ask
try {
  const auto answer = buffer_.transform(SOMETHING_WITH_A_HEADER, "TARGET_FRAME");
} catch (const tf2::TransformException & problem) {
  RCLCPP_WARN(get_logger(), "%s", problem.what());
}
` },
  },
  codeNote: 'There are three frames in a row. odom is the place where the robot started, base_link is the middle of the robot, and laser is the scanner. ROS 2 always means the same directions: x points forward, y points left, z points up.',
  lineNote: 'Lesson 8 explains the package files the same way.',
  files: {
    py: [{ path: `~/robot_ws/src/${PY}/${PY}/drive_circle.py`, lang: 'py', role: 'The pretend robot', code: drivePy }, { path: `~/robot_ws/src/${PY}/${PY}/look_ahead.py`, lang: 'py', role: 'The one who asks', code: aheadPy }, ...ROS.extras('py', PY, ABOUT, PROGRAMS, DEPS.py)],
    cpp: [{ path: `~/robot_ws/src/${CPP}/src/drive_circle.cpp`, lang: 'cpp', role: 'The pretend robot', code: driveCpp }, { path: `~/robot_ws/src/${CPP}/src/look_ahead.cpp`, lang: 'cpp', role: 'The one who asks', code: aheadCpp }, ...ROS.extras('cpp', CPP, ABOUT, PROGRAMS, DEPS.cpp)],
  },
  notes: {
    py: [
      ['import math', 'Loads sine and cosine, which turn an angle into directions.', 'NameError: math is not defined.'],
      ['from geometry_msgs.msg import TransformStamped', 'Brings in the message for one step from frame to frame, with a time on it.', 'NameError: TransformStamped is not defined.'],
      ['from tf2_ros import TransformBroadcaster', 'Brings in the helper that tells everyone about a frame.', 'NameError: TransformBroadcaster is not defined.'],
      ['self.angle = 0.0', 'How far along the circle the robot is, in radians.', 'The first call of move fails with an AttributeError.'],
      ['self.broadcaster = ', 'Creates the helper. It publishes on the topic /tf.', 'There is nothing to send with.'],
      ['self.timer = self.create_timer(0.05', 'Calls move 20 times a second.', 'The robot never says where it is.'],
      ['def move', 'The callback that the timer runs.', 'The create_timer line fails.'],
      ['self.angle += ', 'Moves the robot on by a small piece of the circle.', 'The robot stands still.'],
      ['t = TransformStamped', 'Takes an empty transform.', 'There is nothing to fill in.'],
      ['t.header.stamp', 'When is this true? TF2 needs the time, because the robot moves.', 'The time is 0, and nobody can use the transform for a measurement of today.'],
      ['t.header.frame_id', 'The frame we start from: odom, the place where the robot began.', 'TF2 refuses the transform, because the name is empty.'],
      ['t.child_frame_id', 'The frame we describe: base_link, the middle of the robot.', 'TF2 refuses the transform, because the name is empty.'],
      ['t.transform.translation.x', 'How far forward the robot is, in metres. On a circle, that is the sine of the angle.', 'The robot only moves sideways.'],
      ['t.transform.translation.y', 'How far to the left the robot is, in metres.', 'The robot only moves forwards and back.'],
      ['t.transform.rotation.z', 'First half of the direction. ROS 2 stores a direction as four numbers, called a quaternion. For a turn on the floor, only z and w are needed.', 'The robot moves, but never turns.'],
      ['t.transform.rotation.w', 'Second half of the direction. Both halves use half of the angle.', 'TF2 refuses the transform, because the four numbers no longer fit together.'],
      ['self.broadcaster.sendTransform', 'Tells everyone.', 'Nobody knows where the robot is.'],
      ['import tf2_geometry_msgs', 'Teaches TF2 how to handle points. You never use the name yourself. The comment tells the code checker that this is on purpose.', 'transform fails, because the type PointStamped is not known to it.'],
      ['from geometry_msgs.msg import PointStamped', 'Brings in a point that knows its frame.', 'NameError: PointStamped is not defined.'],
      ['from tf2_ros import Buffer', 'Brings in the memory, the listener, and the error for “I do not know”.', 'NameError in the lines that use them.'],
      ['self.buffer = ', 'The memory. It keeps the transforms of the last ten seconds.', 'The listener has nowhere to put what it hears.'],
      ['self.listener = ', 'Listens to /tf and /tf_static, and fills the memory.', 'The memory stays empty, and each question fails.'],
      ['self.timer = self.create_timer(1.0', 'Asks once a second.', 'Nobody ever asks.'],
      ['def find', 'The callback that the timer runs.', 'The create_timer line fails.'],
      ['seen = PointStamped', 'A pretend measurement.', 'There is nothing to ask about.'],
      ['seen.header.frame_id', 'Says who measured it: the laser.', 'TF2 does not know where to start.'],
      ['seen.point.x = 1.0', 'One metre in front of the laser.', 'You ask about the laser itself.'],
      ['point = self.buffer', 'The question: where is this point, seen from odom? As the stamp of the point is empty, TF2 takes the newest transforms.', 'There is no answer to print.'],
      ['except TransformException', 'TF2 may not know the answer yet, for example in the first moment.', 'The program stops with an error if a frame is missing.'],
      ["self.get_logger().warning", 'Prints the reason. TF2 explains quite well what is missing.', 'You do not know why there is no answer.'],
      ['return', 'Gives up for now. In a second, we ask again.', 'The next line fails, because there is no point.'],
      ["self.get_logger().info(", 'Prints the answer, which is on the next line.', 'You do not see the answer.'],
      ["f'1 m ahead", 'The position in odom, with two decimals.', 'Python reports a syntax error.'],
      ...ROS.notes.py,
    ],
    cpp: [
      ['#include <cmath>', 'Loads sine and cosine, which turn an angle into directions.', 'The compiler may not know std::sin.'],
      ['#include "geometry_msgs/msg/transform_stamped.hpp"', 'Loads the message for one step from frame to frame, with a time on it.', 'The compiler does not know TransformStamped.'],
      ['#include "tf2_ros/transform_broadcaster.h"', 'Loads the helper that tells everyone about a frame.', 'The compiler does not know TransformBroadcaster.'],
      ['DriveCircle()', 'The constructor: runs once when the node is created.', 'Nothing gets set up.'],
      [': Node("drive_circle"), broadcaster_', 'Gives the node its name, and gives the node to the helper, which publishes on /tf.', 'It does not compile, because both need these values.'],
      ['timer_ = create_wall_timer(50ms', 'Calls move 20 times a second.', 'The robot never says where it is.'],
      ['void move', 'The function that the timer runs.', 'The lambda has nothing to call, so it does not compile.'],
      ['angle_ += ', 'Moves the robot on by a small piece of the circle.', 'The robot stands still.'],
      ['geometry_msgs::msg::TransformStamped t', 'Takes an empty transform.', 'There is nothing to fill in.'],
      ['t.header.stamp', 'When is this true? TF2 needs the time, because the robot moves.', 'The time is 0, and nobody can use the transform for a measurement of today.'],
      ['t.header.frame_id', 'The frame we start from: odom, the place where the robot began.', 'TF2 refuses the transform, because the name is empty.'],
      ['t.child_frame_id', 'The frame we describe: base_link, the middle of the robot.', 'TF2 refuses the transform, because the name is empty.'],
      ['t.transform.translation.x', 'How far forward the robot is, in metres. On a circle, that is the sine of the angle.', 'The robot only moves sideways.'],
      ['t.transform.translation.y', 'How far to the left the robot is, in metres.', 'The robot only moves forwards and back.'],
      ['t.transform.rotation.z', 'First half of the direction. ROS 2 stores a direction as four numbers, called a quaternion. For a turn on the floor, only z and w are needed.', 'The robot moves, but never turns.'],
      ['t.transform.rotation.w', 'Second half of the direction. Both halves use half of the angle.', 'TF2 refuses the transform, because the four numbers no longer fit together.'],
      ['broadcaster_.sendTransform', 'Tells everyone.', 'Nobody knows where the robot is.'],
      ['tf2_ros::TransformBroadcaster broadcaster_', 'The helper that publishes frames.', 'It does not compile, because broadcaster_ is unknown.'],
      ['double angle_', 'How far along the circle the robot is, in radians.', 'It does not compile, because angle_ is unknown.'],
      ['#include "geometry_msgs/msg/point_stamped.hpp"', 'Loads a point that knows its frame.', 'The compiler does not know PointStamped.'],
      ['#include "tf2_geometry_msgs', 'Teaches TF2 how to handle points.', 'It does not link, because TF2 cannot handle this type.'],
      ['#include "tf2_ros/buffer.h"', 'Loads the memory for transforms.', 'The compiler does not know Buffer.'],
      ['#include "tf2_ros/transform_listener.h"', 'Loads the listener that fills the memory.', 'The compiler does not know TransformListener.'],
      ['LookAhead()', 'The constructor: runs once when the node is created.', 'Nothing gets set up.'],
      [': Node("look_ahead"), buffer_', 'Gives the node its name, the memory its clock, and the listener its memory.', 'It does not compile, because all three need these values.'],
      ['timer_ = create_wall_timer(1s', 'Asks once a second.', 'Nobody ever asks.'],
      ['void find', 'The function that the timer runs.', 'The lambda has nothing to call, so it does not compile.'],
      ['geometry_msgs::msg::PointStamped seen', 'A pretend measurement.', 'There is nothing to ask about.'],
      ['seen.header.frame_id', 'Says who measured it: the laser.', 'TF2 does not know where to start.'],
      ['seen.point.x', 'One metre in front of the laser.', 'You ask about the laser itself.'],
      ['try {', 'Starts a block that may fail.', 'It does not compile, because catch needs a try.'],
      ['const auto point', 'The question: where is this point, seen from odom? As the stamp of the point is empty, TF2 takes the newest transforms.', 'There is no answer to print.'],
      ['RCLCPP_INFO', 'Prints the position in odom, with two decimals.', 'You do not see the answer.'],
      ['} catch', 'TF2 may not know the answer yet, for example in the first moment.', 'The program stops with an error if a frame is missing.'],
      ['RCLCPP_WARN', 'Prints the reason. TF2 explains quite well what is missing.', 'You do not know why there is no answer.'],
      ['tf2_ros::Buffer buffer_', 'The memory. It keeps the transforms of the last ten seconds.', 'The listener has nowhere to put what it hears.'],
      ['tf2_ros::TransformListener listener_', 'Listens to /tf and /tf_static, and fills the memory.', 'The memory stays empty, and each question fails.'],
      ...ROS.notes.cpp,
    ],
  },
  run: Object.fromEntries(['py', 'cpp'].map((l) => [l, [
    ROS.start, ROS.create(l, L(l), DEPS[l]), ROS.paste, ROS.build(L(l)),
    { where: 'box', say: 'Start the pretend robot. It prints nothing. The & lets it run in the background.', cmd: `ros2 run ${L(l)} drive_circle &` },
    { where: 'box', say: 'Now ask. There is no answer yet, because nobody has said where the laser is.', cmd: `ros2 run ${L(l)} look_ahead`, out: l === 'py' ? '[WARN] [time] [look_ahead]: Not yet: "laser" passed to lookupTransform argument source_frame does not exist. ' : '[WARN] [time] [look_ahead]: Not yet: "laser" passed to lookupTransform argument source_frame does not exist. ' },
    ROS.another('second'),
    { where: 'box', say: 'Tell ROS 2 where the laser sits on the robot: 0.1 m forward and 0.09 m up. This never changes, so it is a static transform. You need no code for it.', cmd: 'ros2 run tf2_ros static_transform_publisher --x 0.1 --z 0.09 --frame-id base_link --child-frame-id laser', out: "from 'base_link' to 'laser'", note: 'Look at the first terminal again. Now there is an answer, and it changes, because the robot is moving:<br><code>1 m ahead is x=1.34 y=1.64 in odom</code>' },
    ROS.another('third'),
    { where: 'box', say: 'Ask without any code of your own. The first name is where you look from, and the second one is what you look for.', cmd: 'ros2 run tf2_ros tf2_echo base_link laser', out: 'At time 0.0\n- Translation: [0.100, 0.000, 0.090]\n- Rotation: in Quaternion (xyzw) [0.000, 0.000, 0.000, 1.000]\n…', note: 'Stop it with Ctrl+C.' },
    { where: 'box', say: 'Draw the whole family tree of frames. It takes about five seconds, and saves a PDF. On your Mac, you find it in the folder robot_ws.', cmd: 'cd /robot_ws\nros2 run tf2_tools view_frames', out: '[INFO] [time] [view_frames]: Listening to tf data for 5.0 seconds...\n…\n[INFO] [time] [view_frames]: Exporting graph in frames_….pdf file...' },
    { where: 'box', say: 'When you are finished, stop the pretend robot.', cmd: 'pkill -f drive_circle' },
  ]])),
  errors: [
    { msg: '"laser" passed to lookupTransform argument source_frame does not exist', cause: 'Nobody has said where this frame is. Either the program that does it is not running, or the name is spelled differently.', fix: 'ros2 run tf2_ros tf2_echo base_link laser', then: 'Start with the last step of the chain, and work your way up to odom. The first one that does not answer is the missing one.' },
    { msg: 'Could not find a connection between \'odom\' and \'laser\' because they are not part of the same tree', cause: 'Both frames exist, but there is a gap between them. Somewhere, a step is missing, or it has the wrong parent.', fix: 'cd /robot_ws\nros2 run tf2_tools view_frames', then: 'In the PDF, you see two separate trees. The missing step belongs between them.' },
    { msg: 'Lookup would require extrapolation into the future', cause: 'You ask for a moment that TF2 has not heard about yet. Often you asked for “now”, and the newest transform is a few milliseconds older.', fix: { py: "point = self.buffer.transform(\n    seen, 'odom', timeout=Duration(seconds=0.1))", cpp: 'const auto point = buffer_.transform(seen, "odom", tf2::durationFromSec(0.1));' }, lang: { py: 'py', cpp: 'cpp' }, label: 'Wait a moment for the answer', then: 'In Python, Duration comes from rclpy.duration. If you use a simulator, check that all nodes use the same clock. Lesson 26 shows how.' },
  ],
  exercise: {
    task: 'Let <code>look_ahead</code> also print how far the same point is from the middle of the robot. Before you run it, think: will this number change while the robot drives?',
    check: { py: `ros2 run ${PY} look_ahead`, cpp: `ros2 run ${CPP} look_ahead` }, checkNote: 'Keep the pretend robot and the static transform running. Build, source, and check your answer:', expect: '[INFO] [time] [look_ahead]: 1 m ahead is x=1.01 y=2.09 in odom\n[INFO] [time] [look_ahead]: From the middle of the robot: x=1.10',
    hints: ['You only need to ask the same question once more, with another target frame.', 'The middle of the robot is called base_link.', 'The number stays 1.10. The laser is screwed to the robot, so nothing changes between these two frames.'],
    solution: {
      py: [{ path: `~/robot_ws/src/${PY}/${PY}/look_ahead.py`, lang: 'py', code: aheadPy.replace("            point = self.buffer.transform(seen, 'odom')\n", "            point = self.buffer.transform(seen, 'odom')\n            near = self.buffer.transform(seen, 'base_link')\n").replace("in odom')\n", "in odom')\n        self.get_logger().info(\n            f'From the middle of the robot: x={near.point.x:.2f}')\n") }],
      cpp: [{ path: `~/robot_ws/src/${CPP}/src/look_ahead.cpp`, lang: 'cpp', code: aheadCpp.replace('      RCLCPP_INFO(', '      const auto near = buffer_.transform(seen, "base_link");\n      RCLCPP_INFO(').replace('point.point.y);\n', 'point.point.y);\n      RCLCPP_INFO(get_logger(), "From the middle of the robot: x=%.2f", near.point.x);\n') }],
    },
  },
  quiz: [
    { q: 'The laser is 0.1 m in front of base_link. It sees a wall 2.0 m ahead. How far is the wall from base_link?', a: [['1.9 m', 'The laser is already closer to the wall than the middle of the robot is.'], ['2.1 m', 'Yes. First 0.1 m to the laser, and then 2.0 m to the wall.', 1], ['2.0 m', 'That is the distance from the laser.']] },
    { q: 'Why is the transform from base_link to laser static, and the one from odom to base_link not?', a: [['The laser is screwed on, but the robot drives.', 'Yes. A static transform is sent once, and stays true.', 1], ['Static ones are more precise.', 'Both are as precise as the numbers that you put in.'], ['odom is a bigger frame.', 'Frames have no size. It only matters whether something moves.']] },
    { q: 'The robot stands at x=1 in odom and has turned left by 90 degrees. A point is 1 m ahead of it. Where is this point in odom?', a: [['x=2, y=0', 'That would be true without the turn.'], ['x=1, y=1', 'Yes. “Ahead” now points to the left of the room, which is y.', 1], ['x=1, y=-1', 'y points to the left. Turning left makes the point go to plus y.']] },
  ],
  sources: [['About TF2 (ROS 2 Jazzy docs)', 'https://docs.ros.org/en/jazzy/Concepts/Intermediate/About-Tf2.html'], ['Writing a broadcaster in Python (ROS 2 Jazzy docs)', 'https://docs.ros.org/en/jazzy/Tutorials/Intermediate/Tf2/Writing-A-Tf2-Broadcaster-Py.html'], ['Writing a listener in C++ (ROS 2 Jazzy docs)', 'https://docs.ros.org/en/jazzy/Tutorials/Intermediate/Tf2/Writing-A-Tf2-Listener-Cpp.html'], ['Debugging TF2 (ROS 2 Jazzy docs)', 'https://docs.ros.org/en/jazzy/Tutorials/Intermediate/Tf2/Debugging-Tf2-Problems.html'], ['Units and directions in ROS (REP 103)', 'https://www.ros.org/reps/rep-0103.html'], ['Names of the usual frames (REP 105)', 'https://www.ros.org/reps/rep-0105.html']],
  cheat: { title: 'Frames', rows: [['ros2 run tf2_ros tf2_echo FROM TO', 'Where is TO, seen from FROM?'], ['ros2 run tf2_tools view_frames', 'Draw the tree of all frames as a PDF'], ['ros2 run tf2_ros static_transform_publisher --x METRES --yaw RADIANS --frame-id PARENT --child-frame-id CHILD', 'Say where something is that never moves']] },
};

SCENES.frames = Story({
  label: 'A robot in a room sees a wall point one metre ahead of its laser. Step by step, the point is translated from the laser to the robot and to the room.',
  size: { wide: [960, 400], narrow: [360, 560] },
  params: [{ id: 'h', label: 'The robot is turned by', min: 0, max: 60, step: 10, value: 30, format: (v) => `${v}°` }],
  code: (p, broken, lang) => lang === 'py'
    ? ["seen.header.frame_id = 'laser'", 'seen.point.x = 1.0', broken ? '# nobody has said where the laser is' : '# base_link to laser: x = 0.1', "# odom to base_link: from the robot", "point = self.buffer.transform(seen, 'odom')"]
    : ['seen.header.frame_id = "laser";', 'seen.point.x = 1.0;', broken ? '// nobody has said where the laser is' : '// base_link to laser: x = 0.1', '// odom to base_link: from the robot', 'const auto point = buffer_.transform(seen, "odom");'],
  build(p, broken, narrow) {
    const h = p.h * Math.PI / 180, k = narrow ? 180 : 220, X0 = narrow ? 34 : 60, Y0 = narrow ? 290 : 340, P = [0.45, 0.35], W = [P[0] + 1.1 * Math.cos(h), P[1] + 1.1 * Math.sin(h)];
    const box = (r, more) => ({ t: 'box', x: r[0], y: r[1], w: r[2], h: r[3], ...more }), B = (i) => narrow ? [10, 340 + i * 72, 340, 62] : [590, 40 + i * 116, 350, 88], f = (v) => v.toFixed(2);
    const map = { t: 'fn', go: 0, a1: 1, a2: 0, a3: 0, draw(put, s, id, t, nar) {
      const S = (x, y) => [X0 + x * k, Y0 - y * k], r = [P[0] + s.go * Math.cos(h), P[1] + s.go * Math.sin(h)], b = S(...r), l = S(r[0] + 0.1 * Math.cos(h), r[1] + 0.1 * Math.sin(h)), w = S(...W);
      Rover.axes(put, '<odom', X0, Y0, 0, 46);
      Rover.text(put, 'odomt', X0 + 4, Y0 + 24, 'odom', nar);
      Rover.line(put, '<w', [S(W[0] + 0.25 * Math.sin(h), W[1] - 0.25 * Math.cos(h)), S(W[0] - 0.25 * Math.sin(h), W[1] + 0.25 * Math.cos(h))], '', 1);
      Rover.top(put, 'r', b[0], b[1], h, k, { laser: 0 });
      Rover.axes(put, 'lax', l[0], l[1], h, 24, 1, broken ? 'bad' : '');
      Rover.line(put, '<s1', [l, w], broken ? 'bad' : 't', s.a1);
      Rover.line(put, '<s3', [[X0, Y0], b], '', s.a3);
      Rover.text(put, 'bt', b[0], b[1] + 0.24 * k + 24, 'base_link', nar, '', 1, 'middle');
    } };
    const items = { map,
      l: box(B(0), { title: 'Seen from laser', sub: 'x 1.00   y 0.00', c: 'on' }), b: box(B(1), { title: 'Seen from base_link', sub: '?', c: 'dim' }), o: box(B(2), { title: 'Seen from odom, the room', sub: '?', c: 'dim' }) };
    if (broken) return { items, live: 1, breakAt: 1, steps: [
      { len: 4.5, hot: [0, 1], text: 'The laser sees a point on the wall, 1 metre straight ahead. This is only true from the point of view of the laser.', do: [] },
      { len: 6, hot: [2], text: 'Nobody has said where the laser sits on the robot. So TF2 cannot take even the first step.', do: [[0.6, 'b', { c: 'bad', sub: 'no way from laser to base_link' }]] },
      { len: 6, hot: [4], text: `TF2 does know where the robot is, and that it is turned by ${p.h} degrees. It does not help, because the chain has a gap. You get an error and no position.`, do: [[0.5, 'map', { a3: 1 }], [1, 'o', { c: 'bad', sub: 'frames are not connected' }]] }] };
    return { items, live: 2, breakAt: 1, steps: [
      { len: 4.5, hot: [0, 1], text: 'The laser sees a point on the wall, 1 metre straight ahead. This is only true from the point of view of the laser.', do: [] },
      { len: 5, hot: [2], text: 'The laser sits 0.10 m in front of the middle of the robot. Seen from there, the point is 1.10 m away.', do: [[0.6, 'b', { c: 'nd', sub: 'x 1.10   y 0.00' }]] },
      { len: 6, hot: [3, 4], text: `The robot stands at x ${f(P[0])}, y ${f(P[1])} in the room, turned by ${p.h} degrees. TF2 turns the 1.10 m by the same angle, and adds the position.`, do: [[0.5, 'map', { a3: 1 }], [1.5, 'o', { c: 'nd', sub: `x ${f(W[0])}   y ${f(W[1])}` }]] },
      { len: 7, hot: [4], text: 'The robot drives 0.40 m closer. The numbers of the laser and the robot change. The number in the room stays the same, because the wall has not moved.', do: [[0.6, 'map', { go: 0.4 }, 3], [3.6, 'l', { sub: 'x 0.60   y 0.00' }], [3.6, 'b', { sub: 'x 0.70   y 0.00' }], [3.6, 'o', { c: 'on' }]] }] };
  },
});
}

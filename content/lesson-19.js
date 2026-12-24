{
const PY = 'robot_executors', CPP = 'robot_executors_cpp', ABOUT = 'A node that does two things at once, and a camera that starts in steps.', PROGRAMS = ['busy_robot', 'camera'];
const busyPy = `import time

import rclpy
from rclpy.callback_groups import MutuallyExclusiveCallbackGroup
from rclpy.executors import ExternalShutdownException, MultiThreadedExecutor
from rclpy.node import Node


class BusyRobot(Node):

    def __init__(self):
        super().__init__('busy_robot')
        self.last = time.monotonic()
        safety = MutuallyExclusiveCallbackGroup()
        photos = MutuallyExclusiveCallbackGroup()
        self.safety_timer = self.create_timer(
            0.5, self.check, callback_group=safety)
        self.photo_timer = self.create_timer(
            4.0, self.take_photo, callback_group=photos)

    def check(self):
        now = time.monotonic()
        gap = now - self.last
        self.last = now
        if gap > 1.0:
            self.get_logger().warning(f'{gap:.1f} s without a safety check')
        else:
            self.get_logger().info('Safety check')

    def take_photo(self):
        self.get_logger().info('Photo starts')
        time.sleep(2.0)
        self.get_logger().info('Photo done')
` + ROS.pyMain('BusyRobot', "threads = node.declare_parameter('threads', 2).value\n        rclpy.spin(node, MultiThreadedExecutor(threads))");
const cameraPy = `import rclpy
from rclpy.executors import ExternalShutdownException
from rclpy.lifecycle import LifecycleNode, TransitionCallbackReturn
from std_msgs.msg import String


class Camera(LifecycleNode):

    def __init__(self):
        super().__init__('camera')

    def on_configure(self, state):
        self.publisher = self.create_publisher(String, 'photo', 10)
        self.get_logger().info('Camera found and set up')
        return TransitionCallbackReturn.SUCCESS

    def on_activate(self, state):
        self.timer = self.create_timer(1.0, self.send_photo)
        self.get_logger().info('Sending photos')
        return TransitionCallbackReturn.SUCCESS

    def on_deactivate(self, state):
        self.destroy_timer(self.timer)
        self.get_logger().info('Paused')
        return TransitionCallbackReturn.SUCCESS

    def on_cleanup(self, state):
        self.destroy_publisher(self.publisher)
        self.get_logger().info('Back to the beginning')
        return TransitionCallbackReturn.SUCCESS

    def send_photo(self):
        self.publisher.publish(String(data='photo'))
        self.get_logger().info('Photo sent')
` + ROS.pyMain('Camera');
const busyCpp = `#include <chrono>
#include <memory>
#include <thread>

#include "rclcpp/rclcpp.hpp"

using namespace std::chrono_literals;

class BusyRobot : public rclcpp::Node
{
public:
  BusyRobot()
  : Node("busy_robot")
  {
    last_ = now();
    safety_ = create_callback_group(rclcpp::CallbackGroupType::MutuallyExclusive);
    photos_ = create_callback_group(rclcpp::CallbackGroupType::MutuallyExclusive);
    safety_timer_ = create_wall_timer(500ms, [this]() {check();}, safety_);
    photo_timer_ = create_wall_timer(4s, [this]() {take_photo();}, photos_);
  }

private:
  void check()
  {
    const double gap = (now() - last_).seconds();
    last_ = now();
    if (gap > 1.0) {
      RCLCPP_WARN(get_logger(), "%.1f s without a safety check", gap);
    } else {
      RCLCPP_INFO(get_logger(), "Safety check");
    }
  }

  void take_photo()
  {
    RCLCPP_INFO(get_logger(), "Photo starts");
    std::this_thread::sleep_for(2s);
    RCLCPP_INFO(get_logger(), "Photo done");
  }

  rclcpp::Time last_;
  rclcpp::CallbackGroup::SharedPtr safety_;
  rclcpp::CallbackGroup::SharedPtr photos_;
  rclcpp::TimerBase::SharedPtr safety_timer_;
  rclcpp::TimerBase::SharedPtr photo_timer_;
};

int main(int argc, char ** argv)
{
  rclcpp::init(argc, argv);
  auto node = std::make_shared<BusyRobot>();
  const auto threads = node->declare_parameter("threads", 2);
  rclcpp::executors::MultiThreadedExecutor executor(rclcpp::ExecutorOptions(), threads);
  executor.add_node(node);
  executor.spin();
  rclcpp::shutdown();
  return 0;
}
`;
const cameraCpp = `#include <chrono>
#include <memory>

#include "rclcpp/rclcpp.hpp"
#include "rclcpp_lifecycle/lifecycle_node.hpp"
#include "std_msgs/msg/string.hpp"

using namespace std::chrono_literals;
using rclcpp_lifecycle::LifecycleNode;
using rclcpp_lifecycle::State;

class Camera : public LifecycleNode
{
public:
  Camera()
  : LifecycleNode("camera") {}

  CallbackReturn on_configure(const State &) override
  {
    publisher_ = create_publisher<std_msgs::msg::String>("photo", 10);
    RCLCPP_INFO(get_logger(), "Camera found and set up");
    return CallbackReturn::SUCCESS;
  }

  CallbackReturn on_activate(const State & state) override
  {
    LifecycleNode::on_activate(state);
    timer_ = create_wall_timer(1s, [this]() {send_photo();});
    RCLCPP_INFO(get_logger(), "Sending photos");
    return CallbackReturn::SUCCESS;
  }

  CallbackReturn on_deactivate(const State & state) override
  {
    timer_.reset();
    RCLCPP_INFO(get_logger(), "Paused");
    return LifecycleNode::on_deactivate(state);
  }

  CallbackReturn on_cleanup(const State &) override
  {
    publisher_.reset();
    RCLCPP_INFO(get_logger(), "Back to the beginning");
    return CallbackReturn::SUCCESS;
  }

private:
  void send_photo()
  {
    std_msgs::msg::String msg;
    msg.data = "photo";
    publisher_->publish(msg);
    RCLCPP_INFO(get_logger(), "Photo sent");
  }

  rclcpp_lifecycle::LifecyclePublisher<std_msgs::msg::String>::SharedPtr publisher_;
  rclcpp::TimerBase::SharedPtr timer_;
};

int main(int argc, char ** argv)
{
  rclcpp::init(argc, argv);
  auto node = std::make_shared<Camera>();
  rclcpp::spin(node->get_node_base_interface());
  rclcpp::shutdown();
  return 0;
}
`;
const L = (l) => l === 'py' ? PY : CPP, DEPS = { py: ['rclpy', 'std_msgs'], cpp: ['rclcpp', 'rclcpp_lifecycle', 'std_msgs'] };

LESSONS[19] = {
  goal: 'By the end, your robot will keep checking for danger while it takes a photo, and your camera will start working only when you say so.',
  minutes: 75,
  needs: 'You need Lessons 13 and 17.',
  words: ['executor', 'thread', 'callback group', 'callback', 'spin', 'lifecycle node'],
  scene: 'executors', whenTitle: 'Reach for these tools when',
  sceneNote: 'The slider sets how long a photo takes.',
  problem: `<p>Your robot checks for danger twice a second. It also takes a photo now and then, which takes two seconds. During those two seconds, <strong>there is no safety check</strong>, and the robot drives on blindly. There is no error message either.</p>
    <p>The second problem appears at the start. The launch file starts everything at once. The driving node begins to use the camera before the camera is ready.</p>`,
  analogy: `<p>Imagine a small shop with one person at the counter. When someone orders a coffee that takes two minutes, everyone else waits. A second person behind the counter solves it, as long as they do not both reach for the same cash register.</p>
    <p>The people are <strong>threads</strong>. The manager who hands out the work is the <strong>executor</strong>. The rule “only one at the cash register” is a <strong>callback group</strong>. And the sign on the door, “closed”, “opening soon”, “open”, is a <strong>lifecycle node</strong>.</p>`,
  breaks: 'Two people in a shop see each other and can talk. Two threads cannot. If both change the same value at the same moment, one change can get lost, and nobody notices. So give a second thread only work that is separate.',
  use: ['<b>Several threads</b>: one callback takes long, and another one must not wait.', '<b>Two callback groups</b>: these callbacks may run at the same time.', '<b>A lifecycle node</b>: the hardware needs a start in steps, or other nodes depend on it.'],
  avoid: ['All your callbacks are finished in a few milliseconds. The ordinary spin is simpler and safer.', 'You could make a separate node of the slow part. That is often the cleaner solution.', 'A lifecycle for every small node. Someone has to switch each of them on.'],
  mistake: 'Beginners switch to MultiThreadedExecutor and <strong>nothing changes</strong>. If you do not choose a group, all the callbacks of a node share one group, and in this group only one runs at a time. You need both: more threads, and separate groups.',
  tree: {
    py: [
      [0, 'robot_ws/src/', '', 'All your packages live here.'],
      [1, `${PY}/`, 'new', 'The package for this lesson.'],
      [2, `${PY}/busy_robot.py`, 'new', 'A safety check and a slow photo, in two threads.'],
      [2, `${PY}/camera.py`, 'new', 'A lifecycle node that waits for your command.'],
      [2, 'setup.py', 'changed', 'Names both programs.'],
      [2, 'package.xml', 'changed', 'Adds std_msgs.'],
    ],
    cpp: [
      [0, 'robot_ws/src/', '', 'All your packages live here.'],
      [1, `${CPP}/`, 'new', 'The package for this lesson.'],
      [2, 'src/busy_robot.cpp', 'new', 'A safety check and a slow photo, in two threads.'],
      [2, 'src/camera.cpp', 'new', 'A lifecycle node that waits for your command.'],
      [2, 'CMakeLists.txt', 'changed', 'Builds both programs.'],
      [2, 'package.xml', 'changed', 'Adds rclcpp_lifecycle and std_msgs.'],
    ],
  },
  patternNote: 'Two groups and an executor with several threads always belong together.',
  skeleton: {
    py: { lang: 'py', code: `# two things at the same time
FAST = MutuallyExclusiveCallbackGroup()
SLOW = MutuallyExclusiveCallbackGroup()
self.create_timer(SECONDS, self.QUICK_JOB, callback_group=FAST)
self.create_timer(SECONDS, self.SLOW_JOB, callback_group=SLOW)
rclpy.spin(node, MultiThreadedExecutor(2))

# a node that starts in steps
class NODE_CLASS(LifecycleNode):
    def on_configure(self, state):    # get everything ready
        return TransitionCallbackReturn.SUCCESS
    def on_activate(self, state):     # start the work
        return TransitionCallbackReturn.SUCCESS
` },
    cpp: { lang: 'cpp', code: `// two things at the same time
FAST_ = create_callback_group(rclcpp::CallbackGroupType::MutuallyExclusive);
SLOW_ = create_callback_group(rclcpp::CallbackGroupType::MutuallyExclusive);
create_wall_timer(TIME, QUICK_JOB, FAST_);
create_wall_timer(TIME, SLOW_JOB, SLOW_);
rclcpp::executors::MultiThreadedExecutor executor(rclcpp::ExecutorOptions(), 2);

// a node that starts in steps
class NODE_CLASS : public rclcpp_lifecycle::LifecycleNode
{
  CallbackReturn on_configure(const State &) override;   // get everything ready
  CallbackReturn on_activate(const State &) override;    // start the work
};
` },
  },
  codeNote: 'The photo is pretend: the node simply waits for two seconds. The number of threads is a parameter, so you can compare one with two.',
  lineNote: 'Lesson 8 explains the package files the same way.',
  files: {
    py: [
      { path: `~/robot_ws/src/${PY}/${PY}/busy_robot.py`, lang: 'py', role: 'Two threads', code: busyPy },
      { path: `~/robot_ws/src/${PY}/${PY}/camera.py`, lang: 'py', role: 'A lifecycle node', code: cameraPy },
      ...ROS.extras('py', PY, ABOUT, PROGRAMS, DEPS.py)],
    cpp: [
      { path: `~/robot_ws/src/${CPP}/src/busy_robot.cpp`, lang: 'cpp', role: 'Two threads', code: busyCpp },
      { path: `~/robot_ws/src/${CPP}/src/camera.cpp`, lang: 'cpp', role: 'A lifecycle node', code: cameraCpp },
      ...ROS.extras('cpp', CPP, ABOUT, PROGRAMS, DEPS.cpp)],
  },
  notes: {
    py: [
      ['import time', 'Loads time, for measuring and for waiting.', 'The first line that uses time fails with a NameError.'],
      ['from rclpy.callback_groups', 'Brings in a group in which only one callback runs at a time.', 'NameError in the lines that use it.'],
      ['from rclpy.executors import ExternalShutdownException, Multi', 'Brings in the shutdown signal, and an executor with several threads.', 'NameError in main.'],
      ['self.last = time', 'Remembers when the last safety check was. monotonic is a clock that never jumps.', 'The first check fails with an AttributeError.'],
      ['safety = ', 'A group for the safety check.', 'The timer below has no group to join.'],
      ['photos = ', 'A second group for the photo. Callbacks from different groups may run at the same time.', 'The timer below has no group to join.'],
      ['self.safety_timer', 'A timer for the safety check. Its details are on the next line.', 'There is no safety check.'],
      ['0.5, self.check', 'Every half second, run check, in the group safety.', 'The timer cannot be created.'],
      ['self.photo_timer', 'A timer for the photo.', 'No photos are taken.'],
      ['4.0, self.take_photo', 'Every four seconds, run take_photo, in the group photos.', 'The timer cannot be created.'],
      ['def check', 'The safety check.', 'The create_timer line fails.'],
      ['now = ', 'What time is it?', 'The next line has nothing to subtract from.'],
      ['gap = ', 'How long ago was the last check?', 'The if line has nothing to compare.'],
      ['self.last = now', 'Remembers this check for the next time.', 'The gap keeps growing, and every line becomes a warning.'],
      ['if gap', 'More than a second means that a check was late.', 'You do not notice when the robot is blind.'],
      ["self.get_logger().warning", 'Says how long the robot was blind.', 'You do not notice when the robot is blind.'],
      ["self.get_logger().info('Safety", 'All is well.', 'You do not see the checks.'],
      ['def take_photo', 'The slow job.', 'The create_timer line fails.'],
      ["self.get_logger().info('Photo starts", 'Shows when the photo begins.', 'You do not see it begin.'],
      ['time.sleep(2.0)', 'Pretends that the photo takes two seconds. This blocks its thread.', 'The photo is over at once, and there is no problem to see.'],
      ["self.get_logger().info('Photo done", 'Shows when the photo is over.', 'You do not see it end.'],
      ['threads = ', 'A parameter, as in Lesson 16: how many threads do you want?', 'The next line does not know how many.'],
      ['rclpy.spin(node, Multi', 'Keeps the node alive, with an executor that has this many threads.', 'The program ends straight away. With an ordinary spin, there is only one thread.'],
      ['from rclpy.lifecycle', 'Brings in the node with states, and the answer that each step has to give.', 'NameError: LifecycleNode is not defined.'],
      ['from std_msgs', 'Brings in String, a message with a text.', 'NameError: String is not defined.'],
      ['def on_configure', 'Runs at the step configure. Get everything ready here: open the camera, make the publisher.', 'The step succeeds without doing anything, and the camera has no publisher.'],
      ['self.publisher = ', 'Creates the publisher now, and not already at the start.', 'The first photo fails with an AttributeError.'],
      ["self.get_logger().info('Camera", 'Reports the step.', 'It works, but you do not see it.'],
      ['return TransitionCallbackReturn', 'Says that the step worked. Without this answer, the node does not change its state.', 'The step counts as an error.'],
      ['def on_activate', 'Runs at the step activate. The real work starts here.', 'The camera is active, but sends nothing.'],
      ['self.timer = ', 'From now on, a photo every second.', 'The camera is active, but sends nothing.'],
      ["self.get_logger().info('Sending", 'Reports the step.', 'It works, but you do not see it.'],
      ['def on_deactivate', 'Runs at the step deactivate: pause, but stay ready.', 'The camera is “inactive”, and still sends photos.'],
      ['self.destroy_timer', 'Stops the timer.', 'The camera is “inactive”, and still sends photos.'],
      ["self.get_logger().info('Paused", 'Reports the step.', 'It works, but you do not see it.'],
      ['def on_cleanup', 'Runs at the step cleanup: the opposite of configure.', 'The old publisher stays open.'],
      ['self.destroy_publisher', 'Closes the publisher.', 'The old publisher stays open.'],
      ["self.get_logger().info('Back", 'Reports the step.', 'It works, but you do not see it.'],
      ['def send_photo', 'The callback that the timer runs.', 'The step activate fails.'],
      ['self.publisher.publish', 'Sends a pretend photo.', 'Nobody receives anything.'],
      ["self.get_logger().info('Photo sent", 'Shows that a photo went out.', 'It works, but you do not see it.'],
      ...ROS.notes.py,
    ],
    cpp: [
      ['BusyRobot()', 'The constructor: runs once when the node is created.', 'Nothing gets set up.'],
      ['last_ = now()', 'Remembers when the last safety check was.', 'The first gap is wrong, or the program stops because the two clocks do not match.'],
      ['safety_ = ', 'A group for the safety check. In a group of this kind, only one callback runs at a time.', 'The timer joins the shared group of the node instead.'],
      ['photos_ = ', 'A second group for the photo. Callbacks from different groups may run at the same time.', 'The timer joins the shared group of the node instead.'],
      ['safety_timer_ = ', 'Every half second, run check, in the group safety_.', 'There is no safety check.'],
      ['photo_timer_ = ', 'Every four seconds, run take_photo, in the group photos_.', 'No photos are taken.'],
      ['void check', 'The safety check.', 'The lambda has nothing to call, so it does not compile.'],
      ['const double gap', 'How long ago was the last check, in seconds?', 'It does not compile, because gap is unknown.'],
      ['if (gap', 'More than a second means that a check was late.', 'You do not notice when the robot is blind.'],
      ['RCLCPP_WARN', 'Says how long the robot was blind.', 'You do not notice when the robot is blind.'],
      ['RCLCPP_INFO(get_logger(), "Safety', 'All is well.', 'You do not see the checks.'],
      ['void take_photo', 'The slow job.', 'The lambda has nothing to call, so it does not compile.'],
      ['RCLCPP_INFO(get_logger(), "Photo starts', 'Shows when the photo begins.', 'You do not see it begin.'],
      ['std::this_thread', 'Pretends that the photo takes two seconds. This blocks its thread.', 'The photo is over at once, and there is no problem to see.'],
      ['RCLCPP_INFO(get_logger(), "Photo done', 'Shows when the photo is over.', 'You do not see it end.'],
      ['rclcpp::Time last_', 'The time of the last check.', 'It does not compile, because last_ is unknown.'],
      ['rclcpp::CallbackGroup::SharedPtr', 'Holds a group. ROS 2 does not hold on to it for you.', 'It does not compile. If you kept the group only inside the constructor, its timer would never fire.'],
      ['auto node', 'Creates your node, and gives it a name for the lines below.', 'There is a class but no actual node.'],
      ['const auto threads', 'A parameter, as in Lesson 16: how many threads do you want?', 'The next line does not know how many.'],
      ['rclcpp::executors', 'Makes an executor with this many threads. The first input means “the usual options”.', 'There is nothing to run your callbacks.'],
      ['executor.add_node', 'Gives your node to the executor.', 'The program runs, but no callback ever does.'],
      ['executor.spin', 'Keeps the program alive and hands out the work.', 'The program ends straight away.'],
      ['#include "rclcpp_lifecycle', 'Loads the node with states. It is a package of its own.', 'The compiler does not know LifecycleNode.'],
      ['#include "std_msgs', 'Loads String, a message with a text.', 'The compiler does not know String.'],
      ['using rclcpp_lifecycle', 'Lets you write the short name.', 'You have to write the long name everywhere.'],
      ['Camera()', 'The constructor. It does almost nothing, because the work comes later, step by step.', 'The node has no name, so it does not compile.'],
      [': LifecycleNode(', 'Runs the setup of LifecycleNode and gives the node its name.', 'It does not compile, because the node needs a name.'],
      ['CallbackReturn on_configure', 'Runs at the step configure. Get everything ready here: open the camera, make the publisher.', 'The step succeeds without doing anything, and the camera has no publisher.'],
      ['publisher_ = ', 'Creates the publisher now, and not already at the start.', 'The program crashes when it sends the first photo.'],
      ['RCLCPP_INFO(get_logger(), "Camera', 'Reports the step.', 'It works, but you do not see it.'],
      ['return CallbackReturn', 'Says that the step worked.', 'The node does not know whether it may change its state.'],
      ['CallbackReturn on_activate', 'Runs at the step activate. The real work starts here.', 'The camera is active, but sends nothing.'],
      ['LifecycleNode::on_activate', 'Switches on the publisher. In a C++ lifecycle node, publishers have a switch of their own.', 'Each photo is thrown away, with a warning that the publisher is not activated.'],
      ['timer_ = ', 'From now on, a photo every second.', 'The camera is active, but sends nothing.'],
      ['RCLCPP_INFO(get_logger(), "Sending', 'Reports the step.', 'It works, but you do not see it.'],
      ['CallbackReturn on_deactivate', 'Runs at the step deactivate: pause, but stay ready.', 'The camera is “inactive”, but its timer still runs.'],
      ['timer_.reset', 'Stops the timer by deleting it.', 'The timer still runs, and each photo is thrown away with a warning.'],
      ['RCLCPP_INFO(get_logger(), "Paused', 'Reports the step.', 'It works, but you do not see it.'],
      ['return LifecycleNode::on_deactivate', 'Switches off the publisher, and says that the step worked.', 'The node does not know whether it may change its state.'],
      ['CallbackReturn on_cleanup', 'Runs at the step cleanup: the opposite of configure.', 'The old publisher stays open.'],
      ['publisher_.reset', 'Closes the publisher.', 'The old publisher stays open.'],
      ['RCLCPP_INFO(get_logger(), "Back', 'Reports the step.', 'It works, but you do not see it.'],
      ['void send_photo', 'The function that the timer runs.', 'The lambda has nothing to call, so it does not compile.'],
      ['std_msgs::msg::String msg', 'Takes an empty text message.', 'There is nothing to fill in.'],
      ['msg.data', 'Fills in a pretend photo.', 'The message is empty.'],
      ['publisher_->publish', 'Sends it.', 'Nobody receives anything.'],
      ['RCLCPP_INFO(get_logger(), "Photo sent', 'Shows that a photo went out.', 'It works, but you do not see it.'],
      ['rclcpp_lifecycle::LifecyclePublisher', 'Declares the variable that holds the publisher. This kind has a switch.', 'It does not compile, because publisher_ is unknown.'],
      ['rclcpp::spin(node->', 'Keeps the program alive. spin needs the basic part of the node, because a LifecycleNode is not an ordinary Node.', 'The program ends straight away.'],
      ...ROS.notes.cpp,
    ],
  },
  run: Object.fromEntries(['py', 'cpp'].map((l) => [l, [
    ROS.start,
    ROS.create(l, L(l), DEPS[l]),
    ROS.paste,
    ROS.build(L(l)),
    { where: 'box', say: 'First with a single thread. Watch what happens after each photo. Stop it with Ctrl+C.', cmd: `ros2 run ${L(l)} busy_robot --ros-args -p threads:=1`, out: '[INFO] [time] [busy_robot]: Safety check\n[INFO] [time] [busy_robot]: Photo starts\n[INFO] [time] [busy_robot]: Photo done\n[WARN] [time] [busy_robot]: 2.0 s without a safety check', note: 'ROS 2 also warns that MultiThreadedExecutor is used with a single thread. That is exactly what we want to try here. The gap can also be 2.5 s, depending on which timer comes first.' },
    { where: 'box', say: 'Now with two threads. The checks carry on during the photo.', cmd: `ros2 run ${L(l)} busy_robot`, out: '[INFO] [time] [busy_robot]: Photo starts\n[INFO] [time] [busy_robot]: Safety check\n[INFO] [time] [busy_robot]: Safety check\n[INFO] [time] [busy_robot]: Safety check\n[INFO] [time] [busy_robot]: Photo done' },
    { where: 'box', say: 'Stop it, and start the camera. It does nothing: it is waiting for you.', cmd: `ros2 run ${L(l)} camera` },
    ROS.another('second'),
    { where: 'box', say: 'Ask for its state, and lead it through the steps. Watch the first terminal.', cmd: 'ros2 lifecycle get /camera\nros2 lifecycle set /camera configure\nros2 lifecycle set /camera activate\nros2 lifecycle get /camera', out: 'unconfigured [1]\nTransitioning successful\nTransitioning successful\nactive [3]', note: ROS.again },
    { where: 'box', say: 'Pause it. Which steps are possible now?', cmd: 'ros2 lifecycle set /camera deactivate\nros2 lifecycle list /camera', out: 'Transitioning successful\n- cleanup [2]\n\tStart: inactive\n\tGoal: cleaningup\n- activate [3]\n\tStart: inactive\n\tGoal: activating\n- shutdown [6]\n\tStart: inactive\n\tGoal: shuttingdown' },
  ]])),
  errors: [
    { msg: 'Two threads, but the callbacks still wait for each other', cause: 'Both callbacks are in the same group. If you name no group, they share the default group of the node.', fix: { py: 'self.create_timer(4.0, self.take_photo, callback_group=photos)', cpp: 'photo_timer_ = create_wall_timer(4s, [this]() {take_photo();}, photos_);' }, lang: { py: 'py', cpp: 'cpp' }, label: 'Give the slow one its own group' },
    { msg: 'Unknown transition requested, available ones are: …', cause: 'This step is not possible in the present state. For example, you cannot activate a camera that is not configured.', fix: 'ros2 lifecycle get /camera\nros2 lifecycle list /camera', then: 'The order is configure, activate, and back again with deactivate, cleanup.' },
    { msg: 'The node is running, but its topic does not exist', cause: 'A lifecycle node that nobody has configured is quiet. This looks exactly like a fault, but it is the plan.', fix: 'ros2 lifecycle nodes\nros2 lifecycle get /camera', then: 'If you see “unconfigured”, configure it and activate it.' },
  ],
  exercise: {
    task: 'A real camera can be unplugged. Add a parameter called <code>connected</code>, which is true by default. If it is false, the step configure should fail with the log line <code>No camera found</code>, and the node should stay unconfigured.',
    check: 'ros2 param set /camera connected false\nros2 lifecycle set /camera configure\nros2 lifecycle get /camera', checkNote: 'Build, source, restart the camera, and check in the second terminal:', expect: 'Set parameter successful\nTransitioning failed\nunconfigured [1]',
    hints: ['Declare the parameter when the node is created. Read it when the step runs, not earlier.', { py: 'Besides SUCCESS there is TransitionCallbackReturn.FAILURE.', cpp: 'Besides SUCCESS there is CallbackReturn::FAILURE.' }, 'Return the failure before you create the publisher.'],
    solution: {
      py: [{ path: `~/robot_ws/src/${PY}/${PY}/camera.py`, lang: 'py', code: cameraPy.replace("        super().__init__('camera')\n", "        super().__init__('camera')\n        self.declare_parameter('connected', True)\n").replace('        self.publisher = ', "        if not self.get_parameter('connected').value:\n            self.get_logger().error('No camera found')\n            return TransitionCallbackReturn.FAILURE\n        self.publisher = ") }],
      cpp: [{ path: `~/robot_ws/src/${CPP}/src/camera.cpp`, lang: 'cpp', code: cameraCpp.replace('  : LifecycleNode("camera") {}', '  : LifecycleNode("camera")\n  {\n    declare_parameter("connected", true);\n  }').replace('    publisher_ = create', '    if (!get_parameter("connected").as_bool()) {\n      RCLCPP_ERROR(get_logger(), "No camera found");\n      return CallbackReturn::FAILURE;\n    }\n    publisher_ = create') }],
    },
  },
  quiz: [
    { q: 'You have four threads, but all the callbacks are in one mutually exclusive group. How many run at the same time?', a: [['Four', 'The threads are there, but the rule of the group holds them back.'], ['One', 'Yes. Mutually exclusive means: only one after another.', 1], ['Two', 'The number of threads does not matter here. The group allows only one.']] },
    { q: 'Two threads both add 1 to the same counter. What can go wrong?', a: [['One of the two additions can get lost.', 'Yes. Both read the old value, and both write the same new one. Put such callbacks into one group.', 1], ['Nothing, computers can count.', 'Reading, adding and writing are separate steps, and the other thread can come in between.'], ['The node gets slower.', 'It may, but the wrong result is the real problem.']] },
    { q: 'What is the difference between unconfigured and inactive?', a: [['None. In both, the node does no work.', 'Both are quiet, but only one of them is ready.'], ['An inactive node has everything ready and only waits for the start.', 'Yes. That is why it can start working at once.', 1], ['An unconfigured node has crashed.', 'It is running fine. It just has not been told to get ready.']] },
  ],
  sources: [['About executors (ROS 2 Jazzy docs)', 'https://docs.ros.org/en/jazzy/Concepts/Intermediate/About-Executors.html'], ['Using callback groups (ROS 2 Jazzy docs)', 'https://docs.ros.org/en/jazzy/How-To-Guides/Using-callback-groups.html'], ['Managed nodes, also called lifecycle nodes (ROS 2 Jazzy docs)', 'https://docs.ros.org/en/jazzy/Tutorials/Demos/Managed-Nodes.html']],
  cheat: { title: 'Lifecycle nodes', rows: [['ros2 lifecycle nodes', 'Which nodes have states?'], ['ros2 lifecycle get /NODE', 'Which state is it in?'], ['ros2 lifecycle set /NODE configure', 'Take a step. Others: activate, deactivate, cleanup, shutdown'], ['ros2 lifecycle list /NODE', 'Which steps are possible now?']] },
};

SCENES.executors = Story({
  label: 'A safety check runs every half second while a photo is taken. With one thread, the checks have to wait. With two threads, they carry on.',
  size: { wide: [960, 350], narrow: [360, 470] },
  params: [{ id: 'd', label: 'A photo takes', min: 1, max: 4, step: 1, value: 2, format: (v) => `${v} s` }],
  code: (p, broken, lang) => lang === 'py'
    ? ['self.create_timer(0.5, self.check, callback_group=safety)', 'self.create_timer(4.0, self.take_photo, callback_group=photos)', '', 'def take_photo(self):', `    time.sleep(${p.d}.0)`, '', broken ? 'rclpy.spin(node)      # one thread' : 'rclpy.spin(node, MultiThreadedExecutor(2))']
    : ['create_wall_timer(500ms, [this]() {check();}, safety_);', 'create_wall_timer(4s, [this]() {take_photo();}, photos_);', '', 'void take_photo() {', `  std::this_thread::sleep_for(${p.d}s); }`, '', broken ? 'rclcpp::spin(node);      // one thread' : 'MultiThreadedExecutor executor(ExecutorOptions(), 2);'],
  build(p, broken, narrow) {
    const box = (r, more) => ({ t: 'box', x: r[0], y: r[1], w: r[2], h: r[3], ...more }), d = p.d;
    // the time axis runs from 0 to 6 seconds; the photo starts at 1
    const X0 = narrow ? 22 : 210, X1 = narrow ? 338 : 930, at = (s) => X0 + (X1 - X0) * s / 6, y = narrow ? [128, 250] : [92, 200], h = narrow ? 40 : 48, w = narrow ? 13 : 24;
    const items = {
      a: narrow ? { t: 'txt', c: 'strong', a: 'start', x: 10, y: y[0] - 16, text: 'Thread 1' } : box([16, y[0] - 8, 160, 64], { title: 'Thread 1', sub: broken ? 'does everything' : 'safety checks' }),
      b: narrow ? { t: 'txt', c: 'strong', a: 'start', x: 10, y: y[1] - 16, text: 'Thread 2', o: broken ? 0 : 1 } : box([16, y[1] - 8, 160, 64], { title: 'Thread 2', sub: 'photos', o: broken ? 0 : 1 }),
      la: { t: 'line', pts: [[X0, y[0] + h], [X1, y[0] + h]] }, lb: { t: 'line', pts: [[X0, y[1] + h], [X1, y[1] + h]], o: broken ? 0 : 1 },
      now: { t: 'line', c: 'ac', pts: [[X0, y[0] - 8], [X0, y[1] + h + 8]], o: 0 },
      photo: box([at(1) + (broken ? w / 2 + 3 : 0), y[broken ? 0 : 1], 4, h - 2], { title: '', c: 'on', o: 0 }), pt: { t: 'txt', c: 'strong', x: at(1 + d / 2) + (broken ? w / 2 : 0), y: y[broken ? 0 : 1] + h / 2 + 4, text: 'photo', o: 0 },
      head: { t: 'txt', big: 1, x: narrow ? 180 : 570, y: 34, text: 'A check is due every half second' }, note: { t: 'txt', big: 1, x: narrow ? 180 : 570, y: narrow ? 420 : 320, text: '' },
    };
    for (let s = 0; s <= 6; s++) items['s' + s] = { t: 'txt', x: at(s), y: y[1] + h + 24, text: `${s} s` };
    const tick = (s, bad) => { const id = 'c' + s; items[id] = box([at(s) - w / 2, y[0] + 6, w, h - 8], { title: '', c: bad ? 'bad' : 'nd', o: 0 }); return id; };
    const show = (from, to, delay) => { const out = []; for (let s = from; s <= to + 0.01; s += 0.5) { const wait = broken && s > 1 && s < 1 + d; if (!wait) out.push([delay + (s - from), tick(s, broken && s === 1 + d), { o: 1 }, 0.15]); } return out; };
    const end = 1 + d;
    return { items, live: 1, breakAt: 1, steps: [
      { len: 4, hot: [0], text: 'Every half second, the node checks for danger. Each blue mark is one check, and it is finished in a moment.', do: show(0, 1, 0.8) },
      { len: d + 2.5, hot: [1, 3, 4, 6], text: broken ? `At second 1, a photo starts, and it takes ${d === 1 ? 'one second' : d + ' seconds'}. The only thread is busy with it. The checks are due, but nobody runs them.` : `At second 1, a photo starts, and it takes ${d === 1 ? 'one second' : d + ' seconds'}. The second thread takes care of it, and the first one carries on with the checks.`,
        do: [[0.5, 'photo', { o: 1 }, 0.1], [0.5, 'photo', { w: at(end) - at(1) - (broken ? w : 0) - (broken ? 3 : 0) }, d], [0.8, 'pt', { o: 1 }], ...(broken ? [] : show(1.5, end, 1))] },
      { len: 6 - end + 4, hot: broken ? [6] : [0], text: broken ? `The next check comes ${d} second${d > 1 ? 's' : ''} after the last one. In that time, a robot at half a metre per second has driven ${(d * 0.5).toFixed(1)} metres without looking.` : 'The photo is done. No check was late, and the robot was never blind.', do: [...show(broken ? end : end + 0.5, 6, 0.4), [0.8, 'note', broken ? { text: `Blind for ${d} s`, c: 'bad' } : { text: 'No gap', c: 'strong' }]] },
      { len: 6, hot: [0, 1, 6], text: broken ? 'More threads alone are not enough. The two timers also need two different callback groups, or they still wait for each other.' : 'It takes both: an executor with two threads, and a callback group of its own for each timer.', do: [] },
    ] };
  },
});
}

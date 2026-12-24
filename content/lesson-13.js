{
const PY = 'robot_actions', CPP = 'robot_actions_cpp', ABOUT = 'Turns the robot to a direction and reports progress.', PROGRAMS = ['turn_server', 'turn_client'];
const serverPy = `import time

import rclpy
from rclpy.action import ActionServer, CancelResponse
from rclpy.executors import ExternalShutdownException, MultiThreadedExecutor
from rclpy.node import Node
from turtlesim.action import RotateAbsolute


class TurnServer(Node):

    def __init__(self):
        super().__init__('turn_server')
        self.heading = 0.0
        self.server = ActionServer(
            self, RotateAbsolute, 'turn', self.turn,
            cancel_callback=self.on_cancel)
        self.get_logger().info('Ready to turn')

    def on_cancel(self, goal_handle):
        self.get_logger().info('Asked to stop')
        return CancelResponse.ACCEPT

    def turn(self, goal_handle):
        start = self.heading
        target = goal_handle.request.theta
        feedback = RotateAbsolute.Feedback()
        result = RotateAbsolute.Result()
        while abs(target - self.heading) > 0.001:
            if goal_handle.is_cancel_requested:
                goal_handle.canceled()
                result.delta = self.heading - start
                return result
            step = max(-0.1, min(0.1, target - self.heading))
            self.heading += step
            feedback.remaining = target - self.heading
            goal_handle.publish_feedback(feedback)
            time.sleep(0.2)
        goal_handle.succeed()
        result.delta = self.heading - start
        self.get_logger().info(f'Facing {self.heading:.2f} rad')
        return result
` + ROS.pyMain('TurnServer', 'rclpy.spin(node, MultiThreadedExecutor())');
const clientPy = `import sys

import rclpy
from rclpy.action import ActionClient
from rclpy.executors import ExternalShutdownException
from rclpy.node import Node
from turtlesim.action import RotateAbsolute


class TurnClient(Node):

    def __init__(self):
        super().__init__('turn_client')
        self.client = ActionClient(self, RotateAbsolute, 'turn')

    def send(self, angle):
        self.get_logger().info('Looking for the server')
        self.client.wait_for_server()
        goal = RotateAbsolute.Goal()
        goal.theta = angle
        return self.client.send_goal_async(
            goal, feedback_callback=self.on_feedback)

    def on_feedback(self, msg):
        self.get_logger().info(f'{msg.feedback.remaining:.2f} rad to go')


def main():
    rclpy.init()
    node = TurnClient()
    try:
        sent = node.send(float(sys.argv[1]))
        rclpy.spin_until_future_complete(node, sent)
        goal_handle = sent.result()
        if goal_handle.accepted:
            finished = goal_handle.get_result_async()
            rclpy.spin_until_future_complete(node, finished)
            delta = finished.result().result.delta
            node.get_logger().info(f'Finished, turned {delta:.2f} rad')
        else:
            node.get_logger().warning('The server refused')
    except (KeyboardInterrupt, ExternalShutdownException):
        pass
    finally:
        node.destroy_node()
        rclpy.try_shutdown()


if __name__ == '__main__':
    main()
`;
const serverCpp = `#include <algorithm>
#include <chrono>
#include <cmath>
#include <memory>
#include <thread>

#include "rclcpp/rclcpp.hpp"
#include "rclcpp_action/rclcpp_action.hpp"
#include "turtlesim/action/rotate_absolute.hpp"

using namespace std::chrono_literals;
using turtlesim::action::RotateAbsolute;
using GoalHandle = rclcpp_action::ServerGoalHandle<RotateAbsolute>;

class TurnServer : public rclcpp::Node
{
public:
  TurnServer()
  : Node("turn_server")
  {
    server_ = rclcpp_action::create_server<RotateAbsolute>(
      this, "turn",
      [](const rclcpp_action::GoalUUID &, std::shared_ptr<const RotateAbsolute::Goal>) {
        return rclcpp_action::GoalResponse::ACCEPT_AND_EXECUTE;
      },
      [this](const std::shared_ptr<GoalHandle>) {
        RCLCPP_INFO(get_logger(), "Asked to stop");
        return rclcpp_action::CancelResponse::ACCEPT;
      },
      [this](const std::shared_ptr<GoalHandle> goal_handle) {
        std::thread([this, goal_handle]() {turn(goal_handle);}).detach();
      });
    RCLCPP_INFO(get_logger(), "Ready to turn");
  }

private:
  void turn(const std::shared_ptr<GoalHandle> goal_handle)
  {
    const float start = heading_;
    const float target = goal_handle->get_goal()->theta;
    auto feedback = std::make_shared<RotateAbsolute::Feedback>();
    auto result = std::make_shared<RotateAbsolute::Result>();
    while (rclcpp::ok() && std::abs(target - heading_) > 0.001f) {
      if (goal_handle->is_canceling()) {
        result->delta = heading_ - start;
        goal_handle->canceled(result);
        return;
      }
      heading_ += std::clamp(target - heading_, -0.1f, 0.1f);
      feedback->remaining = target - heading_;
      goal_handle->publish_feedback(feedback);
      std::this_thread::sleep_for(200ms);
    }
    if (rclcpp::ok()) {
      result->delta = heading_ - start;
      goal_handle->succeed(result);
      RCLCPP_INFO(get_logger(), "Facing %.2f rad", heading_);
    }
  }

  rclcpp_action::Server<RotateAbsolute>::SharedPtr server_;
  float heading_ = 0.0f;
};
` + ROS.cppMain('TurnServer');
const clientCpp = `#include <memory>
#include <string>

#include "rclcpp/rclcpp.hpp"
#include "rclcpp_action/rclcpp_action.hpp"
#include "turtlesim/action/rotate_absolute.hpp"

using turtlesim::action::RotateAbsolute;
using GoalHandle = rclcpp_action::ClientGoalHandle<RotateAbsolute>;

int main(int argc, char ** argv)
{
  rclcpp::init(argc, argv);
  auto node = std::make_shared<rclcpp::Node>("turn_client");
  auto client = rclcpp_action::create_client<RotateAbsolute>(node, "turn");

  RCLCPP_INFO(node->get_logger(), "Looking for the server");
  if (argc < 2 || !client->wait_for_action_server()) {
    return 1;
  }

  RotateAbsolute::Goal goal;
  goal.theta = std::stof(argv[1]);
  rclcpp_action::Client<RotateAbsolute>::SendGoalOptions options;
  options.feedback_callback =
    [node](GoalHandle::SharedPtr, const std::shared_ptr<const RotateAbsolute::Feedback> feedback) {
      RCLCPP_INFO(node->get_logger(), "%.2f rad to go", feedback->remaining);
    };

  auto sent = client->async_send_goal(goal, options);
  rclcpp::spin_until_future_complete(node, sent);
  auto goal_handle = rclcpp::ok() ? sent.get() : nullptr;
  if (goal_handle) {
    auto finished = client->async_get_result(goal_handle);
    if (rclcpp::spin_until_future_complete(node, finished) ==
      rclcpp::FutureReturnCode::SUCCESS)
    {
      const float delta = finished.get().result->delta;
      RCLCPP_INFO(node->get_logger(), "Finished, turned %.2f rad", delta);
    }
  } else {
    RCLCPP_WARN(node->get_logger(), "The server refused");
  }
  rclcpp::shutdown();
  return 0;
}
`;
const L = (l) => l === 'py' ? PY : CPP, DEPS = { py: ['rclpy', 'turtlesim'], cpp: ['rclcpp', 'rclcpp_action', 'turtlesim'] };

LESSONS[13] = {
  goal: 'By the end, you will send your robot on a long job, watch its progress, and stop it halfway.',
  minutes: 75,
  needs: 'You need Lesson 12.',
  words: ['action', 'goal', 'feedback', 'result', 'thread', 'future'],
  scene: 'actions', chooser: true, whenTitle: 'Use an action when',
  sceneNote: 'The slider sets how far the robot has to turn.',
  problem: `<p>You ask the robot to drive to the kitchen. That takes a minute. With a service, your program sits there and waits: <strong>no progress, no way to stop</strong>. When a child runs in front of the robot, you cannot take the request back.</p>
    <p>With topics you could build it yourself: one for the target, one for the progress, one for “stop”, one for “arrived”. Everyone would build it differently, and everyone would forget something.</p>`,
  analogy: `<p>An action is like ordering a pizza with tracking. You place the order, and the shop accepts it or refuses it. Then you see “in the oven” and “on its way”. At the end the pizza arrives. Until then, you can call and cancel.</p>
    <p>The order is the <strong>goal</strong>. The tracking is the <strong>feedback</strong>. The pizza is the <strong>result</strong>.</p>`,
  breaks: 'A cancelled pizza simply never comes. A robot cannot vanish halfway: it has to brake and stand safely. So cancelling is a request, and your server decides how to stop.',
  use: ['It takes longer than a second or so: drive, turn, grip, scan.', 'You want to show progress.', 'Somebody may need to stop it.'],
  avoid: ['It is finished in a moment. A service needs far less code.', 'Data that never ends, such as sensor readings. Use a topic.', 'An emergency stop. Cancelling takes several steps, so give it its own fast path that works without an action.'],
  mistake: 'Beginners write the long job in an ordinary callback and find that <strong>cancel does nothing</strong>. The node is busy turning and never hears the request. The job needs its own thread, so the node can listen at the same time.',
  tree: {
    py: [
      [0, 'robot_ws/src/', '', 'All your packages live here.'],
      [1, `${PY}/`, 'new', 'The package for this lesson.'],
      [2, `${PY}/turn_server.py`, 'new', 'The server. It turns a pretend robot step by step.'],
      [2, `${PY}/turn_client.py`, 'new', 'The client. It sends a goal and shows the progress.'],
      [2, 'setup.py', 'changed', 'Names both programs.'],
      [2, 'package.xml', 'changed', 'Adds turtlesim, which contains the action type.'],
    ],
    cpp: [
      [0, 'robot_ws/src/', '', 'All your packages live here.'],
      [1, `${CPP}/`, 'new', 'The package for this lesson.'],
      [2, 'src/turn_server.cpp', 'new', 'The server. It turns a pretend robot step by step.'],
      [2, 'src/turn_client.cpp', 'new', 'The client. It sends a goal and shows the progress.'],
      [2, 'CMakeLists.txt', 'changed', 'Builds both programs.'],
      [2, 'package.xml', 'changed', 'Adds turtlesim, which contains the action type, and rclcpp_action.'],
    ],
  },
  patternNote: 'Every action server has the same loop: check for cancel, do one small step, report.',
  skeleton: {
    py: { lang: 'py', code: `def DO_JOB(self, goal_handle):
    while not FINISHED:
        if goal_handle.is_cancel_requested:
            goal_handle.canceled()
            return TYPE.Result()
        DO_ONE_SMALL_STEP()
        goal_handle.publish_feedback(FEEDBACK)
    goal_handle.succeed()
    return RESULT
` },
    cpp: { lang: 'cpp', code: `void DO_JOB(const std::shared_ptr<GoalHandle> goal_handle)
{
  while (!FINISHED) {
    if (goal_handle->is_canceling()) {
      goal_handle->canceled(RESULT);
      return;
    }
    DO_ONE_SMALL_STEP();
    goal_handle->publish_feedback(FEEDBACK);
  }
  goal_handle->succeed(RESULT);
}
` },
  },
  codeNote: 'You need an action type, and you write your own in the next lesson. Today you borrow RotateAbsolute from turtlesim, the small practice robot that comes with ROS 2. Angles are in radians: 3.14 is half a turn.',
  lineNote: 'Lesson 8 explains the package files the same way.',
  files: {
    py: [
      { path: `~/robot_ws/src/${PY}/${PY}/turn_server.py`, lang: 'py', role: 'The server', code: serverPy },
      { path: `~/robot_ws/src/${PY}/${PY}/turn_client.py`, lang: 'py', role: 'The client', code: clientPy },
      ...ROS.extras('py', PY, ABOUT, PROGRAMS, DEPS.py)],
    cpp: [
      { path: `~/robot_ws/src/${CPP}/src/turn_server.cpp`, lang: 'cpp', role: 'The server', code: serverCpp },
      { path: `~/robot_ws/src/${CPP}/src/turn_client.cpp`, lang: 'cpp', role: 'The client', code: clientCpp },
      ...ROS.extras('cpp', CPP, ABOUT, PROGRAMS, DEPS.cpp)],
  },
  notes: {
    py: [
      ['from rclpy.action import ActionServer', 'Brings in the action server, and the answer it can give to a cancel request.', 'NameError: ActionServer is not defined.'],
      ['from rclpy.action import ActionClient', 'Brings in the action client.', 'NameError: ActionClient is not defined.'],
      ['from rclpy.executors import ExternalShutdownException, Multi', 'Brings in the shutdown signal, and an executor with several threads. An executor is the part of ROS 2 that runs your callbacks.', 'NameError in main.'],
      ['from turtlesim.action', 'Brings in RotateAbsolute. An action type has three forms: Goal, Result and Feedback.', 'NameError: RotateAbsolute is not defined.'],
      ['self.heading = 0.0', 'The direction in which the pretend robot looks, in radians.', 'turn fails with an AttributeError.'],
      ['self.server = ', 'Opens the action and keeps hold of it.', 'Clients wait forever.'],
      ["self, RotateAbsolute, 'turn', self.turn", 'The node, the type, the name, and the function that does the job.', 'The server does not know what to do.'],
      ['cancel_callback', 'The function to ask when somebody wants to cancel.', 'Every cancel request is refused, because that is the default.'],
      ["self.get_logger().info('Ready", 'Tells you that the server is running.', 'It works, but looks as if it hangs.'],
      ['def on_cancel', 'Runs when a client asks to stop.', 'The ActionServer line fails.'],
      ["self.get_logger().info('Asked", 'Shows that the request arrived.', 'You cannot see that somebody wants to stop.'],
      ['return CancelResponse.ACCEPT', 'Says yes. This only gives permission. The loop below does the stopping.', 'The server does not know whether it may stop.'],
      ['def turn', 'The job itself. goal_handle is your connection to this one goal.', 'The ActionServer line fails.'],
      ['start = ', 'Remembers where the turn began.', 'You cannot work out how far the robot turned.'],
      ['target = ', 'Reads the wanted direction out of the goal.', 'The robot does not know where to turn.'],
      ['feedback = ', 'Takes an empty feedback form.', 'You cannot report progress.'],
      ['result = ', 'Takes an empty result form.', 'There is nothing to give back at the end.'],
      ['while abs(', 'Carries on until almost there. abs removes the minus sign. Decimal numbers are rarely exact, so “almost” is good enough.', 'The robot takes a single step and stops.'],
      ['if goal_handle.is_cancel_requested', 'Asks before every step whether somebody wants to stop.', 'The robot turns to the end, whatever you do.'],
      ['goal_handle.canceled()', 'Tells the client that the goal was cancelled.', 'ROS 2 marks the goal as failed (aborted) instead of cancelled.'],
      ['result.delta = ', 'Fills in how far the robot turned.', 'The client hears that it turned 0 radians.'],
      ['return result', 'Ends the job and sends the result.', 'The server reports an error, and the client gets an empty result.'],
      ['step = ', 'One small step: at most 0.1 radians to either side, and less if the target is closer.', 'The robot does not know how far to turn.'],
      ['self.heading += step', 'Turns the pretend robot. A real one would move its wheels here.', 'It never arrives, so the loop never ends.'],
      ['feedback.remaining', 'Fills in how far it still has to go.', 'Every report says 0.'],
      ['goal_handle.publish_feedback', 'Sends the progress to the client.', 'The robot turns, but nobody hears about it.'],
      ['time.sleep(0.2)', 'Waits a moment, as a real robot would need. Sleeping is fine here, because this job has its own thread.', 'The turn is over before you can see it.'],
      ['goal_handle.succeed()', 'Marks the goal as reached.', 'ROS 2 marks the goal as failed, although the robot has arrived.'],
      ["self.get_logger().info(f'Facing", 'Prints the final direction.', 'It works, but you do not see it.'],
      ['rclpy.spin(node, Multi', 'Keeps the node alive with several threads, so it can turn and listen at the same time.', 'With an ordinary spin, cancel requests are heard only when the turn is over.'],
      ['self.client = ', 'Prepares to use the action called turn.', 'There is nothing to send a goal with.'],
      ['def send', 'Sends one goal. angle is the wanted direction.', 'main has nothing to call.'],
      ["self.get_logger().info('Looking", 'Shows what the program is doing.', 'Without a server, the program looks as if it hangs.'],
      ['self.client.wait_for_server', 'Waits until the server is running.', 'The goal may be sent to nobody.'],
      ['goal = ', 'Takes an empty goal form.', 'There is nothing to send.'],
      ['goal.theta', 'Fills in the wanted direction.', 'The goal is always 0.'],
      ['return self.client.send_goal_async', 'Sends the goal and returns at once. You get a future for the answer “accepted” or “refused”.', 'The goal is never sent.'],
      ['goal, feedback_callback', 'The goal, and the function to call for each progress report.', 'You see no progress.'],
      ['def on_feedback', 'Runs for each progress report.', 'The line above fails.'],
      ["self.get_logger().info(f'{msg", 'Prints what is left. The form is inside msg.feedback.', 'You see no progress.'],
      ['sent = ', 'Sends the number you typed after the program name.', 'Nothing is sent.'],
      ['rclpy.spin_until_future_complete(node, sent', 'First wait: until the server says yes or no.', 'sent.result() is still empty.'],
      ['goal_handle = ', 'Your connection to this goal. You need it to ask for the result, or to cancel.', 'You cannot follow the goal.'],
      ['if goal_handle.accepted', 'Checks whether the server said yes.', 'You wait for the result of a job that never started.'],
      ['finished = ', 'Asks for the result. You get a second future.', 'You never hear how it ended.'],
      ['rclpy.spin_until_future_complete(node, finished', 'Second wait: until the job is over. Feedback arrives in the meantime.', 'finished.result() is still empty.'],
      ['delta = ', 'Reads how far the robot turned. The first result() opens the future, and .result is the form inside.', 'The next line has nothing to print.'],
      ["node.get_logger().info(f'Finished", 'Prints the result.', 'It works, but you do not see it.'],
      ["node.get_logger().warning", 'Tells you that the server said no.', 'The program ends silently.'],
      ...ROS.notes.py,
    ],
    cpp: [
      ['#include <cmath>', 'Loads mathematics, for std::abs.', 'std::abs may not work with decimal numbers.'],
      ['#include "rclcpp_action', 'Loads the part of ROS 2 that handles actions. It is a package of its own.', 'The compiler does not know rclcpp_action.'],
      ['#include "turtlesim', 'Loads RotateAbsolute. An action type has three forms: Goal, Result and Feedback.', 'The compiler does not know RotateAbsolute.'],
      ['using turtlesim', 'Lets you write RotateAbsolute instead of the long name.', 'You have to write the long name everywhere.'],
      ['using GoalHandle', 'A short name for your connection to one goal.', 'You have to write the long name everywhere.'],
      ['TurnServer()', 'The constructor: runs once when the node is created.', 'Nothing gets set up.'],
      ['server_ = ', 'Opens the action. It needs three functions: for a new goal, for a cancel request, and for the start.', 'Clients wait forever.'],
      ['this, "turn"', 'The node and the name of the action.', 'It does not compile.'],
      ['[](const rclcpp_action::GoalUUID', 'First function: a goal has arrived. Do you want it?', 'It does not compile, because all three functions are required.'],
      ['return rclcpp_action::GoalResponse', 'Says yes to every goal.', 'It does not compile, because the function has to give an answer.'],
      ['},', 'Ends this function. The next one follows.', 'It does not compile.'],
      ['[this](const std::shared_ptr<GoalHandle>) {', 'Second function: somebody wants to cancel. May they?', 'It does not compile, because all three functions are required.'],
      ['RCLCPP_INFO(get_logger(), "Asked', 'Shows that the request arrived.', 'You cannot see that somebody wants to stop.'],
      ['return rclcpp_action::CancelResponse', 'Says yes. This only gives permission. The loop below does the stopping.', 'It does not compile, because the function has to give an answer.'],
      ['[this](const std::shared_ptr<GoalHandle> goal_handle)', 'Third function: the goal was accepted, so start.', 'It does not compile, because all three functions are required.'],
      ['std::thread(', 'Runs turn in a thread of its own, and detach lets it go. The node stays free to hear a cancel request.', 'Without its own thread, the node hears nothing until the turn is over.'],
      ['});', 'Ends the last function and the create_server call.', 'The compiler expects more code and stops.'],
      ['RCLCPP_INFO(get_logger(), "Ready', 'Tells you that the server is running.', 'It works, but looks as if it hangs.'],
      ['void turn', 'The job itself. goal_handle is your connection to this one goal.', 'The thread has nothing to run, so it does not compile.'],
      ['const float start', 'Remembers where the turn began.', 'You cannot work out how far the robot turned.'],
      ['const float target', 'Reads the wanted direction out of the goal.', 'The robot does not know where to turn.'],
      ['auto feedback', 'Takes an empty feedback form.', 'You cannot report progress.'],
      ['auto result', 'Takes an empty result form.', 'There is nothing to give back at the end.'],
      ['while (rclcpp::ok()', 'Carries on until almost there, or until you press Ctrl+C. Decimal numbers are rarely exact, so “almost” is good enough.', 'The robot takes a single step and stops.'],
      ['if (goal_handle->is_canceling', 'Asks before every step whether somebody wants to stop.', 'The robot turns to the end, whatever you do.'],
      ['result->delta = ', 'Fills in how far the robot turned.', 'The client hears that it turned 0 radians.'],
      ['goal_handle->canceled', 'Tells the client that the goal was cancelled, and sends the result.', 'The client hears “cancelled”, and gets an empty result.'],
      ['return;', 'Leaves the job.', 'The robot carries on turning.'],
      ['heading_ += ', 'Turns the pretend robot by one small step, at most 0.1 radians to either side. A real one would move its wheels here.', 'It never arrives, so the loop never ends.'],
      ['feedback->remaining', 'Fills in how far it still has to go.', 'Every report says 0.'],
      ['goal_handle->publish_feedback', 'Sends the progress to the client.', 'The robot turns, but nobody hears about it.'],
      ['std::this_thread', 'Waits a moment, as a real robot would need. Sleeping is fine here, because this job has its own thread.', 'The turn is over before you can see it.'],
      ['if (rclcpp::ok())', 'Reports only if ROS 2 is still running.', 'Ctrl+C in the middle of a turn may print an error.'],
      ['goal_handle->succeed', 'Marks the goal as reached, and sends the result.', 'The client hears “cancelled”, and gets an empty result.'],
      ['RCLCPP_INFO(get_logger(), "Facing', 'Prints the final direction.', 'It works, but you do not see it.'],
      ['rclcpp_action::Server<', 'Declares the variable that holds the server.', 'If nothing holds it, the action disappears at once.'],
      ['float heading_', 'The direction in which the pretend robot looks, in radians.', 'It does not compile, because heading_ is unknown.'],
      ['auto node', 'Makes a plain node. This program is too short to need its own class.', 'There is nothing to send the goal with.'],
      ['auto client', 'Prepares to use the action called turn.', 'There is nothing to send a goal with.'],
      ['RCLCPP_INFO(node->get_logger(), "Looking', 'Shows what the program is doing.', 'Without a server, the program looks as if it hangs.'],
      ['if (argc < 2', 'Stops if you typed no angle, and otherwise waits until the server is running.', 'Without an angle, the program crashes.'],
      ['return 1;', 'Ends the program. Any number other than 0 means “it did not work”.', 'The program carries on without a server.'],
      ['RotateAbsolute::Goal goal', 'Takes an empty goal form.', 'There is nothing to send.'],
      ['goal.theta', 'Turns the text you typed into a number and fills it in. stof means “string to float”.', 'The goal is always 0.'],
      ['rclcpp_action::Client<', 'Takes an empty set of options for sending.', 'You have nowhere to put your feedback function.'],
      ['options.feedback_callback', 'The function to call for each progress report. It is on the next lines.', 'You see no progress.'],
      ['[node](GoalHandle', 'A lambda that gets the goal and the feedback form.', 'It does not compile.'],
      ['RCLCPP_INFO(node->get_logger(), "%.2f rad to go', 'Prints what is left.', 'You see no progress.'],
      ['};', 'Ends the lambda.', 'The compiler expects more code and stops.'],
      ['auto sent', 'Sends the goal and returns at once. You get a future for the answer “accepted” or “refused”.', 'The goal is never sent.'],
      ['rclcpp::spin_until_future_complete(node, sent', 'First wait: until the server says yes or no.', 'The program hangs in sent.get().'],
      ['auto goal_handle', 'Your connection to this goal. It is empty if the server refused, or if you pressed Ctrl+C.', 'You cannot follow the goal.'],
      ['if (goal_handle)', 'Checks whether the server said yes.', 'The program crashes when a goal is refused.'],
      ['auto finished', 'Asks for the result. You get a second future.', 'You never hear how it ended.'],
      ['if (rclcpp::spin_until_future_complete(node, finished', 'Second wait: until the job is over. Feedback arrives in the meantime.', 'You never hear how it ended.'],
      ['rclcpp::FutureReturnCode', 'True if the result came. It is not if you pressed Ctrl+C first.', 'You might read a result that does not exist.'],
      ['const float delta', 'Reads how far the robot turned.', 'The next line has nothing to print.'],
      ['RCLCPP_INFO(node->get_logger(), "Finished', 'Prints the result.', 'It works, but you do not see it.'],
      ['RCLCPP_WARN', 'Tells you that the server said no.', 'The program ends silently.'],
      ...ROS.notes.cpp,
    ],
  },
  run: Object.fromEntries(['py', 'cpp'].map((l) => [l, [
    ROS.start,
    { where: 'box', say: 'Look at the action type first. The three parts are separated by ---: goal, result, feedback.', cmd: 'ros2 interface show turtlesim/action/RotateAbsolute', out: '# The desired heading in radians\nfloat32 theta\n---\n# The angular displacement in radians to the starting position\nfloat32 delta\n---\n# The remaining rotation in radians\nfloat32 remaining' },
    ROS.create(l, L(l), DEPS[l]),
    ROS.paste,
    ROS.build(L(l)),
    { where: 'box', say: 'Start the server and leave it running.', cmd: `ros2 run ${L(l)} turn_server`, out: '[INFO] [time] [turn_server]: Ready to turn' },
    ROS.another('second'),
    { where: 'box', say: 'Turn the robot by a quarter turn, 1.57 radians.', cmd: `ros2 run ${L(l)} turn_client 1.57`, out: '[INFO] [time] [turn_client]: Looking for the server\n[INFO] [time] [turn_client]: 1.47 rad to go\n[INFO] [time] [turn_client]: 1.37 rad to go\n…\n[INFO] [time] [turn_client]: Finished, turned 1.57 rad' },
    { where: 'box', say: 'Now cancel one. Send a long goal by hand, and press Ctrl+C after two seconds.', cmd: 'ros2 action send_goal /turn turtlesim/action/RotateAbsolute "{theta: -3.0}" --feedback', out: 'Goal accepted with ID: …\n\nFeedback:\n    remaining: -4.46…\n…\n^CCanceling goal...\nExecutor is already spinning', note: 'The last line looks like an error, but it only comes from the ros2 tool. Look at the server’s terminal: it says “Asked to stop”, and the robot has stopped. If it carries on, press Ctrl+C again. A warning there that the client did not receive a response is harmless too, because the tool had already closed.' },
    { where: 'box', say: 'Your client also works with a robot that somebody else wrote. Open the desktop from Lesson 3 in your browser, start the turtle, and point your client at its action.', cmd: `ros2 run turtlesim turtlesim_node &\nsleep 3\nros2 run ${L(l)} turn_client 1.57 --ros-args -r turn:=/turtle1/rotate_absolute`, out: '[INFO] [time] [turn_client]: Finished, turned -1.55 rad', note: 'The turtle now looks up. It reports the minus sign because its author measures the turn the other way round. Details like this belong in the comments of an action type. Type kill %1 to close it.' },
  ]])),
  errors: [
    { msg: 'Looking for the server, and then nothing', cause: 'The server is not running, or the action has a different name.', fix: 'ros2 action list\nros2 action info /turn', then: 'You want to see “Action servers: 1”.' },
    { msg: 'Cancel is only heard after the job is over', cause: { py: 'The server has only one thread, and it is busy with the job.', cpp: 'The job runs directly in the third function. It needs its own thread.' }, fix: { py: 'rclpy.spin(node, MultiThreadedExecutor())', cpp: 'std::thread([this, goal_handle]() {turn(goal_handle);}).detach();' }, lang: { py: 'py', cpp: 'cpp' }, label: 'This line makes the difference' },
    { msg: { py: 'Goal state not set, assuming aborted', cpp: 'The robot arrives, but the client hears CANCELED' }, cause: { py: 'Your job ended without saying how. Every way out of the function needs succeed(), canceled() or abort() before the return.', cpp: 'Your job ended without saying how. Every way out of the function needs succeed(), canceled() or abort().' }, fix: { py: 'goal_handle.succeed()\nreturn result', cpp: 'goal_handle->succeed(result);' }, lang: { py: 'py', cpp: 'cpp' }, label: 'At the end of the job' },
  ],
  exercise: {
    task: 'Make the server careful: it should refuse every goal beyond half a turn, which means more than 3.14 or less than -3.14 radians. Smaller goals work as before.',
    check: { py: `ros2 run ${PY} turn_client 9.0`, cpp: `ros2 run ${CPP} turn_client 9.0` }, checkNote: 'Build, source, restart the server, and ask for too much:', expect: '[INFO] [time] [turn_client]: Looking for the server\n[WARN] [time] [turn_client]: The server refused',
    hints: ['The decision is made before the job starts, so do not change turn.', { py: 'ActionServer also accepts goal_callback=. The function gets the goal itself, so read goal.theta.', cpp: 'Look at the first of the three functions. Give its second input a name, and read goal->theta.' }, { py: 'Return GoalResponse.ACCEPT or GoalResponse.REJECT, and import GoalResponse.', cpp: 'The other answer is rclcpp_action::GoalResponse::REJECT.' }],
    solution: {
      py: [{ path: `~/robot_ws/src/${PY}/${PY}/turn_server.py`, lang: 'py', code: serverPy.replace('ActionServer, CancelResponse', 'ActionServer, CancelResponse, GoalResponse').replace('            cancel_callback', '            goal_callback=self.on_goal,\n            cancel_callback').replace('    def on_cancel', '    def on_goal(self, goal):\n        if abs(goal.theta) > 3.14:\n            return GoalResponse.REJECT\n        return GoalResponse.ACCEPT\n\n    def on_cancel') }],
      cpp: [{ path: `~/robot_ws/src/${CPP}/src/turn_server.cpp`, lang: 'cpp', code: serverCpp.replace('RotateAbsolute::Goal>) {\n', 'RotateAbsolute::Goal> goal) {\n        if (std::abs(goal->theta) > 3.14f) {\n          return rclcpp_action::GoalResponse::REJECT;\n        }\n') }],
    },
  },
  quiz: [
    { q: 'What is the difference between feedback and result?', a: [['Feedback comes many times during the job, and the result once at the end.', 'Yes. In this lesson, feedback says how far is left, and the result says how far the robot turned.', 1], ['Feedback is for people, and the result is for programs.', 'Programs use both. A screen might draw a progress bar from the feedback.'], ['They are the same.', 'They are separate forms with separate fields.']] },
    { q: 'You accept a cancel request but never check for it in the loop. What happens?', a: [['ROS 2 stops the robot for you.', 'ROS 2 only passes the wish on. Your code has to do the stopping.'], ['The robot finishes the whole turn.', 'Yes. Accepting is a promise, and the loop has to keep it.', 1], ['The server crashes.', 'It carries on normally, and that is the dangerous part.']] },
    { q: 'Which job should be an action?', a: [['Reading the temperature ten times a second.', 'That is a flow of data without an end. Use a topic.'], ['Asking whether the door is open.', 'That takes a moment, so a service fits.'], ['Docking at the charging station.', 'Yes. It takes time, you want to see progress, and you may have to stop it.', 1]] },
  ],
  sources: [['About actions (ROS 2 Jazzy docs)', 'https://docs.ros.org/en/jazzy/Concepts/Basic/About-Actions.html'], ['Action server and client in Python (ROS 2 Jazzy docs)', 'https://docs.ros.org/en/jazzy/Tutorials/Intermediate/Writing-an-Action-Server-Client/Py.html'], ['Action server and client in C++ (ROS 2 Jazzy docs)', 'https://docs.ros.org/en/jazzy/Tutorials/Intermediate/Writing-an-Action-Server-Client/Cpp.html'], ['Understanding actions (ROS 2 Jazzy docs)', 'https://docs.ros.org/en/jazzy/Tutorials/Beginner-CLI-Tools/Understanding-ROS2-Actions/Understanding-ROS2-Actions.html']],
  cheat: { title: 'Actions', rows: [['ros2 action list -t', 'Every action that exists now, with its type'], ['ros2 action info /ACTION', 'Who offers it, and who uses it'], ['ros2 action send_goal /ACTION TYPE "{FIELD: VALUE}" --feedback', 'Send a goal by hand. Ctrl+C cancels it']] },
};

SCENES.actions = Story({
  label: 'A client sends a goal. The server accepts it, reports progress while the robot turns, and sends one result at the end.',
  size: { wide: [960, 350], narrow: [360, 490] },
  params: [{ id: 'g', label: 'Goal', min: 1, max: 4, step: 1, value: 2, format: (v) => `${v * 45}°` }],
  code: (p, broken, lang) => lang === 'py'
    ? ['# client', 'sent = self.client.send_goal_async(goal)', 'finished = goal_handle.get_result_async()', '', '# server', 'while not_there_yet:', '    if goal_handle.is_cancel_requested:', '        goal_handle.canceled()', '    self.heading += step', '    goal_handle.publish_feedback(feedback)', 'goal_handle.succeed()', broken ? 'rclpy.spin(node)      # only one thread' : 'rclpy.spin(node, MultiThreadedExecutor())']
    : ['// client', 'auto sent = client->async_send_goal(goal, options);', 'auto finished = client->async_get_result(goal_handle);', '', '// server', 'while (not_there_yet) {', '  if (goal_handle->is_canceling()) {', '    goal_handle->canceled(result); return; }', '  heading_ += step;', '  goal_handle->publish_feedback(feedback); }', 'goal_handle->succeed(result);', broken ? 'turn(goal_handle);      // no thread of its own' : 'std::thread([=]() {turn(goal_handle);}).detach();'],
  build(p, broken, narrow) {
    const box = (r, more) => ({ t: 'box', x: r[0], y: r[1], w: r[2], h: r[3], ...more }), n = p.g, deg = n * 45;
    const G = narrow ? { c: [50, 10, 260, 66], s: [50, 250, 260, 66], a: [[110, 76], [110, 250]], b: [[250, 250], [250, 76]], q: [[110, 98], [110, 228]], r: [[250, 228], [250, 98]], lab: [180, 166], bar: [40, 360, 280, 30], n: [180, 446] }
      : { c: [20, 70, 230, 90], s: [710, 70, 230, 90], a: [[250, 95], [710, 95]], b: [[710, 138], [250, 138]], q: [[318, 95], [642, 95]], r: [[642, 138], [318, 138]], lab: [480, 54], bar: [250, 214, 460, 36], n: [480, 318] };
    const unit = G.bar[2] / 4, items = {
      client: box(G.c, { title: 'turn_client', sub: 'has a wish', c: 'nd' }), server: box(G.s, { title: 'turn_server', sub: 'ready', c: 'nd' }),
      a: { t: 'line', c: 'ac', pts: G.a, o: 0 }, b: { t: 'line', c: 'ac', pts: G.b, o: 0 }, name: { t: 'txt', x: G.lab[0], y: G.lab[1], text: 'action /turn', c: 'acname', o: 0 },
      track: { t: 'line', pts: [[G.bar[0], G.bar[1] + 15], [G.bar[0] + G.bar[2], G.bar[1] + 15]], o: 0 }, end: { t: 'line', c: 'ac', pts: [[G.bar[0] + unit * n, G.bar[1] - 4], [G.bar[0] + unit * n, G.bar[1] + 34]], o: 0 },
      robot: { t: 'tok', c: 'file', x: G.bar[0], y: G.bar[1] + 15, text: '0°', w: narrow ? 42 : 56, o: 0 }, note: { t: 'txt', big: 1, x: G.n[0], y: G.n[1], text: '' },
    };
    const W = narrow ? 58 : 84, send = (id, s, path, text, c = 'ac') => { items[id] = { t: 'tok', c, x: path[0][0], y: path[0][1], text, w: W, o: 0 }; return [[s, id, { o: 1 }, 0.2], [s + 0.3, id, { x: path[1][0], y: path[1][1] }, 1.1], [s + 1.5, id, { o: 0 }, 0.2]]; };
    const show = [[0.3, 'a', { o: 1 }], [0.3, 'b', { o: 1 }], [0.3, 'name', { o: 1 }]];
    const drive = [];
    for (let i = 1; i <= n; i++) drive.push([0.4 + (i - 1) * 2, 'robot', { x: G.bar[0] + unit * i }, 1.6], [1.9 + (i - 1) * 2, 'robot', { text: `${i * 45}°` }], ...(broken ? [] : [...send('f' + i, 0.4 + (i - 1) * 2, G.r, `${deg - i * 45}° left`), [1.9 + (i - 1) * 2, 'client', { sub: `${deg - i * 45}° left` }]]));
    const steps = [
      { len: 5, hot: [1], text: `The client sends a goal: turn to ${deg} degrees. The server may say yes or no.`, do: [...show, ...send('goal', 0.8, G.q, 'goal'), [2.4, 'server', { sub: `goal: ${deg}°` }], [2.4, 'track', { o: 1 }], [2.4, 'end', { o: 1 }], [2.4, 'robot', { o: 1 }]] },
      { len: 4.5, hot: [2], text: 'The server accepts. The client asks for the result, and is free to do other things until it comes.', do: [...send('yes', 0.4, G.r, 'accepted'), [2, 'client', { sub: 'accepted' }]] },
    ];
    if (broken) steps.push(
      { len: 2 + n * 2, hot: [8, 11], text: 'The robot turns, but the server has only one thread, and turning keeps it busy. You press cancel, and your request waits outside.', do: [[0.2, 'server', { sub: 'busy turning', c: 'bad' }], ...drive, ...send('stop', 0.6, G.q, 'cancel', 'alarm').slice(0, 2), [0.6, 'client', { sub: 'please stop!' }]] },
      { len: 6, hot: [6, 11], text: 'The robot is already there when the server reads your request. The fix is a second thread: one turns, and one listens.', do: [[0.4, 'stop', { o: 0 }], [0.4, 'server', { sub: 'heard too late' }], [0.6, 'note', { text: 'Cancelled too late', c: 'bad' }]] });
    else steps.push(
      { len: 1 + n * 2, hot: [5, 8, 9], text: 'The robot turns in small steps, and each step sends feedback: how much is left.', do: [[0.2, 'server', { sub: 'turning', c: 'on' }], ...drive] },
      { len: 4.5, hot: [10], text: 'The goal is reached. The server sends one result, and the action is over.', do: [[0.2, 'server', { sub: 'finished', c: 'nd' }], ...send('res', 0.4, G.r, 'result'), [2, 'client', { sub: `turned ${deg}°`, c: 'on' }]] },
      { len: 6, hot: [6, 7, 11], text: 'You could have cancelled at any moment. The server has a second thread that listens while the first one turns, and the loop checks before every step.', do: [[0.5, 'note', { text: 'Goal, feedback, result', c: 'strong' }]] });
    return { items, live: 2, breakAt: 2, steps };
  },
});
}

{
const IF = 'robot_interfaces', PY = 'robot_drive', CPP = 'robot_drive_cpp', ABOUT = 'One node that uses a topic, a service, an action and a parameter.';
const py = `import time

import rclpy
from rclpy.action import ActionServer, CancelResponse, GoalResponse
from rclpy.executors import ExternalShutdownException, MultiThreadedExecutor
from rclpy.node import Node
from ${IF}.action import DriveDistance
from ${IF}.msg import RobotStatus
from std_srvs.srv import SetBool


class Drive(Node):

    def __init__(self):
        super().__init__('drive')
        self.motor_on = False
        self.speed = 0.0

        # Parameter: a setting that rarely changes
        self.declare_parameter('max_speed', 0.2)

        # Topic: a steady flow that anyone may follow
        self.publisher = self.create_publisher(RobotStatus, 'robot_status', 10)
        self.timer = self.create_timer(1.0, self.send_status)

        # Service: a quick question with an answer
        self.service = self.create_service(
            SetBool, 'enable_motor', self.on_enable)

        # Action: a long job with progress and cancel
        self.action = ActionServer(
            self, DriveDistance, 'drive_distance', self.drive,
            goal_callback=self.on_goal,
            cancel_callback=self.on_cancel)

    def send_status(self):
        self.publisher.publish(RobotStatus(speed=self.speed, battery=80.0))

    def on_enable(self, request, response):
        self.motor_on = request.data
        response.success = True
        response.message = 'motor on' if self.motor_on else 'motor off'
        return response

    def on_goal(self, goal):
        if self.motor_on and goal.distance > 0.0:
            return GoalResponse.ACCEPT
        self.get_logger().warning('Refused: is the motor on?')
        return GoalResponse.REJECT

    def on_cancel(self, goal_handle):
        return CancelResponse.ACCEPT

    def drive(self, goal_handle):
        distance = goal_handle.request.distance
        driven = 0.0
        while driven < distance:
            if goal_handle.is_cancel_requested or not self.motor_on:
                break
            self.speed = self.get_parameter('max_speed').value
            time.sleep(0.5)
            driven = min(distance, driven + self.speed * 0.5)
            goal_handle.publish_feedback(
                DriveDistance.Feedback(remaining=distance - driven))
        self.speed = 0.0
        if goal_handle.is_cancel_requested:
            goal_handle.canceled()
        elif driven < distance:
            goal_handle.abort()
        else:
            goal_handle.succeed()
        self.get_logger().info(f'Stopped after {driven:.2f} m')
        return DriveDistance.Result(driven=driven)
` + ROS.pyMain('Drive', 'rclpy.spin(node, MultiThreadedExecutor())');
const cpp = `#include <algorithm>
#include <atomic>
#include <chrono>
#include <memory>
#include <thread>

#include "rclcpp/rclcpp.hpp"
#include "rclcpp_action/rclcpp_action.hpp"
#include "${IF}/action/drive_distance.hpp"
#include "${IF}/msg/robot_status.hpp"
#include "std_srvs/srv/set_bool.hpp"

using namespace std::chrono_literals;
using ${IF}::action::DriveDistance;
using ${IF}::msg::RobotStatus;
using std_srvs::srv::SetBool;
using GoalHandle = rclcpp_action::ServerGoalHandle<DriveDistance>;

class Drive : public rclcpp::Node
{
public:
  Drive()
  : Node("drive")
  {
    // Parameter: a setting that rarely changes
    declare_parameter("max_speed", 0.2);

    // Topic: a steady flow that anyone may follow
    publisher_ = create_publisher<RobotStatus>("robot_status", 10);
    timer_ = create_wall_timer(1s, [this]() {send_status();});

    // Service: a quick question with an answer
    service_ = create_service<SetBool>(
      "enable_motor",
      [this](
        const std::shared_ptr<SetBool::Request> request,
        std::shared_ptr<SetBool::Response> response) {
        motor_on_ = request->data;
        response->success = true;
        response->message = motor_on_ ? "motor on" : "motor off";
      });

    // Action: a long job with progress and cancel
    action_ = rclcpp_action::create_server<DriveDistance>(
      this, "drive_distance",
      [this](const rclcpp_action::GoalUUID &, std::shared_ptr<const DriveDistance::Goal> goal) {
        if (motor_on_ && goal->distance > 0.0f) {
          return rclcpp_action::GoalResponse::ACCEPT_AND_EXECUTE;
        }
        RCLCPP_WARN(get_logger(), "Refused: is the motor on?");
        return rclcpp_action::GoalResponse::REJECT;
      },
      [](const std::shared_ptr<GoalHandle>) {
        return rclcpp_action::CancelResponse::ACCEPT;
      },
      [this](const std::shared_ptr<GoalHandle> goal_handle) {
        std::thread([this, goal_handle]() {drive(goal_handle);}).detach();
      });
  }

private:
  void send_status()
  {
    RobotStatus msg;
    msg.speed = speed_;
    msg.battery = 80.0f;
    publisher_->publish(msg);
  }

  void drive(const std::shared_ptr<GoalHandle> goal_handle)
  {
    const float distance = goal_handle->get_goal()->distance;
    float driven = 0.0f;
    auto feedback = std::make_shared<DriveDistance::Feedback>();
    while (rclcpp::ok() && driven < distance) {
      if (goal_handle->is_canceling() || !motor_on_) {
        break;
      }
      speed_ = get_parameter("max_speed").as_double();
      std::this_thread::sleep_for(500ms);
      driven = std::min(distance, driven + speed_ * 0.5f);
      feedback->remaining = distance - driven;
      goal_handle->publish_feedback(feedback);
    }
    speed_ = 0.0f;
    if (!rclcpp::ok()) {
      return;
    }
    auto result = std::make_shared<DriveDistance::Result>();
    result->driven = driven;
    if (goal_handle->is_canceling()) {
      goal_handle->canceled(result);
    } else if (driven < distance) {
      goal_handle->abort(result);
    } else {
      goal_handle->succeed(result);
    }
    RCLCPP_INFO(get_logger(), "Stopped after %.2f m", driven);
  }

  rclcpp::Publisher<RobotStatus>::SharedPtr publisher_;
  rclcpp::TimerBase::SharedPtr timer_;
  rclcpp::Service<SetBool>::SharedPtr service_;
  rclcpp_action::Server<DriveDistance>::SharedPtr action_;
  std::atomic<bool> motor_on_ = false;
  std::atomic<float> speed_ = 0.0f;
};
` + ROS.cppMain('Drive');
const L = (l) => l === 'py' ? PY : CPP, DEPS = { py: ['rclpy', IF, 'std_srvs'], cpp: ['rclcpp', 'rclcpp_action', IF, 'std_srvs'] };

LESSONS[15] = {
  goal: 'By the end, you will be able to look at any part of a robot and say: this is a topic, this is a service, this is an action, and this is a parameter.',
  minutes: 60,
  needs: 'You need the package robot_interfaces from Lesson 14.',
  words: ['topic', 'service', 'action', 'parameter', 'node'],
  scene: 'choosing', chooser: true, whenTitle: 'The short version',
  sceneNote: 'The same wish, “drive forwards”, is sent in three different ways.',
  problem: `<p>You now know several ways for nodes to talk. Each of them can be bent to do almost anything, and that is the trap. A robot whose <strong>emergency stop is an action</strong>, or whose camera pictures are fetched with a service, works on your desk and fails in the hallway.</p>
    <p>The choice is hard to change later, because every other node depends on it.</p>`,
  analogy: `<p>Think of how a family talks. The radio in the kitchen plays all day, and whoever wants to can listen: a <strong>topic</strong>. “Is there any milk?” gets a quick answer: a <strong>service</strong>. “Please go shopping” takes an hour. You get a message from the shop, and you can call it off: an <strong>action</strong>. The setting on the thermostat stays until someone changes it: a <strong>parameter</strong>.</p>`,
  breaks: 'People switch between these without thinking. A node cannot. If you offer something as a service, nobody can follow it like a topic, and nobody can cancel it like an action.',
  use: ['<b>Topic</b>: it flows all the time, and the sender does not care who listens.', '<b>Service</b>: a quick question, and you need the answer.', '<b>Action</b>: it takes time, and you want progress or a way to stop.', '<b>Parameter</b>: a setting of one node that rarely changes.'],
  avoid: ['You ask a service again and again to see whether something has changed. That should be a topic.', 'You wait more than a second for a service. That should be an action.', 'You publish the same setting over and over, so that late nodes hear it. That should be a parameter.'],
  mistake: 'The most common wrong choice is a service for a long job, because it is less code than an action. It works until the first time you need to stop the robot halfway. If you are unsure, ask yourself one question: <strong>might I ever want to cancel this?</strong>',
  tree: Object.fromEntries([['py', PY, `${PY}/drive.py`, 'setup.py'], ['cpp', CPP, 'src/drive.cpp', 'CMakeLists.txt']].map(([l, pkg, node, build]) => [l, [
    [0, 'robot_ws/src/', '', 'All your packages live here.'],
    [1, `${IF}/`, '', 'Your types from Lesson 14. DriveDistance is used here for the first time.'],
    [1, `${pkg}/`, 'new', 'The package for this lesson.'],
    [2, node, 'new', 'One node that uses all four kinds.'],
    [2, build, 'changed', 'Names your program.'],
    [2, 'package.xml', 'changed', `Lists ${IF} and std_srvs.`],
  ]])),
  patternNote: 'These four lines are all it takes to offer each kind. Keep them next to each other, so you can compare.',
  skeleton: {
    py: { lang: 'py', code: `self.create_publisher(TYPE, 'NAME', 10)              # topic
self.create_service(TYPE, 'NAME', self.ANSWER)       # service
ActionServer(self, TYPE, 'NAME', self.DO_JOB)        # action
self.declare_parameter('NAME', DEFAULT_VALUE)        # parameter
` },
    cpp: { lang: 'cpp', code: `create_publisher<TYPE>("NAME", 10);                                  // topic
create_service<TYPE>("NAME", ANSWER);                                // service
rclcpp_action::create_server<TYPE>(this, "NAME", GOAL, CANCEL, START); // action
declare_parameter("NAME", DEFAULT_VALUE);                            // parameter
` },
  },
  codeNote: 'You know nearly every line from the last lessons. The new part is how they fit together: the action refuses to start while the service has the motor switched off, and the parameter sets the speed.',
  lineNote: 'Lesson 8 explains the package files the same way.',
  files: {
    py: [{ path: `~/robot_ws/src/${PY}/${PY}/drive.py`, lang: 'py', role: 'The node', code: py }, ...ROS.extras('py', PY, ABOUT, ['drive'], DEPS.py)],
    cpp: [{ path: `~/robot_ws/src/${CPP}/src/drive.cpp`, lang: 'cpp', role: 'The node', code: cpp }, ...ROS.extras('cpp', CPP, ABOUT, ['drive'], DEPS.cpp)],
  },
  notes: {
    py: [
      ['# ', 'A comment that names the kind and the reason for it.', 'Nothing breaks.'],
      ['from rclpy.action', 'Brings in the action server and the answers it can give.', 'NameError: ActionServer is not defined.'],
      ['from rclpy.executors import ExternalShutdownException, Multi', 'Brings in the shutdown signal, and an executor with several threads.', 'NameError in main.'],
      [`from ${IF}`, 'Brings in one of your own types from Lesson 14.', 'NameError in the line that uses it.'],
      ['from std_srvs', 'Brings in the ready-made service type SetBool.', 'NameError: SetBool is not defined.'],
      ['self.motor_on = False', 'The motor starts switched off, so the robot cannot move by accident.', 'The first goal fails with an AttributeError.'],
      ['        self.speed = 0.0', 'The robot stands still.', 'The status is missing, or keeps showing the old speed after the robot has stopped.'],
      ['self.declare_parameter', 'Announces a setting called max_speed, with 0.2 as the starting value. Lesson 16 is all about these.', 'get_parameter fails, because ROS 2 does not know the setting.'],
      ['self.publisher = ', 'Will send the status on a topic.', 'Nobody can follow what the robot does.'],
      ['self.timer', 'Sends the status once a second, whether anyone listens or not.', 'The status is never sent.'],
      ['self.service', 'Offers the motor switch.', 'The motor stays off, so every goal is refused.'],
      ["SetBool, 'enable_motor'", 'The type, the name, and the function that answers.', 'The service cannot be created.'],
      ['self.action', 'Offers the long job.', 'Nobody can send the robot anywhere.'],
      ["self, DriveDistance, 'drive_distance'", 'The node, the type, the name, and the function that does the job.', 'The server does not know what to do.'],
      ['goal_callback', 'The function that decides whether to accept a goal.', 'Every goal is accepted, even with the motor off.'],
      ['cancel_callback', 'The function to ask when somebody wants to cancel.', 'Every cancel request is refused.'],
      ['def send_status', 'The callback that the timer runs.', 'The create_timer line fails.'],
      ['self.publisher.publish', 'Fills in and sends a status in one line. The battery is pretend.', 'Nobody receives a status.'],
      ['def on_enable', 'Answers a request to switch the motor.', 'The create_service line fails.'],
      ['self.motor_on = request.data', 'Switches the pretend motor.', 'The answer says yes, but nothing changes.'],
      ['response.success', 'The answer: it worked.', 'The client believes that it failed.'],
      ['response.message', 'Reports the new state in words.', 'The message stays empty.'],
      ['return response', 'Sends the answer back.', 'The client never gets an answer.'],
      ['def on_goal', 'Decides about a new goal, before the robot moves.', 'The ActionServer line fails.'],
      ['if self.motor_on and', 'Only drives with the motor on and a distance greater than zero.', 'The robot accepts jobs that it cannot do.'],
      ['return GoalResponse.ACCEPT', 'Yes, I will do it.', 'A good goal gets no answer.'],
      ["self.get_logger().warning('Refused", 'Tells you why nothing happens.', 'The client hears “no” without a reason.'],
      ['return GoalResponse.REJECT', 'No, I will not.', 'A bad goal gets no answer.'],
      ['def on_cancel', 'Runs when a client asks to stop.', 'The ActionServer line fails.'],
      ['return CancelResponse', 'Yes, you may cancel. The loop below does the stopping.', 'The server does not know whether it may stop.'],
      ['def drive', 'The long job.', 'The ActionServer line fails.'],
      ['distance = ', 'Reads how far to go.', 'The robot does not know where to stop.'],
      ['driven = 0.0', 'Nothing driven so far.', 'The loop fails in its first line.'],
      ['while driven < distance', 'Carries on until the distance is reached.', 'The robot moves one step only.'],
      ['if goal_handle.is_cancel_requested or', 'Stops if somebody cancels, or if somebody switches the motor off.', 'The robot cannot be stopped.'],
      ['break', 'Leaves the loop.', 'Python reports a syntax error, because the block would be empty.'],
      ['self.speed = self.get_parameter', 'Reads the setting again at every step, so a change works while the robot is driving.', 'The robot stays at speed 0 and never arrives.'],
      ['time.sleep', 'Half a second of driving. Sleeping is fine here, because this job has its own thread.', 'The drive is over before you can see it.'],
      ['driven = min', 'Adds what the robot drove in half a second, but never more than the goal.', 'The loop never ends.'],
      ['goal_handle.publish_feedback', 'Sends the progress. The next line fills in the form.', 'Nobody sees any progress.'],
      ['DriveDistance.Feedback', 'The form, with what is left.', 'There is nothing to send.'],
      ['if goal_handle.is_cancel_requested:', 'Was it cancelled?', 'A cancelled drive is reported as failed.'],
      ['goal_handle.canceled', 'Reports: stopped, because you asked.', 'ROS 2 reports it as failed instead.'],
      ['elif driven', 'Did the robot stop too early for another reason?', 'A drive that was cut short is reported as a success.'],
      ['goal_handle.abort', 'Reports: I could not finish.', 'The reason is less clear in the log.'],
      ['goal_handle.succeed', 'Reports: I am there.', 'ROS 2 reports it as failed, although the robot has arrived.'],
      ["self.get_logger().info(f'Stopped", 'Prints how far the robot got.', 'It works, but you do not see it.'],
      ['return DriveDistance.Result', 'Sends the result.', 'The client gets an empty result.'],
      ['rclpy.spin(node, Multi', 'Keeps the node alive with several threads.', 'While the robot drives, the node hears nothing else.'],
      ...ROS.notes.py,
    ],
    cpp: [
      ['//', 'A comment that names the kind and the reason for it.', 'Nothing breaks.'],
      ['#include <atomic>', 'Loads std::atomic, for values that two threads share.', 'The compiler does not know std::atomic.'],
      ['#include "rclcpp_action', 'Loads the part of ROS 2 that handles actions.', 'The compiler does not know rclcpp_action.'],
      [`#include "${IF}`, 'Loads one of your own types from Lesson 14.', 'The compiler does not know the type.'],
      ['#include "std_srvs', 'Loads the ready-made service type SetBool.', 'The compiler does not know SetBool.'],
      ['using GoalHandle', 'A short name for your connection to one goal.', 'You have to write the long name everywhere.'],
      [`using ${IF}`, 'Lets you write the short name.', 'You have to write the long name everywhere.'],
      ['using std_srvs', 'Lets you write the short name.', 'You have to write the long name everywhere.'],
      ['Drive()', 'The constructor: runs once when the node is created.', 'Nothing gets set up.'],
      ['declare_parameter', 'Announces a setting called max_speed, with 0.2 as the starting value. Lesson 16 is all about these.', 'get_parameter stops the program, because ROS 2 does not know the setting.'],
      ['publisher_ = ', 'Will send the status on a topic.', 'The program crashes when it publishes.'],
      ['timer_ = ', 'Sends the status once a second, whether anyone listens or not.', 'The status is never sent.'],
      ['service_ = ', 'Offers the motor switch.', 'The motor stays off, so every goal is refused.'],
      ['"enable_motor"', 'The name of the service.', 'It does not compile.'],
      ['[this](const rclcpp_action::GoalUUID', 'First function: decides about a new goal, before the robot moves.', 'It does not compile, because all three functions are required.'],
      ['[this](const std::shared_ptr<GoalHandle>', 'Third function: the goal was accepted, so start.', 'It does not compile, because all three functions are required.'],
      ['[](const std::shared_ptr<GoalHandle>', 'Second function: somebody wants to cancel.', 'It does not compile, because all three functions are required.'],
      ['[this](', 'Starts a lambda with two inputs, listed on the next lines.', 'It does not compile.'],
      ['const std::shared_ptr<SetBool::Request>', 'The question from the client.', 'You cannot see what the client wants.'],
      ['std::shared_ptr<SetBool::Response>', 'The empty answer, for you to fill in.', 'You cannot answer.'],
      ['motor_on_ = request', 'Switches the pretend motor.', 'The answer says yes, but nothing changes.'],
      ['response->success', 'The answer: it worked.', 'The client believes that it failed.'],
      ['response->message', 'Reports the new state in words.', 'The message stays empty.'],
      ['});', 'Ends the lambda and the call around it.', 'The compiler expects more code and stops.'],
      ['action_ = ', 'Offers the long job. It needs three functions: for a new goal, for a cancel request, and for the start.', 'Nobody can send the robot anywhere.'],
      ['this, "drive_distance"', 'The node and the name of the action.', 'It does not compile.'],
      ['if (motor_on_ &&', 'Only drives with the motor on and a distance greater than zero.', 'The robot accepts jobs that it cannot do.'],
      ['return rclcpp_action::GoalResponse::ACCEPT', 'Yes, I will do it.', 'A good goal is refused.'],
      ['RCLCPP_WARN', 'Tells you why nothing happens.', 'The client hears “no” without a reason.'],
      ['return rclcpp_action::GoalResponse::REJECT', 'No, I will not.', 'A bad goal gets no proper answer.'],
      ['},', 'Ends this function. The next one follows.', 'It does not compile.'],
      ['return rclcpp_action::CancelResponse', 'Yes, you may cancel. The loop below does the stopping.', 'It does not compile, because the function has to give an answer.'],
      ['std::thread(', 'Drives in a thread of its own, so the node stays free.', 'While the robot drives, the node hears nothing else.'],
      ['void send_status', 'The function that the timer runs.', 'The lambda has nothing to call, so it does not compile.'],
      ['RobotStatus msg', 'Takes an empty status form.', 'There is nothing to fill in.'],
      ['msg.speed', 'Fills in the current speed.', 'The status always says 0.'],
      ['msg.battery', 'Fills in a pretend battery level.', 'The status says 0 percent.'],
      ['publisher_->publish', 'Sends the status.', 'Nobody receives it.'],
      ['void drive', 'The long job.', 'The thread has nothing to run, so it does not compile.'],
      ['const float distance', 'Reads how far to go.', 'The robot does not know where to stop.'],
      ['float driven', 'Nothing driven so far.', 'It does not compile, because driven is unknown.'],
      ['auto feedback', 'Takes an empty feedback form.', 'You cannot report progress.'],
      ['while (rclcpp::ok()', 'Carries on until the distance is reached, or until you press Ctrl+C.', 'The robot moves one step only.'],
      ['if (goal_handle->is_canceling() ||', 'Stops if somebody cancels, or if somebody switches the motor off. || means “or”.', 'The robot cannot be stopped.'],
      ['break;', 'Leaves the loop.', 'The robot drives on.'],
      ['speed_ = get_parameter', 'Reads the setting again at every step, so a change works while the robot is driving.', 'The robot stays at speed 0 and never arrives.'],
      ['std::this_thread', 'Half a second of driving. Sleeping is fine here, because this job has its own thread.', 'The drive is over before you can see it.'],
      ['driven = std::min', 'Adds what the robot drove in half a second, but never more than the goal.', 'The loop never ends.'],
      ['feedback->remaining', 'Fills in what is left.', 'Every report says 0.'],
      ['goal_handle->publish_feedback', 'Sends the progress.', 'Nobody sees any progress.'],
      ['speed_ = 0.0f', 'The robot stands still again.', 'The status keeps showing the old speed.'],
      ['if (!rclcpp::ok())', 'Did you press Ctrl+C? Then there is nobody left to tell.', 'The program may print an error while it closes.'],
      ['return;', 'Leaves the job.', 'The program may print an error while it closes.'],
      ['auto result', 'Takes an empty result form.', 'There is nothing to give back.'],
      ['result->driven', 'Fills in how far the robot got.', 'The client hears 0 metres.'],
      ['if (goal_handle->is_canceling())', 'Was it cancelled?', 'A cancelled drive is reported as failed.'],
      ['goal_handle->canceled', 'Reports: stopped, because you asked.', 'The client hears “cancelled”, and gets an empty result.'],
      ['} else if (driven', 'Did the robot stop too early for another reason?', 'A drive that was cut short is reported as a success.'],
      ['goal_handle->abort', 'Reports: I could not finish.', 'The client hears “cancelled”, and gets an empty result.'],
      ['goal_handle->succeed', 'Reports: I am there.', 'The client hears “cancelled”, and gets an empty result.'],
      ['RCLCPP_INFO', 'Prints how far the robot got.', 'It works, but you do not see it.'],
      ['rclcpp::Publisher<', 'Declares the variable that holds the publisher.', 'It does not compile, because publisher_ is unknown.'],
      ['rclcpp::Service<', 'Declares the variable that holds the service.', 'If nothing holds it, the service disappears at once.'],
      ['rclcpp_action::Server<', 'Declares the variable that holds the action.', 'If nothing holds it, the action disappears at once.'],
      ['std::atomic<bool>', 'The motor starts switched off. atomic makes it safe for two threads to use the same value.', 'With a plain bool, one thread may miss what the other one changed.'],
      ['std::atomic<float>', 'The robot stands still at first. The driving thread writes it, and the status reads it.', 'With a plain float, the two threads could get in each other’s way.'],
      ...ROS.notes.cpp,
    ],
  },
  run: Object.fromEntries(['py', 'cpp'].map((l) => [l, [
    ROS.start,
    ROS.create(l, L(l), DEPS[l]),
    ROS.paste,
    ROS.build(IF, L(l)),
    { where: 'box', say: 'Start the node and leave it running.', cmd: `ros2 run ${L(l)} drive` },
    ROS.another('second'),
    { where: 'box', say: 'First the action. The robot refuses, because the motor is off.', cmd: `ros2 action send_goal /drive_distance ${IF}/action/DriveDistance "{distance: 1.0}" --feedback`, out: 'Waiting for an action server to become available...\nSending goal:\n     distance: 1.0\n\nGoal was rejected.' },
    { where: 'box', say: 'Now the service: switch the motor on. Then send the goal again.', cmd: `ros2 service call /enable_motor std_srvs/srv/SetBool "{data: true}"\nros2 action send_goal /drive_distance ${IF}/action/DriveDistance "{distance: 1.0}" --feedback`, out: `std_srvs.srv.SetBool_Response(success=True, message='motor on')\n…\nFeedback:\n    remaining: 0.8999999761581421\n…\nResult:\n    driven: 1.0\n\nGoal finished with status: SUCCEEDED` },
    { where: 'box', say: 'Next the parameter: drive faster. Send the goal again, and it arrives much sooner.', cmd: `ros2 param set /drive max_speed 0.5\nros2 action send_goal /drive_distance ${IF}/action/DriveDistance "{distance: 1.0}"`, out: 'Set parameter successful\n…\nGoal finished with status: SUCCEEDED', note: ROS.again },
    { where: 'box', say: 'And the topic, which has been running all along.', cmd: 'ros2 topic echo /robot_status --once', out: 'speed: 0.0\nbattery: 80.0\n---', note: 'Send a long goal in one terminal and run this in another, and you see the speed change.' },
  ]])),
  errors: [
    { msg: 'Goal was rejected.', cause: 'The server works, but it does not want this job. In this lesson, the motor is off or the distance is not greater than zero.', fix: 'ros2 service call /enable_motor std_srvs/srv/SetBool "{data: true}"', then: 'Always look at the terminal of the server. A good server says why it refuses.' },
    { msg: 'Setting parameter failed', cause: 'A parameter keeps its type. max_speed is a decimal number, so the whole number 1 is refused.', fix: 'ros2 param set /drive max_speed 1.0' },
    { msg: 'You no longer know what a name is', cause: 'Topics, services and actions have separate lists. A name in one list says nothing about the others.', fix: 'ros2 node info /drive', then: 'This shows everything that one node offers and uses, sorted by kind.' },
  ],
  exercise: {
    task: 'First decide, then build. Your robot needs a way to say <strong>how many metres it has driven in total</strong> since it started. A person asks for it perhaps once a day. Choose the right kind, call it <code>total_distance</code>, and add it to the node. Answer with a text such as <code>1.00 m</code>. A ready-made type is enough.',
    check: 'ros2 service call /total_distance std_srvs/srv/Trigger', checkNote: 'The check tells you the answer to the first part, so decide before you look. After one drive of 1 metre:', expect: "std_srvs.srv.Trigger_Response(success=True, message='1.00 m')",
    hints: ['Is it a flow, a quick question, a long job, or a setting? Use the three questions on the Choose page.', 'You used the type Trigger in the exercise of Lesson 12.', { py: 'Add self.total = 0.0, and add driven to it at the end of drive.', cpp: 'Add a std::atomic<float> total_. The + of two threads is not safe with it, so write total_ = total_ + driven in the drive function only.' }],
    solution: {
      py: [{ path: `~/robot_ws/src/${PY}/${PY}/drive.py`, lang: 'py', code: py.replace('import SetBool', 'import SetBool, Trigger').replace('        self.speed = 0.0\n\n        # Parameter', '        self.speed = 0.0\n        self.total = 0.0\n\n        # Parameter').replace("            SetBool, 'enable_motor', self.on_enable)\n", "            SetBool, 'enable_motor', self.on_enable)\n        self.total_service = self.create_service(\n            Trigger, 'total_distance', self.on_total)\n").replace('    def on_goal', "    def on_total(self, request, response):\n        response.success = True\n        response.message = f'{self.total:.2f} m'\n        return response\n\n    def on_goal").replace('        self.speed = 0.0\n        if goal', '        self.speed = 0.0\n        self.total += driven\n        if goal') }],
      cpp: [{ path: `~/robot_ws/src/${CPP}/src/drive.cpp`, lang: 'cpp', code: cpp.replace('#include <memory>\n', '#include <cstdio>\n#include <memory>\n').replace('set_bool.hpp"\n', 'set_bool.hpp"\n#include "std_srvs/srv/trigger.hpp"\n').replace('using std_srvs::srv::SetBool;\n', 'using std_srvs::srv::SetBool;\nusing std_srvs::srv::Trigger;\n').replace('    // Action: a long', `    total_service_ = create_service<Trigger>(
      "total_distance",
      [this](
        const std::shared_ptr<Trigger::Request>,
        std::shared_ptr<Trigger::Response> response) {
        char text[32];
        std::snprintf(text, sizeof(text), "%.2f m", total_.load());
        response->success = true;
        response->message = text;
      });

    // Action: a long`).replace('    speed_ = 0.0f;\n', '    speed_ = 0.0f;\n    total_ = total_ + driven;\n').replace('  std::atomic<bool> motor_on_', '  rclcpp::Service<Trigger>::SharedPtr total_service_;\n  std::atomic<float> total_ = 0.0f;\n  std::atomic<bool> motor_on_') }],
    },
  },
  quiz: [
    { q: 'A gripper needs four seconds to close, and it must stop at once if it feels a finger. What do you choose?', a: [['A topic', 'You could send “close”, but you would never learn whether it is closed.'], ['A service', 'You would wait four seconds without being able to stop it.'], ['An action', 'Yes. It takes time, and you need to cancel. The finger check itself still belongs inside the gripper’s own code, where it is fastest.', 1]] },
    { q: 'The camera sends 30 pictures a second to three nodes.', a: [['A topic', 'Yes. A steady flow, and any number of listeners.', 1], ['A service', 'Each of the three nodes would have to ask 30 times a second.'], ['An action with the pictures as feedback', 'An action has an end and belongs to one client. This flow has no end.']] },
    { q: 'Which of these is a parameter?', a: [['The current battery level.', 'It changes all the time, and others want to follow it. That is a topic.'], ['The width between the two wheels.', 'Yes. It belongs to the drive node and changes only if you rebuild the robot.', 1], ['“Drive to the kitchen.”', 'That is a job with a beginning and an end, so it is an action.']] },
  ],
  sources: [['About interfaces (ROS 2 Jazzy docs)', 'https://docs.ros.org/en/jazzy/Concepts/Basic/About-Interfaces.html'], ['About topics (ROS 2 Jazzy docs)', 'https://docs.ros.org/en/jazzy/Concepts/Basic/About-Topics.html'], ['About services (ROS 2 Jazzy docs)', 'https://docs.ros.org/en/jazzy/Concepts/Basic/About-Services.html'], ['About actions (ROS 2 Jazzy docs)', 'https://docs.ros.org/en/jazzy/Concepts/Basic/About-Actions.html'], ['About parameters (ROS 2 Jazzy docs)', 'https://docs.ros.org/en/jazzy/Concepts/Basic/About-Parameters.html']],
};

SCENES.choosing = Story({
  label: 'The same wish is sent as a topic, a service and an action. Only the action reports progress, and only the action can be cancelled.',
  size: { wide: [960, 360], narrow: [360, 500] },
  params: [{ id: 's', label: 'Time the drive takes', min: 1, max: 6, step: 1, value: 3, format: (v) => `${v} s` }],
  code: (p, broken, lang) => lang === 'py'
    ? ['self.publisher.publish(command)', '', 'future = self.service_client.call_async(request)', '', 'sent = self.action_client.send_goal_async(goal)', broken ? 'goal_handle.cancel_goal_async()' : '# goal_handle.cancel_goal_async()']
    : ['publisher_->publish(command);', '', 'auto future = service_client_->async_send_request(request);', '', 'auto sent = action_client_->async_send_goal(goal);', broken ? 'action_client_->async_cancel_goal(goal_handle);' : '// action_client_->async_cancel_goal(goal_handle);'],
  build(p, broken, narrow) {
    const box = (r, more) => ({ t: 'box', x: r[0], y: r[1], w: r[2], h: r[3], ...more });
    const kinds = [['topic', 'Topic', 't', '', 'tp'], ['service', 'Service', 'sv', 'sv', 'sv'], ['action', 'Action', 'ac', 'ac', 'ac']];
    const y = (i) => narrow ? 10 + i * 148 : 16 + i * 104, x0 = narrow ? 30 : 330, x1 = narrow ? 330 : 700, items = { note: { t: 'txt', big: 1, x: narrow ? 180 : 480, y: narrow ? 480 : 348, text: '' } };
    const track = (i) => y(i) + (narrow ? 96 : 40), at = (k) => x0 + (x1 - x0) * k;
    kinds.forEach(([id, title, line, , cls], i) => {
      items['k' + i] = box(narrow ? [6, y(i), 166, 56] : [16, y(i), 210, 78], { title, sub: 'you know: nothing', c: cls });
      items['r' + i] = box(narrow ? [188, y(i), 166, 56] : [748, y(i), 196, 78], { title: 'Robot', sub: 'waiting', c: 'nd' });
      items['l' + i] = { t: 'line', c: line, pts: [[x0 - (narrow ? 0 : 60), track(i)], [x1 + (narrow ? 0 : 10), track(i)]], o: 0.6 };
      items['go' + i] = { t: 'tok', c: ['', 'sv', 'ac'][i], x: at(narrow ? 0.12 : 0), y: track(i), text: 'drive', w: narrow ? 48 : 66, o: 0 };
    });
    const T = p.s, len = T + 2.5, half = 0.8 + T / 2;
    const send = [0, 1, 2].flatMap((i) => [[0.3, 'go' + i, { o: 1 }, 0.2], [0.7, 'go' + i, { x: at(narrow ? 0.88 : 1) }, 1.4], [2.2, 'go' + i, { o: 0 }, 0.2], [2.3, 'r' + i, { sub: 'driving' }]]);
    const talk = [[0.2, 'k0', { sub: 'you know: nothing' }], [0.2, 'k1', { sub: 'you wait' }], [0.2, 'k2', { sub: 'accepted' }]];
    for (let s = 1; s <= T; s++) {
      const start = 0.4 + s - 1;
      if (broken && start + 0.5 > half) break;
      const left = `${T - s} s left`, id = 'f' + s; items[id] = { t: 'tok', c: 'ac', x: at(narrow ? 0.85 : 1), y: track(2), text: left, w: narrow ? 62 : 80, o: 0 };
      talk.push([start, id, { o: 1 }, 0.1], [start + 0.1, id, { x: at(narrow ? 0.15 : 0) }, 0.7], [start + 0.8, id, { o: 0 }, 0.1], [start + 0.8, 'k2', { sub: left }]);
    }
    items.back = { t: 'tok', c: 'sv', x: at(narrow ? 0.88 : 1), y: track(1), text: 'done', w: narrow ? 48 : 66, o: 0 };
    items.res = { t: 'tok', c: 'ac', x: at(narrow ? 0.88 : 1), y: track(2), text: 'done', w: narrow ? 48 : 66, o: 0 };
    items.stop = { t: 'tok', c: 'alarm', x: at(narrow ? 0.15 : 0), y: track(2), text: 'cancel', w: narrow ? 54 : 74, o: 0 };
    const reply = (id, s) => [[s, id, { o: 1 }, 0.2], [s + 0.3, id, { x: at(narrow ? 0.12 : 0) }, 1.1], [s + 1.5, id, { o: 0 }, 0.2]];
    const base = [{ len: 4, hot: [0, 2, 4], text: 'The same wish goes out in three ways: “drive forwards”. All three reach the robot.', do: send }];
    if (broken) return { items, live: 1, breakAt: 1, steps: [...base,
      { len: half + 3, hot: [5], text: 'Someone steps in front of the robot, and you want it to stop. The action has a way to say so.', do: [...talk, [half, 'note', { text: 'Someone is in the way!', c: 'bad' }], [half + 0.3, 'stop', { o: 1 }, 0.2], [half + 0.6, 'stop', { x: at(narrow ? 0.85 : 1) }, 1.1], [half + 1.8, 'stop', { o: 0 }, 0.2], [half + 1.9, 'r2', { sub: 'stopped', c: 'on' }], [half + 1.9, 'k2', { sub: 'cancelled' }]] },
      { len: 7, hot: [0, 2], text: 'The service cannot be called back, so that robot drives on. With the topic you could send a second message, “stop”, but you would never learn whether it arrived.', do: [[0.4, 'r0', { c: 'bad', sub: 'still driving' }], [0.4, 'r1', { c: 'bad', sub: 'still driving' }], [0.4, 'k1', { sub: 'no way to stop it' }], [0.4, 'k0', { sub: 'did it hear me?' }]] }] };
    return { items, live: 1, breakAt: 1, steps: [...base,
      { len: T + 1.5, hot: [4], text: 'While the robot drives, only the action tells you how it is going.', do: talk },
      { len: 5, hot: [2, 4], text: 'The robot arrives. The service and the action tell you so. The topic stays silent, because it has no replies.', do: [[0.2, 'r0', { sub: 'arrived' }], [0.2, 'r1', { sub: 'arrived' }], [0.2, 'r2', { sub: 'arrived' }], ...reply('back', 0.5), ...reply('res', 0.5), [2.2, 'k1', { sub: 'it worked' }], [2.2, 'k2', { sub: 'it worked' }]] },
      { len: 6, hot: [0, 2, 4], text: T > 1 ? `For a drive of ${T} seconds, choose the action. The service left you waiting for ${T} seconds without a word.` : 'For something that takes a second or less, the service is enough, and it needs much less code.', do: [[0.4, T > 1 ? 'k2' : 'k1', { c: 'on' }], [0.4, 'note', { text: T > 1 ? 'Long job: action' : 'Quick job: service', c: 'strong' }]] }] };
  },
});
}

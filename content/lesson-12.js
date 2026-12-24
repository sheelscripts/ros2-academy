{
const PY = 'robot_services', CPP = 'robot_services_cpp', ABOUT = 'Switches the motor of the robot on and off.', PROGRAMS = ['motor_switch', 'motor_client'];
const serverPy = `import rclpy
from rclpy.executors import ExternalShutdownException
from rclpy.node import Node
from std_srvs.srv import SetBool


class MotorSwitch(Node):

    def __init__(self):
        super().__init__('motor_switch')
        self.motor_on = False
        self.service = self.create_service(
            SetBool, 'enable_motor', self.on_request)
        self.get_logger().info('Ready for requests')

    def on_request(self, request, response):
        if request.data == self.motor_on:
            response.success = False
            response.message = 'Nothing to change'
        else:
            self.motor_on = request.data
            response.success = True
            response.message = f'Motor on: {self.motor_on}'
        self.get_logger().info(response.message)
        return response
` + ROS.pyMain('MotorSwitch');
const clientPy = `import sys

import rclpy
from rclpy.executors import ExternalShutdownException
from rclpy.node import Node
from std_srvs.srv import SetBool


class MotorClient(Node):

    def __init__(self):
        super().__init__('motor_client')
        self.client = self.create_client(SetBool, 'enable_motor')

    def ask(self, on):
        while not self.client.wait_for_service(timeout_sec=1.0):
            self.get_logger().info('Waiting for motor_switch')
        request = SetBool.Request()
        request.data = on
        return self.client.call_async(request)


def main():
    rclpy.init()
    node = MotorClient()
    try:
        future = node.ask('on' in sys.argv)
        rclpy.spin_until_future_complete(node, future)
        answer = future.result()
        node.get_logger().info(f'{answer.success}: {answer.message}')
    except (KeyboardInterrupt, ExternalShutdownException):
        pass
    finally:
        node.destroy_node()
        rclpy.try_shutdown()


if __name__ == '__main__':
    main()
`;
const serverCpp = `#include <memory>

#include "rclcpp/rclcpp.hpp"
#include "std_srvs/srv/set_bool.hpp"

using std_srvs::srv::SetBool;

class MotorSwitch : public rclcpp::Node
{
public:
  MotorSwitch()
  : Node("motor_switch")
  {
    service_ = create_service<SetBool>(
      "enable_motor",
      [this](
        const std::shared_ptr<SetBool::Request> request,
        std::shared_ptr<SetBool::Response> response) {
        on_request(*request, *response);
      });
    RCLCPP_INFO(get_logger(), "Ready for requests");
  }

private:
  void on_request(const SetBool::Request & request, SetBool::Response & response)
  {
    if (request.data == motor_on_) {
      response.success = false;
      response.message = "Nothing to change";
    } else {
      motor_on_ = request.data;
      response.success = true;
      response.message = motor_on_ ? "Motor on: true" : "Motor on: false";
    }
    RCLCPP_INFO(get_logger(), "%s", response.message.c_str());
  }

  rclcpp::Service<SetBool>::SharedPtr service_;
  bool motor_on_ = false;
};
` + ROS.cppMain('MotorSwitch');
const clientCpp = `#include <chrono>
#include <memory>
#include <string>

#include "rclcpp/rclcpp.hpp"
#include "std_srvs/srv/set_bool.hpp"

using namespace std::chrono_literals;
using std_srvs::srv::SetBool;

int main(int argc, char ** argv)
{
  rclcpp::init(argc, argv);
  auto node = std::make_shared<rclcpp::Node>("motor_client");
  auto client = node->create_client<SetBool>("enable_motor");

  while (!client->wait_for_service(1s)) {
    if (!rclcpp::ok()) {
      return 1;
    }
    RCLCPP_INFO(node->get_logger(), "Waiting for motor_switch");
  }

  auto request = std::make_shared<SetBool::Request>();
  request->data = argc > 1 && std::string(argv[1]) == "on";
  auto future = client->async_send_request(request);

  if (rclcpp::spin_until_future_complete(node, future) ==
    rclcpp::FutureReturnCode::SUCCESS)
  {
    auto answer = future.get();
    RCLCPP_INFO(
      node->get_logger(), "%s: %s",
      answer->success ? "true" : "false", answer->message.c_str());
  }
  rclcpp::shutdown();
  return 0;
}
`;
const L = (l) => l === 'py' ? PY : CPP;

LESSONS[12] = {
  goal: 'By the end, one node will be able to ask another to switch the motor on, and get an answer it can rely on.',
  minutes: 50,
  needs: 'You need Lessons 10 and 11.',
  words: ['service', 'request', 'response', 'client', 'server', 'future'],
  scene: 'services', chooser: true, whenTitle: 'Use a service when',
  sceneNote: 'A real answer usually takes a few thousandths of a second.',
  problem: `<p>You want to switch the motor on before the robot drives. If you publish “motor on” on a topic, you never find out <strong>whether anyone heard it</strong>. Perhaps the motor node was still starting. Perhaps it refused, because the motor was already on.</p>
    <p>Some things need a reply: did it work, and if not, why not?</p>`,
  analogy: `<p>A topic is a radio station. It talks, and it does not know who is listening. A <strong>service</strong> is a phone call to a shop. You ask one question, wait for a moment, and get one answer.</p>
    <p>The caller is the <strong>client</strong>. The shop is the <strong>server</strong>. Many people can call the same shop, but each call gets its own answer.</p>`,
  breaks: 'On the phone, you hear at once if the line goes dead. A service client does not. If the server crashes before it answers, the client keeps waiting unless you give it a time limit.',
  use: ['You need to know whether it worked: “switch the motor on”.', 'You ask a quick question: “is the battery healthy?”', 'It happens now and then, not many times a second.'],
  avoid: ['The data keeps flowing, such as sensor readings. Use a topic.', 'The job takes longer than a moment, or you may want to cancel it. Use an action, from Lesson 13.', 'It is a setting that belongs to one node. Use a parameter, from Lesson 16.'],
  mistake: 'The most famous trap is to wait for an answer <strong>inside a callback</strong>. The node can do only one thing at a time. It is busy waiting, so it can never receive the answer it waits for, and it freezes. Send the request, let the callback end, and handle the answer in a second callback.',
  tree: {
    py: [
      [0, 'robot_ws/src/', '', 'All your packages live here.'],
      [1, `${PY}/`, 'new', 'The package for this lesson.'],
      [2, `${PY}/motor_switch.py`, 'new', 'The server. It owns the motor and answers requests.'],
      [2, `${PY}/motor_client.py`, 'new', 'The client. It asks once, prints the answer, and ends.'],
      [2, 'setup.py', 'changed', 'Names both programs.'],
      [2, 'package.xml', 'changed', 'Adds std_srvs, a package with ready-made service types.'],
    ],
    cpp: [
      [0, 'robot_ws/src/', '', 'All your packages live here.'],
      [1, `${CPP}/`, 'new', 'The package for this lesson.'],
      [2, 'src/motor_switch.cpp', 'new', 'The server. It owns the motor and answers requests.'],
      [2, 'src/motor_client.cpp', 'new', 'The client. It asks once, prints the answer, and ends.'],
      [2, 'CMakeLists.txt', 'changed', 'Builds both programs.'],
      [2, 'package.xml', 'changed', 'Adds std_srvs, a package with ready-made service types.'],
    ],
  },
  patternNote: 'The first part belongs in the server, and the second in the client.',
  skeleton: {
    py: { lang: 'py', code: `# Server
self.service = self.create_service(TYPE, 'SERVICE_NAME', self.ON_REQUEST)

def ON_REQUEST(self, request, response):
    response.FIELD = ANSWER
    return response

# Client
self.client = self.create_client(TYPE, 'SERVICE_NAME')
request = TYPE.Request()
request.FIELD = QUESTION
future = self.client.call_async(request)
` },
    cpp: { lang: 'cpp', code: `// Server
service_ = create_service<TYPE>(
  "SERVICE_NAME",
  [this](
    const std::shared_ptr<TYPE::Request> request,
    std::shared_ptr<TYPE::Response> response) {
    response->FIELD = ANSWER;
  });

// Client
auto client = node->create_client<TYPE>("SERVICE_NAME");
auto request = std::make_shared<TYPE::Request>();
request->FIELD = QUESTION;
auto future = client->async_send_request(request);
` },
  },
  codeNote: 'SetBool is a ready-made service type. The request holds one yes or no, called data. The response holds success and a message for people.',
  lineNote: 'Lesson 8 explains the package files the same way.',
  files: {
    py: [
      { path: `~/robot_ws/src/${PY}/${PY}/motor_switch.py`, lang: 'py', role: 'The server', code: serverPy },
      { path: `~/robot_ws/src/${PY}/${PY}/motor_client.py`, lang: 'py', role: 'The client', code: clientPy },
      ...ROS.extras('py', PY, ABOUT, PROGRAMS, ['rclpy', 'std_srvs'])],
    cpp: [
      { path: `~/robot_ws/src/${CPP}/src/motor_switch.cpp`, lang: 'cpp', role: 'The server', code: serverCpp },
      { path: `~/robot_ws/src/${CPP}/src/motor_client.cpp`, lang: 'cpp', role: 'The client', code: clientCpp },
      ...ROS.extras('cpp', CPP, ABOUT, PROGRAMS, ['rclcpp', 'std_srvs'])],
  },
  notes: {
    py: [
      ['from std_srvs.srv', 'Brings in SetBool, a ready-made service type for “switch this on or off”.', 'NameError: SetBool is not defined.'],
      ['self.motor_on = False', 'Remembers whether the motor is on. It starts switched off.', 'The first request fails with an AttributeError.'],
      ['self.service = ', 'Opens the service and keeps hold of it.', 'Clients wait forever, because nobody offers the service.'],
      ["SetBool, 'enable_motor'", 'The type, the name, and the function that answers. The client has to use the same type and name.', 'The client waits for a service that does not exist.'],
      ["self.get_logger().info('Ready", 'Tells you that the server is running.', 'The server works, but looks as if it hangs.'],
      ['def on_request', 'Runs once for each request. ROS 2 hands you the question and an empty answer.', 'The create_service line fails.'],
      ['if request.data == self.motor_on', 'Checks whether the motor already is the way the client wants it.', 'You cannot tell the client that nothing changed.'],
      ['response.success = False', 'The answer: no, that did not do anything.', 'It is False anyway, because an empty answer starts with False. The line makes your intention clear.'],
      ["response.message = 'Nothing", 'Tells people why.', 'The client hears “no” without a reason.'],
      ['self.motor_on = request.data', 'Switches the pretend motor. A real robot would send a signal to the hardware here.', 'The server says yes, but nothing changes.'],
      ['response.success = True', 'The answer: yes, it worked.', 'The client believes that it failed.'],
      ["response.message = f'Motor", 'Reports the new state in words.', 'The message stays empty.'],
      ['self.get_logger().info(response', 'Also prints the answer in the server’s terminal.', 'You cannot follow what the server does.'],
      ['return response', 'Sends the answer back. Beginners often forget this line.', 'The server stops with a TypeError, and the client never gets an answer.'],
      ['self.client = ', 'Prepares to call the service enable_motor.', 'There is nothing to ask with.'],
      ['def ask', 'Sends one request. on is True or False.', 'main has nothing to call.'],
      ['while not self.client.wait_for_service', 'Checks once a second whether the server is running.', 'If the server is not ready yet, the request may get lost and the client waits forever.'],
      ["self.get_logger().info('Waiting", 'Shows that the client is waiting, and for whom.', 'The program looks as if it hangs.'],
      ['request = SetBool.Request()', 'Takes an empty request. A service type has two forms, and this is the first.', 'There is nothing to send.'],
      ['request.data = on', 'Fills in the question.', 'You always ask to switch the motor off.'],
      ['return self.client.call_async', 'Sends the request and returns at once. What you get is a future: a promise that the answer will be in there later.', 'The request is never sent.'],
      ["future = node.ask('on'", 'Asks for “on” if you typed the word on, and otherwise for “off”.', 'Nothing is asked.'],
      ['rclpy.spin_until_future_complete', 'Runs the node until the answer has arrived.', 'future.result() is still empty, so the next lines fail.'],
      ['answer = future.result()', 'Takes the response out of the future.', 'You cannot read the answer.'],
      ["node.get_logger().info(f'{answer", 'Prints both parts of the answer.', 'It works, but you do not see the result.'],
      ...ROS.notes.py,
    ],
    cpp: [
      ['#include "std_srvs', 'Loads SetBool, a ready-made service type for “switch this on or off”. SetBool becomes set_bool in the file name.', 'The compiler does not know SetBool.'],
      ['using std_srvs', 'Lets you write SetBool instead of std_srvs::srv::SetBool.', 'You have to write the long name everywhere.'],
      ['MotorSwitch()', 'The constructor: runs once when the node is created.', 'Nothing gets set up.'],
      ['service_ = ', 'Opens the service and keeps hold of it.', 'Clients wait forever, because nobody offers the service.'],
      ['"enable_motor",', 'The name of the service. The client has to use the same one.', 'The client waits for a service that does not exist.'],
      ['[this](', 'Starts a lambda with two inputs, listed on the next lines.', 'It does not compile, because the service needs a function to call.'],
      ['const std::shared_ptr<SetBool::Request>', 'The question from the client.', 'You cannot see what the client wants.'],
      ['std::shared_ptr<SetBool::Response>', 'The empty answer, for you to fill in.', 'You cannot answer.'],
      ['on_request(*request', 'Passes both to on_request. The * means “the thing this pointer points to”.', 'The client gets an empty answer.'],
      ['});', 'Ends the lambda and the create_service call.', 'The compiler expects more code and stops.'],
      ['RCLCPP_INFO(get_logger(), "Ready', 'Tells you that the server is running.', 'The server works, but looks as if it hangs.'],
      ['void on_request', 'Handles one request. The response has no const, because you change it.', 'The lambda has nothing to call, so it does not compile.'],
      ['if (request.data == motor_on_)', 'Checks whether the motor already is the way the client wants it.', 'You cannot tell the client that nothing changed.'],
      ['response.success = false', 'The answer: no, that did not do anything.', 'It is false anyway. The line makes your intention clear.'],
      ['response.message = "Nothing', 'Tells people why.', 'The client hears “no” without a reason.'],
      ['motor_on_ = request.data', 'Switches the pretend motor. A real robot would send a signal to the hardware here.', 'The server says yes, but nothing changes.'],
      ['response.success = true', 'The answer: yes, it worked.', 'The client believes that it failed.'],
      ['response.message = motor_on_', 'Reports the new state in words. The ? : part picks one of two texts.', 'The message stays empty.'],
      ['RCLCPP_INFO(get_logger(), "%s"', 'Also prints the answer in the server’s terminal. c_str() turns the text into the form that %s needs.', 'You cannot follow what the server does.'],
      ['rclcpp::Service<', 'Declares the variable that holds the service.', 'If nothing holds it, the service disappears at once.'],
      ['bool motor_on_', 'Remembers whether the motor is on. It starts switched off.', 'It does not compile, because motor_on_ is unknown.'],
      ['auto node = ', 'Makes a plain node. This program is too short to need its own class.', 'There is nothing to send the request with.'],
      ['auto client = ', 'Prepares to call the service enable_motor.', 'There is nothing to ask with.'],
      ['while (!client->wait_for_service', 'Checks once a second whether the server is running.', 'If the server is not ready yet, the request may get lost and the client waits forever.'],
      ['if (!rclcpp::ok())', 'Checks whether you pressed Ctrl+C.', 'The program cannot be stopped while it waits.'],
      ['return 1;', 'Ends the program. Any number other than 0 means “it did not work”.', 'Ctrl+C has no effect in the loop.'],
      ['RCLCPP_INFO(node->get_logger(), "Waiting', 'Shows that the client is waiting, and for whom.', 'The program looks as if it hangs.'],
      ['auto request = ', 'Takes an empty request. A service type has two forms, and this is the first.', 'There is nothing to send.'],
      ['request->data = ', 'Asks for “on” if you typed the word on, and otherwise for “off”. argv holds the words you typed.', 'You always ask to switch the motor off.'],
      ['auto future = ', 'Sends the request and returns at once. What you get is a future: a promise that the answer will be in there later.', 'The request is never sent.'],
      ['if (rclcpp::spin_until', 'Runs the node until the answer has arrived.', 'The answer never arrives, because nobody receives it.'],
      ['rclcpp::FutureReturnCode', 'True if an answer came. It is not if you pressed Ctrl+C first.', 'You might read an answer that does not exist.'],
      ['auto answer = ', 'Takes the response out of the future.', 'You cannot read the answer.'],
      ['RCLCPP_INFO(', 'Prints both parts of the answer. The text and values are on the next lines.', 'It works, but you do not see the result.'],
      ['node->get_logger(), "%s: %s"', 'The logger, and the text with two places to fill.', 'RCLCPP_INFO has nothing to print, so it does not compile.'],
      ['answer->success', 'The two values: the yes or no, and the message.', 'The two %s places stay unfilled.'],
      ...ROS.notes.cpp,
    ],
  },
  run: Object.fromEntries(['py', 'cpp'].map((l) => [l, [
    ROS.start,
    ROS.create(l, L(l), [l === 'py' ? 'rclpy' : 'rclcpp', 'std_srvs']),
    ROS.paste,
    ROS.build(L(l)),
    { where: 'box', say: 'Start the server and leave it running.', cmd: `ros2 run ${L(l)} motor_switch`, out: '[INFO] [time] [motor_switch]: Ready for requests' },
    ROS.another('second'),
    { where: 'box', say: 'Ask twice. The second time, there is nothing left to change.', cmd: `ros2 run ${L(l)} motor_client on\nros2 run ${L(l)} motor_client on`, out: `[INFO] [time] [motor_client]: ${l === 'py' ? 'True' : 'true'}: Motor on: ${l === 'py' ? 'True' : 'true'}\n[INFO] [time] [motor_client]: ${l === 'py' ? 'False' : 'false'}: Nothing to change` },
    { where: 'box', say: 'You can also ask without writing a client. This is the best way to test a new server.', cmd: 'ros2 service list | grep motor\nros2 service type /enable_motor\nros2 service call /enable_motor std_srvs/srv/SetBool "{data: false}"', out: `/enable_motor\n…\nstd_srvs/srv/SetBool\nresponse:\nstd_srvs.srv.SetBool_Response(success=True, message='Motor on: ${l === 'py' ? 'False' : 'false'}')`, note: 'The list also shows services such as /motor_switch/get_parameters. Every node offers those by itself, and Lesson 16 uses them.' + ' ' + ROS.again },
  ]])),
  errors: [
    { msg: 'Waiting for motor_switch, again and again', cause: 'The server is not running, or the name of the service is different on the two sides.', fix: 'ros2 service list | grep motor', then: 'If nothing appears, start the server. If the name looks different, correct it in one of the files, and build again.' },
    { msg: { py: 'TypeError, as soon as the first request arrives', cpp: 'The answer is always false with an empty message' }, cause: { py: 'The callback does not end with return response, so ROS 2 has nothing to send back.', cpp: 'You filled in a copy. The response needs a & in on_request, so that you change the original.' }, fix: { py: 'return response', cpp: 'void on_request(const SetBool::Request & request, SetBool::Response & response)' }, lang: { py: 'py', cpp: 'cpp' }, label: 'What it should look like' },
    { msg: 'The node freezes when it calls a service', cause: 'You wait for the answer inside a callback. The answer can only arrive after that callback has ended.', fix: { py: 'future = self.client.call_async(request)\nfuture.add_done_callback(self.on_answer)', cpp: 'client_->async_send_request(\n  request, [this](rclcpp::Client<SetBool>::SharedFuture future) {on_answer(future.get());});' }, lang: { py: 'py', cpp: 'cpp' }, label: 'Inside a callback, do this instead', then: 'ROS 2 then calls on_answer when the answer is there, and your node stays free in the meantime.' },
  ],
  exercise: {
    task: 'Add a second service to the same server. It is called <code>motor_state</code>, has the ready-made type <code>std_srvs/srv/Trigger</code>, and says whether the motor is on, without changing anything. Trigger has an empty request, and its response has the same two fields as SetBool.',
    check: 'ros2 service call /motor_state std_srvs/srv/Trigger', checkNote: 'Build, source, restart the server, and ask it:', expect: { py: "std_srvs.srv.Trigger_Response(success=True, message='Motor on: False')", cpp: "std_srvs.srv.Trigger_Response(success=True, message='Motor on: false')" },
    hints: ['A node can offer as many services as you like. Each needs its own variable and its own callback.', { py: 'Import both types in one line: from std_srvs.srv import SetBool, Trigger.', cpp: 'You need one more #include. The file is called trigger.hpp.' }, 'The callback gets a request even though it is empty. You can ignore it.'],
    solution: {
      py: [{ path: `~/robot_ws/src/${PY}/${PY}/motor_switch.py`, lang: 'py', code: serverPy.replace('import SetBool', 'import SetBool, Trigger').replace("        self.get_logger().info('Ready", "        self.state_service = self.create_service(\n            Trigger, 'motor_state', self.on_state)\n        self.get_logger().info('Ready").replace('    def on_request', "    def on_state(self, request, response):\n        response.success = True\n        response.message = f'Motor on: {self.motor_on}'\n        return response\n\n    def on_request") }],
      cpp: [{ path: `~/robot_ws/src/${CPP}/src/motor_switch.cpp`, lang: 'cpp', code: serverCpp.replace('set_bool.hpp"\n', 'set_bool.hpp"\n#include "std_srvs/srv/trigger.hpp"\n').replace('using std_srvs::srv::SetBool;\n', 'using std_srvs::srv::SetBool;\nusing std_srvs::srv::Trigger;\n').replace('    RCLCPP_INFO(get_logger(), "Ready', `    state_service_ = create_service<Trigger>(
      "motor_state",
      [this](
        const std::shared_ptr<Trigger::Request>,
        std::shared_ptr<Trigger::Response> response) {
        response->success = true;
        response->message = motor_on_ ? "Motor on: true" : "Motor on: false";
      });
    RCLCPP_INFO(get_logger(), "Ready`).replace('  bool motor_on_', '  rclcpp::Service<Trigger>::SharedPtr state_service_;\n  bool motor_on_') }],
    },
  },
  quiz: [
    { q: 'Ten nodes need the distance 20 times a second. Topic or service?', a: [['A service, because each node gets its own answer.', 'That would be 200 questions a second for one number.'], ['A topic.', 'Yes. The sensor sends each reading once, and everyone hears it.', 1], ['It makes no difference.', 'It does. A topic sends without being asked, and a service answers only when asked.']] },
    { q: 'call_async gives you a future. What is in it straight away?', a: [['The answer.', 'The answer needs a moment. The call returns before it arrives.'], ['Nothing yet. The answer appears in it later.', 'Yes. That is why you spin until it is complete.', 1], ['The time at which the answer will arrive.', 'Nobody knows that beforehand. It may never arrive.']] },
    { q: 'The server crashes before it answers. What does the client do?', a: [['It gets an error message.', 'ROS 2 does not tell the client. The line just stays silent.'], ['It keeps waiting, unless you give it a time limit.', 'Yes. spin_until_future_complete accepts a time limit for this reason.', 1], ['It restarts the server.', 'A client cannot start other programs.']] },
  ],
  sources: [['About services (ROS 2 Jazzy docs)', 'https://docs.ros.org/en/jazzy/Concepts/Basic/About-Services.html'], ['Service and client in Python (ROS 2 Jazzy docs)', 'https://docs.ros.org/en/jazzy/Tutorials/Beginner-Client-Libraries/Writing-A-Simple-Py-Service-And-Client.html'], ['Service and client in C++ (ROS 2 Jazzy docs)', 'https://docs.ros.org/en/jazzy/Tutorials/Beginner-Client-Libraries/Writing-A-Simple-Cpp-Service-And-Client.html'], ['Why waiting in a callback freezes a node (ROS 2 Jazzy docs)', 'https://docs.ros.org/en/jazzy/How-To-Guides/Sync-Vs-Async.html']],
  cheat: { title: 'Services', rows: [['ros2 service list', 'Every service that exists now'], ['ros2 service type /SERVICE', 'Which type it uses'], ['ros2 service call /SERVICE TYPE "{FIELD: VALUE}"', 'Ask it by hand']] },
};

SCENES.services = Story({
  label: 'A client sends one request to a server and waits. The server does its work and sends one response back.',
  size: { wide: [960, 330], narrow: [360, 470] },
  params: [{ id: 's', label: 'Time the server needs', min: 1, max: 5, step: 1, value: 2, format: (v) => `${v} s` }],
  code: (p, broken, lang) => lang === 'py'
    ? ['# client', "while not self.client.wait_for_service(1.0):", "    self.get_logger().info('Waiting')", 'future = self.client.call_async(request)', 'rclpy.spin_until_future_complete(node, future)', 'answer = future.result()', '', '# server', 'def on_request(self, request, response):', '    self.motor_on = request.data', '    response.success = True', '    return response']
    : ['// client', 'while (!client->wait_for_service(1s)) {', '  RCLCPP_INFO(node->get_logger(), "Waiting"); }', 'auto future = client->async_send_request(request);', 'rclcpp::spin_until_future_complete(node, future);', 'auto answer = future.get();', '', '// server', 'void on_request(request, response) {', '  motor_on_ = request.data;', '  response.success = true;', '}'],
  build(p, broken, narrow) {
    const box = (r, more) => ({ t: 'box', x: r[0], y: r[1], w: r[2], h: r[3], ...more });
    const G = narrow ? { c: [60, 38, 240, 76], s: [60, 300, 240, 76], up: [[120, 114], [120, 300]], dn: [[240, 300], [240, 114]], q: [[120, 136], [120, 278]], r: [[240, 278], [240, 136]], n: [180, 440], lab: [180, 20], bar: [60, 400, 240] }
      : { c: [20, 90, 230, 100], s: [710, 90, 230, 100], up: [[250, 118], [710, 118]], dn: [[710, 164], [250, 164]], q: [[312, 118], [648, 118]], r: [[648, 164], [312, 164]], n: [480, 304], lab: [480, 74], bar: [710, 214, 230] };
    const items = {
      client: box(G.c, { title: 'motor_client', sub: 'starting', c: 'nd' }), server: box(G.s, { title: 'motor_switch', sub: broken ? 'not running' : 'ready', c: broken ? 'bad' : 'nd', o: broken ? 0.6 : 1 }),
      up: { t: 'line', c: broken ? 'bad' : 'sv', pts: G.up, o: 0 }, dn: { t: 'line', c: 'sv', pts: G.dn, o: 0 }, name: { t: 'txt', x: G.lab[0], y: G.lab[1], text: 'service /enable_motor', c: 'svname', o: 0 },
      req: { t: 'tok', c: 'sv', x: G.q[0][0], y: G.q[0][1], text: 'on?', w: narrow ? 56 : 74, o: 0 }, res: { t: 'tok', c: 'sv', x: G.r[0][0], y: G.r[0][1], text: 'yes', w: narrow ? 56 : 74, o: 0 },
      note: { t: 'txt', big: 1, x: G.n[0], y: G.n[1], text: '' },
    };
    if (broken) return { items, live: 1, breakAt: 1, steps: [
      { len: 4.5, hot: [1], text: 'The client looks for a service called enable_motor.', do: [[0.6, 'client', { sub: 'looking' }], [0.6, 'name', { o: 1 }], [0.6, 'up', { o: 1 }]] },
      { len: 5 + p.s, hot: [1, 2], text: 'The server is not running. The client checks once a second and tells you that it is waiting.', do: Array.from({ length: 4 + p.s }, (_, i) => [0.6 + i, 'client', { sub: `waited ${i + 1} s` }]) },
      { len: 5, hot: [1, 2], text: 'It would wait like this forever. Without this check, the request would be sent to nobody. Start the server, and the client carries on by itself.', do: [[0.5, 'note', { text: 'Start motor_switch first', c: 'bad' }]] },
    ] };
    const work = Array.from({ length: p.s }, (_, i) => [0.6 + i, 'server', { sub: `working, ${i + 1} s` }]), wait = Array.from({ length: p.s }, (_, i) => [0.6 + i, 'client', { sub: `waiting, ${i + 1} s` }]);
    return { items, live: 2, breakAt: 1, steps: [
      { len: 4.5, hot: [1], text: 'The client checks that the service exists. Both sides must use the same name and the same type.', do: [[0.6, 'client', { sub: 'found it' }], [0.6, 'name', { o: 1 }], [0.6, 'up', { o: 1 }], [0.6, 'dn', { o: 1 }]] },
      { len: 4.5, hot: [3], text: 'It sends one request: switch the motor on. In return it gets a future, an empty envelope for the answer.', do: [[0.3, 'req', { o: 1 }, 0.3], [0.8, 'req', { x: G.q[1][0], y: G.q[1][1] }, 2], [3, 'req', { o: 0 }, 0.3], [0.8, 'client', { sub: 'future: empty' }]] },
      { len: 2 + p.s, hot: [4, 8, 9], text: p.s > 2 ? `The server works for ${p.s} seconds, and the client can only wait. It sees no progress and cannot cancel. For jobs this long, use an action.` : 'The server does its work while the client waits. Keep this part short.', do: [...work, ...wait] },
      { len: 4.5, hot: [10, 11], text: 'The server sends exactly one response, to the client that asked. Nobody else hears it.', do: [[0.2, 'server', { sub: 'motor is on', c: 'on' }], [0.3, 'res', { o: 1 }, 0.3], [0.8, 'res', { x: G.r[1][0], y: G.r[1][1] }, 2], [3, 'res', { o: 0 }, 0.3]] },
      { len: 5, hot: [5], text: 'The answer is in the future. The client knows that it worked, and can go on.', do: [[0.4, 'client', { sub: 'answer: yes', c: 'on' }], [0.4, 'note', { text: 'One question, one answer', c: 'strong' }]] },
    ] };
  },
});
}

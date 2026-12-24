{
const GZ = 'robot_gazebo', MODEL = 'robot_description', YAML = `controller_manager:
  ros__parameters:
    update_rate: 100
    joint_state_broadcaster:
      type: joint_state_broadcaster/JointStateBroadcaster
    diff_drive:
      type: diff_drive_controller/DiffDriveController

diff_drive:
  ros__parameters:
    left_wheel_names: ["left_wheel_joint"]
    right_wheel_names: ["right_wheel_joint"]
    wheel_separation: 0.24
    wheel_radius: 0.05
    odom_frame_id: odom
    base_frame_id: base_link
    enable_odom_tf: true
`;
const SPAWN = "        Node(\n            package='controller_manager', executable='spawner',\n            arguments=['joint_state_broadcaster', 'diff_drive',\n                       '--controller-ros-args', '-r diff_drive/odom:=odom']),\n";
LESSONS[29] = {
  goal: 'By the end, your robot will drive with the same control software that real robots use, and you will know which single part has to change for real motors.',
  minutes: 75,
  needs: 'You need Lessons 19, 27 and 28.',
  words: ['controller', 'hardware interface', 'plugin', 'joint', 'odometry', 'simulation time'],
  scene: 'control', whenTitle: 'Use ros2_control when',
  sceneNote: 'The slider sets the speed in the command.',
  problem: `<p>The plugin from Lesson 27 only exists in Gazebo. On the day your real robot stands on the table, <strong>you can throw it away</strong>. You need new code that reads /cmd_vel, calculates wheel speeds, talks to the motors, reads them back and works out the odometry.</p>
    <p>Then you buy other motors, and begin again. And every small difference between the simulator and reality is a new place for mistakes.</p>`,
  analogy: `<p>Think of a lamp and a socket. The lamp does not know whether the electricity comes from the wind or from a power station. The socket is always the same. If the power station changes, nobody has to buy a new lamp.</p>
    <p>In <strong>ros2_control</strong>, the lamp is a <strong>controller</strong>: it knows how a robot with two wheels drives. The power station is the <strong>hardware interface</strong>: it knows your motors. The socket between them is a simple agreement: “I give you a speed for each wheel, and you tell me how far it has turned.”</p>`,
  breaks: 'A lamp works in every socket at once. A controller has to be started first: it is loaded, configured and activated, like the lifecycle nodes in Lesson 19. And only one controller at a time may give commands to a wheel.',
  use: ['There will be a real robot, now or later.', 'You want finished, tested controllers for wheels, arms or grippers.', 'You want to swap between simulator and real robot without changing your own nodes.'],
  avoid: ['You only want to try something out quickly in Gazebo. The plugin from Lesson 27 needs less text.', 'Your robot comes with its own driver that already offers /cmd_vel and /odom. Then the work is done.'],
  mistake: 'You send speeds, nothing moves, and there is no error. Look at the <strong>type</strong>: this controller expects <code>TwistStamped</code>, a speed with a time on it. A plain <code>Twist</code>, as in Lesson 27, does not reach it. The reason for the time: if a command is older than half a second, the controller stops the robot.',
  tree: [
    [0, 'robot_docker/', '', 'The recipe of your container, from Lesson 3.'], [1, 'Dockerfile', 'changed', 'Three more lines, so that the new programs are there next time.'],
    [0, 'robot_ws/src/', '', 'All your packages live here.'], [1, `${MODEL}/`, '', 'Your robot.'],
    [2, 'urdf/control.xacro', 'new', 'Which joints can be controlled, and by what.'], [2, 'urdf/robot.urdf.xacro', 'changed', 'Includes control.xacro instead of gazebo.xacro.'], [2, 'urdf/gazebo.xacro', '', 'Not used any more. You can keep it for comparison.'],
    [1, `${GZ}/`, '', 'The simulator package.'], [2, 'config/controllers.yaml', 'new', 'The settings of the controllers.'], [2, 'config/bridge.yaml', 'changed', 'Shorter: four topics no longer need the bridge.'], [2, 'launch/sim.launch.py', 'changed', 'Starts the controllers as well.'], [2, 'package.xml', 'changed', 'Lists the new packages.'],
  ],
  patternNote: 'For each joint: what may be commanded, and what is measured.',
  skeleton: { lang: 'xml', label: 'The socket between controller and motor', code: `<ros2_control name="NAME" type="system">
  <hardware>
    <plugin>WHO_TALKS_TO_THE_MOTORS</plugin>
  </hardware>
  <joint name="JOINT">
    <command_interface name="velocity"/>
    <state_interface name="position"/>
    <state_interface name="velocity"/>
  </joint>
</ros2_control>
` },
  codeNote: 'There is no Python or C++ in this lesson. You only describe and configure, and finished controllers do the work. For a real robot, you would change exactly one line in control.xacro: the plugin in the hardware block. The manufacturer of the motors often has one for you.',
  lineNote: 'You know robot.urdf.xacro from Lesson 23, and package.xml from Lesson 17.',
  files: [
    { path: `~/robot_ws/src/${MODEL}/urdf/control.xacro`, lang: 'xml', role: 'What can be controlled', code: `<?xml version="1.0"?>
<robot xmlns:xacro="http://www.ros.org/wiki/xacro">
  <gazebo reference="caster">
    <mu1>0.01</mu1>
    <mu2>0.01</mu2>
  </gazebo>

  <ros2_control name="rover_wheels" type="system">
    <hardware>
      <plugin>gz_ros2_control/GazeboSimSystem</plugin>
    </hardware>
    <joint name="left_wheel_joint">
      <command_interface name="velocity"/>
      <state_interface name="position"/>
      <state_interface name="velocity"/>
    </joint>
    <joint name="right_wheel_joint">
      <command_interface name="velocity"/>
      <state_interface name="position"/>
      <state_interface name="velocity"/>
    </joint>
  </ros2_control>

  <gazebo>
    <plugin filename="gz_ros2_control-system" name="gz_ros2_control::GazeboSimROS2ControlPlugin">
      <parameters>$(find robot_gazebo)/config/controllers.yaml</parameters>
    </plugin>
  </gazebo>
</robot>
`, notes: [
      ['<?xml', 'Says that this is an XML file.', 'Most programs still read the file, but it is not tidy XML.'], ['<robot xmlns', 'A Xacro file that is included by another one.', 'The file cannot be read.'],
      ['<gazebo reference', 'The support slides, as in Lesson 27.', 'The support rubs on the floor.'], ['<mu1>', 'Hardly any friction, forwards.', 'The support slows the robot down.'], ['<mu2>', 'Hardly any friction, sideways.', 'The robot has trouble turning.'],
      ['<ros2_control', 'Begins the description of the socket. system means: several joints that belong together.', 'The controllers find no wheels.'], ['<hardware>', 'Who talks to the motors?', 'Nobody turns the wheels.'],
      ['<plugin>gz_ros2_control/', 'The simulated motors. For a real robot, the name of your motor driver stands here, and nothing else changes.', 'ros2_control does not know whom to talk to, and stops.'],
      ['<joint', 'One of the wheels, with the same name as in the robot file.', 'The controller does not find this wheel, and refuses to start.'], ['<command_interface', 'This may be commanded: a speed.', 'The controller cannot give commands, and refuses to start.'],
      ['<state_interface name="position"', 'This is measured: how far the wheel has turned.', 'There is no odometry, and the controller refuses to start.'], ['<state_interface name="velocity"', 'This is measured, too: how fast it is turning.', 'The speed of the wheels is missing in /joint_states.'],
      ['<gazebo>', 'Something that Gazebo needs to know about the whole robot.', 'The plugin does not belong anywhere.'], ['<plugin filename="gz_ros2_control', 'Starts the manager of all controllers inside Gazebo. On a real robot, it is a program of its own, called ros2_control_node.', 'There is no manager, and the spawner waits for ever.'],
      ['<parameters>', 'The settings file for the manager. $(find …) is the Xacro way to find a package.', 'The manager does not know any controllers.'], ['</', 'The end of a block that was opened further up.', 'The file cannot be read.'],
    ] },
    { path: `~/robot_ws/src/${GZ}/config/controllers.yaml`, lang: 'yaml', role: 'The settings of the controllers', code: YAML, notes: [
      ['controller_manager:', 'The settings of the manager.', 'The manager uses defaults, and knows no controllers.'], ['ros__parameters:', 'The fixed word from Lesson 16.', 'The file cannot be read.'], ['update_rate', '100 times a second: read the wheels, calculate, give commands.', 'It uses its default.'],
      ['joint_state_broadcaster:', 'The first controller. It only listens, and gives no commands.', 'The spawner does not find it.'], ['type: joint_state', 'What it is: it publishes /joint_states.', 'The manager does not know what to load.'], ['diff_drive:', 'The second controller, and further down, its settings. You choose this name.', 'The spawner does not find it, or it has no settings.'], ['type: diff_drive', 'What it is: the finished controller for robots with two driven wheels.', 'The manager does not know what to load.'],
      ['left_wheel_names', 'Which joints are on the left? It is a list, because some robots have two wheels on each side.', 'The controller refuses to start.'], ['right_wheel_names', 'Which joints are on the right?', 'The controller refuses to start.'], ['wheel_separation', 'The distance between the wheels: 0.20 + 0.01 + 0.03. YAML cannot calculate, so if you change the robot, change this as well.', 'The controller refuses to start, or turns wrongly.'], ['wheel_radius', 'The radius, as in the robot file.', 'The controller refuses to start, or drives too fast or too slowly.'],
      ['odom_frame_id', 'The frame where the robot started.', 'It uses odom, which is the default.'], ['base_frame_id', 'The frame that moves.', 'It uses base_link, which is the default.'], ['enable_odom_tf', 'Publish the position on /tf as well.', 'It does that by default.'],
    ] },
    { path: `~/robot_ws/src/${GZ}/launch/sim.launch.py`, lang: 'py', role: 'The launch file, with the controllers', code: ROS.sim(1, SPAWN), notes: [
      ["package='controller_manager'", 'The spawner. It loads the controllers, configures and activates them, and then ends.', 'The controllers are never started, and the robot does not react.'], ["arguments=['joint_state_broadcaster'", 'The two names from controllers.yaml.', 'The spawner does not know what to start.'], ["'--controller-ros-args'", 'Renames the topic /diff_drive/odom to /odom, as remapping did in Lesson 17.', 'It works, but the topic has its long name.'],
      ['bridge = ', 'The list for the bridge.', 'The bridge has no list.'], ["[FindPackageShare('robot_gazebo'), 'config'", 'The path of the list.', 'It does not run, because the path has no parts.'], ["parameters=[{'config_file'", 'Gives the list to the bridge.', 'Nothing is translated.'],
      ...[['from ', 'Brings in what the lines below use.', 'NameError in the lines that use it.'], ['def generate_launch_description', 'The function that ros2 launch looks for.', 'ros2 launch stops.'], ['return LaunchDescription', 'Hands over the list of things to start.', 'ros2 launch has nothing to start.']],
      ['model = ', 'Your robot.', 'There is no robot.'], ['world = ', 'Your room.', 'There is no room.'], ['gazebo = ', 'The finished launch file that starts Gazebo.', 'There is nothing to include.'], ['[FindPackageShare', 'The parts of the path.', 'It does not run, because the path has no parts.'], ['description = ', 'Runs Xacro, and keeps the URDF as a text.', 'Nobody knows the robot.'],
      ['IncludeLaunchDescription', 'Starts one half of Gazebo.', 'This half does not start.'], ['gazebo, launch_arguments', '-s -r is the physics, and -g is the window.', 'Gazebo does not know what to do.'], ['Node(', 'Starts one program.', 'This program does not start.'], ['package=', 'The package, and which program in it.', 'ros2 launch does not know what to start.'], ['executable=', 'The name of the program.', 'ros2 launch does not know what to start.'], ['parameters=', 'The robot as a text.', 'The program stops.'], ["'use_sim_time'", 'Use the clock of the simulator.', 'The frames carry the wrong time.'], ['arguments=', 'Where create finds the robot.', 'create does not know what to bring in.'], ["'-name'", 'The name and the height.', 'The robot starts in the floor.'],
    ] },
    { path: `~/robot_ws/src/${MODEL}/urdf/robot.urdf.xacro`, lang: 'xml', skip: true, role: 'The robot, with other lines at the end', code: ROS.rover(['control.xacro', 'sensors.xacro']) },
    { path: `~/robot_ws/src/${GZ}/config/bridge.yaml`, lang: 'yaml', skip: true, role: 'The list, now shorter', code: ROS.bridge('clock', 'scan', 'image') },
    ...ROS.data(GZ, 'The simulated world of the rover.', 'worlds launch config', ['controller_manager', 'diff_drive_controller', 'gz_ros2_control', 'joint_state_broadcaster', 'launch_ros', 'robot_description', 'robot_state_publisher', 'ros_gz_bridge', 'ros_gz_sim', 'xacro']),
  ],
  run: [
    ROS.start,
    { where: 'box', say: 'Install ros2_control, the finished controllers, and the connection to Gazebo.', cmd: 'apt-get update\napt-get install -y ros-jazzy-ros2-control ros-jazzy-ros2-controllers ros-jazzy-gz-ros2-control' },
    { where: 'edit', say: 'To have them in your next container as well, open robot_docker/Dockerfile, and add these lines below <code>ros-jazzy-ros-gz \\</code>:<br><code>ros-jazzy-ros2-control \\</code><br><code>ros-jazzy-ros2-controllers \\</code><br><code>ros-jazzy-gz-ros2-control \\</code><br>You do not have to build the image again now.' },
    ROS.paste, ROS.build(MODEL, GZ),
    { where: 'box', say: 'Open the desktop from Lesson 3 in your browser. Then start the simulation.', cmd: `ros2 launch ${GZ} sim.launch.py`, out: '…\n[spawner-6] [INFO] [time] […]: Loaded joint_state_broadcaster\n[spawner-6] [INFO] [time] […]: Configured and activated joint_state_broadcaster\n[spawner-6] [INFO] [time] […]: Loaded diff_drive\n[spawner-6] [INFO] [time] […]: Configured and activated diff_drive\n[INFO] [spawner-6]: process has finished cleanly [pid 106]' },
    ROS.another('second'),
    { where: 'box', say: 'Which controllers are running, and which wheels do they hold?', cmd: 'ros2 control list_controllers\nros2 control list_hardware_interfaces', out: 'diff_drive              diff_drive_controller/DiffDriveController      active\njoint_state_broadcaster joint_state_broadcaster/JointStateBroadcaster  active\ncommand interfaces\n\t…\n\tleft_wheel_joint/velocity [available] [claimed]\n\tright_wheel_joint/velocity [available] [claimed]\nstate interfaces\n\tleft_wheel_joint/position\n\t…', note: 'claimed means: a controller holds this wheel, and no other one can give it commands.' },
    { where: 'box', say: 'Drive with the keyboard. The first setting puts the time on each command, and the second one uses the name of this controller.', cmd: 'ros2 run teleop_twist_keyboard teleop_twist_keyboard --ros-args -p stamped:=true -r cmd_vel:=/diff_drive/cmd_vel', note: 'The program from Lesson 27 does not work with this controller, because it sends Twist without a time.' },
    { where: 'box', say: 'Stop it with Ctrl+C while the robot is moving. This time, the robot stops by itself after half a second. Then compare belief and reality again.', cmd: 'ros2 topic echo /odom --once --field pose.pose.position\ngz model -m rover -p', note: 'You can ignore the warnings about gz_frame_id. They come from the sensors.' },
  ],
  errors: [
    { msg: 'You send speeds, nothing moves, and there is no error', cause: 'The command has the wrong type or the wrong name, or the controller is not active. If you send with ros2 topic pub and the wrong type, you see “Waiting for at least 1 matching subscription(s)...” for ever.', fix: 'ros2 control list_controllers\nros2 topic info /diff_drive/cmd_vel', then: 'You want to see “active”, and one single type: geometry_msgs/msg/TwistStamped.' },
    { msg: '[spawner_…]: waiting for service /controller_manager/list_controllers to become available...', cause: 'If this line appears once, all is well. If it comes again and again, there is no manager. Either the robot is not in Gazebo yet, or its file does not load the plugin.', fix: 'xacro /robot_ws/src/robot_description/urdf/robot.urdf.xacro | grep gz_ros2_control', then: 'You want to see two lines. If there are none, robot.urdf.xacro does not include control.xacro.' },
    { msg: "package 'controller_manager' not found", cause: 'ros2_control is not installed in this container. Perhaps you created a new one since then, and the lines in the Dockerfile are missing.', fix: 'apt-get update\napt-get install -y ros-jazzy-ros2-control ros-jazzy-ros2-controllers ros-jazzy-gz-ros2-control' },
  ],
  exercise: {
    task: 'A child gets hold of the keyboard. Make sure that your robot never drives forward faster than 0.2 metres per second, whatever somebody sends. Do not write any code: the controller already has such a setting.',
    check: "ros2 topic pub -r 10 -t 30 /diff_drive/cmd_vel geometry_msgs/msg/TwistStamped '{twist: {linear: {x: 1.0}}}' > /dev/null &\nsleep 3\nros2 topic echo /odom --once --field twist.twist.linear.x", checkNote: 'Build, source, launch again, and send 1.0 m/s:', expect: '0.2017676767672527\n---',
    hints: ['Look at the parameters of the controller with: ros2 param list /diff_drive', 'You are looking for linear.x.max_velocity.', 'In the YAML file, you can write the name with its dots on one line, below enable_odom_tf.'],
    solution: [{ path: `~/robot_ws/src/${GZ}/config/controllers.yaml`, lang: 'yaml', code: YAML + '    linear.x.max_velocity: 0.2\n' }],
  },
  quiz: [
    { q: 'You move from the simulator to a real robot with other motors. What has to change?', a: [['The controller', 'The controller only knows two wheels and their size. That stays the same.'], ['The plugin in the hardware block', 'Yes. This one part knows the motors.', 1], ['Every node that sends speeds', 'They do not even notice.']] },
    { q: 'What does joint_state_broadcaster do?', a: [['It moves the wheels.', 'It gives no commands. That is why it can run beside every other controller.'], ['It publishes how far each joint has turned.', 'Yes. robot_state_publisher makes the frames from it.', 1], ['It checks the settings.', 'The manager does that when it loads a controller.']] },
    { q: 'Your program crashes while the robot is driving. Why is that less dangerous here than in Lesson 27?', a: [['The controller stops the robot if no new command comes for half a second.', 'Yes. This is called a timeout, and every real robot needs one.', 1], ['ros2_control starts your program again.', 'It knows nothing about your program.'], ['Gazebo pauses.', 'The simulation carries on.']] },
  ],
  sources: [['Getting started with ros2_control (Jazzy docs)', 'https://control.ros.org/jazzy/doc/getting_started/getting_started.html'], ['The diff_drive_controller (Jazzy docs)', 'https://control.ros.org/jazzy/doc/ros2_controllers/diff_drive_controller/doc/userdoc.html'], ['gz_ros2_control, the connection to Gazebo (Jazzy docs)', 'https://control.ros.org/jazzy/doc/gz_ros2_control/doc/index.html'], ['The controller manager and its spawner (Jazzy docs)', 'https://control.ros.org/jazzy/doc/ros2_control/controller_manager/doc/userdoc.html']],
  cheat: { title: 'ros2_control', rows: [['ros2 control list_controllers', 'Which controllers are active?'], ['ros2 control list_hardware_interfaces', 'What can be commanded and measured, and who holds it?'], ['ros2 control switch_controllers --deactivate NAME', 'Switch a controller off. --activate switches it on'], ['ros2 run teleop_twist_keyboard teleop_twist_keyboard --ros-args -p stamped:=true -r cmd_vel:=/diff_drive/cmd_vel', 'Drive with the keyboard']] },
};

SCENES.control = Story({
  label: 'A speed command goes to a controller, which calculates wheel speeds. A hardware interface passes them to simulated or real motors, and the measured turns come back.',
  size: { wide: [960, 430], narrow: [360, 610] }, codeLang: 'xml', codeTitle: 'In control.xacro, and in the terminal',
  params: [{ id: 'v', label: 'Command', min: 0.1, max: 0.5, step: 0.1, value: 0.2, format: (v) => `${(+v).toFixed(1)} m/s` }],
  code: (p, broken) => ['<plugin>gz_ros2_control/GazeboSimSystem</plugin>', '<command_interface name="velocity"/>', '<state_interface name="position"/>', '', `<!-- ros2 control list_controllers:  diff_drive  ${broken ? 'inactive' : 'active'} -->`],
  build(p, broken, narrow) {
    const box = (r, more) => ({ t: 'box', x: r[0], y: r[1], w: r[2], h: r[3], ...more }), v = +p.v, w = v / 0.05, W = `${w.toFixed(0)} rad/s`;
    const y = narrow ? [44, 170, 296] : [60, 60, 60], C = narrow ? [40, y[0], 280, 60] : [150, 60, 230, 84], H = narrow ? [40, y[1], 280, 60] : [480, 60, 200, 84], S = narrow ? [10, y[2], 164, 60] : [780, 24, 164, 76], R = narrow ? [186, y[2], 164, 60] : [780, 128, 164, 76];
    const items = {
      c: box(C, { title: 'Controller diff_drive', sub: broken ? 'inactive' : 'knows two wheels', c: broken ? 'bad' : 'nd' }), h: box(H, { title: 'Hardware interface', sub: 'knows the motors', c: 'nd' }), s: box(S, { title: 'Gazebo', sub: 'simulated motors', c: '' }), r: box(R, { title: 'Real robot', sub: 'real motors', c: 'dim' }),
      l0: { t: 'line', c: 't', pts: narrow ? [[180, 8], [180, 44]] : [[20, 102], [150, 102]] }, l1: { t: 'line', pts: narrow ? [[140, 104], [140, 170]] : [[380, 86], [480, 86]] }, l2: { t: 'line', pts: narrow ? [[120, 230], [92, 296]] : [[680, 90], [780, 62]] }, l3: { t: 'line', c: 'open', pts: narrow ? [[240, 230], [268, 296]] : [[680, 116], [780, 166]], o: 0.35 }, l4: { t: 'line', pts: narrow ? [[220, 104], [220, 170]] : [[380, 122], [480, 122]] },
      n0: { t: 'txt', c: 't', x: narrow ? 200 : 74, y: narrow ? 24 : 82, a: narrow ? 'start' : 'middle', text: 'cmd_vel' }, n1: { t: 'txt', x: narrow ? 116 : 430, y: narrow ? 142 : 58, a: narrow ? 'end' : 'middle', text: 'speed' }, n4: { t: 'txt', x: narrow ? 244 : 430, y: narrow ? 142 : 156, a: narrow ? 'start' : 'middle', text: 'turns' },
      m: { t: 'tok', x: narrow ? 180 : 52, y: narrow ? 14 : 102, text: v.toFixed(1), w: narrow ? 36 : 44, o: 0 }, a: { t: 'tok', x: narrow ? 140 : 408, y: narrow ? 114 : 86, text: w.toFixed(0), w: narrow ? 30 : 36, c: 'file', o: 0 }, b: { t: 'tok', x: narrow ? 220 : 452, y: narrow ? 160 : 122, text: w.toFixed(0), w: narrow ? 30 : 36, c: 'file', o: 0 },
      floor: { t: 'line', pts: narrow ? [[10, 520], [350, 520]] : [[100, 372], [860, 372]] },
      car: { t: 'fn', x: narrow ? 90 : 220, turn: 0, draw(put, s) { const k = narrow ? 330 : 420; Rover.side(put, 'r', s.x, (narrow ? 520 : 372) - 0.05 * k, k, { turn: s.turn, c: 'on' }); } },
      note: { t: 'txt', big: 1, x: narrow ? 180 : 480, y: narrow ? 582 : 412, text: '' } };
    const dist = narrow ? v * 330 : v * 840, go = (d) => [[d, 'car', { x: items.car.x + dist, turn: v * 2 / 0.05 }, 2.6]];
    const cmd = [[0.4, 'm', { o: 1 }, 0.2], [0.8, 'm', narrow ? { y: 32 } : { x: 124 }, 1], [2, 'm', { o: 0 }, 0.2]];
    if (broken) return { items, live: 1, breakAt: 1, steps: [
      { len: 4.5, hot: [4], text: 'The controller has been loaded, but nobody has activated it. It is quiet, like an inactive lifecycle node.', do: [] },
      { len: 6, hot: [4], text: `You send ${v.toFixed(1)} metres per second. The command arrives, and the controller ignores it.`, do: [...cmd, [2.2, 'c', { sub: 'ignores the command' }]] },
      { len: 5.5, hot: [4], text: 'The motors are fine, and the names are right. Still, nothing moves, and there is no error. ros2 control list_controllers shows the reason.', do: [[0.4, 'note', { text: 'Nothing moves', c: 'bad' }], [0.6, 'l1', { c: 'bad' }]] }] };
    return { items, live: 1, breakAt: 1, steps: [
      { len: 5, hot: [], text: 'Three layers. The controller knows how a robot with two wheels drives. The hardware interface knows the motors. Neither knows anything about the other’s work.', do: [[0.5, 'c', { c: 'on' }], [2, 'c', { c: 'nd' }], [2, 'h', { c: 'on' }], [3.5, 'h', { c: 'nd' }]] },
      { len: 6, hot: [1], text: `The command says ${v.toFixed(1)} metres per second. With wheels of 5 cm, that is ${v.toFixed(1)} / 0.05 = ${w.toFixed(0)} radians per second. This is what the controller passes on.`, do: [...cmd, [2.2, 'c', { sub: `each wheel: ${W}` }], [3, 'a', { o: 1 }, 0.2], [3.4, 'a', narrow ? { y: 160 } : { x: 452 }, 0.9], [4.5, 'a', { o: 0 }, 0.2]] },
      { len: 7, hot: [0, 2], text: 'The hardware interface turns the simulated motors, and measures how far they have really turned. The controller works out the odometry from that.', do: [[0.4, 's', { c: 'on' }], ...go(0.8), [2.4, 'b', { o: 1 }, 0.2], [2.8, 'b', narrow ? { y: 114 } : { x: 408 }, 0.9], [3.9, 'b', { o: 0 }, 0.2], [4, 'c', { sub: 'publishes /odom' }], [4, 'n4', { c: 'strong' }]] },
      { len: 6, hot: [0], text: 'For the real robot, you replace one line: the plugin of the hardware interface. Everything above it stays as it is.', do: [[0.4, 's', { c: 'dim' }], [0.4, 'l2', { o: 0.35 }], [1, 'r', { c: 'on' }], [1, 'l3', { c: '', o: 1 }], [1, 'h', { sub: 'another plugin' }], [2, 'note', { text: 'One line changes', c: 'strong' }]] }] };
  },
});
}

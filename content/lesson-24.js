{
const PKG = 'robot_description', LAUNCH = `from launch import LaunchDescription
from launch.substitutions import Command, PathJoinSubstitution
from launch_ros.actions import Node
from launch_ros.parameter_descriptions import ParameterValue
from launch_ros.substitutions import FindPackageShare


def generate_launch_description():
    share = FindPackageShare('robot_description')
    model = PathJoinSubstitution([share, 'urdf', 'robot.urdf.xacro'])
    view = PathJoinSubstitution([share, 'rviz', 'robot.rviz'])
    description = ParameterValue(Command(['xacro ', model]), value_type=str)
    return LaunchDescription([
        Node(
            package='robot_state_publisher',
            executable='robot_state_publisher',
            parameters=[{'robot_description': description}]),
        Node(
            package='joint_state_publisher_gui',
            executable='joint_state_publisher_gui'),
        Node(package='rviz2', executable='rviz2', arguments=['-d', view]),
    ])
`, RVIZ = `Panels:
  - Class: rviz_common/Displays
    Name: Displays
Window Geometry:
  Width: 1000
  Height: 640
Visualization Manager:
  Global Options:
    Fixed Frame: base_link
  Displays:
    - Class: rviz_default_plugins/Grid
      Name: Grid
      Enabled: true
      Cell Size: 0.1
    - Class: rviz_default_plugins/RobotModel
      Name: RobotModel
      Enabled: true
      Description Topic:
        Value: /robot_description
    - Class: rviz_default_plugins/TF
      Name: TF
      Enabled: true
      Marker Scale: 0.3
  Views:
    Current:
      Class: rviz_default_plugins/Orbit
      Distance: 1.0
      Pitch: 0.5
      Yaw: 0.8
`;
LESSONS[24] = {
  goal: 'By the end, you will see your robot on the screen, and turn its wheels with your mouse.',
  minutes: 60,
  needs: 'You need Lessons 17 and 23, and the desktop from Lesson 3 in your browser.',
  words: ['RViz', 'transform', 'joint', 'launch file', 'topic', 'radian'],
  scene: 'states', whenTitle: 'Open RViz when',
  sceneNote: 'The slider turns the left wheel.',
  problem: `<p>Your robot exists only as text. Is the wheel on the correct side? Does the scanner sit on the roof, or inside it? <strong>You cannot see it</strong>, and check_urdf only tells you that the text is tidy.</p>
    <p>In Lesson 22, there was one more gap: TF2 did not know where the wheels are, because nobody had said how far they have turned.</p>`,
  analogy: `<p>Think of a puppet theatre. The puppet maker has a drawing of the puppet: that is the <strong>URDF</strong>. One person calls out: “Left arm up by 30 degrees!” Another person looks at the drawing and works out where the hand is now. A third person shows it to the audience.</p>
    <p>In ROS 2, <strong>joint_state_publisher</strong> calls out the angles, <strong>robot_state_publisher</strong> works out where all parts are, and <strong>RViz</strong> shows the result.</p>`,
  breaks: 'In the theatre, the puppet can knock over a cup. In RViz, nothing can fall, and nothing can bump into anything. RViz only shows what the programs tell it. For real physics, you need Gazebo, in the next lesson.',
  use: ['You want to see whether your robot file is right.', 'You want to know what your robot believes: where it is, and what its sensors see.', 'A real robot behaves strangely. RViz works in the same way with a real one.'],
  avoid: ['You want to try out how the robot drives, brakes or falls. RViz has no physics.', 'You only need a number. ros2 topic echo and tf2_echo are quicker.'],
  mistake: 'The robot is white, or all in one place, and there is a red error next to RobotModel. In most cases, the <strong>Fixed Frame</strong> is wrong. This is the frame that RViz holds still. If it does not exist, RViz can draw nothing.',
  tree: [
    [0, 'robot_docker/', '', 'The recipe of your container, from Lesson 3.'],
    [1, 'Dockerfile', 'changed', 'One more line, so that the new program is there next time.'],
    [0, 'robot_ws/src/', '', 'All your packages live here.'],
    [1, `${PKG}/`, '', 'The package from Lessons 22 and 23.'],
    [2, 'launch/display.launch.py', 'new', 'Starts all three programs.'],
    [2, 'rviz/robot.rviz', 'new', 'What RViz should show when it opens.'],
    [2, 'CMakeLists.txt', 'changed', 'Installs the two new folders.'],
    [2, 'package.xml', 'changed', 'Lists the programs that the launch file starts.'],
  ],
  patternNote: 'You will use these lines in every launch file for a robot: run Xacro, and hand the result to robot_state_publisher.',
  skeleton: { lang: 'py', label: 'From a Xacro file to a robot (always Python here)', code: `model = PathJoinSubstitution(
    [FindPackageShare('PACKAGE'), 'urdf', 'FILE.urdf.xacro'])
description = ParameterValue(Command(['xacro ', model]), value_type=str)

Node(
    package='robot_state_publisher',
    executable='robot_state_publisher',
    parameters=[{'robot_description': description}])
` },
  codeNote: 'You write no node in this lesson. All three programs come with ROS 2, so there is no difference between Python and C++.',
  lineNote: 'Lesson 17 explains the parts that every launch file has, and also CMakeLists.txt and package.xml.',
  files: [
    { path: `~/robot_ws/src/${PKG}/launch/display.launch.py`, lang: 'py', role: 'The launch file', code: LAUNCH, notes: [
      ['from launch import', 'Brings in the list that a launch file has to return.', 'NameError: LaunchDescription is not defined.'],
      ['from launch.substitutions', 'Brings in Command, which runs a command and uses what it prints.', 'NameError: Command is not defined.'],
      ['from launch_ros.actions', 'Brings in Node for launch files.', 'NameError: Node is not defined.'],
      ['from launch_ros.parameter_descriptions', 'Brings in a wrapper that says which type a parameter has.', 'NameError: ParameterValue is not defined.'],
      ['from launch_ros.substitutions', 'Brings in the helper that finds installed packages.', 'NameError: FindPackageShare is not defined.'],
      ['def generate_launch_description', 'The function that ros2 launch looks for.', 'ros2 launch stops, because the function is missing.'],
      ['share = ', 'The folder where your package is installed.', 'The next two lines do not know where to look.'],
      ['model = ', 'The path of your Xacro file.', 'There is no robot to show.'],
      ['view = ', 'The path of the settings for RViz.', 'RViz does not know which file to load.'],
      ['description = ', 'Runs xacro when you launch, and keeps the finished URDF as a text. The space after xacro is needed, because the path comes right after it. value_type=str says: this is a text, do not try to read it as YAML.', 'The launch file stops, or complains that it cannot parse the text as YAML.'],
      ['return LaunchDescription', 'Hands over the list of things to start.', 'ros2 launch has nothing to start.'],
      ['Node(package=\'rviz2\'', 'Starts RViz. -d means: open this settings file.', 'You see no picture. Or RViz opens empty, and you have to add everything by hand.'],
      ['Node(', 'Starts one program. Its details follow.', 'This program does not start.'],
      ["package='robot_state", 'The program that works out where all the parts are.', 'Nobody publishes the frames, and RViz shows errors.'],
      ["package='joint_state", 'The program with the sliders, which calls out the angles.', 'The wheels have no position.'],
      ['executable=', 'The name of the program in this package.', 'ros2 launch does not know what to start.'],
      ['parameters=', 'Gives it the whole robot as a parameter. It also publishes it, on the topic /robot_description.', 'The program stops, because it has no robot.'],
    ] },
    { path: `~/robot_ws/src/${PKG}/rviz/robot.rviz`, lang: 'yaml', role: 'What RViz shows', code: RVIZ, notes: [
      ['Panels', 'Which lists and tools surround the picture?', 'You only see the picture.'],
      ['- Class: rviz_common/Displays', 'The list on the left. Here you can switch things on and off, and you see errors.', 'There is no list, so you do not see the errors.'],
      ['Window Geometry', 'The size of the window.', 'The window is very small.'], ['Width', '1000 points wide.', 'RViz chooses a width.'], ['Height', '640 points high.', 'RViz chooses a height.'],
      ['Visualization Manager', 'The main part of an RViz settings file.', 'RViz ignores the file and opens empty.'],
      ['Global Options', 'Settings for the whole picture.', 'RViz uses its default.'],
      ['Fixed Frame', 'The frame that stands still in the picture. All others are drawn from its point of view.', 'RViz uses map, and your robot has no such frame.'],
      ['Displays', 'The list of things to draw.', 'The picture is empty.'],
      ['- Class: rviz_default_plugins/Grid', 'Lines on the floor.', 'The robot floats in the dark.'],
      ['- Class: rviz_default_plugins/RobotModel', 'The robot itself.', 'You see everything except the robot.'],
      ['- Class: rviz_default_plugins/TF', 'The frames, as small arrows: red is x, green is y, blue is z.', 'You do not see the frames.'],
      ['Class: rviz_default_plugins/Orbit', 'A camera that circles around the robot when you drag the mouse.', 'RViz uses the same one as its default.'],
      ['Name', 'The name in the list on the left.', 'The entry has no name.'],
      ['Enabled', 'Is it switched on?', 'You have to tick the box yourself.'],
      ['Cell Size', 'One square is 10 cm.', 'One square is 1 metre, and your small robot looks lost.'],
      ['Description Topic', 'Where does the robot come from?', 'RobotModel does not know what to draw.'],
      ['Value', 'The topic on which robot_state_publisher publishes the URDF.', 'RobotModel does not know what to draw.'],
      ['Marker Scale', 'Smaller arrows, because the robot is small.', 'The arrows cover the robot.'],
      ['Views', 'Where you look from.', 'You look from far away.'], ['Current', 'The view when RViz opens.', 'RViz uses its default.'],
      ['Distance', 'One metre away.', 'You look from ten metres away.'], ['Pitch', 'From slightly above, in radians.', 'RViz uses its default.'], ['Yaw', 'From the front left.', 'RViz uses its default.'],
    ] },
    ...ROS.data(PKG, 'Describes the rover: parts, sizes and connections.', 'urdf launch rviz', ['joint_state_publisher_gui', 'launch_ros', 'robot_state_publisher', 'rviz2', 'xacro']),
  ],
  run: [
    ROS.start,
    { where: 'box', say: 'One program is not in your container yet: the window with the sliders. Install it.', cmd: 'apt-get update\napt-get install -y ros-jazzy-joint-state-publisher-gui' },
    { where: 'edit', say: 'The container keeps the program as long as the container exists. To have it next time as well, open robot_docker/Dockerfile, and add this line below <code>ros-jazzy-ros-gz \\</code>:<br><code>ros-jazzy-joint-state-publisher-gui \\</code><br>You do not have to build the image again now.' },
    { where: 'box', say: 'Create the two folders.', cmd: `cd /robot_ws/src/${PKG}\nmkdir -p launch rviz` },
    ROS.paste, ROS.build(PKG),
    { where: 'box', say: 'Open the desktop from Lesson 3 in your browser. Then start everything.', cmd: `ros2 launch ${PKG} display.launch.py`, out: '[INFO] [robot_state_publisher-1]: process started with pid [101]\n[INFO] [joint_state_publisher_gui-2]: process started with pid [102]\n[INFO] [rviz2-3]: process started with pid [103]\n…\n[robot_state_publisher-1] [INFO] [time] [robot_state_publisher]: Robot initialized\n…', note: 'Two windows appear on the desktop: one with two sliders, and RViz with your blue robot. Move a slider, and look at the small arrows on the wheel. Drag in the RViz picture to look around. A warning that KDL does not support a root link with an inertia is harmless here.' },
    ROS.another('second'),
    { where: 'box', say: 'See what is behind it. The slider publishes angles, and the wheel now has a place in TF2.', cmd: 'ros2 topic echo /joint_states --once\nros2 run tf2_ros tf2_echo base_link left_wheel', out: "name:\n- left_wheel_joint\n- right_wheel_joint\nposition:\n- 0.0\n- 0.0\n…\n- Translation: [0.000, 0.120, 0.000]", note: ROS.again },
  ],
  errors: [
    { msg: 'No transform from [left_wheel] to [base_link]', cause: 'RViz shows this next to RobotModel. Nobody publishes the angle of this joint, so nobody knows where the wheel is.', fix: 'ros2 topic echo /joint_states --once', then: 'If nothing comes, joint_state_publisher_gui is not running.' },
    { msg: 'Frame [map] does not exist', cause: 'The Fixed Frame is a frame that your robot does not have. This happens when RViz starts without your settings file.', fix: 'ros2 run tf2_tools view_frames', then: 'Choose one of the frames that exist. In RViz, you find Fixed Frame at the top left, under Global Options. Here it is base_link.' },
    { msg: "package 'joint_state_publisher_gui' not found", cause: 'It is not installed. Perhaps you created a new container since then, and the line in the Dockerfile is missing.', fix: 'apt-get update\napt-get install -y ros-jazzy-joint-state-publisher-gui' },
  ],
  exercise: {
    task: 'Sometimes, you only want to look at the robot, without the window with the sliders. Add an option called <code>gui</code>, with the default <code>true</code>. With <code>gui:=false</code>, the launch file should start <code>joint_state_publisher</code> instead. This program has no window, and says 0 for each joint.',
    check: `ros2 launch ${PKG} display.launch.py gui:=false`, expect: '[INFO] [robot_state_publisher-1]: process started with pid [101]\n[INFO] [joint_state_publisher-2]: process started with pid [102]\n[INFO] [rviz2-3]: process started with pid [103]',
    hints: ['You know DeclareLaunchArgument and LaunchConfiguration from Lesson 17.', 'A Node can have a condition. IfCondition and UnlessCondition come from launch.conditions.', "Write two nodes: one with condition=IfCondition(gui), and one with condition=UnlessCondition(gui)."],
    solution: [{ path: `~/robot_ws/src/${PKG}/launch/display.launch.py`, lang: 'py', code: LAUNCH
      .replace('from launch.substitutions import Command, PathJoinSubstitution', 'from launch.actions import DeclareLaunchArgument\nfrom launch.conditions import IfCondition, UnlessCondition\nfrom launch.substitutions import (\n    Command, LaunchConfiguration, PathJoinSubstitution)')
      .replace("    share = Find", "    gui = LaunchConfiguration('gui')\n    share = Find")
      .replace('    return LaunchDescription([\n', "    return LaunchDescription([\n        DeclareLaunchArgument('gui', default_value='true'),\n")
      .replace("            executable='joint_state_publisher_gui'),\n", "            executable='joint_state_publisher_gui',\n            condition=IfCondition(gui)),\n        Node(\n            package='joint_state_publisher',\n            executable='joint_state_publisher',\n            condition=UnlessCondition(gui)),\n") }],
  },
  quiz: [
    { q: 'You move a slider. Which program works out where the wheel is now?', a: [['joint_state_publisher_gui', 'It only says the angle.'], ['robot_state_publisher', 'Yes. It knows the URDF and the angle, and works out the position.', 1], ['RViz', 'RViz only draws what it receives.']] },
    { q: 'In RViz, your robot stands in the middle of a wall, and nothing happens. Why?', a: [['RViz only shows things. It has no physics.', 'Yes. Walls that stop a robot exist in Gazebo, or in reality.', 1], ['The collision shapes are missing.', 'RViz does not use them, except to draw them if you want.'], ['The wall is too thin.', 'The thickness makes no difference.']] },
    { q: 'On the real robot, who publishes /joint_states?', a: [['joint_state_publisher_gui, as here.', 'Then the picture would follow your mouse, and not the robot.'], ['Nobody. Real robots do not need it.', 'Then nobody would know where the wheels and the arms are.'], ['The program that reads the sensors in the motors.', 'Yes. In Lesson 29, this is ros2_control.', 1]] },
  ],
  sources: [['Using URDF with robot_state_publisher (ROS 2 Jazzy docs)', 'https://docs.ros.org/en/jazzy/Tutorials/Intermediate/URDF/Using-URDF-with-Robot-State-Publisher-py.html'], ['RViz user guide (ROS 2 Jazzy docs)', 'https://docs.ros.org/en/jazzy/Tutorials/Intermediate/RViz/RViz-User-Guide/RViz-User-Guide.html']],
  cheat: { title: 'Look at your robot', rows: [['ros2 launch robot_description display.launch.py', 'Show the robot in RViz, with sliders'], ['rviz2 -d FILE.rviz', 'Open RViz with saved settings'], ['ros2 topic echo /joint_states --once', 'How far has each joint turned?']] },
};

SCENES.states = Story({
  label: 'The angle of a wheel goes from a slider window to robot_state_publisher, which works out the frames, and RViz draws the robot.',
  size: { wide: [960, 400], narrow: [360, 560] }, codeLang: 'bash', codeTitle: 'What you would see in a terminal',
  params: [{ id: 'g', label: 'Angle of the wheel', min: 0, max: 180, step: 15, value: 90, format: (v) => `${v}°` }],
  code: (p, broken) => ['ros2 topic echo /joint_states', broken ? '# nothing: nobody publishes' : `#   left_wheel_joint: ${(p.g * Math.PI / 180).toFixed(2)}`, 'ros2 run tf2_ros tf2_echo base_link left_wheel', broken ? '#   frame does not exist' : `#   0.12 m to the left, turned by ${p.g} degrees`],
  build(p, broken, narrow) {
    const box = (r, more) => ({ t: 'box', x: r[0], y: r[1], w: r[2], h: r[3], ...more }), rad = p.g * Math.PI / 180, k = narrow ? 700 : 620;
    const J = narrow ? [10, 10, 340, 58] : [16, 40, 230, 84], R = narrow ? [10, 142, 340, 58] : [366, 40, 230, 84], V = narrow ? [10, 274, 340, 270] : [716, 40, 228, 340];
    const items = {
      j: box(J, { title: narrow ? 'joint_state_publisher_gui' : 'Window with sliders', sub: broken ? 'not running' : 'left wheel: 0.00', c: broken ? 'bad' : 'nd' }),
      r: box(R, { title: 'robot_state_publisher', sub: 'knows the URDF', c: 'nd' }), v: box(V, { title: 'RViz', sub: 'draws', c: 'nd' }),
      l1: { t: 'line', c: 't', pts: narrow ? [[180, 68], [180, 142]] : [[246, 82], [366, 82]], o: broken ? 0.3 : 1 }, l2: { t: 'line', c: 't', pts: narrow ? [[180, 200], [180, 274]] : [[596, 82], [716, 82]] },
      n1: { t: 'txt', c: 't', x: narrow ? 100 : 306, y: narrow ? 109 : 34, text: '/joint_states' }, n2: { t: 'txt', c: 't', x: narrow ? 142 : 656, y: narrow ? 241 : 34, text: '/tf' },
      m1: { t: 'tok', x: narrow ? 180 : 278, y: narrow ? 82 : 82, text: rad.toFixed(2), w: narrow ? 44 : 52, o: 0 }, m2: { t: 'tok', x: narrow ? 180 : 624, y: narrow ? 214 : 82, text: 'frames', w: narrow ? 54 : 58, o: 0 },
      car: { t: 'fn', turn: 0, w: broken ? 0 : 1, draw(put, s) { Rover.side(put, 'r', narrow ? 236 : 876, narrow ? 460 : 250, k, { turn: s.turn, wheel: s.w, c: 'on' }); } },
      note: { t: 'txt', big: 1, x: narrow ? 180 : 830, y: narrow ? 526 : 350, text: '' },
      tip: { t: 'txt', big: 1, x: narrow ? 180 : 360, y: narrow ? 334 : 240, text: narrow ? '' : 'The robot file never changes. Only the angle does.', a: 'middle' },
    };
    if (broken) return { items, live: 1, breakAt: 1, steps: [
      { len: 4.5, hot: [], text: 'The program that says the angles is not running. This is what happened at the end of Lesson 22.', do: [] },
      { len: 6, hot: [0, 1, 2, 3], text: 'robot_state_publisher knows the body and everything that is screwed on. For the wheels, it needs an angle, and nobody gives it one.', do: [[0.5, 'm2', { o: 1 }, 0.2], [0.9, 'm2', narrow ? { y: 262 } : { x: 688 }, 1], [2, 'm2', { o: 0 }, 0.2], [2, 'r', { sub: 'no angle for the wheels' }]] },
      { len: 6, hot: [2, 3], text: `RViz draws a robot without wheels, and shows an error. Whether the wheel should be at ${p.g} degrees or not makes no difference.`, do: [[0.4, 'v', { c: 'bad' }], [0.6, 'note', { text: narrow ? 'No transform from left_wheel' : 'No transform', c: 'bad' }]] }] };
    return { items, live: 1, breakAt: 1, steps: [
      { len: 4.5, hot: [], text: 'Three programs work together. The robot file is known from the start, and it does not change.', do: [] },
      { len: 6, hot: [0, 1], text: `You move the slider to ${p.g} degrees. The window publishes the angle in radians: ${rad.toFixed(2)}.`, do: [[0.4, 'j', { c: 'on', sub: `left wheel: ${rad.toFixed(2)}` }], [1, 'm1', { o: 1 }, 0.2], [1.4, 'm1', narrow ? { y: 128 } : { x: 334 }, 1.2], [2.8, 'm1', { o: 0 }, 0.2], [2.9, 'j', { c: 'nd' }]] },
      { len: 6, hot: [2, 3], text: 'robot_state_publisher takes the angle and the URDF, and works out where each part is. It publishes the result as frames.', do: [[0.3, 'r', { c: 'on', sub: 'works out the frames' }], [1.6, 'm2', { o: 1 }, 0.2], [2, 'm2', narrow ? { y: 260 } : { x: 687 }, 1.2], [3.4, 'm2', { o: 0 }, 0.2], [3.4, 'r', { c: 'nd', sub: 'knows the URDF' }]] },
      { len: 6, hot: [3], text: 'RViz draws every part at the place where its frame is. The line on the wheel shows how far it has turned.', do: [[0.3, 'car', { turn: rad }, 1.8], [2.4, 'note', { text: `Turned by ${p.g}°`, c: 'strong' }]] }] };
  },
});
}

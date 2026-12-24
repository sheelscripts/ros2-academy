{
const PKG = 'robot_bringup';
const launch = (x) => `from launch import LaunchDescription
from launch.actions import DeclareLaunchArgument
from launch.substitutions import LaunchConfiguration, PathJoinSubstitution
from launch_ros.actions import Node
from launch_ros.substitutions import FindPackageShare


def generate_launch_description():
    robot = LaunchConfiguration('robot')
    settings = PathJoinSubstitution(
        [FindPackageShare('${PKG}'), 'config', 'robot.yaml'])
    return LaunchDescription([
        DeclareLaunchArgument('robot', default_value='rover'),
        Node(
            package='robot_topics${x}', executable='distance_sensor',
            namespace=robot,
            remappings=[('distance', 'front_distance')],
            respawn=True, respawn_delay=2.0),
        Node(
            package='robot_topics${x}', executable='obstacle_monitor',
            namespace=robot,
            remappings=[('distance', 'front_distance')]),
        Node(
            package='robot_params${x}', executable='speed_limit',
            namespace=robot,
            parameters=[settings, {'robot_name': robot}]),
    ])
`;
const two = `from launch import LaunchDescription
from launch.actions import IncludeLaunchDescription
from launch.substitutions import PathJoinSubstitution
from launch_ros.substitutions import FindPackageShare


def generate_launch_description():
    one_robot = PathJoinSubstitution(
        [FindPackageShare('${PKG}'), 'launch', 'robot.launch.py'])
    return LaunchDescription([
        IncludeLaunchDescription(
            one_robot, launch_arguments={'robot': 'rover1'}.items()),
        IncludeLaunchDescription(
            one_robot, launch_arguments={'robot': 'rover2'}.items()),
    ])
`;
const yaml = `/**:
  ros__parameters:
    max_speed: 0.5
`;
const cmake = `cmake_minimum_required(VERSION 3.8)
project(${PKG})

find_package(ament_cmake REQUIRED)

install(DIRECTORY launch config
  DESTINATION share/\${PROJECT_NAME})

ament_package()
`;
const xml = (x) => `<?xml version="1.0"?>
<package format="3">
  <name>${PKG}</name>
  <version>0.0.1</version>
  <description>Starts the whole robot with one command.</description>
  <maintainer email="you@example.com">Your Name</maintainer>
  <license>Apache-2.0</license>

  <buildtool_depend>ament_cmake</buildtool_depend>
  <exec_depend>launch_ros</exec_depend>
  <exec_depend>robot_topics${x}</exec_depend>
  <exec_depend>robot_params${x}</exec_depend>

  <export>
    <build_type>ament_cmake</build_type>
  </export>
</package>
`;
const files = (x) => [
  { path: `~/robot_ws/src/${PKG}/launch/robot.launch.py`, lang: 'py', role: 'The launch file', code: launch(x), notes: [
    ['from launch import', 'Brings in the list that a launch file has to return.', 'NameError: LaunchDescription is not defined.'],
    ['from launch.actions', 'Brings in the action that adds an option to your launch command.', 'NameError: DeclareLaunchArgument is not defined.'],
    ['from launch.substitutions', 'Brings in values that are filled in only when you launch.', 'NameError in the lines that use them.'],
    ['from launch_ros.actions', 'Brings in Node for launch files. It starts a node, and is not the class from Lesson 9.', 'NameError: Node is not defined.'],
    ['from launch_ros.substitutions', 'Brings in a helper that finds installed packages.', 'NameError: FindPackageShare is not defined.'],
    ['def generate_launch_description', 'The function that ros2 launch looks for. The name is fixed.', 'ros2 launch stops, because the function is missing.'],
    ["robot = LaunchConfiguration", 'Stands for whatever you type after robot:=. It is not a text yet; it gets filled in at launch.', 'The lines below do not know the name of the robot.'],
    ['settings = ', 'Puts together the path of the settings file. The parts are on the next line.', 'speed_limit has no settings file.'],
    ["[FindPackageShare('robot_bringup'), 'config'", 'Starts in the folder where the package is installed, so it works on every computer.', 'It does not run, because the path has no parts.'],
    ['return LaunchDescription', 'Hands over the list of things to start.', 'ros2 launch has nothing to start.'],
    ['DeclareLaunchArgument', 'Adds the option robot, with rover as the default.', 'You have to type robot:=… every time.'],
    ['Node(', 'Starts one node. Its settings follow.', 'This program does not start.'],
    ['package=', 'Which package, and which program in it: the same two words as after ros2 run.', 'ros2 launch does not know what to start.'],
    ['namespace=robot,', 'Puts the name of the robot in front of the node and its topics: /rover/distance_sensor.', 'A second robot would use the same names, and the two would mix.'],
    ['remappings=', 'Uses front_distance wherever the code says distance. The code does not change.', 'If you remove it from only one of the two nodes, they no longer hear each other.'],
    ['respawn=True', 'Starts the program again if it ends by itself, after a pause of two seconds.', 'After a crash, the sensor stays off. Without the pause, a program that crashes at once would restart again and again, and fill your terminal.'],
    ['parameters=', 'First the settings file, then one value of our own. The later one wins.', 'The node uses the defaults from its code.'],
  ] },
  { path: `~/robot_ws/src/${PKG}/config/robot.yaml`, lang: 'yaml', role: 'The settings', code: yaml, notes: [
    ['/**:', 'Means “every node, whatever its name”. With a namespace, the node is called /rover/speed_limit, so speed_limit alone would no longer match.', 'ROS 2 does not know who the settings belong to.'],
    ['ros__parameters:', 'The fixed word from Lesson 16.', 'The node stops when it reads the file.'],
    ['max_speed:', 'The setting.', 'The node uses the default from its code.'],
  ] },
  { path: `~/robot_ws/src/${PKG}/CMakeLists.txt`, lang: 'cmake', role: 'Installs both folders', code: cmake, notes: [
    ['cmake_minimum_required', 'The oldest version of CMake that can read this file.', 'CMake warns or stops.'],
    ['project', 'The name of the package.', 'PROJECT_NAME below is empty.'],
    ['find_package', 'Loads the ROS 2 additions to CMake.', 'ament_package is an unknown command.'],
    ['install(DIRECTORY', 'Copies the two folders when you build. ros2 launch only looks at installed files.', 'ros2 launch does not find your launch file.'],
    ['DESTINATION', 'The place where other packages look for files like these.', 'CMake stops, because it does not know where to copy them.'],
    ['ament_package', 'Registers the package with ROS 2. It has to be the last line.', 'Package not found.'],
  ] },
  { path: `~/robot_ws/src/${PKG}/package.xml`, lang: 'xml', role: 'Lists what you need', code: xml(x), skip: true },
];

LESSONS[17] = {
  goal: 'By the end, you will start a whole robot with one command, and then two robots side by side.',
  minutes: 60,
  needs: 'You need the packages from Lessons 10 and 16.',
  words: ['launch file', 'namespace', 'remapping', 'parameter', 'node'],
  scene: 'launch', whenTitle: 'Write a launch file when',
  sceneNote: 'The slider sets how many robots you launch.',
  problem: `<p>Your robot now needs three programs: a sensor, a monitor and the speed limit. That is three terminals, three commands, and three chances to mistype something. A real robot easily has thirty.</p>
    <p>Then you get a second robot. Both have a node called <code>distance_sensor</code> and a topic called <code>/distance</code>. Now <strong>robot one brakes because robot two sees a wall</strong>.</p>`,
  analogy: `<p>A launch file is like the stage manager in a theatre. There is one list: who is on stage, in which costume, and what happens if somebody falls over. One signal, and everyone starts.</p>
    <p>A <strong>namespace</strong> works like a family name. There may be two Annas, but there is only one Anna Miller. <strong>Remapping</strong> is a name badge: for tonight, the person is called something else.</p>`,
  breaks: 'A stage manager waits until everyone is ready. A launch file starts all its programs at nearly the same time, and promises nothing about the order. Your nodes have to cope with that, for example by waiting for a service.',
  use: ['You start the same programs together more than once.', 'The same robot should run with different settings, such as in the house and in the simulator.', 'You run more than one robot.'],
  avoid: ['You are testing a single node. ros2 run is quicker, and its messages are easier to read.', 'You want to put decisions into it, such as “if the battery is low”. That belongs in a node.'],
  mistake: 'Beginners edit the launch file, start it again, and see the old behaviour. ros2 launch uses the <strong>installed copy</strong>. Build again after each change, or build once with <code>--symlink-install</code>, which installs a link to your file.',
  tree: [
    [0, 'robot_ws/src/', '', 'All your packages live here.'],
    [1, `${PKG}/`, 'new', 'A package without any programs. “Bringup” is the usual name for the package that starts a robot.'],
    [2, 'launch/robot.launch.py', 'new', 'The list of programs. The name has to end in launch.py.'],
    [2, 'config/robot.yaml', 'new', 'The settings for this robot.'],
    [2, 'CMakeLists.txt', 'changed', 'Installs both folders.'],
    [2, 'package.xml', 'changed', 'Lists the packages whose programs you start.'],
  ],
  patternNote: 'Every launch file has this shape: one function that returns one list.',
  skeleton: { lang: 'py', label: 'A launch file (always Python here)', code: `def generate_launch_description():
    return LaunchDescription([
        Node(
            package='PACKAGE', executable='PROGRAM',
            namespace='ROBOT',
            remappings=[('OLD_TOPIC', 'NEW_TOPIC')],
            parameters=[{'NAME': VALUE}]),
    ])
` },
  codeNote: { py: 'The three programs are your own, from Lessons 10 and 16. Nothing in their code changes.', cpp: 'Launch files are usually written in Python, even when the nodes are in C++. Only the names of the packages differ. The three programs are your own, from Lessons 10 and 16.' },
  lineNote: 'package.xml works as in Lesson 8. exec_depend means: needed when it runs, not when it is built.',
  files: { py: files(''), cpp: files('_cpp') },
  run: Object.fromEntries([['py', ''], ['cpp', '_cpp']].map(([l, x]) => [l, [
    ROS.start,
    { where: 'box', say: 'Create the package and its two folders.', cmd: `cd /robot_ws/src\nros2 pkg create --build-type ament_cmake --license Apache-2.0 ${PKG}\nmkdir -p ${PKG}/launch ${PKG}/config` },
    ROS.paste,
    ROS.build(`robot_topics${x}`, `robot_params${x}`, PKG),
    { where: 'box', say: 'Start the whole robot.', cmd: `ros2 launch ${PKG} robot.launch.py`, out: '[INFO] [distance_sensor-1]: process started with pid [101]\n[INFO] [obstacle_monitor-2]: process started with pid [102]\n[INFO] [speed_limit-3]: process started with pid [103]\n[obstacle_monitor-2] [INFO] [time] [rover.obstacle_monitor]: Clear: 1.90 m\n[speed_limit-3] [INFO] [time] [rover.speed_limit]: rover drives at up to 0.50 m/s\n…', note: 'The name at the start of each line says which program is speaking.' },
    ROS.another('second'),
    { where: 'box', say: 'Look at the names. Everything starts with /rover, and the topic is called front_distance.', cmd: 'ros2 node list\nros2 topic list', out: '/rover/distance_sensor\n/rover/obstacle_monitor\n/rover/speed_limit\n…\n/rover/front_distance\n…', note: ROS.again },
    { where: 'box', say: 'Now make the sensor crash, and watch the first terminal.', cmd: 'pkill -9 -f lib/robot_topics', out: '[ERROR] [distance_sensor-1]: process has died [pid 101, exit code -9, …].\n[INFO] [distance_sensor-1]: process started with pid [140]', note: 'The command stops the sensor and the monitor. Only the sensor comes back, after two seconds, because only the sensor has respawn=True.' },
    { where: 'box', say: 'Press Ctrl+C in the first terminal: one key stops them all. Then start the robot under another name.', cmd: `ros2 launch ${PKG} robot.launch.py --show-args\nros2 launch ${PKG} robot.launch.py robot:=kitchen_rover`, out: "Arguments (pass arguments as '<name>:=<value>'):\n\n    'robot':\n        no description given\n        (default: 'rover')\n…\n[speed_limit-3] [INFO] [time] [kitchen_rover.speed_limit]: kitchen_rover drives at up to 0.50 m/s" },
  ]])),
  errors: [
    { msg: `file 'robot.launch.py' was not found in the share directory of package '${PKG}'`, cause: 'The file is not installed. Either you did not build after creating it, or the install line in CMakeLists.txt does not mention the launch folder.', fix: `cd /robot_ws\ncolcon build --packages-select ${PKG}\nls install/${PKG}/share/${PKG}/launch`, then: 'You want to see your launch file in the list.' },
    { msg: { py: "package 'robot_topics' not found, searching: …", cpp: "package 'robot_topics_cpp' not found, searching: …" }, cause: 'The launch file wants to start a program from a package that is not built, or this terminal does not know about it.', fix: { py: 'cd /robot_ws\ncolcon build --packages-select robot_topics robot_params\nsource install/setup.bash', cpp: 'cd /robot_ws\ncolcon build --packages-select robot_topics_cpp robot_params_cpp\nsource install/setup.bash' } },
    { msg: 'The nodes run, but do not hear each other', cause: 'Their topic names differ. Often one node was remapped or got a namespace, and the other did not. A name that starts with / also ignores the namespace.', fix: 'ros2 topic info /rover/front_distance', then: 'You want to see one publisher and one subscription. A topic with only one side points to the mistake.' },
  ],
  exercise: {
    task: 'Start two robots with a single command. Write a second launch file called <code>two_robots.launch.py</code> that starts <code>robot.launch.py</code> twice: once as rover1, and once as rover2. Do not copy the list of nodes.',
    check: `ros2 launch ${PKG} two_robots.launch.py &\nsleep 5\nros2 node list`, checkNote: 'Build, source, and check your answer:', expect: '/rover1/distance_sensor\n/rover1/obstacle_monitor\n/rover1/speed_limit\n/rover2/distance_sensor\n/rover2/obstacle_monitor\n/rover2/speed_limit',
    hints: ['A launch file can include another one. The action is called IncludeLaunchDescription, and it comes from launch.actions.', 'You find the path of robot.launch.py in the same way as the path of robot.yaml, but in the folder launch.', "Pass the name on with launch_arguments={'robot': 'rover1'}.items()"],
    solution: [{ path: `~/robot_ws/src/${PKG}/launch/two_robots.launch.py`, lang: 'py', code: two }],
  },
  quiz: [
    { q: 'The code publishes on distance. The node runs in the namespace rover, and distance is remapped to front_distance. What is the full name of the topic?', a: [['/distance', 'That would be the name without a namespace and without remapping.'], ['/rover/front_distance', 'Yes. Remapping changes the name, and the namespace goes in front.', 1], ['/front_distance/rover', 'The namespace always comes first, like the outer folder in a path.']] },
    { q: 'A launch file starts the camera first and the node that uses it second. Is the camera ready when the second one starts?', a: [['Yes, the list is an order.', 'The programs are started one after another within moments. Nobody waits until the first one is ready.'], ['Not necessarily.', 'Yes. The second node has to be able to wait. Lesson 19 shows a way to control the order.', 1], ['Only if both are written in C++.', 'The language makes no difference.']] },
    { q: 'You change max_speed in the YAML file and launch again. The old value is still there. What did you forget?', a: [['To build.', 'Yes. ros2 launch reads the installed copy of the file.', 1], ['To restart the container.', 'That does not copy the file either.'], ['To change the code of the node.', 'The whole point of the file is that you do not have to.']] },
  ],
  sources: [['Creating launch files (ROS 2 Jazzy docs)', 'https://docs.ros.org/en/jazzy/Tutorials/Intermediate/Launch/Creating-Launch-Files.html'], ['Launch files in a package (ROS 2 Jazzy docs)', 'https://docs.ros.org/en/jazzy/Tutorials/Intermediate/Launch/Launch-system.html'], ['Using substitutions (ROS 2 Jazzy docs)', 'https://docs.ros.org/en/jazzy/Tutorials/Intermediate/Launch/Using-Substitutions.html'], ['Python, XML or YAML for launch files (ROS 2 Jazzy docs)', 'https://docs.ros.org/en/jazzy/How-To-Guides/Launch-file-different-formats.html']],
  cheat: { title: 'Launch files', rows: [['ros2 launch PACKAGE FILE.launch.py', 'Start everything in a launch file. Ctrl+C stops it all'], ['ros2 launch PACKAGE FILE.launch.py --show-args', 'Which options does it have?'], ['ros2 launch PACKAGE FILE.launch.py NAME:=VALUE', 'Set an option'], ['ros2 run PACKAGE PROGRAM --ros-args -r OLD:=NEW', 'Rename a topic for one program'], ['ros2 run PACKAGE PROGRAM --ros-args -r __ns:=/ROBOT', 'Put one program in a namespace']] },
};

SCENES.launch = Story({
  label: 'One launch command starts the nodes of one or more robots. Namespaces keep the topics of the robots apart.',
  size: { wide: [960, 380], narrow: [360, 520] }, codeLang: 'py', codeTitle: 'The launch file behind it',
  params: [{ id: 'n', label: 'Robots', min: 1, max: 3, step: 1, value: 2, format: (v) => `${v}` }],
  code: (p, broken) => ['def generate_launch_description():', '    return LaunchDescription([', "        Node(package='robot_topics', executable='distance_sensor',", broken ? '             # no namespace' : '             namespace=robot,', '             respawn=True, respawn_delay=2.0),', "        Node(package='robot_topics', executable='obstacle_monitor',", broken ? '             ),' : '             namespace=robot),', '    ])', ...Array.from({ length: 3 }, (_, i) => i < p.n ? `# robot ${i + 1}: ${broken ? 'no name of its own' : `robot:=rover${i + 1}`}` : '')],
  build(p, broken, narrow) {
    const box = (r, more) => ({ t: 'box', x: r[0], y: r[1], w: r[2], h: r[3], ...more }), n = p.n, y = (i) => narrow ? 108 + i * 126 : 18 + i * 114;
    const items = { file: box(narrow ? [70, 10, 220, 66] : [16, 124, 200, 84], { title: 'ros2 launch', sub: 'robot.launch.py', c: 'on' }), note: { t: 'txt', big: 1, x: narrow ? 180 : 480, y: narrow ? 506 : 368, text: '' } };
    const S = (i) => narrow ? [10, y(i) + 30, 146, 54] : [330, y(i) + 28, 190, 60], M = (i) => narrow ? [204, y(i) + 30, 146, 54] : [748, y(i) + 28, 196, 60];
    const lane = (i) => y(i) + (narrow ? 104 : 58), x = narrow ? [40, 320] : [562, 706], start = [], names = (i) => broken ? '' : `/rover${i + 1}`;
    for (let i = 0; i < n; i++) {
      items['g' + i] = { t: 'txt', c: 'strong', x: narrow ? 10 : 330, y: y(i) + (narrow ? 20 : 16), a: 'start', text: broken ? `robot ${i + 1}, no namespace` : names(i), o: 0 };
      items['s' + i] = box(S(i), { title: narrow ? 'sensor' : 'distance_sensor', sub: 'starting', c: 'nd', o: 0 });
      items['m' + i] = box(M(i), { title: narrow ? 'monitor' : 'obstacle_monitor', sub: 'starting', c: 'nd', o: 0 });
      items['l' + i] = { t: 'line', c: 't', pts: narrow ? [[20, lane(i)], [340, lane(i)]] : [[520, lane(i)], [748, lane(i)]], o: 0 };
      start.push([0.5 + i * 0.6, 'g' + i, { o: 1 }], [0.5 + i * 0.6, 's' + i, { o: 1 }], [0.8 + i * 0.6, 'm' + i, { o: 1 }]);
    }
    const talk = [];
    for (let i = 0; i < n; i++) {
      items['t' + i] = { t: 'tok', x: x[0], y: lane(i), text: `${i + 1}.0 m`, w: narrow ? 48 : 62, o: 0 };
      talk.push([0.3, 'l' + i, { o: 1 }], [0.3, 's' + i, { sub: `sees ${i + 1}.0 m` }], [0.8, 't' + i, { o: 1 }, 0.2], [1.2, 't' + i, { x: x[1] }, 1.3], [2.7, 't' + i, { o: 0 }, 0.2], [2.9, 'm' + i, { sub: broken && n > 1 ? `hears all ${n}` : `hears ${i + 1}.0 m`, c: broken && n > 1 ? 'bad' : 'nd' }]);
    }
    const last = n - 1;
    items.wire = { t: 'line', pts: narrow ? [[180, 76], [180, 104]] : [[216, 166], [316, 166]], o: 0 };
    const steps = [
      { len: 4.5, hot: [0, 1], text: 'You type one command. The launch file is a list of everything the robot needs.', do: [[0.5, 'file', { sub: 'reading the list' }]] },
      { len: 6, hot: [2, 5, ...Array.from({ length: n }, (_, i) => 8 + i)], text: `It starts ${n * 2} programs at nearly the same time, ${broken ? 'all with the same names' : n > 1 ? 'and each robot gets its own first name' : 'and puts the name of the robot in front'}.`, do: [[0.3, 'wire', { o: 1 }], ...start, [3, 'file', { sub: `${n * 2} programs` }]] },
      { len: 6, hot: [3, 6], text: broken ? (n > 1 ? 'There is only one topic, /distance, and everyone shares it. Each monitor hears the sensors of all the robots, and brakes for walls that are not there.' : 'With a single robot, this works. The trouble starts with the second one: move the slider.') : `Each sensor talks only to its own monitor, because the topic is called ${n > 1 ? '/rover1/distance, /rover2/distance, and so on' : '/rover1/distance'}.`, do: [...talk, ...(broken && n > 1 ? [[3, 'note', { text: 'Robots are mixed up', c: 'bad' }]] : [])] },
    ];
    if (!broken) steps.push({ len: 7, hot: [4], text: 'A sensor crashes. The launch file notices, and because of respawn it starts the program again. The others carry on.', do: [[0.6, 's' + last, { c: 'bad', sub: 'crashed' }], [3, 's' + last, { c: 'on', sub: 'started again' }], [3.4, 'note', { text: 'Back without your help', c: 'strong' }]] });
    return { items, live: 2, breakAt: 2, steps };
  },
});
}

{
const GZ = 'robot_gazebo', MODEL = 'robot_description';
LESSONS[26] = {
  goal: 'By the end, one command will open your room and set your own robot down in it.',
  minutes: 45,
  needs: 'You need Lessons 24 and 25.',
  words: ['Gazebo', 'bridge', 'simulation time', 'URDF', 'SDF', 'inertia'],
  scene: 'spawn', whenTitle: 'Do it this way when',
  sceneNote: 'The slider sets how high above the floor the robot appears.',
  problem: `<p>You have a robot in one file and a room in another. ROS 2 knows the robot, and Gazebo knows the room. <strong>Neither knows the other</strong>. They do not even speak the same language: Gazebo has topics of its own, and ros2 topic list does not show them.</p>
    <p>There is one more trap. The clock in the simulator runs at another speed than the clock on your wall. If one program uses this clock and another one that clock, nothing fits together.</p>`,
  analogy: `<p>Imagine a guest from another country who arrives at a party. Someone has to <strong>open the door</strong> and bring them in. Someone has to <strong>translate</strong>. And everyone has to agree <strong>which clock on the wall counts</strong>.</p>
    <p>The program <strong>create</strong> brings the robot in. The <strong>bridge</strong> translates messages. And the setting <strong>use_sim_time</strong> says: look at the clock of the simulator.</p>`,
  breaks: 'A good interpreter translates everything. The bridge only translates the topics that you list, and only in the direction that you allow. Whatever is not on the list stays on its side, without any error.',
  use: ['Your robot is described in URDF or Xacro, and should appear in Gazebo.', 'You want to use the same robot file for RViz, Gazebo and the real robot.'],
  avoid: ['The thing belongs to the room, such as a table. Then write it into the world file.', 'You test a program that needs no robot at all. Without a simulator, everything starts faster.'],
  mistake: 'People often forget <code>use_sim_time</code> for one single node. The simulator says 12 seconds after the start, and the node says today’s date. TF2 then reports “extrapolation into the past” or “into the future”. <strong>All nodes need the same clock.</strong>',
  tree: [
    [0, 'robot_ws/src/', '', 'All your packages live here.'],
    [1, `${MODEL}/`, '', 'Your robot, from Lesson 23. Nothing changes here.'],
    [1, `${GZ}/`, '', 'The package from Lesson 25.'],
    [2, 'launch/sim.launch.py', 'new', 'Starts the room, the robot and the bridge.'],
    [2, 'worlds/room.sdf', '', 'The room from Lesson 25.'],
    [2, 'CMakeLists.txt', 'changed', 'Installs the folder launch as well.'],
    [2, 'package.xml', 'changed', 'Lists the programs that the launch file starts.'],
  ],
  patternNote: 'Every simulated robot starts with these four things.',
  skeleton: { lang: 'py', label: 'A robot in Gazebo (always Python here)', code: `# 1. the world, and its window
IncludeLaunchDescription(gazebo, launch_arguments={'gz_args': ['-s -r ', WORLD]}.items())
IncludeLaunchDescription(gazebo, launch_arguments={'gz_args': '-g'}.items())
# 2. the robot, for ROS 2
Node(package='robot_state_publisher', executable='robot_state_publisher',
     parameters=[{'robot_description': description, 'use_sim_time': True}])
# 3. the robot, for Gazebo
Node(package='ros_gz_sim', executable='create',
     arguments=['-topic', 'robot_description', '-name', 'NAME', '-z', 'HEIGHT'])
# 4. the interpreter
Node(package='ros_gz_bridge', executable='parameter_bridge',
     arguments=['/TOPIC@ROS_TYPE[GAZEBO_TYPE'])
` },
  codeNote: 'In the text for the bridge, the @ separates the topic from the ROS 2 type. The bracket [ means “from Gazebo to ROS 2”. A ] would mean the opposite direction.',
  lineNote: 'Lesson 17 explains the parts that every launch file has, and also CMakeLists.txt and package.xml.',
  files: [
    { path: `~/robot_ws/src/${GZ}/launch/sim.launch.py`, lang: 'py', role: 'Room, robot and bridge', code: ROS.sim(), notes: [
      ['from launch import', 'Brings in the list that a launch file has to return.', 'NameError: LaunchDescription is not defined.'],
      ['from launch.actions', 'Brings in the action that starts another launch file.', 'NameError: IncludeLaunchDescription is not defined.'],
      ['from launch.substitutions', 'Brings in values that are filled in only when you launch.', 'NameError in the lines that use them.'],
      ['from launch_ros.actions', 'Brings in Node for launch files.', 'NameError: Node is not defined.'],
      ['from launch_ros.parameter_descriptions', 'Brings in the wrapper that says which type a parameter has.', 'NameError: ParameterValue is not defined.'],
      ['from launch_ros.substitutions', 'Brings in the helper that finds installed packages.', 'NameError: FindPackageShare is not defined.'],
      ['def generate_launch_description', 'The function that ros2 launch looks for.', 'ros2 launch stops, because the function is missing.'],
      ['model = ', 'Your robot. The path is on the next line.', 'There is no robot to bring in.'], ["[FindPackageShare('robot_description')", 'The Xacro file from Lesson 23. Note that it comes from the other package.', 'It does not run, because the path has no parts.'],
      ['world = ', 'Your room.', 'Gazebo does not know what to load.'], ["[FindPackageShare('robot_gazebo'), 'worlds'", 'The world file from Lesson 25.', 'It does not run, because the path has no parts.'],
      ['gazebo = ', 'A finished launch file that starts Gazebo. It comes with ROS 2.', 'There is nothing to include.'], ["[FindPackageShare('ros_gz_sim')", 'The package that connects ROS 2 and Gazebo.', 'It does not run, because the path has no parts.'],
      ['description = ', 'Runs Xacro, and keeps the finished URDF as a text, as in Lesson 24.', 'Nobody knows the robot.'],
      ['return LaunchDescription', 'Hands over the list of things to start.', 'ros2 launch has nothing to start.'],
      ['IncludeLaunchDescription', 'Starts Gazebo through the finished launch file. It appears twice: once for the physics, and once for the window.', 'This half of Gazebo does not start.'],
      ["gazebo, launch_arguments={'gz_args': ['-s", 'The physics: server only, run at once, with your room.', 'There is no world.'], ["gazebo, launch_arguments={'gz_args': '-g'", 'The window. Leave out this part if you do not need a picture, for example in automatic tests.', 'The simulation runs, but you cannot see it.'],
      ['Node(', 'Starts one program. Its details follow.', 'This program does not start.'],
      ["package='robot_state", 'Publishes the robot on /robot_description, and its frames.', 'create waits for the robot for ever.'], ["executable='robot_state", 'The name of the program.', 'ros2 launch does not know what to start.'],
      ["parameters=[{'robot_description'", 'The robot as a text.', 'The program stops, because it has no robot.'], ["'use_sim_time'", 'Use the clock of the simulator, and not the one of the computer.', 'The frames carry the wrong time, and TF2 cannot use them together with data from Gazebo.'],
      ["package='ros_gz_sim'", 'A small program that puts something into the running world, and then ends.', 'The room stays empty.'],
      ["arguments=['-topic'", 'Take the robot from this topic.', 'create does not know what to bring in.'], ["'-name'", 'Its name in Gazebo, and its height: 10 cm above the floor, so that it lands softly.', 'The name is made up, or the robot starts with its wheels in the floor.'],
      ["package='ros_gz_bridge'", 'The interpreter.', 'Nothing from Gazebo reaches ROS 2.'], ["arguments=['/clock", 'Translates the clock, from Gazebo to ROS 2.', 'Nodes with use_sim_time wait for a clock that never starts.'],
    ] },
    ...ROS.data(GZ, 'The simulated world of the rover.', 'worlds launch', ['launch_ros', 'robot_description', 'robot_state_publisher', 'ros_gz_bridge', 'ros_gz_sim', 'xacro']),
  ],
  run: [
    ROS.start,
    { where: 'box', say: 'Create the folder.', cmd: `mkdir -p /robot_ws/src/${GZ}/launch` },
    ROS.paste, ROS.build(MODEL, GZ),
    { where: 'box', say: 'Open the desktop from Lesson 3 in your browser. Then start everything.', cmd: `ros2 launch ${GZ} sim.launch.py`, out: '[INFO] [gazebo-1]: process started with pid [101]\n[INFO] [gazebo-2]: process started with pid [102]\n[INFO] [robot_state_publisher-3]: process started with pid [103]\n[INFO] [create-4]: process started with pid [104]\n[INFO] [parameter_bridge-5]: process started with pid [105]\n…\n[create-4] [INFO] [time] [ros_gz_sim]: Entity creation successful.\n[INFO] [create-4]: process has finished cleanly [pid 104]', note: 'create has finished its work, so it ends. That is correct. In the window, your robot is small. To find it, right-click on rover in the list on the right, and choose Move to.' },
    ROS.another('second'),
    { where: 'box', say: 'Is it standing on its wheels? Ask Gazebo where it really is.', cmd: 'gz model -m rover -p', out: '  - Name: rover\n  - Pose [ XYZ (m) ] [ RPY (rad) ]:\n    [0.000000 0.000000 0.050000]\n    [0.000000 -0.000002 0.000000]', note: 'base_link is 5 cm above the floor, and that is exactly the radius of a wheel. The angles are 0, so the robot stands straight.' },
    { where: 'box', say: 'Compare the two languages.', cmd: 'gz topic -l\nros2 topic list', out: '/clock\n…\n/world/room/stats\n…\n/clock\n/joint_states\n/parameter_events\n/robot_description\n/rosout\n/tf\n/tf_static', note: 'Only /clock is on both sides, because it is the only topic on the list of your bridge. ' + ROS.again },
  ],
  errors: [
    { msg: 'The robot has no wheels, or does not appear at all', cause: 'A part has no inertial block. Gazebo leaves such parts out, and everything that hangs on them. It only prints a warning, which is easy to miss.', fix: 'xacro /robot_ws/src/robot_description/urdf/robot.urdf.xacro > /tmp/robot.urdf\ngz sdf -p /tmp/robot.urdf > /tmp/robot.sdf', then: 'This translates your robot for Gazebo, and shows only the warnings. Look for “has no &lt;inertial&gt; block defined”.' },
    { msg: '[create-4] Requesting list of world names. (again and again)', cause: 'create is waiting for a world that never comes up. Usually an old Gazebo from before is still running in the background.', fix: 'pkill -9 -f "gz sim"', then: 'Then launch again.' },
    { msg: 'The nodes run, but their clock stands still', cause: 'use_sim_time is on, but nobody publishes /clock. Either the bridge is not running, or the simulation is paused.', fix: 'ros2 topic echo /clock --once', then: 'If nothing comes, look at the window: is the orange button at the bottom left showing “pause”? Then the simulation is running, and the bridge is missing.' },
  ],
  exercise: {
    task: 'Your robot always starts in the middle of the room. Add an option called <code>x</code>, so that you can say how far forward it starts. The default is 0.0.',
    check: `ros2 launch ${GZ} sim.launch.py x:=1.0 &\nsleep 15\ngz model -m rover -p`, checkNote: 'Stop the old simulation, build, source, and check your answer:', expect: '  - Name: rover\n  - Pose [ XYZ (m) ] [ RPY (rad) ]:\n    [1.000000 0.000000 0.050000]',
    hints: ['You did the same in Lesson 17 with the name of the robot.', 'create understands -x, just as it understands -z.', "In the list of arguments, you can mix texts and values: '-x', LaunchConfiguration('x')."],
    solution: [{ path: `~/robot_ws/src/${GZ}/launch/sim.launch.py`, lang: 'py', code: ROS.sim()
      .replace('import IncludeLaunchDescription\n', 'import DeclareLaunchArgument, IncludeLaunchDescription\n')
      .replace('from launch.substitutions import Command, PathJoinSubstitution', 'from launch.substitutions import (\n    Command, LaunchConfiguration, PathJoinSubstitution)')
      .replace('    return LaunchDescription([\n', "    return LaunchDescription([\n        DeclareLaunchArgument('x', default_value='0.0'),\n")
      .replace("'-name', 'rover', '-z', '0.1']", "'-name', 'rover', '-z', '0.1',\n                       '-x', LaunchConfiguration('x')]") }],
  },
  quiz: [
    { q: 'A Gazebo topic does not appear in ros2 topic list. Why?', a: [['Gazebo and ROS 2 have separate topics. The bridge has to translate it.', 'Yes. And the bridge only knows the topics on its list.', 1], ['The simulation is paused.', 'Then the topic would still be in the list. It would only be quiet.'], ['The topic has no publisher.', 'ros2 topic list also shows topics that only have a subscriber.']] },
    { q: 'What does create do after it has put the robot into the world?', a: [['It moves the robot.', 'That is the job of the physics and of the plugins in the next lesson.'], ['It ends.', 'Yes. Its work takes a moment, and then it is no longer needed.', 1], ['It waits until you close Gazebo.', 'In the launch output, you can see that it finishes right away.']] },
    { q: 'Why does the robot start at a height of 10 cm, and not at 0?', a: [['It looks better.', 'The reason is physical.'], ['Gazebo needs time to load.', 'The height has nothing to do with loading.'], ['At 0, the wheels would be inside the floor.', 'Yes. The middle of the robot is 5 cm above the floor. If two solid things overlap, the simulator throws them apart.', 1]] },
  ],
  sources: [['Spawning a model from ROS 2 (Gazebo Harmonic docs)', 'https://gazebosim.org/docs/harmonic/ros2_spawn_model/'], ['Launching Gazebo from ROS 2 (Gazebo Harmonic docs)', 'https://gazebosim.org/docs/harmonic/ros2_launch_gazebo/'], ['The bridge between ROS 2 and Gazebo (Gazebo Harmonic docs)', 'https://gazebosim.org/docs/harmonic/ros2_integration/'], ['ros_gz_bridge, all message types', 'https://github.com/gazebosim/ros_gz/tree/jazzy/ros_gz_bridge']],
  cheat: { title: 'Your robot in Gazebo', rows: [['ros2 launch robot_gazebo sim.launch.py', 'Room, robot and bridge'], ['ros2 run ros_gz_sim create -topic robot_description -name NAME -z 0.1', 'Put a robot into a running world'], ['ros2 run ros_gz_bridge parameter_bridge /TOPIC@ROS_TYPE[GAZEBO_TYPE', 'Translate one topic from Gazebo to ROS 2']] },
};

SCENES.spawn = Story({
  label: 'The robot file goes through robot_state_publisher and create into the running world, where the robot drops onto its wheels.',
  size: { wide: [960, 420], narrow: [360, 590] }, codeLang: 'py', codeTitle: 'In sim.launch.py',
  params: [{ id: 'z', label: 'Height at the start', min: 5, max: 40, step: 5, value: 20, format: (v) => `${v} cm` }],
  code: (p, broken) => ["Node(package='robot_state_publisher', ...)", "Node(package='ros_gz_sim', executable='create',", "     arguments=['-topic', 'robot_description',", `                '-name', 'rover', '-z', '${(p.z / 100).toFixed(2)}'])`, "Node(package='ros_gz_bridge', arguments=['/clock@...[...'])", broken ? '# robot.urdf.xacro: the wheels have no <inertial>' : '# robot.urdf.xacro: every part has an <inertial>'],
  build(p, broken, narrow) {
    const box = (r, more) => ({ t: 'box', x: r[0], y: r[1], w: r[2], h: r[3], ...more }), k = narrow ? 460 : 480, floor = narrow ? 530 : 376, cx = narrow ? 212 : 850, rest = broken ? 0.02 : 0.05, z0 = Math.max(p.z / 100, rest);
    const W = narrow ? [10, 240, 340, 310] : [660, 24, 284, 372];
    const items = {
      f: box(narrow ? [10, 8, 164, 56] : [16, 24, 200, 72], { title: 'robot.urdf.xacro', sub: broken ? 'wheels: no weight' : 'parts and weights', c: broken ? 'bad' : '' }), r: box(narrow ? [186, 8, 164, 56] : [16, 172, 200, 72], { title: narrow ? 'state publisher' : 'robot_state_publisher', sub: 'publishes the robot', c: 'nd' }),
      c: box(narrow ? [98, 124, 164, 56] : [410, 172, 180, 72], { title: 'create', sub: 'waiting', c: 'dim' }), b: box(narrow ? [10, 124, 76, 56] : [410, 304, 180, 72], { title: narrow ? 'bridge' : 'parameter_bridge', sub: 'interpreter', c: 'nd' }),
      l1: { t: 'line', pts: narrow ? [[174, 36], [186, 36]] : [[116, 96], [116, 172]] }, l2: { t: 'line', c: 't', pts: narrow ? [[200, 64], [180, 124]] : [[216, 208], [410, 208]] }, l3: { t: 'line', pts: narrow ? [[180, 180], [180, 240]] : [[590, 208], [660, 208]], o: 0.4 }, l4: { t: 'line', c: 't', pts: narrow ? [[48, 240], [48, 180]] : [[660, 340], [590, 340]] },
      n: { t: 'txt', c: 't', x: narrow ? 306 : 313, y: narrow ? 98 : 164, text: '/robot_description' }, m: { t: 'tok', x: narrow ? 197 : 258, y: narrow ? 78 : 208, text: 'robot', w: narrow ? 46 : 60, o: 0 },
      nc: { t: 'txt', c: 't', x: narrow ? 14 : 500, y: narrow ? 214 : 400, a: narrow ? 'start' : 'middle', text: narrow ? '' : '/clock, from Gazebo to ROS 2' }, tick: { t: 'tok', x: narrow ? 48 : 640, y: narrow ? 226 : 340, text: '0.1', w: narrow ? 34 : 40, o: 0 },
      w: box(W, { title: 'Gazebo', sub: 'the room is running', c: '', under: 1 }), floor: { t: 'line', pts: [[W[0] + 14, floor], [W[0] + W[2] - 14, floor]] },
      car: { t: 'fn', o: 0, z: z0, a: 0, draw(put, s) { if (s.o > 0.01) Rover.side(put, 'r', cx, floor - s.z * k, k, { o: s.o, a: s.a, c: broken ? 'bad' : 'on', wheel: broken ? 0 : 1, moves: true }); } },
      note: { t: 'txt', big: 1, x: narrow ? 180 : 330, y: narrow ? 580 : 130, text: '' },
    };
    return { items, live: 2, breakAt: 1, steps: [
      { len: 4.5, hot: [0], text: 'The room is already running in Gazebo. robot_state_publisher publishes your robot as one long text.', do: [[0.4, 'r', { c: 'on' }], [2.5, 'r', { c: 'nd' }]] },
      { len: 6, hot: [1, 2], text: broken ? 'create takes the robot from the topic and hands it to Gazebo. But the wheels have no weight, so Gazebo leaves them out, with only a warning.' : 'create takes the robot from the topic and hands it to Gazebo. Every solid part has a weight, so all of them are accepted.', do: [[0.4, 'm', { o: 1 }, 0.2], [0.8, 'm', narrow ? { x: 185, y: 110 } : { x: 370 }, 1.2], [2.2, 'm', { o: 0 }, 0.2], [2.3, 'c', { c: 'on', sub: 'handing over' }], [2.6, 'l3', { o: 1 }], [3.4, 'car', { o: 1 }]] },
      { len: 6, hot: [3], text: broken ? 'The robot appears without wheels, falls, and tips onto its nose. It will never drive.' : z0 > rest ? `The robot appears ${p.z} cm above the floor, and drops onto its wheels. In the end, its middle is 5 cm up, whatever height you chose.` : 'At 5 cm, the wheels already touch the floor, so the robot does not drop at all.', do: [[0.6, 'car', { z: rest, a: broken ? -0.148 : 0 }, 0.9], [1.8, 'c', { c: 'dim', sub: 'finished' }], [1.8, 'note', broken ? { text: 'No wheels', c: 'bad' } : { text: 'It stands on its wheels', c: 'strong' }]] },
      { len: 6, hot: [4], text: 'From now on, the bridge brings the time of the simulator to ROS 2. All nodes with use_sim_time follow this clock.', do: [0.5, 2.3].flatMap((d, i) => [[d, 'tick', { o: 1, text: `0.${i + 1}` }, 0.2], [d + 0.2, 'tick', narrow ? { y: 194 } : { x: 612 }, 1], [d + 1.3, 'tick', { o: 0 }, 0.2], [d + 1.6, 'tick', narrow ? { y: 226 } : { x: 640 }, 0.05]]) }] };
  },
});
}

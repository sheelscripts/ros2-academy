{
LESSONS[46] = {
  goal: 'By the end, your robot will draw a map of a room that it has never seen, in two new files. And you will have a map of your own: what you can do now, and which way you can go from here.',
  minutes: 60,
  needs: 'You need Lesson 38, with the robot that avoids obstacles.',
  words: ['SLAM', 'Nav2', 'MoveIt 2', 'odometry', 'frame', 'lidar', 'launch file'],
  scene: 'mapping', whenTitle: 'Let the robot make a map when',
  sceneNote: 'The slider sets how far the lidar can see.',
  problem: `<p>Your robot does not bump into anything any more. But it drives around without a plan. If you tell it “go to the kitchen”, it does not know where the kitchen is, and not even where it is itself. <strong>What it needs is a map. And nobody has drawn one.</strong></p>`,
  analogy: `<p>Imagine a dark cellar, a torch, and a sheet of paper. You draw what you see. Then you take three steps, and draw again. At some point, you see the door from the beginning once more, and you notice: my drawing is a little crooked. So you straighten it.</p>
    <p>This is called <strong>SLAM</strong>: finding out where you are and drawing the map, both at the same time. slam_toolbox is a finished package that does it with the lidar.</p>`,
  breaks: 'You recognise a door because you know what a door is. The program only compares shapes. In a long, smooth corridor, everything looks the same to it, and it may believe that it is not moving at all.',
  use: ['The robot is to drive to a place by itself. Nav2 needs a map for that.', 'The room stays more or less the same: walls, shelves, doors.', 'It has a lidar and odometry that is roughly right.'],
  avoid: ['It only has to avoid obstacles. You have that already, without a map.', 'Everything in the room keeps moving. Then the map is wrong as soon as it is finished.', 'It drives outside, over open ground. There are no walls there, and satellite positioning helps more.'],
  mistake: 'Beginners try to improve the map with twenty settings, while the odometry is wrong. slam_toolbox can straighten small errors, and no big ones. <strong>First check, as in Lesson 27, that one metre is one metre.</strong>',
  tree: [
    [0, 'robot_ws/', '', 'Everything that you have built in this course.'],
    [1, 'src/robot_description/', '', 'What the robot looks like: links, joints, wheels, lidar.'],
    [1, 'src/robot_gazebo/', '', 'The worlds, and the bridge to ROS 2.'],
    [1, 'src/robot_safety/', '', 'Stops in front of a wall. With its tests.'],
    [1, 'src/robot_avoider/', '', 'Looks for a free way.'],
    [1, 'src/robot_monitor/', '', 'Reports when something is missing.'],
    [1, 'src/robot_bringup/', '', 'Starts everything together.'],
    [2, 'config/slam.yaml', 'new', 'The settings for the map.'],
    [2, 'launch/map.launch.py', 'new', 'Starts the robot and the map together.'],
    [2, 'package.xml', 'changed', 'Names the new package that you need.'],
    [1, 'tools/', '', 'Your helpers, for example check.sh.'],
    [1, '.github/workflows/', '', 'The checks that run by themselves for every commit.'],
    [1, 'Dockerfile, compose.yaml', '', 'Your robot as an image, for every computer.'],
    [0, 'contrib/', '', 'Your contributions to other people’s projects.'],
  ],
  patternNote: 'This is the pattern behind almost everything that you do next: take a finished package, write a small file with settings, and start it from your own launch file.',
  skeleton: { lang: 'py', label: 'Use a finished package', code: `package = PathJoinSubstitution(
    [FindPackageShare('PACKAGE'), 'launch', 'ITS_LAUNCH_FILE'])
settings = PathJoinSubstitution(
    [FindPackageShare('MY_PACKAGE'), 'config', 'MY_SETTINGS.yaml'])
IncludeLaunchDescription(package, launch_arguments={
    'ITS_ARGUMENT': settings}.items())
` },
  codeNote: 'Not one line of these files is a new program. The settings say what your frames and topics are called. The launch file starts what you have, and then slam_toolbox.',
  lineNote: 'How do you find out what the arguments are called? ros2 launch slam_toolbox online_async_launch.py --show-args lists them.',
  files: [
    { path: '~/robot_ws/src/robot_bringup/config/slam.yaml', lang: 'yaml', role: 'Settings for the map', code: `slam_toolbox:
  ros__parameters:
    mode: mapping
    base_frame: base_link
    odom_frame: odom
    map_frame: map
    scan_topic: /scan
    resolution: 0.05
    max_laser_range: 8.0
    minimum_travel_distance: 0.2
    minimum_travel_heading: 0.2
    map_update_interval: 2.0
`, notes: [
      ['slam_toolbox:', 'The name of the node that these settings are for.', 'The node uses its own settings, and looks for a frame that you do not have.'], ['ros__parameters:', 'From here on, there are parameters. With two underscores, as in Lesson 16.', 'It does not find the settings.'], ['mode:', 'Draw a new map, and do not only find your place on an old one.', 'It works, because mapping is the default.'], ['base_frame:', 'What your robot is called among the frames.', 'It waits for base_footprint, and there is no such frame here. The map stays empty.'], ['odom_frame:', 'The frame in which the wheels count.', 'It works, because odom is the default.'], ['map_frame:', 'The frame of the map. It is new, and slam_toolbox puts it above odom.', 'It works, because map is the default.'], ['scan_topic:', 'Where does the lidar send its messages?', 'It works, because /scan is the default.'],
      ['resolution:', 'How big is one square of the map? 0.05 m are 5 cm.', 'It uses the default, which is also 5 cm.'], ['max_laser_range:', 'Use the lidar up to this distance.', 'It uses its default, which is further than your lidar can see.'], ['minimum_travel_distance:', 'Add something to the map after 20 cm.', 'It only does so after half a metre, and the map grows slowly.'], ['minimum_travel_heading:', 'Or after turning by 0.2 radians, about 11 degrees.', 'It adds something less often when turning.'], ['map_update_interval:', 'Send a new map every 2 seconds.', 'You wait longer until you see something new.'],
    ] },
    { path: '~/robot_ws/src/robot_bringup/launch/map.launch.py', lang: 'py', role: 'Starts the robot and the map', code: `from launch import LaunchDescription
from launch.actions import DeclareLaunchArgument, IncludeLaunchDescription
from launch.substitutions import LaunchConfiguration, PathJoinSubstitution
from launch_ros.substitutions import FindPackageShare


def generate_launch_description():
    robot = PathJoinSubstitution(
        [FindPackageShare('robot_bringup'), 'launch', 'robot.launch.py'])
    settings = PathJoinSubstitution(
        [FindPackageShare('robot_bringup'), 'config', 'slam.yaml'])
    slam = PathJoinSubstitution(
        [FindPackageShare('slam_toolbox'), 'launch', 'online_async_launch.py'])
    return LaunchDescription([
        DeclareLaunchArgument('gui', default_value='true'),
        IncludeLaunchDescription(robot, launch_arguments={
            'gui': LaunchConfiguration('gui')}.items()),
        IncludeLaunchDescription(slam, launch_arguments={
            'slam_params_file': settings, 'use_sim_time': 'true'}.items()),
    ])
`, notes: [
      ['from launch import', 'Brings in the frame for every launch file.', 'NameError: LaunchDescription is not defined.'], ['from launch.actions', 'Brings in the argument, and a way to start other launch files.', 'NameError in the lines that use it.'], ['from launch.substitutions', 'Brings in tools that put paths together when it starts.', 'NameError in the lines that use it.'], ['from launch_ros', 'Finds the folder of an installed package.', 'NameError: FindPackageShare is not defined.'], ['def generate_launch', 'ROS 2 looks for exactly this name.', 'The launch file cannot be started.'],
      ['robot = ', 'The way to your launch file from Lesson 38.', 'NameError: robot is not defined.'], ["[FindPackageShare('robot_bringup'), 'launch'", 'Package, folder and file.', 'It does not know which file.'], ['settings = ', 'The way to your settings.', 'NameError: settings is not defined.'], ["[FindPackageShare('robot_bringup'), 'config'", 'Package, folder and file.', 'It does not know which file.'], ['slam = ', 'The way to the launch file of the finished package.', 'NameError: slam is not defined.'], ["[FindPackageShare('slam_toolbox')", 'Package, folder and file. It was not written by you.', 'It does not know which file.'],
      ['return LaunchDescription', 'The list of everything that has to start.', 'Nothing starts.'], ['DeclareLaunchArgument', 'You may switch the window of Gazebo off, with gui:=false.', 'The line below fails, because gui is unknown.'], ['IncludeLaunchDescription(robot', 'Starts Gazebo and the robot, with everything that belongs to it.', 'There is nothing that sends lidar data.'], ["'gui': Launch", 'Passes your choice on.', 'The window always opens.'], ['IncludeLaunchDescription(slam', 'Starts slam_toolbox.', 'The robot drives, but nobody draws.'], ["'slam_params_file'", 'Hands over your settings, and says that the clock of Gazebo counts.', 'It uses its own settings, and the map stays empty.'],
    ] },
  ],
  run: [
    ROS.start,
    { where: 'box', say: 'Install the two finished packages: one draws the map, and the other one saves it.', cmd: 'apt-get update\napt-get install -y ros-jazzy-slam-toolbox ros-jazzy-nav2-map-server' },
    { where: 'mac', say: 'Make both files. Paste in the code above, and save.', cmd: 'cd ~/robot_ws/src/robot_bringup\ntouch config/slam.yaml launch/map.launch.py\nopen -e config/slam.yaml launch/map.launch.py' },
    { where: 'edit', say: 'Open package.xml in the same folder, and add this below the other exec_depend lines: <code>&lt;exec_depend&gt;slam_toolbox&lt;/exec_depend&gt;</code>. So rosdep knows what another computer has to install.' },
    ROS.build('robot_bringup'),
    { where: 'box', say: 'Start the robot. It drives around by itself, as in Lesson 38, and now it draws.', cmd: 'ros2 launch robot_bringup map.launch.py' },
    ROS.another('second'),
    { where: 'box', say: 'Watch it. In RViz, set Fixed Frame to map. Then click Add, By topic, /map, Map.', cmd: 'rviz2 --ros-args -p use_sim_time:=true', note: 'White is free, black is a wall, and nobody has been in the grey part yet. RViz opens on the desktop at <a href="http://localhost:6090/vnc.html?autoconnect=true&amp;resize=scale" target="_blank" rel="noopener">localhost:6090</a>.' },
    ROS.another('third'),
    { where: 'box', say: 'Let it drive for a minute. Then save the map.', cmd: 'mkdir -p /robot_ws/maps\ncd /robot_ws/maps\nros2 run nav2_map_server map_saver_cli -f room --ros-args -p use_sim_time:=true -p save_map_timeout:=20.0\ncat room.yaml', out: '[INFO] [time] [map_saver]: Map saved successfully\n…\nimage: room.pgm\nmode: trinary\nresolution: 0.050\norigin: [-1.966, -1.974, 0]\nnegate: 0\noccupied_thresh: 0.65\nfree_thresh: 0.196', note: 'Your origin will be a little different. room.pgm is a picture. On your Mac, it lies in ~/robot_ws/maps, and Preview can open it.' },
    { where: 'edit', say: `<strong>Where to now?</strong> Each of these is a course of its own, and you know enough to begin:<br>
      <strong>1. Nav2:</strong> “Drive to the kitchen.” It uses your map, plans a way, and drives around obstacles. It is the natural next step.<br>
      <strong>2. MoveIt 2:</strong> robot arms. It plans how an arm moves without hitting itself or the table.<br>
      <strong>3. A real robot:</strong> your nodes stay the same. Instead of Gazebo, a driver for the motors and the lidar sends the messages.<br>
      <strong>4. Cameras:</strong> recognising objects, with OpenCV or a trained network, as a node of its own.<br>
      <strong>5. Contributing:</strong> your plan from Lesson 45 has already begun.` },
    { where: 'edit', say: 'The page <a href="#cheat-sheet">Cheat sheet</a> collects all commands and code patterns of this course. The Glossary explains every word. Both work without the internet.' },
  ],
  errors: [
    { msg: '[ERROR] [map_saver]: Failed to spin map subscription', cause: 'No map has arrived in time. Either nobody is sending one, or it has only just started, or the computer is very busy. By default, it only waits 2 seconds, and that is why the command above says 20.', fix: 'ros2 topic info /map\nros2 topic hz /scan', then: 'You want to see one publisher for /map, and messages on /scan. Without lidar data, there is no map.' },
    { msg: "\"package 'slam_toolbox' not found\"", cause: 'It is not installed in this container. Perhaps you have made a new one since then.', fix: 'apt-get update\napt-get install -y ros-jazzy-slam-toolbox ros-jazzy-nav2-map-server', then: 'So that it stays, add both names to your Dockerfile from Lesson 3.' },
    { msg: 'The map stays empty, and no error appears', cause: 'slam_toolbox waits for a frame that does not exist. Usually base_frame is wrong, or slam.yaml was not installed.', fix: 'ros2 param get /slam_toolbox base_frame\nros2 run tf2_ros tf2_echo odom base_link', then: 'You want to see base_link, and then numbers that change while the robot drives. If you see base_footprint, build again.' },
  ],
  exercise: {
    task: 'For a big hall, a rougher map is enough, and it needs much less memory. Make a map with squares of <strong>10 cm</strong>, and save it as <code>coarse</code>.',
    check: 'grep resolution /robot_ws/maps/coarse.yaml', expect: 'resolution: 0.100',
    hints: ['One line in slam.yaml says how big a square is.', '10 cm are 0.1 m.', 'Stop everything with Ctrl+C, build, source, start again, and save the map under the other name.'],
    solution: [
      { path: '~/robot_ws/src/robot_bringup/config/slam.yaml', lang: 'yaml', code: `slam_toolbox:
  ros__parameters:
    mode: mapping
    base_frame: base_link
    odom_frame: odom
    map_frame: map
    scan_topic: /scan
    resolution: 0.05
    max_laser_range: 8.0
    minimum_travel_distance: 0.2
    minimum_travel_heading: 0.2
    map_update_interval: 2.0
`.replace('resolution: 0.05', 'resolution: 0.1') },
      { path: 'Container terminals', lang: 'bash', skipFile: true, code: `cd /robot_ws
colcon build --packages-select robot_bringup
source install/setup.bash
ros2 launch robot_bringup map.launch.py

# in the other terminal, after a minute
cd /robot_ws/maps
ros2 run nav2_map_server map_saver_cli -f coarse --ros-args -p use_sim_time:=true -p save_map_timeout:=20.0
` }],
  },
  quiz: [
    { q: 'What does slam_toolbox do that the odometry cannot do?', a: [['It measures how fast the wheels turn.', 'That is exactly what odometry does.'], ['It compares what the lidar sees with the map, and corrects the position.', 'Yes. The wheels slip, and the error grows. The walls do not move.', 1], ['It steers the robot around obstacles.', 'Your avoider does that. slam_toolbox only watches and draws.']] },
    { q: 'You want your robot to drive to a place on the map by itself. What do you need next?', a: [['Nav2.', 'Yes. It takes the map, the position and a goal, and plans the way.', 1], ['MoveIt 2.', 'That is for robot arms.'], ['A program of your own that finds the shortest way.', 'You may write one to learn. But Nav2 has been tested on many robots for years.']] },
    { q: 'You move to a real robot. What has to change?', a: [['All your nodes.', 'They only know topics. Who sends the messages does not matter to them.'], ['The part that was Gazebo: drivers for the motors and the lidar take its place.', 'Yes. This is why the robot consists of small nodes.', 1], ['Nothing. Everything in simulation also works on a real robot.', 'The names stay the same, but wheels slip, sensors make mistakes, and somebody may stand in the way. Test slowly, and with your hand on the switch.']] },
  ],
  sources: [['slam_toolbox', 'https://github.com/SteveMacenski/slam_toolbox/tree/jazzy'], ['Nav2', 'https://docs.nav2.org/'], ['MoveIt 2', 'https://moveit.picknik.ai/main/index.html'], ['ROS 2 Jazzy documentation', 'https://docs.ros.org/en/jazzy/index.html'], ['Gazebo Harmonic documentation', 'https://gazebosim.org/docs/harmonic/']],
  cheat: { title: 'Maps', rows: [['ros2 launch robot_bringup map.launch.py', 'Drive around and draw a map'], ['ros2 run nav2_map_server map_saver_cli -f NAME', 'Save the map'], ['ros2 launch PACKAGE FILE --show-args', 'Which arguments does a launch file have?']] },
};

// A room of 30 x 17 squares, seen from above, with three boxes in it. The robot drives once around.
const W = 30, H = 17, BOX = [[7, 4, 4, 4], [18, 3, 5, 3], [13, 11, 6, 3]];
const solid = (x, y) => x <= 0 || y <= 0 || x >= W - 1 || y >= H - 1 || BOX.some(([a, b, w, h]) => x >= a && x < a + w && y >= b && y < b + h);
const WAY = [[4, 13.5], [4, 2.5], [14.5, 2.5], [14.5, 8.8], [26, 8.8], [26, 2.5], [26, 14.5], [21.5, 14.5], [21.5, 9.5], [4, 9.5]];
const LEN = WAY.slice(1).map((b, i) => Math.hypot(b[0] - WAY[i][0], b[1] - WAY[i][1])), ALL = LEN.reduce((a, b) => a + b);
const pose = (u) => { let d = Math.max(0, Math.min(0.9999, u)) * ALL, i = 0; while (d > LEN[i]) d -= LEN[i++]; const [a, b] = [WAY[i], WAY[i + 1]], f = d / LEN[i]; return { x: a[0] + (b[0] - a[0]) * f, y: a[1] + (b[1] - a[1]) * f, a: Math.atan2(a[1] - b[1], b[0] - a[0]) }; };
const STOPS = 80;
const survey = (range) => { // for every square: at which stops does the lidar see it?
  const first = new Map(), last = new Map();
  for (let s = 0; s <= STOPS; s++) { const p = pose(s / STOPS); for (let k = 0; k < 150; k++) { const c = Math.cos(k / 150 * 2 * Math.PI), d = Math.sin(k / 150 * 2 * Math.PI); for (let r = 0; r <= range; r += 0.4) { const x = Math.floor(p.x + c * r), y = Math.floor(p.y + d * r), i = y * W + x; if (!first.has(i)) first.set(i, s); last.set(i, s); if (solid(x, y)) break; } } }
  return { first, last };
};
const memo = {};
SCENES.mapping = Story({
  label: 'A robot drives once around a room, and uncovers the map with its lidar. Without correction, the walls appear twice, because the wheels slip.',
  size: { wide: [960, 440], narrow: [360, 380] }, codeLang: 'yaml', codeTitle: 'In slam.yaml',
  params: [{ id: 'r', label: 'The lidar can see', min: 2, max: 8, step: 1, value: 5, format: (v) => `${v / 2} m` }],
  code: (p, broken) => ['base_frame: base_link', 'odom_frame: odom', broken ? '# no map frame: only the wheels count' : 'map_frame: map', 'scan_topic: /scan', `max_laser_range: ${(p.r / 2).toFixed(1)}`],
  build(p, broken, narrow) {
    const k = narrow ? 11.6 : 22, ox = narrow ? 6 : 20, oy = narrow ? 12 : 24, { first, last } = memo[p.r] ||= survey(+p.r), room = [...Array(W * H).keys()].filter((i) => { const x = i % W, y = Math.floor(i / W); return !solid(x, y) || [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => x + a >= 0 && x + a < W && y + b >= 0 && y + b < H && !solid(x + a, y + b)); }).length;
    const drift = (s) => broken ? s / STOPS : 0, D = (s) => [1.6 * drift(s), 1.1 * drift(s)];
    const free = [], wall = []; first.forEach((s, i) => { const x = i % W, y = Math.floor(i / W); if (solid(x, y)) { wall.push([s, x, y]); if (broken && last.get(i) - s > 12) wall.push([last.get(i), x, y]); } else free.push([s, x, y]); });
    const squares = (list, s, q) => list.filter((c) => c[0] <= s).map(([t, x, y]) => { const [a, b] = q ? D(t) : [0, 0]; return `M${(ox + (x + a) * k).toFixed(1)} ${(oy + (y + b) * k).toFixed(1)}h${k}v${k}h${-k}z`; }).join('');
    const known = (s) => Math.round([...first.values()].filter((t) => t <= s).length / room * 100), end = known(STOPS), back = wall.length - new Set(wall.map(([, x, y]) => y * W + x)).size;
    const cx = narrow ? 180 : 824;
    let cs = -1, cf = '', cw = '', ck = 0;
    const items = { g: { t: 'fn', u: 0, draw(put, st) {
      const s = Math.floor(st.u * STOPS + 0.001); if (s !== cs) { cs = s; cf = squares(free, s, false); cw = squares(wall, s, true); ck = known(s); }
      put('<edge', 'rect', { x: ox, y: oy, width: W * k, height: H * k, class: 'thing', opacity: 0.35 });
      if (cf) put('<free', 'path', { d: cf, class: 'mapfree' });
      if (cw) put('<wall', 'path', { d: cw, class: 'mapwall' + (broken ? ' wrong' : '') });
      const q = pose(st.u); Rover.top(put, 'r', ox + q.x * k, oy + q.y * k, q.a, k / 0.12);
      Rover.text(put, 'k', cx, narrow ? 246 : 120, `${ck} % of the room`, narrow, 'strong');
    } },
      note: { t: 'txt', big: 1, x: cx, y: narrow ? 286 : 200, text: '' }, n2: { t: 'txt', x: cx, y: narrow ? 316 : 232, text: '' } };
    return { items, live: 1, breakAt: 1, steps: [
      { len: 4, hot: [3, 4], text: `The robot stands in a room that it does not know. Its lidar can see ${p.r / 2} m far, and shows it the first walls.`, do: [[0.6, 'g', { u: 0.02 }, 1.5]] },
      { len: 12, hot: broken ? [1, 2] : [0, 1, 2], text: broken ? 'It drives, and trusts its wheels alone. They slip a little in every bend, and it does not notice. So it draws everything in a slightly wrong place.' : 'It drives, and draws. For every new measurement, slam_toolbox checks where it fits the map best, and straightens the position.', do: [[0.3, 'g', { u: 1 }, 11]] },
      { len: 7, hot: broken ? [2] : [4], text: broken ? (back ? 'It has come back, and sees the same walls again. On its map, they are now somewhere else. Many walls exist twice.' : 'With such a short view, it hardly sees any wall twice. The map is crooked all the same.') : end >= 98 ? `It has seen ${end} % of the room. With this map, Nav2 can plan a way.` : `It has seen ${end} % of the room. With a shorter view, the robot has to drive more, until no corner is missing.`, do: [[0.4, 'note', broken ? { text: 'A crooked map', c: 'bad' } : { text: end >= 98 ? 'The map is finished' : 'Some parts are missing', c: 'strong' }], [0.6, 'n2', { text: broken ? 'nobody can plan with it' : 'grey: not seen yet' }]] }] };
  },
});
}

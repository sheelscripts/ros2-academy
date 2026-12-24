{
const PKG = 'robot_gazebo';
const END = [['</', 'The end of a block that was opened further up.', 'The file cannot be read: a tag was opened and never closed.']];
const ball = `
    <model name="ball">
      <pose>0 1 1 0 0 0</pose>
      <link name="link">
        <inertial>
          <mass>0.2</mass>
          <inertia>
            <ixx>0.0008</ixx>
            <iyy>0.0008</iyy>
            <izz>0.0008</izz>
          </inertia>
        </inertial>
        <collision name="collision">
          <geometry>
            <sphere><radius>0.1</radius></sphere>
          </geometry>
        </collision>
        <visual name="visual">
          <geometry>
            <sphere><radius>0.1</radius></sphere>
          </geometry>
          <material>
            <ambient>0.8 0.2 0.2 1</ambient>
            <diffuse>0.8 0.2 0.2 1</diffuse>
          </material>
        </visual>
      </link>
    </model>
  </world>
</sdf>
`;
LESSONS[25] = {
  goal: 'By the end, you will build a small room with a floor, a wall and a crate, and watch real gravity at work in it.',
  minutes: 60,
  needs: 'You need Lesson 23, and the desktop from Lesson 3 in your browser.',
  words: ['Gazebo', 'SDF', 'collision shape', 'inertia', 'plugin', 'simulation time'],
  scene: 'gazebo', whenTitle: 'Use a simulator when',
  sceneNote: 'The slider sets the height from which the crate falls.',
  problem: `<p>You want to know whether your robot stops in front of a wall. With the real robot, a mistake costs a wheel, or worse. The battery is empty after an hour. And to try the same thing a hundred times, you have to carry it back a hundred times.</p>
    <p>RViz does not help. In RViz, <strong>nothing is solid</strong>.</p>`,
  analogy: `<p>Gazebo is like a film set with real physics. Somebody writes down what stands on the set: a floor, a wall, a crate, a lamp. That is the <strong>SDF file</strong>. Then somebody calls “action”, and gravity starts to work.</p>
    <p>Behind the set, there are two teams. One does the physics, without any picture. The other one holds the camera. If the camera is switched off, the play goes on all the same.</p>`,
  breaks: 'On a film set, everything is real except the story. In Gazebo, everything is an approximation. Tyres slip in another way, sensors are too perfect, and motors have endless power. A robot that works in Gazebo still has to prove itself on a real floor.',
  use: ['A mistake with the real robot would be dangerous or expensive.', 'You do not have the robot yet.', 'You want to repeat the same test many times, also automatically, as in Part D.'],
  avoid: ['You only want to see what the robot looks like, or what it believes. RViz is enough.', 'You want to test a calculation. An ordinary test is a thousand times faster. Lesson 31 shows how.'],
  mistake: 'On the internet, many instructions use the <strong>old Gazebo</strong>, now called Gazebo Classic. You recognise them by the command <code>gazebo</code>, and by names such as <code>gazebo_ros</code> and <code>libgazebo_ros_…so</code>. They do not work here. Gazebo Harmonic uses the command <code>gz sim</code>, and names that begin with <code>gz</code>.',
  tree: [
    [0, 'robot_ws/src/', '', 'All your packages live here.'],
    [1, `${PKG}/`, 'new', 'A package for everything that has to do with the simulator.'],
    [2, 'worlds/room.sdf', 'new', 'The room: a lamp, a floor, a wall and a crate.'],
    [2, 'CMakeLists.txt', 'changed', 'Installs the folder worlds.'],
    [2, 'package.xml', 'changed', 'Lists what you need.'],
  ],
  patternNote: 'Each thing in the world is a model. The structure is the same as in a robot, only the words are a little different.',
  skeleton: { lang: 'xml', label: 'One thing in the world', code: `<model name="NAME">
  <static>true</static>            <!-- only for things that never move -->
  <pose>X Y Z ROLL PITCH YAW</pose>
  <link name="link">
    <inertial>...</inertial>       <!-- only for things that can move -->
    <collision name="collision">
      <geometry> SHAPE </geometry>
    </collision>
    <visual name="visual">
      <geometry> SHAPE </geometry>
    </visual>
  </link>
</model>
` },
  codeNote: 'You can put this file together with your mouse in Gazebo, too. Written by hand, it is shorter, and you know what is in it.',
  lineNote: 'CMakeLists.txt and package.xml work as in Lesson 17.',
  files: [
    { path: `~/robot_ws/src/${PKG}/worlds/room.sdf`, lang: 'xml', role: 'The room', code: ROS.room(), notes: [
      ['<?xml', 'Says that this is an XML file.', 'Most programs still read the file, but it is not tidy XML.'],
      ['<sdf version', 'This is SDF, and which version of the format it is.', 'Gazebo refuses the file.'],
      ['<world name', 'Everything inside is one world, called room. The name appears in many Gazebo topics.', 'Gazebo has no world to load.'],
      ['<plugin filename="gz-sim-physics', 'Loads the physics: gravity, contact, movement.', 'Everything hangs in the air. Nothing falls, and the clock still runs.'],
      ['<plugin filename="gz-sim-user', 'Lets others change the world while it runs. Lesson 26 needs this, to put the robot in.', 'You cannot add anything to the running world.'],
      ['<plugin filename="gz-sim-scene', 'Tells the window what to draw.', 'The window opens, but stays empty.'],
      ['<light', 'A lamp like the sun: its light comes from the same direction everywhere.', 'It is rather dark.'],
      ['<pose>0 0 10', 'Where the lamp hangs in the picture.', 'It makes no difference to the light.'],
      ['<diffuse>0.8 0.8 0.8', 'Almost white light.', 'The light has its default colour.'],
      ['<direction>', 'The light shines downwards, and a little to the side.', 'It shines straight down.'],
      ['<model name="floor"', 'The floor.', 'Everything falls for ever.'],
      ['<model name="wall"', 'The wall. Your robot will see it in Lesson 28.', 'There is no wall.'],
      ['<model name="crate"', 'A crate that can move.', 'There is no crate.'],
      ['<static>', 'This thing never moves, whatever bumps into it. It also needs no weight.', 'The wall falls over, and the floor falls down.'],
      ['<pose>2 0 0.25', 'The wall stands 2 metres ahead. Its centre is 25 cm up, because it is 50 cm high.', 'The wall stands in the middle of the room, and half of it is in the floor.'],
      ['<pose>1 1 1', 'The crate starts 1 metre up in the air. The last three numbers are the angles.', 'The crate starts in the middle of the room, with its lower half in the floor.'],
      ['<link', 'The solid part of this thing. One is enough here.', 'The model is empty, and Gazebo refuses it.'],
      ['<collision', 'What bumps into things. In SDF, it needs a name.', 'Things fall through it.'],
      ['<visual', 'What you see. In SDF, it needs a name.', 'It is there, but you cannot see it.'],
      ['<geometry>', 'The shape comes next.', 'Gazebo refuses the file.'],
      ['<plane><normal>0 0 1</normal></plane>', 'A flat floor without an edge. The arrow points up.', 'There is no shape.'],
      ['<plane><normal>0 0 1</normal><size>', 'You only see 6 by 6 metres of it. The solid part goes on for ever.', 'There is no shape to draw.'],
      ['<box>', 'A box: length, width and height in metres.', 'There is no shape.'],
      ['<material>', 'The colour comes next.', 'It is white.'], ['<ambient>', 'The colour in the shade.', 'It is black in the shade.'], ['<diffuse>', 'The colour in the light.', 'It is white in the light.'],
      ['<inertial>', 'How heavy the crate is, and how hard it is to turn.', 'Gazebo assumes 1 kg, and a value for the turning that does not fit a small crate.'],
      ['<mass>', '1 kilogram.', 'Gazebo assumes 1 kg.'], ['<inertia>', 'How hard it is to turn, around each direction.', 'Gazebo assumes 1, as if the crate were several metres long.'],
      ['<ixx>', 'For a box: mass times (width² + height²), divided by 12.', 'Gazebo assumes 1.'], ['<iyy>', 'The same for the second direction.', 'Gazebo assumes 1.'], ['<izz>', 'The same for the third direction.', 'Gazebo assumes 1.'],
      ...END,
    ] },
    ...ROS.data(PKG, 'The simulated world of the rover.', 'worlds', ['ros_gz_sim']),
  ],
  run: [
    ROS.start,
    { where: 'box', say: 'Create the package and its folder.', cmd: `cd /robot_ws/src\nros2 pkg create --build-type ament_cmake --license Apache-2.0 ${PKG}\nmkdir -p ${PKG}/worlds` },
    ROS.paste,
    { where: 'box', say: 'Check the file first.', cmd: `gz sdf -k ${PKG}/worlds/room.sdf`, out: 'Valid.' },
    { where: 'box', say: 'Start the team that does the physics. -s means “server only”, and -r means “run at once”. It prints nothing.', cmd: `gz sim -s -r ${PKG}/worlds/room.sdf` },
    ROS.another('second'),
    { where: 'box', say: 'The world is already running, although you see nothing. Where is the crate?', cmd: 'gz model --list\ngz model -m crate -p', out: 'Available models:\n    - floor\n    - wall\n    - crate\n…\n  - Name: crate\n  - Pose [ XYZ (m) ] [ RPY (rad) ]:\n    [1.000000 1.000000 0.150000]\n    [0.000000 0.000000 -0.000000]', note: 'It started at a height of 1 metre. Now its centre is at 0.15, so it lies on the floor.' },
    { where: 'box', say: 'Now switch on the camera. Open the desktop from Lesson 3 in your browser, then start the window. -g means “window only”.', cmd: 'gz sim -g', note: 'Drag with the left mouse button to move, with the middle one to turn, and use the wheel to zoom. The number at the bottom right says how fast the simulation runs. 50 % means that one second in the simulator takes two real ones. In a container without a graphics card, that is normal.' },
    { where: 'edit', say: 'In the window, press the button with the round arrow at the bottom left. The world starts again from the beginning, and you can watch the crate fall. If it stops, press the button for play. When you have finished, press Ctrl+C in both terminals.' },
    { where: 'box', say: 'Build the package. The next lesson needs it.', cmd: `cd /robot_ws\ncolcon build --packages-select ${PKG}\nsource install/setup.bash`, out: 'Summary: 1 package finished' },
  ],
  errors: [
    { msg: 'Unable to find or download file', cause: 'The path of the world is wrong. If Gazebo does not find a file on your computer, it looks on the internet, and then gives up.', fix: `ls /robot_ws/src/${PKG}/worlds`, then: 'Give the path from the folder you are in, or the whole path from / on.' },
    { msg: 'Error parsing XML in file … XML_ERROR_MISMATCHED_ELEMENT … Line number=3', cause: 'A tag was opened and never closed. The number is the line where it was opened.', fix: `gz sdf -k /robot_ws/src/${PKG}/worlds/room.sdf`, then: 'Check the file like this after each change. It takes a second.' },
    { msg: 'The window stays black or empty', cause: 'Gazebo usually starts physics and window together, with <code>gz sim room.sdf</code>. In our tests in this container, the two sometimes waited for each other for ever. It happened in about one start in eight.', fix: 'pkill -9 -f "gz sim"', then: 'This stops everything that belongs to Gazebo. Then start both parts separately, as above. In 36 starts, this never failed. The launch file of the next lesson does the same.' },
  ],
  exercise: {
    task: 'Add a red ball to the room. It should have a radius of 10 cm, weigh 0.2 kg, and fall from a height of 1 metre, at x=0 and y=1. For a solid ball of this size, all three inertia values are 0.0008.',
    check: `gz sim -s -r /robot_ws/src/${PKG}/worlds/room.sdf &\nsleep 8\ngz model -m ball -p`, checkNote: 'Stop the old world first. Then check your answer:', expect: '  - Name: ball\n  - Pose [ XYZ (m) ] [ RPY (rad) ]:\n    [0.000000 1.000000 0.100000]',
    hints: ['Copy the whole crate, and give the copy a new name.', 'The shape is written as: sphere, and in it a radius. You need it twice.', 'If the ball falls through the floor, you forgot to change the shape in the collision, or you deleted it.'],
    solution: [{ path: `~/robot_ws/src/${PKG}/worlds/room.sdf`, lang: 'xml', code: ROS.room().replace('  </world>\n</sdf>\n', ball) }],
  },
  quiz: [
    { q: 'Why does the wall have static, but the crate does not?', a: [['The crate should be able to fall, and to be pushed.', 'Yes. static means that nothing can move it, not even gravity.', 1], ['The wall is heavier.', 'With static, the weight makes no difference.'], ['The wall is bigger.', 'Even a tiny thing can be static.']] },
    { q: 'You close the window that you started with gz sim -g. What happens to the crate?', a: [['It stops falling.', 'The window only shows the world. It does not run it.'], ['It carries on. The physics runs in the server.', 'Yes. You can open a new window at any time.', 1], ['It is deleted.', 'It only exists in the server, and the server is still running.']] },
    { q: 'The simulation runs at 50 %. Your robot drives at 0.2 m/s in the simulator. How long does it take for 1 metre, on the clock on your wall?', a: [['5 seconds', 'That is the time on the clock in the simulator.'], ['10 seconds', 'Yes. 5 seconds of simulation time take twice as long.', 1], ['2.5 seconds', 'At 50 %, everything takes longer, not shorter.']] },
  ],
  sources: [['Worlds in SDF (Gazebo Harmonic docs)', 'https://gazebosim.org/docs/harmonic/sdf_worlds/'], ['Building a robot in SDF (Gazebo Harmonic docs)', 'https://gazebosim.org/docs/harmonic/building_robot/'], ['The SDF format', 'http://sdformat.org/spec'], ['Gazebo with ROS 2 (ROS 2 Jazzy docs)', 'https://docs.ros.org/en/jazzy/Tutorials/Advanced/Simulators/Gazebo/Gazebo.html']],
  cheat: { title: 'Gazebo', rows: [['gz sim -s -r FILE.sdf', 'Run a world without a window'], ['gz sim -g', 'Open a window for a running world'], ['gz sdf -k FILE.sdf', 'Is the file correct?'], ['gz model --list', 'What is in the world?'], ['gz model -m NAME -p', 'Where is it, really?'], ['gz topic -l', 'The topics of Gazebo. These are not ROS 2 topics'], ['pkill -9 -f "gz sim"', 'Stop a Gazebo that hangs']] },
};

SCENES.gazebo = Story({
  label: 'A crate falls in a simulated room. With a collision shape it lands on the floor. Without one it falls through.',
  size: { wide: [960, 380], narrow: [360, 540] }, codeLang: 'xml', codeTitle: 'The crate in room.sdf',
  params: [{ id: 'h', label: 'Starting height', min: 0.4, max: 2, step: 0.2, value: 1, format: (v) => `${(+v).toFixed(1)} m` }],
  code: (p, broken) => ['<model name="crate">', `  <pose>1 1 ${(+p.h).toFixed(1)} 0 0 0</pose>`, '  <inertial><mass>1.0</mass> ... </inertial>', broken ? '  <!-- no collision -->' : '  <collision name="collision"> box 0.3 </collision>', '  <visual name="visual"> box 0.3 </visual>', '</model>'],
  build(p, broken, narrow) {
    const box = (r, more) => ({ t: 'box', x: r[0], y: r[1], w: r[2], h: r[3], ...more }), SLOW = 6, T0 = 6, k = narrow ? 100 : 130, floor = narrow ? 420 : 300, cx = narrow ? 250 : 300, half = 0.15, G = 9.8;
    const fall = Math.sqrt(2 * (p.h - half) / G), big = Math.sqrt(2 * (p.h + (narrow ? 0.65 : 0.1)) / G), end = T0 + SLOW * (broken ? big : fall), F = (v) => v.toFixed(2);
    const items = {
      s: box(narrow ? [10, 10, 164, 74] : [560, 40, 184, 90], { title: 'Server', sub: narrow ? 'does the physics' : ['does the physics', '1000 steps a second'], c: 'nd' }), g: box(narrow ? [186, 10, 164, 74] : [760, 40, 184, 90], { title: 'Window', sub: 'only shows it', c: 'dim' }),
      floor: { t: 'line', c: '', pts: [[narrow ? 100 : 130, floor], [narrow ? 350 : 520, floor]] }, ft: { t: 'txt', x: narrow ? 14 : 24, y: floor + 5, a: 'start', text: 'floor, 0 m' },
      crate: { t: 'fn', draw(put, s, id, t, nar) {
        const dt = Math.max(0, Math.min(t, end) - T0) / SLOW, z = Math.max(broken ? -9 : half, p.h - G * dt * dt / 2), o = broken && t >= end ? Math.max(0, 1 - (t - end) * 4) : 1, y = floor - z * k;
        put('crate', 'rect', { x: cx - half * k, y: +(y - half * k).toFixed(1), width: 0.3 * k, height: 0.3 * k, class: 'thing ' + (broken ? 'bad' : 'nd'), opacity: o, 'data-moves': 1 });
        Rover.text(put, 'zt', nar ? 14 : 24, nar ? 130 : 60, broken && t >= end ? 'still falling' : `centre at ${F(z)} m`, nar, 'strong', 1, 'start');
        Rover.text(put, 'tt', nar ? 14 : 24, nar ? 154 : 86, `after ${F(dt)} s`, nar, '', 1, 'start');
      } },
      note: { t: 'txt', big: 1, x: narrow ? 180 : 752, y: narrow ? 520 : 200, text: '' }, slow: { t: 'txt', a: narrow ? 'start' : 'middle', x: narrow ? 14 : 752, y: narrow ? 178 : 236, text: `Shown ${SLOW} times slower than in reality` },
    };
    const len = end - T0 + 2.5;
    return { items, live: 1, breakAt: 1, steps: [
      { len: 5.5, hot: [0, 1, 4], text: 'The file says where the crate starts, and what it looks like. The server reads it, and the window shows it.', do: [[0.6, 's', { c: 'on' }], [1.8, 's', { c: 'nd' }], [1.8, 'g', { c: 'nd' }]] },
      { len, hot: [2, 3], text: broken ? 'Gravity pulls the crate down. It has no collision shape, so there is nothing that could touch the floor.' : `Gravity pulls the crate down, faster and faster. After ${F(fall)} seconds, its collision shape touches the floor.`, do: [] },
      { len: 5, hot: [3, 4], text: broken ? 'It falls through the floor, and it will fall for ever. The visual looked perfect, but it is only a picture.' : 'It lies still. Its centre is at 0.15 m, which is half its height. The start does not matter for that.', do: [[0.2, 'note', broken ? { text: 'Gone', c: 'bad' } : { text: 'It lies on the floor', c: 'strong' }]] },
      { len: 4.5, hot: [], text: 'If you close the window, nothing changes for the crate. The world lives in the server.', do: [[0.5, 'g', { c: 'dim', sub: 'closed' }], [0.5, 's', { c: 'on' }]] }] };
  },
});
}

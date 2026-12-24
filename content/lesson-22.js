{
const PKG = 'robot_description', URDF = `<?xml version="1.0"?>
<robot name="rover">
  <material name="blue">
    <color rgba="0.2 0.4 0.8 1"/>
  </material>
  <material name="dark">
    <color rgba="0.15 0.15 0.15 1"/>
  </material>

  <link name="base_link">
    <visual>
      <origin xyz="-0.08 0 0.03"/>
      <geometry>
        <box size="0.30 0.20 0.08"/>
      </geometry>
      <material name="blue"/>
    </visual>
  </link>

  <link name="left_wheel">
    <visual>
      <origin rpy="1.5708 0 0"/>
      <geometry>
        <cylinder radius="0.05" length="0.03"/>
      </geometry>
      <material name="dark"/>
    </visual>
  </link>
  <joint name="left_wheel_joint" type="continuous">
    <parent link="base_link"/>
    <child link="left_wheel"/>
    <origin xyz="0 0.12 0"/>
    <axis xyz="0 1 0"/>
  </joint>

  <link name="right_wheel">
    <visual>
      <origin rpy="1.5708 0 0"/>
      <geometry>
        <cylinder radius="0.05" length="0.03"/>
      </geometry>
      <material name="dark"/>
    </visual>
  </link>
  <joint name="right_wheel_joint" type="continuous">
    <parent link="base_link"/>
    <child link="right_wheel"/>
    <origin xyz="0 -0.12 0"/>
    <axis xyz="0 1 0"/>
  </joint>

  <link name="caster">
    <visual>
      <geometry>
        <sphere radius="0.02"/>
      </geometry>
      <material name="dark"/>
    </visual>
  </link>
  <joint name="caster_joint" type="fixed">
    <parent link="base_link"/>
    <child link="caster"/>
    <origin xyz="-0.20 0 -0.03"/>
  </joint>
</robot>
`;
const laser = `
  <link name="laser">
    <visual>
      <geometry>
        <cylinder radius="0.03" length="0.04"/>
      </geometry>
      <material name="dark"/>
    </visual>
  </link>
  <joint name="laser_joint" type="fixed">
    <parent link="base_link"/>
    <child link="laser"/>
    <origin xyz="0 0 0.09"/>
  </joint>
</robot>
`;
LESSONS[22] = {
  goal: 'By the end, you will describe your own robot in a text file: its parts, their sizes, and how they hang together.',
  minutes: 60,
  needs: 'You need Lessons 8 and 21.',
  words: ['URDF', 'link', 'joint', 'axis', 'caster', 'frame'],
  scene: 'urdf', whenTitle: 'Write a URDF when',
  sceneNote: 'The slider moves the wheels away from the middle.',
  problem: `<p>In Lesson 21, you typed in by hand where the laser sits. A real robot has twenty such parts. RViz wants to draw the robot, the simulator wants to know how big the wheels are, and TF2 wants to know where everything is.</p>
    <p>If each program has its own copy of these numbers, sooner or later <strong>they disagree</strong>. Then the robot on the screen fits through the door, and the real one does not.</p>`,
  analogy: `<p>Think of the instructions for a piece of furniture. There is a list of <strong>parts</strong>: side panel, shelf, door. And there is a list of <strong>connections</strong>: this shelf is screwed on here, and this door swings on a hinge.</p>
    <p>A <strong>URDF</strong> file is exactly this for a robot. The parts are called <strong>links</strong>, and the connections are called <strong>joints</strong>. Everyone reads the same file.</p>`,
  breaks: 'Furniture instructions say in which order you build. A URDF has no order. It describes a finished robot, as a family tree: each part has exactly one parent, and only one part has none.',
  use: ['You want to see your robot in RViz or in Gazebo.', 'Other programs need to know where sensors and wheels are.', 'You buy a robot. There is usually a finished URDF that you can use.'],
  avoid: ['You want to describe a room, or several robots. That is what SDF is for, in Lesson 25.', 'Your robot has a closed loop, such as two arms that hold the same bar. URDF cannot describe it, because a part may have only one parent.'],
  mistake: 'The most common confusion is about the two <code>origin</code> lines. The one inside a <strong>joint</strong> moves the whole part, and everything that hangs on it. The one inside a <strong>visual</strong> only shifts the picture within the part.',
  tree: [
    [0, 'robot_ws/src/', '', 'All your packages live here.'],
    [1, `${PKG}/`, 'new', 'A package without programs. “description” is the usual name for the package with the robot model.'],
    [2, 'urdf/robot.urdf', 'new', 'The robot: four links and three joints.'],
    [2, 'CMakeLists.txt', 'changed', 'Installs the folder urdf.'],
    [2, 'package.xml', 'changed', 'Lists what you need.'],
  ],
  patternNote: 'A robot is this pattern, again and again: one link, and one joint that connects it.',
  skeleton: { lang: 'xml', label: 'One part and its connection', code: `<link name="PART">
  <visual>
    <geometry>
      <box size="LENGTH WIDTH HEIGHT"/>
    </geometry>
  </visual>
</link>
<joint name="PART_joint" type="fixed OR continuous OR revolute">
  <parent link="THE_PART_IT_HANGS_ON"/>
  <child link="PART"/>
  <origin xyz="FORWARD LEFT UP"/>
  <axis xyz="0 1 0"/>
</joint>
` },
  codeNote: 'This file is the same whether you write your nodes in Python or in C++. All sizes are in metres, and all angles are in radians. The middle of the robot, base_link, lies exactly between the two wheels, because the robot turns around this point.',
  lineNote: 'CMakeLists.txt and package.xml work as in Lesson 17. If a line appears twice, it means the same both times.',
  files: [
    { path: `~/robot_ws/src/${PKG}/urdf/robot.urdf`, lang: 'xml', role: 'The robot', code: URDF, notes: [
      ['<?xml', 'Says that this is an XML file. It has to be the very first line.', 'Most programs still read the file, but it is not tidy XML.'],
      ['<robot name', 'Everything between this line and the last one is the robot. It is called rover.', 'Nothing can read the file, because the outer part is missing.'],
      ['</robot>', 'The end of the robot.', 'The file cannot be read: a tag was opened and never closed.'],
      ['<material name="blue">', 'Gives a colour a name, so that you can use it again.', 'The parts that use blue have no colour.'],
      ['<material name="dark">', 'A second colour.', 'The parts that use dark have no colour.'],
      ['<material name="blue"/>', 'Uses the colour from the top.', 'The part gets a default colour.'],
      ['<material name="dark"/>', 'Uses the colour from the top.', 'The part gets a default colour.'],
      ['</material>', 'The end of the colour.', 'The file cannot be read.'],
      ['<color', 'Red, green, blue, and how solid it is. Each from 0 to 1.', 'The colour has a name, but no colour.'],
      ['<link name="base_link">', 'The main part. base_link is the usual name for it.', 'The wheels have no parent, and the file is refused.'],
      ['<link name="left_wheel">', 'The left wheel as a part of its own.', 'The joint below points to a part that does not exist.'],
      ['<link name="right_wheel">', 'The right wheel.', 'The joint below points to a part that does not exist.'],
      ['<link name="caster">', 'The small support at the back. Without it, a robot with two wheels tips over.', 'The joint below points to a part that does not exist.'],
      ['</link>', 'The end of this part.', 'The file cannot be read.'],
      ['<visual>', 'What this part looks like. It has nothing to do with touching things. That comes in Lesson 23.', 'The part exists, but you cannot see it.'],
      ['</visual>', 'The end of the looks.', 'The file cannot be read.'],
      ['<origin xyz="-0.08 0 0.03"', 'Shifts the picture of the body: 8 cm back and 3 cm up. The middle between the wheels stays where it is.', 'The wheels sit in the middle of the body, and not near the front.'],
      ['<origin rpy=', 'Turns the picture by a quarter turn, 1.5708 radians. A cylinder stands upright like a tin can, and a wheel has to lie on its side.', 'The wheels look like two cans standing on the floor.'],
      ['<geometry>', 'The shape comes next.', 'The file is refused, because a visual needs a shape.'],
      ['</geometry>', 'The end of the shape.', 'The file cannot be read.'],
      ['<box size', 'A box: 30 cm long, 20 cm wide, 8 cm high.', 'There is no shape.'],
      ['<cylinder', 'A cylinder with a radius of 5 cm. The length is the width of the wheel: 3 cm.', 'There is no shape.'],
      ['<sphere', 'A ball with a radius of 2 cm.', 'There is no shape.'],
      ['<joint name="left_wheel_joint"', 'Connects the left wheel. continuous means that it can turn for ever.', 'The robot has two parts without a parent, and the file is refused.'],
      ['<joint name="right_wheel_joint"', 'Connects the right wheel in the same way.', 'The robot has two parts without a parent, and the file is refused.'],
      ['<joint name="caster_joint"', 'Connects the support. fixed means that it is screwed on.', 'The robot has two parts without a parent, and the file is refused.'],
      ['</joint>', 'The end of this connection.', 'The file cannot be read.'],
      ['<parent', 'The part it hangs on.', 'The file is refused.'],
      ['<child', 'The part that hangs on it.', 'The file is refused.'],
      ['<origin xyz="0 0.12 0"', 'Where the wheel sits: 12 cm to the left. In ROS 2, y points left.', 'The wheel sits in the middle of the robot.'],
      ['<origin xyz="0 -0.12 0"', 'The minus means: to the right.', 'The wheel sits in the middle of the robot.'],
      ['<origin xyz="-0.20 0 -0.03"', '20 cm back and 3 cm down, so that it just touches the floor.', 'The support sits in the middle of the robot.'],
      ['<axis', 'The wheel turns around the line that points left, like the axle of a car.', 'The default is x, so the wheel tumbles sideways instead of rolling.'],
    ] },
    ...ROS.data(PKG, 'Describes the rover: parts, sizes and connections.', 'urdf', ['robot_state_publisher']),
  ],
  run: [
    ROS.start,
    { where: 'box', say: 'Create the package and its folder.', cmd: `cd /robot_ws/src\nros2 pkg create --build-type ament_cmake --license Apache-2.0 ${PKG}\nmkdir -p ${PKG}/urdf` },
    ROS.paste,
    { where: 'box', say: 'Check the file before you use it. You see the family tree of the robot.', cmd: `check_urdf /robot_ws/src/${PKG}/urdf/robot.urdf`, out: 'robot name is: rover\n---------- Successfully Parsed XML ---------------\nroot Link: base_link has 3 child(ren)\n    child(1):  caster\n    child(2):  left_wheel\n    child(3):  right_wheel' },
    ROS.build(PKG),
    { where: 'box', say: 'Give the file to robot_state_publisher. This program reads a URDF, and tells TF2 where the parts are.', cmd: `ros2 run robot_state_publisher robot_state_publisher install/${PKG}/share/${PKG}/urdf/robot.urdf`, out: '[INFO] [time] [robot_state_publisher]: Robot initialized', note: 'It also warns that giving it a file is the old way. Lesson 24 uses the new one.' },
    ROS.another('second'),
    { where: 'box', say: 'Ask TF2 where the support is. You have not written a single line of code for this.', cmd: 'ros2 run tf2_ros tf2_echo base_link caster', out: 'At time 0.0\n- Translation: [-0.200, 0.000, -0.030]\n…' },
    { where: 'box', say: 'Stop it with Ctrl+C, and ask for a wheel.', cmd: 'ros2 run tf2_ros tf2_echo base_link left_wheel', out: '[INFO] [time] [tf2_echo]: Waiting for transform base_link ->  left_wheel: Invalid frame ID … frame does not exist', note: 'That is correct. The wheel can turn, and nobody has said yet how far it has turned. In Lesson 24, somebody will, and you will see the robot on the screen.' },
  ],
  errors: [
    { msg: 'Failed to find root link: Two root links found: [base_link] and [caster]', cause: 'One part has no parent. Either its joint is missing, or a name in the joint is spelled differently.', fix: `grep -n "link" /robot_ws/src/${PKG}/urdf/robot.urdf`, then: 'Every link except base_link has to appear exactly once as a child.' },
    { msg: 'Failed to build tree: child link [Left_Wheel] of joint [left_wheel_joint] not found', cause: 'The joint names a part that does not exist. A capital letter is enough: Left_Wheel is not left_wheel.', fix: '<child link="left_wheel"/>', lang: 'xml', label: 'Exactly the same name as in the link' },
    { msg: 'All parts are in one place', cause: 'The origin line in the joint is missing, or it is in the visual instead. The file is still correct, so there is no error.', fix: '<origin xyz="0 0.12 0"/>', lang: 'xml', label: 'This line belongs inside the joint' },
  ],
  exercise: {
    task: 'Your robot needs a laser scanner on its roof. Add a link called <code>laser</code>: a dark cylinder with a radius of 3 cm and a height of 4 cm. Screw it on, 9 cm above <code>base_link</code>.',
    check: `check_urdf /robot_ws/src/${PKG}/urdf/robot.urdf`, expect: 'root Link: base_link has 4 child(ren)\n    child(1):  caster\n    child(2):  laser\n    child(3):  left_wheel\n    child(4):  right_wheel',
    hints: ['Copy the caster. It has the same structure: one link, and one fixed joint.', 'A cylinder has a radius and a length. The scanner stands upright, so you do not have to turn it.', 'Up is the third number in xyz.'],
    solution: [{ path: `~/robot_ws/src/${PKG}/urdf/robot.urdf`, lang: 'xml', code: URDF.replace('</robot>\n', laser.slice(0)) }],
  },
  quiz: [
    { q: 'You change the origin in the joint of an arm. What happens to the hand that hangs on the arm?', a: [['It stays where it is.', 'The hand is measured from the arm, so it goes where the arm goes.'], ['It moves along.', 'Yes. Everything that hangs on a part moves with it.', 1], ['The file becomes invalid.', 'Moving a part is always allowed.']] },
    { q: 'Which type of joint do you use for a door that opens by 90 degrees at most?', a: [['continuous', 'Then the door could turn for ever, right through the wall.'], ['fixed', 'Then it would not open at all.'], ['revolute', 'Yes. revolute is a hinge with a limit in each direction.', 1]] },
    { q: 'Why does the wheel in this file need rpy="1.5708 0 0"?', a: [['A cylinder stands upright, and a wheel lies on its side.', 'Yes. It is a quarter turn around the x axis.', 1], ['It is the starting position of the wheel.', 'It only turns the picture. How far the wheel has rolled comes from somewhere else.'], ['It makes the wheel turn faster.', 'A URDF contains no movement.']] },
  ],
  sources: [['Building a visual robot model (ROS 2 Jazzy docs)', 'https://docs.ros.org/en/jazzy/Tutorials/Intermediate/URDF/Building-a-Visual-Robot-Model-with-URDF-from-Scratch.html'], ['Building a movable robot model (ROS 2 Jazzy docs)', 'https://docs.ros.org/en/jazzy/Tutorials/Intermediate/URDF/Building-a-Movable-Robot-Model-with-URDF.html'], ['Units and directions in ROS (REP 103)', 'https://www.ros.org/reps/rep-0103.html']],
  cheat: { title: 'Robot files', rows: [['check_urdf FILE.urdf', 'Is the file correct? Shows the family tree'], ['ros2 run robot_state_publisher robot_state_publisher FILE.urdf', 'Tell TF2 where the parts are']] },
};

SCENES.urdf = Story({
  label: 'A robot is put together from above: body, two wheels and a support. The origin of each joint says where the part goes.',
  size: { wide: [960, 400], narrow: [360, 540] }, codeLang: 'xml', codeTitle: 'The lines in robot.urdf',
  params: [{ id: 'd', label: 'Wheels from the middle', min: 6, max: 18, step: 1, value: 12, format: (v) => `${v} cm` }],
  code: (p, broken) => { const y = (p.d / 100).toFixed(2); return ['<link name="base_link">', '<joint name="left_wheel_joint" type="continuous">', `  <origin xyz="0 ${y} 0"/>`, '<joint name="right_wheel_joint" type="continuous">', broken ? `  <origin xyz="0 ${y} 0"/>   <!-- no minus -->` : `  <origin xyz="0 -${y} 0"/>`, '<joint name="caster_joint" type="fixed">', '  <origin xyz="-0.20 0 -0.03"/>']; },
  build(p, broken, narrow) {
    const box = (r, more) => ({ t: 'box', x: r[0], y: r[1], w: r[2], h: r[3], ...more }), d = p.d / 100, k = narrow ? 780 : 900, cx = narrow ? 236 : 330, cy = narrow ? 172 : 200, w = narrow ? 104 : 118;
    const items = {
      map: { t: 'fn', body: 0, wheels: 0, ly: 0, ry: 0, caster: 0, cx: 0, draw(put, s, id, t, nar) {
        Rover.top(put, 'r', cx, cy, 0, k, { ...s, o: 1, c: 'nd', laser: 0, moves: false });
        Rover.axes(put, 'ax', cx, cy, 0, nar ? 84 : 110);
      } },
      x: { t: 'txt', x: cx + (narrow ? 92 : 122), y: cy + 24, text: 'x, forward', a: narrow ? 'middle' : 'start' }, y: { t: 'txt', x: cx - 8, y: cy - (narrow ? 58 : 74), text: 'y, left', a: 'end' },
      b: box(narrow ? [120, 354, 120, 50] : [680, 40, 150, 62], { title: 'base_link', sub: 'the root', c: 'dim' }),
      l: box(narrow ? [8, 434, w, 50] : [560, 220, w, 62], { title: 'left_wheel', sub: 'turns', c: 'dim' }), r: box(narrow ? [128, 434, w, 50] : [696, 220, w, 62], { title: 'right_wheel', sub: 'turns', c: 'dim' }), c: box(narrow ? [248, 434, w, 50] : [832, 220, w, 62], { title: 'caster', sub: 'fixed', c: 'dim' }),
      note: { t: 'txt', big: 1, x: narrow ? 180 : 755, y: narrow ? 520 : 350, text: '' },
    };
    const root = narrow ? [180, 404] : [755, 102], tops = narrow ? [[60, 434], [180, 434], [300, 434]] : [[619, 220], [755, 220], [891, 220]];
    ['jl', 'jr', 'jc'].forEach((id, i) => { items[id] = { t: 'line', pts: [root, tops[i]], o: 0 }; });
    const inside = p.d < 11.5;
    return { items, live: 1, breakAt: 1, steps: [
      { len: 4.5, hot: [0], text: 'The first part is the body, called base_link. All other parts are measured from its origin, the point where the two arrows meet.', do: [[0.5, 'map', { body: 1 }], [0.5, 'b', { c: 'nd' }]] },
      { len: 6.5, hot: [1, 2, 3, 4], text: broken ? `Somebody copied the left wheel and forgot the minus. Now both wheels are ${p.d} cm to the left, one inside the other. The file is still valid, so there is no error.` : `Each wheel starts at the origin. The origin of its joint moves it ${p.d} cm to the left or to the right. ${inside ? 'That is too little: the wheels are inside the body.' : p.d > 13 ? 'The wheels stand away from the body, and the robot gets wider.' : 'The minus means “to the right”.'}`,
        do: [[0.5, 'map', { wheels: 1 }], [0.5, 'jl', { o: 1 }], [0.5, 'jr', { o: 1 }], [0.5, 'l', { c: 'nd' }], [0.5, 'r', { c: broken ? 'bad' : 'nd' }], ...(broken ? [[1.6, 'map', { ly: d, ry: d }, 1.6], [3.4, 'note', { text: 'Both wheels in one place', c: 'bad' }]] : [[1.6, 'map', { ly: d, ry: -d }, 1.6], ...(inside ? [[3.4, 'note', { text: 'The wheels are inside the body', c: 'bad' }]] : [])])] },
      { len: 5, hot: [5, 6], text: 'The support at the back is fixed. It never moves, so TF2 knows its position from the start.', do: [[0.5, 'map', { caster: 1 }], [0.5, 'jc', { o: 1 }], [0.5, 'c', { c: 'nd' }], [1.4, 'map', { cx: -0.2 }, 1.4]] },
      { len: 5, hot: [], text: 'One root, and every other part has exactly one parent. This tree is the whole idea of a URDF.', do: [[0.5, 'b', { c: 'on' }]] }] };
  },
});
}

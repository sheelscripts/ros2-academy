{
const PKG = 'robot_description';
const INERTIA = ['<inertia', 'How hard it is to turn this part, around each of the three directions. The formulas are the ones for this shape.', 'The simulator cannot work out how the part turns.'];
LESSONS[23] = {
  goal: 'By the end, you will change the size of your robot in one single place, and give it the weight and the shape that a simulator needs.',
  minutes: 60,
  needs: 'You need Lesson 22.',
  words: ['Xacro', 'macro', 'URDF', 'collision shape', 'inertia', 'link'],
  scene: 'xacro', whenTitle: 'Use Xacro when',
  sceneNote: 'The slider changes one number in the file.',
  problem: `<p>You buy bigger wheels. In the URDF, the radius is written down twice, once for each wheel. The support at the back now hangs in the air, so its height has to change as well. The simulator needs the radius many more times. You forget one of them, and <strong>the robot limps</strong>.</p>
    <p>On top of that, the left and the right wheel are the same twenty lines, copied.</p>`,
  analogy: `<p>A recipe for four people says: 400 g of flour, 4 eggs. For six people, you have to calculate everything again. A clever recipe says: “100 g of flour and one egg <strong>per person</strong>”. You change one number, and everything else follows.</p>
    <p><strong>Xacro</strong> makes your robot file such a recipe. A <strong>property</strong> is the number of people. A <strong>macro</strong> is a step that you write once and use twice, such as “make a wheel”.</p>`,
  breaks: 'A cook reads the clever recipe directly. ROS 2 programs cannot do that. Xacro first has to write the complete URDF, with all numbers filled in, and the programs read that one.',
  use: ['The same number appears more than once.', 'Two parts are the same, apart from their place.', 'You want to spread a large robot over several files, as in Lesson 27.'],
  avoid: ['The robot has three parts and will never change. A plain URDF is easier to read.', 'You want to write a whole program with it. Xacro can do ifs and loops, but soon nobody understands the file.'],
  mistake: 'Beginners copy the shape for the looks into the collision part, even if it is a detailed 3D model with 50,000 triangles. The simulator then gets very slow. For touching things, use <strong>simple shapes</strong>: boxes, cylinders and balls.',
  tree: [
    [0, 'robot_ws/src/', '', 'All your packages live here.'],
    [1, `${PKG}/`, '', 'The package from Lesson 22.'],
    [2, 'urdf/robot.urdf.xacro', 'new', 'The robot as a recipe. The next lessons use this file.'],
    [2, 'urdf/robot.urdf', '', 'The old file from Lesson 22. You do not need it any more, but it does no harm.'],
    [2, 'CMakeLists.txt', '', 'Unchanged. It already installs the whole folder urdf.'],
    [2, 'package.xml', 'changed', 'Adds xacro.'],
  ],
  patternNote: 'A name for each number, and a macro for everything that appears twice.',
  skeleton: { lang: 'xml', label: 'A Xacro file', code: `<robot name="NAME" xmlns:xacro="http://www.ros.org/wiki/xacro">
  <xacro:property name="SIZE" value="0.05"/>

  <xacro:macro name="PART" params="name side">
    <link name="\${name}">
      <!-- use the values here: \${SIZE * 2} -->
    </link>
  </xacro:macro>

  <xacro:PART name="left_part" side="1"/>
  <xacro:PART name="right_part" side="-1"/>
</robot>
` },
  codeNote: 'Each part now has three descriptions: visual is what you see, collision is what bumps into things, and inertial is how heavy it is. RViz only needs the first one. Gazebo needs all three. The laser from the exercise in Lesson 22 is in this file too. It has no weight of its own, because it is screwed to the body.',
  lineNote: 'The lines that you know from Lesson 22 mean the same here.',
  files: [
    { path: `~/robot_ws/src/${PKG}/urdf/robot.urdf.xacro`, lang: 'xml', role: 'The robot as a recipe', code: ROS.rover(), notes: [
      ['<?xml', 'Says that this is an XML file. It has to be the very first line.', 'Most programs still read the file, but it is not tidy XML.'],
      ['<robot name', 'The robot starts here. The second half switches on Xacro: from now on, every tag that begins with xacro: is an instruction.', 'Xacro does not recognise its own instructions, and stops with an error.'],
      ['</robot>', 'The end of the robot.', 'The file cannot be read.'],
      ['<xacro:property name="body_', 'Gives a size of the body a name.', 'Xacro stops, because it does not know the name.'],
      ['<xacro:property name="wheel_radius"', 'The number that you will want to change most often. It is used six times further down.', 'Xacro stops: name \'wheel_radius\' is not defined.'],
      ['<xacro:property name="wheel_width"', 'How wide a wheel is.', 'Xacro stops, because it does not know the name.'],
      ['<xacro:property name="wheel_gap"', 'Half a centimetre of air between the wheel and the body.', 'Xacro stops, because it does not know the name.'],
      ['<xacro:property name="caster_radius"', 'The size of the support.', 'Xacro stops, because it does not know the name.'],
      ['<material', 'A colour, or the use of one.', 'The part gets a default colour.'],
      ['</material>', 'The end of the colour.', 'The file cannot be read.'],
      ['<color', 'Red, green, blue, and how solid it is.', 'The colour has a name, but no colour.'],
      ['<xacro:macro', 'Starts a template called wheel. name and side are the two blanks. Nothing is built yet.', 'Xacro does not know what xacro:wheel means.'],
      ['</xacro:macro>', 'The end of the template.', 'The file cannot be read.'],
      ['<link name="${name}">', 'A part whose name is filled in later.', 'There is no wheel for the joint.'],
      ['<link name="base_link">', 'The body, as in Lesson 22.', 'The other parts have no parent.'],
      ['<link name="caster">', 'The support at the back.', 'Its joint points to a part that does not exist.'],
      ['<link name="laser">', 'The scanner. Lesson 28 makes it measure.', 'Its joint points to a part that does not exist.'],
      ['</link>', 'The end of this part.', 'The file cannot be read.'],
      ['<visual>', 'What you see.', 'The part is invisible.'], ['</visual>', 'The end of the looks.', 'The file cannot be read.'],
      ['<collision>', 'What bumps into things. The simulator only knows this shape.', 'The part goes through walls, and sinks through the floor.'], ['</collision>', 'The end of the collision shape.', 'The file cannot be read.'],
      ['<inertial>', 'How heavy the part is, and how hard it is to turn.', 'Gazebo leaves out a movable part without this block, and the robot has no wheels.'], ['</inertial>', 'The end of the weight.', 'The file cannot be read.'],
      ['<origin rpy="${pi/2}', 'A quarter turn. Xacro knows pi, and it calculates inside ${ }.', 'The wheel stands upright like a tin can.'],
      ['<origin xyz="0 ${side', 'Half the body, plus the gap, plus half the wheel. side is 1 or -1, so the same line works for left and right.', 'Both wheels sit in the middle of the robot.'],
      ['<origin xyz="-0.08', 'The body reaches further back than forward.', 'The wheels sit in the middle of the body.'],
      ['<origin xyz="-0.20 0 ${caster', 'The height is calculated, so that the support always touches the floor, whatever the size of the wheels.', 'The support sits in the middle of the robot.'],
      ['<origin xyz="0 0 ${0.03', 'On top of the roof: the middle of the body, plus half its height, plus half the scanner.', 'The scanner sits inside the body.'],
      ['<geometry>', 'The shape comes next.', 'The file is refused.'], ['</geometry>', 'The end of the shape.', 'The file cannot be read.'],
      ['<cylinder', 'A cylinder. The numbers come from the names at the top.', 'There is no shape.'], ['<box', 'A box. The numbers come from the names at the top.', 'There is no shape.'], ['<sphere', 'A ball.', 'There is no shape.'],
      ['<mass', 'The weight in kilograms.', 'The simulator refuses the part.'],
      INERTIA, ['iyy=', INERTIA[1], INERTIA[2]], ['izz=', INERTIA[1], INERTIA[2]],
      ['<joint name="${name}_joint"', 'A joint for each wheel. The name is put together: left_wheel_joint.', 'The wheel has no parent.'],
      ['<joint', 'Connects the part. fixed means that it is screwed on.', 'The part has no parent.'], ['</joint>', 'The end of this connection.', 'The file cannot be read.'],
      ['<parent', 'The part it hangs on.', 'The file is refused.'], ['<child', 'The part that hangs on it.', 'The file is refused.'], ['<axis', 'The wheel turns around the line that points left.', 'The wheel tumbles sideways.'],
      ['<xacro:wheel name="left', 'Uses the template. side is 1, and that means left.', 'The robot has no left wheel.'],
      ['<xacro:wheel name="right', 'Uses the template once more, with side -1. This replaces some thirty lines.', 'The robot has no right wheel.'],
    ] },
    ...ROS.data(PKG, 'Describes the rover: parts, sizes and connections.', 'urdf', ['robot_state_publisher', 'xacro']),
  ],
  run: [
    ROS.start, ROS.paste,
    { where: 'box', say: 'Let Xacro write the complete URDF, and check it.', cmd: `cd /robot_ws/src/${PKG}/urdf\nxacro robot.urdf.xacro > /tmp/robot.urdf\ncheck_urdf /tmp/robot.urdf`, out: 'robot name is: rover\n---------- Successfully Parsed XML ---------------\nroot Link: base_link has 4 child(ren)\n    child(1):  caster\n    child(2):  laser\n    child(3):  left_wheel\n    child(4):  right_wheel' },
    { where: 'box', say: 'See what Xacro has calculated for you.', cmd: 'grep -n "cylinder" /tmp/robot.urdf\ngrep -A 3 "caster_joint" /tmp/robot.urdf', out: '…<cylinder length="0.03" radius="0.05"/>\n…\n    <origin xyz="-0.20 0 -0.030000000000000002"/>', note: 'The long number is not a mistake. Computers store decimal numbers with tiny errors like this one.' },
    { where: 'edit', say: 'Now buy bigger wheels: in robot.urdf.xacro, change the value of wheel_radius from 0.05 to 0.08, and save.' },
    { where: 'box', say: 'Run Xacro again. One change, and everything has followed, including the support.', cmd: 'xacro robot.urdf.xacro > /tmp/robot.urdf\ngrep -n "cylinder" /tmp/robot.urdf\ngrep -A 3 "caster_joint" /tmp/robot.urdf', out: '…<cylinder length="0.03" radius="0.08"/>\n…\n    <origin xyz="-0.20 0 -0.06"/>' },
    { where: 'edit', say: 'Change it back to 0.05. The next lessons use this size.' },
    ROS.build(PKG),
  ],
  errors: [
    { msg: "error: name 'wheel_radus' is not defined", cause: 'A name inside ${ } does not exist. Usually it is a typing mistake, or the property comes further down than its first use.', fix: 'xacro robot.urdf.xacro > /tmp/robot.urdf', then: 'Run Xacro alone, as here. Its last lines name the file and the expression.' },
    { msg: 'error: unknown macro name: xacro:weel', cause: 'The template has another name, or it is defined after the line that uses it.', fix: '<xacro:wheel name="left_wheel" side="1"/>', lang: 'xml', label: 'The same name as in xacro:macro' },
    { msg: 'The text ${wheel_radius} appears in the URDF', cause: 'The file never went through Xacro. A program that expects a URDF got the recipe instead.', fix: 'xacro robot.urdf.xacro > /tmp/robot.urdf\ncheck_urdf /tmp/robot.urdf', then: 'Give programs the finished URDF, or let the launch file run Xacro, as in Lesson 24.' },
  ],
  exercise: {
    task: 'You want to try different wheels <strong>without editing the file</strong>. Turn <code>wheel_radius</code> into an option of the command line, with 0.05 as the default.',
    check: `cd /robot_ws/src/${PKG}/urdf\nxacro robot.urdf.xacro | grep cylinder\nxacro robot.urdf.xacro wheel_radius:=0.08 | grep cylinder`, expect: '        <cylinder length="0.03" radius="0.05"/>\n…\n        <cylinder length="0.03" radius="0.08"/>\n…',
    hints: ['An option is called xacro:arg. It has a name and a default.', 'You read an option with round brackets: $(arg NAME).', 'The rest of the file can stay as it is, if the property takes its value from the option.'],
    solution: [{ path: `~/robot_ws/src/${PKG}/urdf/robot.urdf.xacro`, lang: 'xml', code: ROS.rover().replace('<xacro:property name="wheel_radius" value="0.05"/>', '<xacro:arg name="wheel_radius" default="0.05"/>\n  <xacro:property name="wheel_radius" value="$(arg wheel_radius)"/>') }],
  },
  quiz: [
    { q: 'Your robot looks perfect in RViz, but in Gazebo it falls through the floor. What is missing?', a: [['The visual', 'You can see it, so the visual is there.'], ['The collision', 'Yes. Without a collision shape, there is nothing that could touch the floor.', 1], ['The joint', 'Without a joint, the file would be refused.']] },
    { q: 'What does xacro do when you use a macro twice?', a: [['It writes the lines twice, with different values.', 'Yes. The finished URDF contains both wheels in full.', 1], ['It creates a link from one wheel to the other.', 'The finished URDF knows nothing about macros.'], ['It makes the simulator faster.', 'The result is the same as if you had written everything by hand.']] },
    { q: 'Why is the height of the caster calculated, and not simply -0.03?', a: [['Xacro cannot handle fixed numbers.', 'It can. There are several in this file.'], ['Calculated numbers are more precise.', 'The result is the same, for wheels of 5 cm.'], ['It has to fit the wheels, whatever their size.', 'Yes. If a number depends on another one, write down how.', 1]] },
  ],
  sources: [['Using Xacro to clean up a URDF (ROS 2 Jazzy docs)', 'https://docs.ros.org/en/jazzy/Tutorials/Intermediate/URDF/Using-Xacro-to-Clean-Up-a-URDF-File.html'], ['Physical and collision properties (ROS 2 Jazzy docs)', 'https://docs.ros.org/en/jazzy/Tutorials/Intermediate/URDF/Adding-Physical-and-Collision-Properties-to-a-URDF-Model.html'], ['The Xacro project', 'https://github.com/ros/xacro/wiki']],
  cheat: { title: 'Xacro', rows: [['xacro FILE.urdf.xacro > /tmp/robot.urdf', 'Write the complete URDF'], ['xacro FILE.urdf.xacro NAME:=VALUE', 'Set an option of the file']] },
};

SCENES.xacro = Story({
  label: 'One number, the wheel radius, is used in several places of the robot file. When it changes, the wheels and the support change together.',
  size: { wide: [960, 380], narrow: [360, 540] }, codeLang: 'xml', codeTitle: 'The recipe, robot.urdf.xacro',
  params: [{ id: 'r', label: 'wheel_radius', min: 3, max: 8, step: 1, value: 7, format: (v) => `${v} cm` }],
  code: (p, broken) => [`<xacro:property name="wheel_radius" value="0.0${p.r}"/>`, '<cylinder radius="${wheel_radius}" length="${wheel_width}"/>', broken ? '<origin xyz="-0.20 0 -0.03"/>   <!-- typed by hand -->' : '<origin xyz="-0.20 0 ${caster_radius - wheel_radius}"/>', '<xacro:wheel name="left_wheel" side="1"/>', '<xacro:wheel name="right_wheel" side="-1"/>'],
  build(p, broken, narrow) {
    const box = (r, more) => ({ t: 'box', x: r[0], y: r[1], w: r[2], h: r[3], ...more }), r = p.r / 100, k = narrow ? 780 : 1000, floor = narrow ? 500 : 330, cx = narrow ? 230 : 800;
    const cz = broken ? -0.03 : 0.02 - r, gap = Math.round((r + cz - 0.02) * 100), f = (v) => v.toFixed(2);
    const items = {
      one: box(narrow ? [80, 12, 200, 58] : [16, 130, 190, 84], { title: 'wheel_radius', sub: '0.05', c: 'on' }),
      w: box(narrow ? [10, 112, 164, 66] : [290, 28, 230, 72], { title: 'Both wheels', sub: 'radius ?', c: 'dim' }), i: box(narrow ? [186, 112, 164, 66] : [290, 136, 230, 72], { title: 'Weight of wheels', sub: 'inertia ?', c: 'dim' }), c: box(narrow ? [98, 206, 164, 66] : [290, 244, 230, 72], { title: 'Support', sub: 'height ?', c: 'dim' }),
      l1: { t: 'line', pts: narrow ? [[140, 70], [92, 112]] : [[206, 160], [290, 64]], o: 0 }, l2: { t: 'line', pts: narrow ? [[220, 70], [268, 112]] : [[206, 172], [290, 172]], o: 0 }, l3: { t: 'line', pts: narrow ? [[180, 70], [180, 206]] : [[206, 184], [290, 280]], o: 0 },
      floor: { t: 'line', pts: narrow ? [[10, floor], [350, floor]] : [[550, floor], [944, floor]] },
      car: { t: 'fn', r: 0.05, cz: -0.03, draw(put, s) { Rover.side(put, 'r', cx, floor - s.r * k, k, { r: s.r, cz: s.cz }); } },
      note: { t: 'txt', big: 1, x: narrow ? 180 : 747, y: narrow ? 526 : 364, text: '' },
    };
    return { items, live: 1, breakAt: 1, steps: [
      { len: 4.5, hot: [0], text: 'The size of the wheels stands in one place, and it has a name.', do: [[0.4, 'one', { sub: f(r) }]] },
      { len: 7, hot: [1, 2], text: broken ? 'Xacro fills in the new number everywhere. But somebody has typed the height of the support by hand, so it does not follow.' : 'Xacro fills in the new number everywhere, and calculates what depends on it. You have changed a single line.',
        do: [[0.4, 'l1', { o: 1 }], [0.8, 'w', { c: 'nd', sub: `radius ${f(r)}` }], [0.9, 'l2', { o: 1 }], [1.3, 'i', { c: 'nd', sub: `izz ${(0.1 * r * r).toFixed(5)}` }], ...(broken ? [[1.8, 'c', { c: 'bad', sub: 'height -0.03' }]] : [[1.4, 'l3', { o: 1 }], [1.8, 'c', { c: 'nd', sub: `height ${f(cz)}` }]]), [2.4, 'car', { r, cz }, 1.6]] },
      { len: 6, hot: [2], text: broken ? (gap === 0 ? 'With 5 cm, everything fits, by luck. Move the slider, and it no longer does.' : `Now the support ${gap > 0 ? `hangs ${gap} cm above the floor, and the robot tips backwards` : `sticks ${-gap} cm into the floor, and lifts the wheels`}. The file is valid, so nobody warns you.`) : 'The support still touches the floor, whatever size you choose.', do: [[0.4, 'note', broken && gap ? { text: gap > 0 ? `${gap} cm of air` : `${-gap} cm too low`, c: 'bad' } : { text: 'It touches the floor', c: 'strong' }]] },
      { len: 5, hot: [3, 4], text: 'The wheel itself is a macro. It is written once and used twice, so the two wheels can never be different by accident.', do: [[0.4, 'w', { c: 'on' }]] }] };
  },
});
}

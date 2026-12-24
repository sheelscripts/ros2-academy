{
const GZ = 'robot_gazebo', MODEL = 'robot_description', PY = 'robot_sensing', CPP = 'robot_sensing_cpp', ABOUT = 'Finds the nearest thing in a laser scan.';
const DEPS = { py: ['rclpy', 'sensor_msgs'], cpp: ['rclcpp', 'sensor_msgs'] }, L = (l) => l === 'py' ? PY : CPP;
const nodePy = `import math

import rclpy
from rclpy.executors import ExternalShutdownException
from rclpy.node import Node
from rclpy.qos import qos_profile_sensor_data
from sensor_msgs.msg import LaserScan


class NearestWall(Node):

    def __init__(self):
        super().__init__('nearest_wall')
        self.subscription = self.create_subscription(
            LaserScan, 'scan', self.on_scan, qos_profile_sensor_data)

    def on_scan(self, scan):
        nearest = math.inf
        angle = 0.0
        for i, distance in enumerate(scan.ranges):
            if scan.range_min < distance < nearest:
                nearest = distance
                angle = scan.angle_min + i * scan.angle_increment
        self.get_logger().info(
            f'Nearest: {nearest:.2f} m at {math.degrees(angle):.0f} degrees',
            throttle_duration_sec=1.0)
` + ROS.pyMain('NearestWall');
const nodeCpp = `#include <cmath>
#include <limits>
#include <memory>

#include "rclcpp/rclcpp.hpp"
#include "sensor_msgs/msg/laser_scan.hpp"

using sensor_msgs::msg::LaserScan;

class NearestWall : public rclcpp::Node
{
public:
  NearestWall()
  : Node("nearest_wall")
  {
    subscription_ = create_subscription<LaserScan>(
      "scan", rclcpp::SensorDataQoS(), [this](const LaserScan & scan) {on_scan(scan);});
  }

private:
  void on_scan(const LaserScan & scan)
  {
    float nearest = std::numeric_limits<float>::infinity();
    double angle = 0.0;
    for (size_t i = 0; i < scan.ranges.size(); ++i) {
      if (scan.ranges[i] > scan.range_min && scan.ranges[i] < nearest) {
        nearest = scan.ranges[i];
        angle = scan.angle_min + i * scan.angle_increment;
      }
    }
    RCLCPP_INFO_THROTTLE(
      get_logger(), *get_clock(), 1000, "Nearest: %.2f m at %.0f degrees",
      nearest, angle * 180.0 / M_PI);
  }

  rclcpp::Subscription<LaserScan>::SharedPtr subscription_;
};
` + ROS.cppMain('NearestWall');
const same = [
  { path: `~/robot_ws/src/${MODEL}/urdf/sensors.xacro`, lang: 'xml', role: 'The eyes of the robot', code: `<?xml version="1.0"?>
<robot xmlns:xacro="http://www.ros.org/wiki/xacro">
  <link name="camera">
    <visual>
      <geometry>
        <box size="0.02 0.05 0.03"/>
      </geometry>
      <material name="dark"/>
    </visual>
  </link>
  <joint name="camera_joint" type="fixed">
    <parent link="base_link"/>
    <child link="camera"/>
    <origin xyz="0.08 0 0.05"/>
  </joint>

  <gazebo reference="laser">
    <sensor name="laser" type="gpu_lidar">
      <topic>/scan</topic>
      <gz_frame_id>laser</gz_frame_id>
      <update_rate>10</update_rate>
      <lidar>
        <scan>
          <horizontal>
            <samples>360</samples>
            <min_angle>-3.14159</min_angle>
            <max_angle>3.14159</max_angle>
          </horizontal>
        </scan>
        <range>
          <min>0.12</min>
          <max>8.0</max>
        </range>
      </lidar>
    </sensor>
  </gazebo>

  <gazebo reference="camera">
    <sensor name="camera" type="camera">
      <topic>/image</topic>
      <gz_frame_id>camera</gz_frame_id>
      <update_rate>5</update_rate>
      <camera>
        <horizontal_fov>1.2</horizontal_fov>
        <image>
          <width>320</width>
          <height>240</height>
        </image>
        <clip>
          <near>0.05</near>
          <far>20</far>
        </clip>
      </camera>
    </sensor>
  </gazebo>
</robot>
`, notes: [
    ['<?xml', 'Says that this is an XML file.', 'Most programs still read the file, but it is not tidy XML.'], ['<robot xmlns', 'A Xacro file that is included by another one.', 'The file cannot be read.'],
    ['<link name="camera">', 'The camera as a part of its own, so that it has a frame.', 'The camera has nowhere to sit.'], ['<visual>', 'What it looks like: a tiny dark box.', 'You do not see it. It works all the same.'], ['<box', 'The size of the box, in metres.', 'There is no shape.'], ['<material', 'The dark colour from the robot file.', 'It gets a default colour.'],
    ['<joint', 'Screws the camera on.', 'The file is refused, because the camera has no parent.'], ['<parent', 'It hangs on the body.', 'The file is refused.'], ['<child', 'This is the part that hangs on it.', 'The file is refused.'], ['<origin', 'At the front of the body, 5 cm above the wheel axle.', 'It sits in the middle of the robot, and sees the inside of the body.'],
    ['<geometry>', 'The shape comes next.', 'The file is refused.'],
    ['<gazebo reference="laser">', 'Something for Gazebo about the part laser, which has been on the roof since Lesson 23.', 'The sensor does not belong to any part.'], ['<gazebo reference="camera">', 'Something for Gazebo about the part camera.', 'The sensor does not belong to any part.'],
    ['<sensor name="laser"', 'A lidar. The first three letters mean that it is calculated like a picture.', 'The robot has a tin on its roof that does nothing.'], ['<sensor name="camera"', 'A camera.', 'The robot has no camera.'],
    ['<topic>/scan', 'The usual name for the distances of a lidar.', 'Gazebo chooses a long name of its own, and the bridge does not find it.'], ['<topic>/image', 'The topic for the pictures.', 'Gazebo chooses a long name of its own, and the bridge does not find it.'],
    ['<gz_frame_id>', 'The name of the frame that is written on each message. Gazebo prints a harmless warning about this line.', 'The messages carry a long name that TF2 does not know.'],
    ['<update_rate>10', 'Ten turns a second.', 'It measures as often as it can, and slows down everything else.'], ['<update_rate>5', 'Five pictures a second. More would be slow without a graphics card.', 'It takes as many pictures as it can, and slows down everything else.'],
    ['<lidar>', 'The settings of the lidar.', 'It uses defaults that do not fit your robot.'], ['<scan>', 'In which directions does it look?', 'It looks in one direction only.'], ['<horizontal>', 'Around the robot. A flat lidar has no vertical part.', 'It does not know the directions.'],
    ['<samples>', '360 measurements for a full circle, so about one per degree.', 'It takes a default number.'], ['<min_angle>', 'It begins at -3.14 radians, and that is directly behind the robot.', 'It does not cover the full circle.'], ['<max_angle>', 'It ends at +3.14, which is behind the robot again.', 'It does not cover the full circle.'],
    ['<range>', 'How far does it see?', 'It uses a default that does not fit.'], ['<min>', 'Nothing closer than 12 cm. This way, it does not see itself.', 'It may see parts of the robot.'], ['<max>', 'Nothing further than 8 metres.', 'It does not know when to give up.'],
    ['<camera>', 'The settings of the camera.', 'It uses its defaults.'], ['<horizontal_fov>', 'How wide it looks: 1.2 radians, which is about 70 degrees.', 'It uses its default.'], ['<image>', 'The size of the picture.', 'The pictures are larger, and slower to make.'], ['<width>', '320 points wide.', 'It uses its default.'], ['<height>', '240 points high.', 'It uses its default.'],
    ['<clip>', 'What is too close or too far to be drawn?', 'It uses its defaults.'], ['<near>', 'Nothing closer than 5 cm.', 'It uses its default.'], ['<far>', 'Nothing further than 20 metres.', 'It uses its default.'], ['</', 'The end of a block that was opened further up.', 'The file cannot be read.'],
  ] },
  { path: `~/robot_ws/src/${MODEL}/urdf/robot.urdf.xacro`, lang: 'xml', skip: true, role: 'The robot, with one more line at the end', code: ROS.rover(['gazebo.xacro', 'sensors.xacro']) },
  { path: `~/robot_ws/src/${GZ}/worlds/room.sdf`, lang: 'xml', skip: true, role: 'The room, with one more plugin', code: ROS.room(1) },
  { path: `~/robot_ws/src/${GZ}/config/bridge.yaml`, lang: 'yaml', skip: true, role: 'The list, with two more topics', code: ROS.bridge('clock', 'cmd_vel', 'odom', 'tf', 'joint_states', 'scan', 'image') },
];
const tree = (l) => [
  [0, 'robot_ws/src/', '', 'All your packages live here.'], [1, `${MODEL}/`, '', 'Your robot.'], [2, 'urdf/sensors.xacro', 'new', 'The lidar and the camera.'], [2, 'urdf/robot.urdf.xacro', 'changed', 'One more line includes sensors.xacro.'],
  [1, `${GZ}/`, '', 'The simulator package.'], [2, 'worlds/room.sdf', 'changed', 'One more plugin, which calculates what sensors see.'], [2, 'config/bridge.yaml', 'changed', 'Two more topics: /scan and /image.'],
  [1, `${L(l)}/`, 'new', 'Your own node that looks at the distances.'], [2, l === 'py' ? `${PY}/nearest_wall.py` : 'src/nearest_wall.cpp', 'new', 'Finds the nearest thing.'], [2, l === 'py' ? 'setup.py' : 'CMakeLists.txt', 'changed', 'Names the program.'], [2, 'package.xml', 'changed', 'Lists what it needs.'],
];

LESSONS[28] = {
  goal: 'By the end, your robot will see its room, and your own program will say how far away the nearest thing is, and in which direction.',
  minutes: 75,
  needs: 'You need Lessons 18 and 27.',
  words: ['lidar', 'radian', 'frame', 'Quality of Service', 'bridge', 'plugin'],
  scene: 'lidar', whenTitle: 'Choose a lidar when',
  sceneNote: 'The slider moves the robot closer to the wall.',
  problem: `<p>In Lesson 27, your robot drove one metre and stopped. If there had been a wall after half a metre, it would have driven <strong>right into it</strong>, and reported success. It is blind.</p>
    <p>So it needs eyes. But a lidar does not say “there is a wall”. It says 360 numbers, ten times a second. Which one of them is “ahead”?</p>`,
  analogy: `<p>Stand in a dark room with a stick. Stretch it out, touch something, and remember how far it was. Turn a little and do it again, until you have gone all the way round. Now you know the shape of the room, although you have not seen anything. This is what a <strong>lidar</strong> does, with light instead of a stick.</p>
    <p>A camera is like a photo of the same room. It shows colours and writing on the wall, but not how far away anything is.</p>`,
  breaks: 'Your stick finds a pane of glass. The light of a lidar goes right through it. And a flat lidar only sees one slice of the room, at its own height. The top of a table is invisible to it, even if the robot is just about to hit it.',
  use: ['You need distances: for stopping, driving around things, or making a map.', 'It is dark, or the light keeps changing.', 'Your program should stay simple. 360 numbers are easier than 76,800 coloured points.'],
  avoid: ['You need to know <strong>what</strong> it is, such as a person, a sign or a colour. That is the job of a camera.', 'There is a lot of glass, or many things that hang or lie low. Then combine several sensors.'],
  mistake: 'Many programs take <code>ranges[0]</code> for “straight ahead”. In this lidar, it is <strong>directly behind</strong>. Where the first ray points depends on the sensor. So always calculate the angle, from angle_min and angle_increment.',
  tree: { py: tree('py'), cpp: tree('cpp') },
  patternNote: 'Go through all the distances. The position in the list gives you the angle.',
  skeleton: {
    py: { lang: 'py', code: `self.create_subscription(LaserScan, 'scan', self.on_scan, qos_profile_sensor_data)

def on_scan(self, scan):
    for i, distance in enumerate(scan.ranges):
        angle = scan.angle_min + i * scan.angle_increment
        if scan.range_min < distance < scan.range_max:
            DO_SOMETHING_WITH(distance, angle)
` },
    cpp: { lang: 'cpp', code: `create_subscription<LaserScan>("scan", rclcpp::SensorDataQoS(), CALLBACK);

void on_scan(const LaserScan & scan)
{
  for (size_t i = 0; i < scan.ranges.size(); ++i) {
    const double angle = scan.angle_min + i * scan.angle_increment;
    if (scan.ranges[i] > scan.range_min && scan.ranges[i] < scan.range_max) {
      DO_SOMETHING_WITH(scan.ranges[i], angle);
    }
  }
}
` },
  },
  codeNote: 'If a ray hits nothing, the lidar reports infinity, written inf. In three files, only a few lines are new. robot.urdf.xacro includes sensors.xacro. room.sdf loads the plugin gz-sim-sensors-system near the top: without it, no camera and no lidar in this world would work. bridge.yaml has the entries /scan and /image at the end.',
  lineNote: 'You know the other files from Lessons 8, 23, 25 and 27.',
  files: {
    py: [{ path: `~/robot_ws/src/${PY}/${PY}/nearest_wall.py`, lang: 'py', role: 'Your node', code: nodePy }, ...same, ...ROS.extras('py', PY, ABOUT, ['nearest_wall'], DEPS.py)],
    cpp: [{ path: `~/robot_ws/src/${CPP}/src/nearest_wall.cpp`, lang: 'cpp', role: 'Your node', code: nodeCpp }, ...same, ...ROS.extras('cpp', CPP, ABOUT, ['nearest_wall'], DEPS.cpp)],
  },
  notes: {
    py: [
      ['import math', 'Loads math, for infinity and for degrees.', 'NameError: math is not defined.'], ['from rclpy.qos', 'Brings in the delivery rules for sensors, from Lesson 18.', 'NameError in the line that uses them.'], ['from sensor_msgs', 'Brings in LaserScan: all distances of one turn.', 'NameError: LaserScan is not defined.'],
      ['self.subscription = ', 'Subscribes to the scan. The details are on the next line.', 'The node never sees anything.'], ["LaserScan, 'scan'", 'The type, the topic, the callback, and the rules for sensors: the newest scan counts, and lost ones are not repeated.', 'The subscription cannot be created.'],
      ['def on_scan', 'Runs for each turn of the lidar.', 'The create_subscription line fails.'], ['nearest = math.inf', 'We begin with infinity. Everything is closer than that.', 'The first comparison fails.'], ['angle = 0.0', 'A value for the case that there is nothing at all.', 'The last line fails if the room is empty.'],
      ['for i, distance', 'Goes through all the distances. enumerate also counts: i is 0, 1, 2 and so on.', 'You only have a list, and no answer.'], ['if scan.range_min', 'Is it a real measurement, and closer than everything before?', 'You end up with the last distance, and not with the nearest.'],
      ['nearest = distance', 'Then this is the nearest one so far.', 'nearest stays at infinity.'], ['angle = scan', 'The direction: the angle of the first ray, plus i small steps.', 'You know how far it is, but not in which direction.'],
      ['self.get_logger().info', 'Prints the result, which is on the next line.', 'You do not see the result.'], ["f'Nearest", 'The distance, and the angle in degrees. 0 is ahead, 90 is left, -90 is right.', 'Python reports a syntax error.'], ['throttle_duration_sec', 'Only once a second.', 'Your terminal fills with ten lines a second.'], ...ROS.notes.py,
    ],
    cpp: [
      ['#include <cmath>', 'Loads math, and the number pi.', 'The compiler may not know M_PI.'], ['#include <limits>', 'Loads the special value infinity.', 'The compiler does not know std::numeric_limits.'], ['#include "sensor_msgs', 'Loads LaserScan: all distances of one turn.', 'The compiler does not know LaserScan.'], ['using sensor_msgs', 'Lets you write the short name.', 'You have to write the long name everywhere.'],
      ['NearestWall()', 'The constructor: runs once when the node is created.', 'Nothing gets set up.'], ['subscription_ = ', 'Subscribes to the scan. The details are on the next line.', 'The node never sees anything.'], ['"scan", rclcpp', 'The topic, the rules for sensors, and the function to run.', 'The subscription cannot be created.'],
      ['void on_scan', 'Runs for each turn of the lidar.', 'The lambda has nothing to call, so it does not compile.'], ['float nearest', 'We begin with infinity. Everything is closer than that.', 'It does not compile, because nearest is unknown.'], ['double angle', 'A value for the case that there is nothing at all.', 'It does not compile, because angle is unknown.'],
      ['for (size_t', 'Goes through all the distances. i is the position in the list.', 'You only have a list, and no answer.'], ['if (scan.ranges[i]', 'Is it a real measurement, and closer than everything before?', 'You end up with the last distance, and not with the nearest.'], ['nearest = scan', 'Then this is the nearest one so far.', 'nearest stays at infinity.'], ['angle = scan', 'The direction: the angle of the first ray, plus i small steps.', 'You know how far it is, but not in which direction.'],
      ['RCLCPP_INFO_THROTTLE', 'Prints a line, but not every time.', 'You do not see the result.'], ['get_logger(), *get_clock(), 1000', 'At most once in 1000 milliseconds, and the text. 0 degrees is ahead, 90 is left, -90 is right.', 'It does not compile.'], ['nearest, angle *', 'The two values. The second one is turned from radians into degrees.', 'It prints random numbers.'], ['rclcpp::Subscription', 'Declares the variable that holds the subscription.', 'If nothing holds it, the subscription disappears at once.'], ...ROS.notes.cpp,
    ],
  },
  run: Object.fromEntries(['py', 'cpp'].map((l) => [l, [
    ROS.start, ROS.create(l, L(l), DEPS[l]), ROS.paste, ROS.build(MODEL, GZ, L(l)),
    { where: 'box', say: 'Open the desktop from Lesson 3 in your browser. Then start the simulation.', cmd: `ros2 launch ${GZ} sim.launch.py`, note: 'It now also has to calculate what the sensors see. Expect it to run more slowly than before.' },
    ROS.another('second'),
    { where: 'box', say: 'Look at one scan. The header says who measured it, and the long list has 360 distances.', cmd: 'ros2 topic echo /scan --once | head -20', out: 'header:\n  stamp:\n    sec: 27\n    nanosec: 400000000\n  frame_id: laser\nangle_min: -3.14159…\nangle_max: 3.14159…\nangle_increment: 0.0175…\n…\nranges:\n- .inf\n- .inf\n…', note: 'If the output ends with “Broken pipe”, that is only because head has cut off the rest.' },
    { where: 'box', say: 'Now let your own program look for the nearest thing. It is a corner of the crate, half left.', cmd: `ros2 run ${L(l)} nearest_wall`, out: '[INFO] [time] [nearest_wall]: Nearest: 1.21 m at 45 degrees\n[INFO] [time] [nearest_wall]: Nearest: 1.21 m at 45 degrees' },
    ROS.another('third'),
    { where: 'box', say: 'Drive towards the wall, and watch the second terminal. The crate moves to the left side of your robot.', cmd: 'ros2 run teleop_twist_keyboard teleop_twist_keyboard' },
    { where: 'box', say: 'Stop the keyboard control with k and Ctrl+C, and look through the camera. Choose /image at the top left of the window, and make the window larger.', cmd: 'ros2 run rqt_image_view rqt_image_view /image' },
  ]])),
  errors: [
    { msg: '/scan exists, but no message ever arrives', cause: 'The world does not load the plugin for sensors, or the simulation is paused. The bridge creates the topic in ROS 2 all the same, so it looks as if everything were fine.', fix: 'grep sensors-system /robot_ws/src/robot_gazebo/worlds/room.sdf\ngz topic -e -t /scan -n 1', then: 'The first command has to find a line. The second one asks Gazebo directly. If data comes there, look at the bridge.' },
    { msg: 'Failed to create OpenGL context, or Gazebo stops as soon as the sensors start', cause: 'The sensors are calculated like pictures, and for that, Gazebo needs a screen. The container has one, from Lesson 3, but this terminal does not know about it.', fix: 'echo $DISPLAY', then: 'You want to see :1. If there is nothing, type export DISPLAY=:1, and launch again.' },
    { msg: 'The robot says “free”, and drives into the wall', cause: 'The program looks in the wrong direction. Most often, it takes ranges[0] for “ahead”.', fix: { py: 'angle = scan.angle_min + i * scan.angle_increment', cpp: 'const double angle = scan.angle_min + i * scan.angle_increment;' }, lang: { py: 'py', cpp: 'cpp' }, label: 'Calculate the direction. Ahead is angle 0', then: 'To test it, put the robot in front of a wall, and print the angle of the nearest thing.' },
  ],
  exercise: {
    task: 'A robot that drives forward does not care about the crate beside it. Change your program so that it only looks <strong>ahead</strong>: 30 degrees to the left, and 30 degrees to the right.',
    check: { py: `ros2 run ${PY} nearest_wall`, cpp: `ros2 run ${CPP} nearest_wall` }, checkNote: 'Restart the simulation, so that the robot stands in the middle again. Build, source, and check your answer:', expect: '[INFO] [time] [nearest_wall]: Nearest: 1.95 m at -1 degrees',
    hints: ['You have to know the angle before you compare the distance. So calculate it first in the loop.', { py: 'abs(here) > math.radians(30) is true for everything outside. continue jumps to the next ray.', cpp: 'std::abs(here) > 30.0 * M_PI / 180.0 is true for everything outside. continue jumps to the next ray.' }, 'The wall stands at 2 metres and is 10 cm thick, so its front is at 1.95. The angle may be 0 or -1, because no ray points exactly ahead.'],
    solution: {
      py: [{ path: `~/robot_ws/src/${PY}/${PY}/nearest_wall.py`, lang: 'py', code: nodePy.replace('            if scan.range_min', '            here = scan.angle_min + i * scan.angle_increment\n            if abs(here) > math.radians(30):\n                continue\n            if scan.range_min').replace('angle = scan.angle_min + i * scan.angle_increment\n        self', 'angle = here\n        self') }],
      cpp: [{ path: `~/robot_ws/src/${CPP}/src/nearest_wall.cpp`, lang: 'cpp', code: nodeCpp.replace('      if (scan.ranges[i]', '      const double here = scan.angle_min + i * scan.angle_increment;\n      if (std::abs(here) > 30.0 * M_PI / 180.0) {\n        continue;\n      }\n      if (scan.ranges[i]').replace('        angle = scan.angle_min + i * scan.angle_increment;', '        angle = here;') }],
    },
  },
  quiz: [
    { q: 'angle_min is -3.14, and there are 360 rays. In which direction does ray number 180 point, roughly?', a: [['Ahead', 'Yes. Half a turn after “behind” comes “ahead”.', 1], ['Behind', 'That is ray number 0.'], ['To the left', 'That is ray number 270, a quarter turn further.']] },
    { q: 'A ray reports inf. What does that mean?', a: [['The lidar is broken.', 'It is an ordinary answer.'], ['It has hit something very close.', 'What is too close is left out by range_min.'], ['There is nothing within its range.', 'Yes. This way, “free” is always larger than any distance.', 1]] },
    { q: 'Why does your node use the delivery rules for sensors?', a: [['A lost scan does not matter, because the next one comes at once.', 'Yes. An old scan that arrives late would even do harm.', 1], ['Otherwise the lidar would be slower.', 'The rules only concern the delivery.'], ['Without them, the angles would be wrong.', 'The content of the message does not change.']] },
  ],
  sources: [['Sensors (Gazebo Harmonic docs)', 'https://gazebosim.org/docs/harmonic/sensors/'], ['The LaserScan message (ROS 2 Jazzy)', 'https://docs.ros.org/en/jazzy/p/sensor_msgs/msg/LaserScan.html'], ['Quality of Service, also for sensors (ROS 2 Jazzy docs)', 'https://docs.ros.org/en/jazzy/Concepts/Intermediate/About-Quality-of-Service-Settings.html'], ['ros_gz_bridge, all message types', 'https://github.com/gazebosim/ros_gz/tree/jazzy/ros_gz_bridge']],
  cheat: { title: 'Sensors', rows: [['ros2 topic echo /scan --once | head -20', 'Look at the beginning of a scan'], ['ros2 topic hz /scan', 'How many scans per second?'], ['ros2 run rqt_image_view rqt_image_view /image', 'Look through the camera']] },
};

SCENES.lidar = Story({
  label: 'A lidar on a robot measures distances all around, in a room with a wall and a crate. The program finds what is ahead.',
  size: { wide: [960, 420], narrow: [360, 600] },
  params: [{ id: 'x', label: 'The robot has driven', min: 0, max: 1.2, step: 0.2, value: 0, format: (v) => `${(+v).toFixed(1)} m` }],
  code: (p, broken, lang) => lang === 'py'
    ? ['# one turn of the lidar, from behind to behind', 'for i, distance in enumerate(scan.ranges):', '    angle = scan.angle_min + i * scan.angle_increment', '', broken ? 'ahead = scan.ranges[0]' : 'ahead = scan.ranges[180]   # angle 0']
    : ['// one turn of the lidar, from behind to behind', 'for (size_t i = 0; i < scan.ranges.size(); ++i) {', '  angle = scan.angle_min + i * scan.angle_increment; }', '', broken ? 'const float ahead = scan.ranges[0];' : 'const float ahead = scan.ranges[180];   // angle 0'],
  build(p, broken, narrow) {
    const box = (r, more) => ({ t: 'box', x: r[0], y: r[1], w: r[2], h: r[3], ...more }), px = +p.x, k = narrow ? 122 : 158, X = narrow ? 80 : 110, Y = narrow ? 196 : 220, N = 48;
    const S = (x, y) => [X + x * k, Y - y * k], blocks = [[1.95, 2.05, -1.1, 1.3], [0.85, 1.15, 0.85, 1.15]];
    const cast = (a) => { let best = Infinity; const dx = Math.cos(a), dy = Math.sin(a); for (const [x0, x1, y0, y1] of blocks) { const u = [(x0 - px) / dx, (x1 - px) / dx].sort((m, n) => m - n), v = [(y0 - 0) / dy, (y1 - 0) / dy].sort((m, n) => m - n), lo = Math.max(u[0], v[0]), hi = Math.min(u[1], v[1]); if (hi >= lo && lo > 0) best = Math.min(best, lo); } return best; };
    const rays = Array.from({ length: N }, (_, i) => { const a = -Math.PI + 1e-4 + i * 2 * Math.PI / N; return [a, cast(a)]; });
    let near = [0, Infinity]; for (let d = -179.9; d < 180; d += 1) { const a = d * Math.PI / 180, r = cast(a); if (r < near[1]) near = [a, r]; }
    const ahead = 1.95 - px, F = (v) => v.toFixed(2), B = (i) => narrow ? [10, 362 + i * 66, 340, 56] : [610, 30 + i * 104, 334, 80];
    const stop = 1.95 - 0.07, hit = S(1.95 - 0.07, 0);
    const items = {
      t: box(B(0), { title: 'One turn', sub: `0 of ${N} rays drawn`, c: 'nd' }), n: box(B(1), { title: 'Nearest thing', sub: '?', c: 'dim' }), a: box(B(2), { title: 'Straight ahead', sub: '?', c: 'dim' }),
      note: { t: 'txt', big: 1, x: narrow ? 180 : 777, y: narrow ? 584 : 380, text: '' },
      wl: { t: 'txt', x: S(2, 0)[0] + (narrow ? 8 : 0), y: S(0, -1.1)[1] + (narrow ? 22 : 16), text: 'wall', a: 'middle' }, cl: { t: 'txt', x: S(1, 0)[0], y: S(0, 1.15)[1] - 9, text: 'crate' },
      map: { t: 'fn', x: px, sweep: 0, one: 0, two: 0, back: 0, dim: 1, draw(put, s, id, t, nar) {
        blocks.forEach(([x0, x1, y0, y1], i) => { const q = S(x0, y1); put('block' + i, 'rect', { x: q[0], y: q[1], width: (x1 - x0) * k, height: (y1 - y0) * k, class: 'thing' }); });
        const c = S(s.x, 0);
        rays.forEach(([a, r], i) => { if (i < s.sweep * N) { const len = Math.min(r, 0.62), free = r === Infinity, e = free ? 0.62 : r; Rover.line(put, '<ray' + i, [S(px, 0), S(px + e * Math.cos(a), e * Math.sin(a))], free ? '' : 't', (free ? 0.25 : 0.8) * s.dim); } });
        Rover.line(put, '<n', [S(px, 0), S(px + near[1] * Math.cos(near[0]), near[1] * Math.sin(near[0]))], 'ac', s.one);
        Rover.line(put, '<a', [S(px, 0), S(1.95, 0)], 'ac', s.two);
        Rover.line(put, '<b', [S(px, 0), S(px - 0.62, 0)], 'bad', s.back);
        Rover.top(put, 'r', c[0], c[1], 0, k, { c: 'on' });
      } } };
    const first = [
      { len: 6.5, hot: [0, 1, 2], text: 'The lidar turns once, and measures in many directions. It starts directly behind the robot. A ray that hits something is green. The pale ones hit nothing, and report inf.', do: [[0.5, 'map', { sweep: 1 }, 4], [4.6, 't', { sub: 'the real one has 360 rays' }]] },
      { len: 5.5, hot: [1, 2], text: `The smallest number in the list is the nearest thing. Its place in the list gives the direction: ${Math.round(near[0] * 180 / Math.PI)} degrees${near[0] > 0.1 ? ' to the left' : ''}.`, do: [[0.4, 'map', { dim: 0.35 }], [0.6, 'map', { one: 1 }], [0.8, 'n', { c: 'nd', sub: `${F(near[1])} m at ${Math.round(near[0] * 180 / Math.PI)} degrees` }]] }];
    return { items, live: 1, breakAt: 2, steps: broken ? [...first,
      { len: 6, hot: [4], text: 'To know what is ahead, this program takes the first number, ranges[0]. But the first ray points backwards. There is nothing there, so it reports inf.', do: [[0.3, 'map', { one: 0 }], [0.6, 'map', { back: 1 }], [1, 'a', { c: 'bad', sub: 'inf, so it must be free' }]] },
      { len: 6, hot: [4], text: `In reality, the wall is ${F(ahead)} m ahead. The robot believes that the way is free, and drives until it hits the wall.`, do: [[0.4, 'map', { back: 0, sweep: 0 }, 0.4], [1, 'map', { x: stop }, 3], [4, 'note', { text: 'It drives into the wall', c: 'bad' }]] }] : [...first,
      { len: 6, hot: [4], text: `Straight ahead is angle 0, and that is in the middle of the list. The wall is ${F(ahead)} m away.`, do: [[0.3, 'map', { one: 0 }], [0.6, 'map', { two: 1 }], [1, 'a', { c: 'nd', sub: `${F(ahead)} m to the wall` }], [2, 'note', { text: ahead < 1 ? 'Slow down' : 'Enough space', c: 'strong' }]] }] };
  },
});
}

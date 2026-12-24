// Parts that several ROS lessons repeat: package files, the end of each program, common commands and explanations.
window.ROS = {
  // folders: extra files to install, as [folder, file name]
  setupPy: (pkg, about, programs, folders = []) => `from setuptools import find_packages, setup

package_name = '${pkg}'

setup(
    name=package_name,
    version='0.0.1',
    packages=find_packages(exclude=['test']),
    data_files=[
        ('share/ament_index/resource_index/packages', ['resource/' + package_name]),
        ('share/' + package_name, ['package.xml']),
${folders.map(([d, f]) => `        ('share/' + package_name + '/${d}', ['${d}/${f}']),\n`).join('')}    ],
    install_requires=['setuptools'],
    zip_safe=True,
    maintainer='Your Name',
    maintainer_email='you@example.com',
    description='${about}',
    license='Apache-2.0',
    entry_points={
        'console_scripts': [
${programs.map((p) => `            '${p} = ${pkg}.${p}:main',`).join('\n')}
        ],
    },
)
`,
  xml: (pkg, about, lang, deps) => `<?xml version="1.0"?>
<package format="3">
  <name>${pkg}</name>
  <version>0.0.1</version>
  <description>${about}</description>
  <maintainer email="you@example.com">Your Name</maintainer>
  <license>Apache-2.0</license>

${lang === 'cpp' ? '  <buildtool_depend>ament_cmake</buildtool_depend>\n' : ''}${deps.map((d) => `  <depend>${d}</depend>`).join('\n')}

  <export>
    <build_type>${lang === 'cpp' ? 'ament_cmake' : 'ament_python'}</build_type>
  </export>
</package>
`,
  cmake: (pkg, programs, deps, folders = []) => `cmake_minimum_required(VERSION 3.8)
project(${pkg})

find_package(ament_cmake REQUIRED)
${deps.map((d) => `find_package(${d} REQUIRED)`).join('\n')}

${programs.map((p) => `add_executable(${p} src/${p}.cpp)\nament_target_dependencies(${p} ${deps.join(' ')})`).join('\n\n')}

install(TARGETS
${programs.map((p) => `  ${p}`).join('\n')}
  DESTINATION lib/${pkg})
${folders.length ? `\ninstall(DIRECTORY ${folders.map(([d]) => d).join(' ')}\n  DESTINATION share/${pkg})\n` : ''}
ament_package()
`,
  // The package files of a lesson, which Lesson 8 already explained line by line.
  extras: (lang, pkg, about, programs, deps, folders) => [
    lang === 'py'
      ? { path: `~/robot_ws/src/${pkg}/setup.py`, lang: 'py', skip: true, role: 'Names your programs', code: ROS.setupPy(pkg, about, programs, folders) }
      : { path: `~/robot_ws/src/${pkg}/CMakeLists.txt`, lang: 'cmake', skip: true, role: 'Builds your programs', code: ROS.cmake(pkg, programs, deps, folders) },
    { path: `~/robot_ws/src/${pkg}/package.xml`, lang: 'xml', skip: true, role: 'Lists what you need', code: ROS.xml(pkg, about, lang, deps) },
  ],
  pyMain: (cls, spin = 'rclpy.spin(node)') => `

def main():
    rclpy.init()
    node = ${cls}()
    try:
        ${spin}
    except (KeyboardInterrupt, ExternalShutdownException):
        pass
    finally:
        node.destroy_node()
        rclpy.try_shutdown()


if __name__ == '__main__':
    main()
`,
  cppMain: (cls) => `
int main(int argc, char ** argv)
{
  rclcpp::init(argc, argv);
  rclcpp::spin(std::make_shared<${cls}>());
  rclcpp::shutdown();
  return 0;
}
`,
  both: (make) => ({ py: make('py'), cpp: make('cpp') }),
  // Text that names the package robot_safety, for the chosen language.
  safety: (text) => ROS.both((l) => l === 'py' ? text : text.replace(/robot_safety(?!_cpp)/g, 'robot_safety_cpp')),
  // The rover of Lessons 23 to 29. files: other xacro files that it includes.
  rover: (files = []) => `<?xml version="1.0"?>
<robot name="rover" xmlns:xacro="http://www.ros.org/wiki/xacro">
  <xacro:property name="body_length" value="0.30"/>
  <xacro:property name="body_width" value="0.20"/>
  <xacro:property name="body_height" value="0.08"/>
  <xacro:property name="wheel_radius" value="0.05"/>
  <xacro:property name="wheel_width" value="0.03"/>
  <xacro:property name="wheel_gap" value="0.005"/>
  <xacro:property name="caster_radius" value="0.02"/>

  <material name="blue">
    <color rgba="0.2 0.4 0.8 1"/>
  </material>
  <material name="dark">
    <color rgba="0.15 0.15 0.15 1"/>
  </material>

  <xacro:macro name="wheel" params="name side">
    <link name="\${name}">
      <visual>
        <origin rpy="\${pi/2} 0 0"/>
        <geometry>
          <cylinder radius="\${wheel_radius}" length="\${wheel_width}"/>
        </geometry>
        <material name="dark"/>
      </visual>
      <collision>
        <origin rpy="\${pi/2} 0 0"/>
        <geometry>
          <cylinder radius="\${wheel_radius}" length="\${wheel_width}"/>
        </geometry>
      </collision>
      <inertial>
        <origin rpy="\${pi/2} 0 0"/>
        <mass value="0.2"/>
        <inertia ixx="\${0.2 * (3 * wheel_radius**2 + wheel_width**2) / 12}" ixy="0" ixz="0"
                 iyy="\${0.2 * (3 * wheel_radius**2 + wheel_width**2) / 12}" iyz="0"
                 izz="\${0.2 * wheel_radius**2 / 2}"/>
      </inertial>
    </link>
    <joint name="\${name}_joint" type="continuous">
      <parent link="base_link"/>
      <child link="\${name}"/>
      <origin xyz="0 \${side * (body_width/2 + wheel_gap + wheel_width/2)} 0"/>
      <axis xyz="0 1 0"/>
    </joint>
  </xacro:macro>

  <link name="base_link">
    <visual>
      <origin xyz="-0.08 0 0.03"/>
      <geometry>
        <box size="\${body_length} \${body_width} \${body_height}"/>
      </geometry>
      <material name="blue"/>
    </visual>
    <collision>
      <origin xyz="-0.08 0 0.03"/>
      <geometry>
        <box size="\${body_length} \${body_width} \${body_height}"/>
      </geometry>
    </collision>
    <inertial>
      <origin xyz="-0.08 0 0.03"/>
      <mass value="2.0"/>
      <inertia ixx="\${2.0 * (body_width**2 + body_height**2) / 12}" ixy="0" ixz="0"
               iyy="\${2.0 * (body_length**2 + body_height**2) / 12}" iyz="0"
               izz="\${2.0 * (body_length**2 + body_width**2) / 12}"/>
    </inertial>
  </link>

  <xacro:wheel name="left_wheel" side="1"/>
  <xacro:wheel name="right_wheel" side="-1"/>

  <link name="caster">
    <visual>
      <geometry>
        <sphere radius="\${caster_radius}"/>
      </geometry>
      <material name="dark"/>
    </visual>
    <collision>
      <geometry>
        <sphere radius="\${caster_radius}"/>
      </geometry>
    </collision>
    <inertial>
      <mass value="0.05"/>
      <inertia ixx="\${0.4 * 0.05 * caster_radius**2}" ixy="0" ixz="0"
               iyy="\${0.4 * 0.05 * caster_radius**2}" iyz="0"
               izz="\${0.4 * 0.05 * caster_radius**2}"/>
    </inertial>
  </link>
  <joint name="caster_joint" type="fixed">
    <parent link="base_link"/>
    <child link="caster"/>
    <origin xyz="-0.20 0 \${caster_radius - wheel_radius}"/>
  </joint>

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
    <origin xyz="0 0 \${0.03 + body_height/2 + 0.02}"/>
  </joint>
${files.length ? `\n${files.map((f) => `  <xacro:include filename="${f}"/>\n`).join('')}` : ''}</robot>
`,
  room: (sensors) => `<?xml version="1.0"?>
<sdf version="1.10">
  <world name="room">
    <plugin filename="gz-sim-physics-system" name="gz::sim::systems::Physics"/>
    <plugin filename="gz-sim-user-commands-system" name="gz::sim::systems::UserCommands"/>
    <plugin filename="gz-sim-scene-broadcaster-system" name="gz::sim::systems::SceneBroadcaster"/>
${sensors ? `    <plugin filename="gz-sim-sensors-system" name="gz::sim::systems::Sensors">
      <render_engine>ogre2</render_engine>
    </plugin>
` : ''}
    <light type="directional" name="sun">
      <pose>0 0 10 0 0 0</pose>
      <diffuse>0.8 0.8 0.8 1</diffuse>
      <direction>-0.5 0.1 -0.9</direction>
    </light>

    <model name="floor">
      <static>true</static>
      <link name="link">
        <collision name="collision">
          <geometry>
            <plane><normal>0 0 1</normal></plane>
          </geometry>
        </collision>
        <visual name="visual">
          <geometry>
            <plane><normal>0 0 1</normal><size>6 6</size></plane>
          </geometry>
          <material>
            <ambient>0.7 0.7 0.7 1</ambient>
            <diffuse>0.7 0.7 0.7 1</diffuse>
          </material>
        </visual>
      </link>
    </model>

    <model name="wall">
      <static>true</static>
      <pose>2 0 0.25 0 0 0</pose>
      <link name="link">
        <collision name="collision">
          <geometry>
            <box><size>0.1 4 0.5</size></box>
          </geometry>
        </collision>
        <visual name="visual">
          <geometry>
            <box><size>0.1 4 0.5</size></box>
          </geometry>
          <material>
            <ambient>0.8 0.6 0.4 1</ambient>
            <diffuse>0.8 0.6 0.4 1</diffuse>
          </material>
        </visual>
      </link>
    </model>

    <model name="crate">
      <pose>1 1 1 0 0 0</pose>
      <link name="link">
        <inertial>
          <mass>1.0</mass>
          <inertia>
            <ixx>0.015</ixx>
            <iyy>0.015</iyy>
            <izz>0.015</izz>
          </inertia>
        </inertial>
        <collision name="collision">
          <geometry>
            <box><size>0.3 0.3 0.3</size></box>
          </geometry>
        </collision>
        <visual name="visual">
          <geometry>
            <box><size>0.3 0.3 0.3</size></box>
          </geometry>
          <material>
            <ambient>0.2 0.6 0.4 1</ambient>
            <diffuse>0.2 0.6 0.4 1</diffuse>
          </material>
        </visual>
      </link>
    </model>
  </world>
</sdf>
`,
  sim: (bridge, extra = '') => `from launch import LaunchDescription
from launch.actions import IncludeLaunchDescription
from launch.substitutions import Command, PathJoinSubstitution
from launch_ros.actions import Node
from launch_ros.parameter_descriptions import ParameterValue
from launch_ros.substitutions import FindPackageShare


def generate_launch_description():
    model = PathJoinSubstitution(
        [FindPackageShare('robot_description'), 'urdf', 'robot.urdf.xacro'])
    world = PathJoinSubstitution(
        [FindPackageShare('robot_gazebo'), 'worlds', 'room.sdf'])
${bridge ? `    bridge = PathJoinSubstitution(
        [FindPackageShare('robot_gazebo'), 'config', 'bridge.yaml'])
` : ''}    gazebo = PathJoinSubstitution(
        [FindPackageShare('ros_gz_sim'), 'launch', 'gz_sim.launch.py'])
    description = ParameterValue(Command(['xacro ', model]), value_type=str)
    return LaunchDescription([
        IncludeLaunchDescription(
            gazebo, launch_arguments={'gz_args': ['-s -r ', world]}.items()),
        IncludeLaunchDescription(
            gazebo, launch_arguments={'gz_args': '-g'}.items()),
        Node(
            package='robot_state_publisher',
            executable='robot_state_publisher',
            parameters=[{'robot_description': description,
                         'use_sim_time': True}]),
        Node(
            package='ros_gz_sim', executable='create',
            arguments=['-topic', 'robot_description',
                       '-name', 'rover', '-z', '0.1']),
        Node(
            package='ros_gz_bridge', executable='parameter_bridge',
${bridge ? `            parameters=[{'config_file': bridge, 'use_sim_time': True}]),
` : `            arguments=['/clock@rosgraph_msgs/msg/Clock[gz.msgs.Clock']),
`}${extra}    ])
`,
  // Which topics cross from Gazebo to ROS 2, or back.
  topics: { clock: ['rosgraph_msgs/msg/Clock', 'gz.msgs.Clock'], cmd_vel: ['geometry_msgs/msg/Twist', 'gz.msgs.Twist', 'ROS_TO_GZ'], odom: ['nav_msgs/msg/Odometry', 'gz.msgs.Odometry'], tf: ['tf2_msgs/msg/TFMessage', 'gz.msgs.Pose_V'], joint_states: ['sensor_msgs/msg/JointState', 'gz.msgs.Model'], scan: ['sensor_msgs/msg/LaserScan', 'gz.msgs.LaserScan'], image: ['sensor_msgs/msg/Image', 'gz.msgs.Image'] },
  bridge: (...names) => names.map((n) => ['/' + n, ...ROS.topics[n]]).map(([topic, ros, gz, way = 'GZ_TO_ROS']) => `- ros_topic_name: ${topic}
  gz_topic_name: ${topic}
  ros_type_name: ${ros}
  gz_type_name: ${gz}
  direction: ${way}
`).join(''),
  // A package without programs: only folders to install.
  data: (pkg, about, dirs, deps) => [
    { path: `~/robot_ws/src/${pkg}/CMakeLists.txt`, lang: 'cmake', skip: true, role: 'Installs the folders', code: `cmake_minimum_required(VERSION 3.8)
project(${pkg})

find_package(ament_cmake REQUIRED)

install(DIRECTORY ${dirs}
  DESTINATION share/\${PROJECT_NAME})

ament_package()
` },
    { path: `~/robot_ws/src/${pkg}/package.xml`, lang: 'xml', skip: true, role: 'Lists what you need', code: `<?xml version="1.0"?>
<package format="3">
  <name>${pkg}</name>
  <version>0.0.1</version>
  <description>${about}</description>
  <maintainer email="you@example.com">Your Name</maintainer>
  <license>Apache-2.0</license>

  <buildtool_depend>ament_cmake</buildtool_depend>
${deps.map((d) => `  <exec_depend>${d}</exec_depend>\n`).join('')}
  <export>
    <build_type>ament_cmake</build_type>
  </export>
</package>
` },
  ],
  again: 'If something is missing, run the command again. ros2 uses a small helper in the background, and right after the container has started, it needs a moment to find your nodes.',
  start: { where: 'mac', say: 'Start your container and step inside.', cmd: 'docker start robot-course\ndocker exec -it robot-course bash' },
  another: (n) => ({ where: 'mac', say: `Open a ${n} Mac terminal and step into the same container. It loads your workspace by itself.`, cmd: 'docker exec -it robot-course bash' }),
  create: (lang, pkg, deps) => ({ where: 'box', say: 'Create the package.', cmd: `cd /robot_ws/src\nros2 pkg create --build-type ament_${lang === 'py' ? 'python' : 'cmake'} --license Apache-2.0 ${pkg} --dependencies ${deps.join(' ')}` }),
  paste: { where: 'edit', say: 'On your Mac, open ~/robot_ws in your editor. Create the files from “The complete code”, and replace the ones that already exist.' },
  build: (...pkgs) => ({ where: 'box', say: 'Build, then load the result into this terminal.', cmd: `cd /robot_ws\ncolcon build --packages-select ${pkgs.join(' ')}\nsource install/setup.bash`, out: `Summary: ${pkgs.length} package${pkgs.length > 1 ? 's' : ''} finished` }),
  // [start of the code line, what it does, what breaks without it]. A lesson puts its own notes first, because the first match wins.
  notes: {
    py: [
      ['import rclpy', 'Loads rclpy, the library that lets Python talk to ROS 2.', 'Every line that starts with rclpy fails with a NameError.'],
      ['import sys', 'Loads sys, which knows the words you typed after the program name.', 'Every line that uses sys fails with a NameError.'],
      ['import time', 'Loads time, for waiting.', 'time.sleep fails with a NameError.'],
      ['from rclpy.executors', 'Brings in the signal that ROS 2 raises when something else shuts your program down.', 'The except line further down fails with a NameError when the program stops.'],
      ['from rclpy.node', 'Brings in Node, the ready-made class that every Python node is built on.', 'Python does not know what Node means, so your class cannot be created.'],
      ['class ', 'Defines your own kind of node. It starts with everything Node can already do.', 'Without (Node), create_timer, create_publisher and get_logger do not exist.'],
      ['def __init__', 'The setup function. Python runs it once, when the node is created.', 'Nothing gets set up, so the node does nothing.'],
      ['super().__init__(', 'Runs Node’s own setup and gives the node its name.', 'ROS 2 never registers the node, and the next line fails.'],
      ['def main', 'The starting point. setup.py points at this function.', 'ros2 run has nothing to start.'],
      ['rclpy.init()', 'Connects this program to ROS 2.', 'Creating the node fails, because ROS 2 has not been started.'],
      ['node = ', 'Creates your node, which runs __init__.', 'There is a class but no actual node.'],
      ['try:', 'Starts a block that can end early without printing a frightening error.', 'Python reports a syntax error, because except needs a try.'],
      ['rclpy.spin(node)', 'Keeps the program alive and runs your callbacks when something happens.', 'The program ends straight away. This is the line people forget most.'],
      ['except (', 'Catches Ctrl+C, and a shutdown request from elsewhere.', 'Pressing Ctrl+C prints a long error, even though nothing is wrong.'],
      ['pass', 'Means “do nothing”. Stopping is expected, so there is nothing to fix.', 'Python reports a syntax error, because the block would be empty.'],
      ['finally:', 'Runs the clean-up below, however the program ended.', 'Clean-up is skipped if something goes wrong.'],
      ['node.destroy_node()', 'Closes everything the node opened.', 'Usually nothing visible. Doing it yourself is tidier.'],
      ['rclpy.try_shutdown()', 'Disconnects from ROS 2, and does nothing if that already happened.', 'Usually nothing visible in a small program.'],
      ['if __name__', 'True only when you run this file directly with Python.', 'ros2 run still works. Running the file directly does nothing.'],
      ['main()', 'Starts the program when the file is run directly.', 'Running the file directly does nothing.'],
      ['else:', 'Runs when the check above was not true.', 'The other case is never handled.'],
    ],
    cpp: [
      ['#include <chrono>', 'Loads C++ tools for time, needed for values such as 1s.', 'The compiler does not understand 1s.'],
      ['#include <memory>', 'Loads shared pointers, which delete an object when nobody uses it any more.', 'std::make_shared may not be found by the compiler.'],
      ['#include <string>', 'Loads std::string, the type for text.', 'The compiler may not know std::string.'],
      ['#include <thread>', 'Loads threads, for doing two things at the same time.', 'std::thread is unknown to the compiler.'],
      ['#include <algorithm>', 'Loads small helpers, such as std::min.', 'std::min or std::clamp may be unknown to the compiler.'],
      ['#include "rclcpp/rclcpp.hpp"', 'Loads rclcpp, the library that lets C++ talk to ROS 2.', 'Every line that mentions rclcpp fails to compile.'],
      ['using namespace std::chrono_literals', 'Lets you write 1s or 200ms instead of a longer expression.', '1s fails to compile.'],
      ['class ', 'Defines your own kind of node. It starts with everything rclcpp::Node can already do.', 'Without it, create_publisher and get_logger do not exist.'],
      ['public:', 'Everything below can be used from outside the class.', 'The constructor becomes private, so main cannot create the node.'],
      ['private:', 'Everything below can only be used inside this class.', 'It still works, but other code could change values it should not touch.'],
      [': Node("', 'Runs Node’s own setup and gives the node its name.', 'It does not compile, because Node needs a name.'],
      ['int main', 'The starting point of every C++ program.', 'The program cannot be linked, because it has no beginning.'],
      ['rclcpp::init', 'Connects this program to ROS 2.', 'The program stops with an error when it creates the node.'],
      ['rclcpp::spin(', 'Creates your node, keeps the program alive, and runs your callbacks when something happens.', 'The program ends straight away. This is the line people forget most.'],
      ['rclcpp::shutdown', 'Disconnects from ROS 2.', 'Usually nothing visible in a small program.'],
      ['return 0;', 'Tells the computer that the program ended without an error.', 'Nothing: C++ adds this to main for you.'],
      ['rclcpp::TimerBase', 'Declares the variable that holds the timer.', 'If nothing holds the timer, it is deleted and never fires.'],
      ['} else {', 'Runs when the check above was not true.', 'The other case is never handled.'],
    ],
  },
};

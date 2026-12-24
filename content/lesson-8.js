{
const PY = 'robot_greeter', CPP = 'robot_greeter_cpp', TEXT = 'Says hello, to show how a package fits together.';
const xml = (name, deps, type) => `<?xml version="1.0"?>
<package format="3">
  <name>${name}</name>
  <version>0.0.1</version>
  <description>${TEXT}</description>
  <maintainer email="you@example.com">Your Name</maintainer>
  <license>Apache-2.0</license>

${deps}

  <export>
    <build_type>${type}</build_type>
  </export>
</package>
`;
const setupPy = String.raw`from setuptools import find_packages, setup

package_name = 'robot_greeter'

setup(
    name=package_name,
    version='0.0.1',
    packages=find_packages(exclude=['test']),
    data_files=[
        ('share/ament_index/resource_index/packages', ['resource/' + package_name]),
        ('share/' + package_name, ['package.xml']),
    ],
    install_requires=['setuptools'],
    zip_safe=True,
    maintainer='Your Name',
    maintainer_email='you@example.com',
    description='Says hello, to show how a package fits together.',
    license='Apache-2.0',
    entry_points={
        'console_scripts': [
            'greeter = robot_greeter.greeter:main',
        ],
    },
)
`;
const setupCfg = `[develop]
script_dir=$base/lib/robot_greeter
[install]
install_scripts=$base/lib/robot_greeter
`;
const cmake = String.raw`cmake_minimum_required(VERSION 3.8)
project(robot_greeter_cpp)

find_package(ament_cmake REQUIRED)
find_package(rclcpp REQUIRED)

add_executable(greeter src/greeter.cpp)
ament_target_dependencies(greeter rclcpp)

install(TARGETS greeter
  DESTINATION lib/robot_greeter_cpp)

ament_package()
`;
const greeterPy = (name, text) => `import rclpy
from rclpy.node import Node


def main():
    rclpy.init()
    node = Node('${name}')
    node.get_logger().info('${text}')
    node.destroy_node()
    rclpy.try_shutdown()
`;
const greeterCpp = (name, text) => `#include "rclcpp/rclcpp.hpp"

int main(int argc, char ** argv)
{
  rclcpp::init(argc, argv);
  auto node = rclcpp::Node::make_shared("${name}");
  RCLCPP_INFO(node->get_logger(), "${text}");
  rclcpp::shutdown();
  return 0;
}
`;
const xmlNotes = [
  ['<?xml', 'Says that this file is XML, a format in which each piece of data sits between <name> and </name>.', 'Most tools still read the file, but it is not proper XML.'],
  ['<package format', 'Everything about the package sits inside this. Format 3 is the version of the rules.', 'ROS 2 tools refuse to read the file.'],
  ['<name>', 'The name of the package. It has to match the name in setup.py or CMakeLists.txt. Use small letters, numbers and _.', 'colcon cannot build it.'],
  ['<version>', 'Three numbers: big change, new feature, small fix.', 'colcon stops, because the version is required.'],
  ['<description>', 'One sentence for people who find your package.', 'colcon stops, because the description is required.'],
  ['<maintainer', 'Whom to ask about it. Use a real address only if you publish the package.', 'colcon stops, because at least one maintainer is required.'],
  ['<license>', 'What others may do with your code. Apache-2.0 is common in ROS 2, and allows almost everything.', 'colcon stops, because the licence is required. Without one, nobody may legally use your code.'],
  ['<buildtool_depend>', 'The tool needed to build this package.', 'It may be built too early, or fail on a computer that does not have the tool.'],
  ['<depend>rclpy', 'You need rclpy, the Python library for ROS 2. rosdep reads this line and installs it.', 'It works on your computer, where rclpy already exists, and fails on someone else’s.'],
  ['<depend>rclcpp', 'You need rclcpp, the C++ library for ROS 2. rosdep reads this line and installs it.', 'It works on your computer, where rclcpp already exists, and fails on someone else’s.'],
  ['<export>', 'Extra information for ROS 2 tools.', 'colcon does not learn the build type.'],
  ['<build_type>', 'Tells colcon how to build this package: ament_python for Python, ament_cmake for C++.', 'colcon guesses ament_cmake, looks for CMakeLists.txt, and a Python package fails.'],
  ['</export>', 'Ends the extra information.', 'The file is broken: every opened name has to be closed.'],
  ['</package>', 'Ends the package.', 'The file is broken: every opened name has to be closed.'],
];

LESSONS[8] = {
  goal: 'By the end, you will know what every file in a package is for, and which one to open when something is missing.',
  minutes: 75,
  needs: 'You need Lesson 7. Switch between Python and C++ at the top of the page, because their packages contain different files.',
  words: ['package', 'dependency', 'rosdep', 'entry point', 'node'],
  scene: 'package',
  sceneNote: 'Three tools read your files at three different moments.',
  problem: `<p>You send your code to a friend. They need to know which libraries to install, how to build it, what the program is called, and whether they may use it. If any of that lives only in your head, your code is useless to them.</p>
    <p>ROS 2 asks you to write it down in a few small files. Beginners see them as pointless paperwork, copy them without reading, and then lose hours to <strong>No executable found</strong>.</p>`,
  analogy: `<p>A package is like furniture in a flat box. The box contains the parts, which are your code. <b>package.xml</b> is the label on the outside: name, maker, and “you also need a screwdriver”. <b>setup.py</b> or <b>CMakeLists.txt</b> is the assembly sheet: which parts to use, and where they go.</p>
    <p>rosdep reads the label and fetches the screwdriver. colcon follows the assembly sheet.</p>`,
  breaks: 'With furniture, you notice a missing tool at once. In ROS 2, a missing line in package.xml often works on your own computer, because you already have the library. It fails only on someone else’s.',
  whenTitle: 'Make a new package when',
  use: ['The code does a different job, such as driving or seeing.', 'Someone might want to use one part without the rest.', 'You mix languages. Keep Python and C++ apart until you are more experienced.'],
  avoid: ['You want one more small program for the same job. Add it to the package you have.', 'You want a package for every node. Ten packages with one file each are hard to look after.', 'You are only trying something out. Use a script in robot_practice.'],
  mistake: 'After copying a package to start a new one, people change the folder name and forget the rest. The old name is still in package.xml, setup.py, setup.cfg and the resource folder, or in CMakeLists.txt. Let <code>ros2 pkg create</code> make new packages for you.',
  tree: {
    py: [
      [0, 'robot_ws/src/', '', 'All your packages live here.'],
      [1, `${PY}/`, 'new', 'The package.'],
      [2, 'package.xml', 'changed', 'The label: name, version, licence, and what the package needs. rosdep and colcon read it.'],
      [2, 'setup.py', 'changed', 'The assembly sheet for Python. It says which files to install, and which programs exist.'],
      [2, 'setup.cfg', 'made', 'Tells Python to put programs where ros2 run looks. You never need to change it.'],
      [2, `resource/${PY}`, 'made', 'An empty file. Its name alone tells ROS 2 that this package exists.'],
      [2, `${PY}/`, 'made', 'Your Python code. The folder has the same name as the package.'],
      [3, '__init__.py', 'made', 'An empty file that lets Python import from this folder.'],
      [3, 'greeter.py', 'new', 'The program.'],
      [2, 'test/', 'made', 'Automatic style checks. Lesson 31 covers them.'],
      [2, 'LICENSE', 'made', 'The full text of the licence.'],
    ],
    cpp: [
      [0, 'robot_ws/src/', '', 'All your packages live here.'],
      [1, `${CPP}/`, 'new', 'The package.'],
      [2, 'package.xml', 'changed', 'The label: name, version, licence, and what the package needs. rosdep and colcon read it.'],
      [2, 'CMakeLists.txt', 'changed', 'The assembly sheet for C++. It says what to compile, what to link, and where to put it.'],
      [2, `include/${CPP}/`, 'made', 'Header files that other packages may use. Empty for now.'],
      [2, 'src/', 'made', 'Your C++ code. Do not confuse it with the src folder of the workspace.'],
      [3, 'greeter.cpp', 'new', 'The program.'],
      [2, 'LICENSE', 'made', 'The full text of the licence.'],
    ],
  },
  patternNote: 'You will add lines like these each time you write a new program or use a new library.',
  skeleton: {
    py: { lang: 'text', label: 'Lines you add most often', code: `package.xml     <depend>LIBRARY_YOU_IMPORT</depend>

setup.py        'PROGRAM = PACKAGE.FILE:FUNCTION',
` },
    cpp: { lang: 'text', label: 'Lines you add most often', code: `package.xml     <depend>LIBRARY_YOU_INCLUDE</depend>

CMakeLists.txt  find_package(LIBRARY REQUIRED)
                add_executable(PROGRAM src/FILE.cpp)
                ament_target_dependencies(PROGRAM LIBRARY)
                install(TARGETS PROGRAM DESTINATION lib/PACKAGE)
` },
  },
  codeNote: { py: 'The program itself is as small as possible, so that you can concentrate on the files around it. Lesson 9 explains nodes properly.', cpp: 'A C++ package has no setup.py. It uses CMake, a tool that many C++ projects use, to run the compile and link steps from Lesson 6.' },
  files: {
    py: [
      { path: `~/robot_ws/src/${PY}/package.xml`, lang: 'xml', role: 'The label', code: xml(PY, '  <depend>rclpy</depend>', 'ament_python'), notes: xmlNotes },
      { path: `~/robot_ws/src/${PY}/setup.py`, lang: 'py', role: 'The assembly sheet', code: setupPy, notes: [
        ['from setuptools', 'Loads Python’s standard tool for installing code.', 'setup is unknown, so the build fails.'],
        ['package_name', 'Stores the name once, because it is needed several times below.', 'The lines below fail: NameError.'],
        ['setup(', 'Starts the description of the package.', 'Nothing gets installed.'],
        ['name=', 'The name of the package. It has to match package.xml.', 'The files are installed under the wrong name.'],
        ['version=', 'Should match package.xml too.', 'The version is shown as 0.0.0.'],
        ['packages=', 'Finds every folder with an __init__.py, apart from test.', 'Your code is not installed: ModuleNotFoundError.'],
        ['data_files=', 'A list of other files to install, each with its destination.', 'ROS 2 cannot find the package.'],
        ["('share/ament_index", 'Puts the empty marker file into the list where ROS 2 looks up packages.', "Package 'robot_greeter' not found."],
        ["('share/' +", 'Installs package.xml, so that tools can read it later. Launch files get a line here too, in Lesson 17.', 'Some tools cannot look up details about your package.'],
        ['install_requires', 'Python tools this package needs. ROS 2 libraries go in package.xml instead.', 'Usually nothing on your computer.'],
        ['zip_safe', 'An old setting for storing code in a zip file. Leave it.', 'Nothing you would notice.'],
        ['maintainer=', 'Your name again.', 'Nothing breaks.'],
        ['maintainer_email', 'Your address again.', 'Nothing breaks.'],
        ['description=', 'The same sentence as in package.xml.', 'Nothing breaks.'],
        ['license=', 'The same licence as in package.xml.', 'Nothing breaks.'],
        ['entry_points', 'Starts the list of programs.', 'No executable found.'],
        ["'console_scripts'", 'The kind of program: one you start from a terminal.', 'No executable found.'],
        ["'greeter =", 'Program name = folder.file:function. ros2 run robot_greeter greeter will start main() in greeter.py.', 'No executable found. This is the line people forget most.'],
      ] },
      { path: `~/robot_ws/src/${PY}/setup.cfg`, lang: 'ini', role: 'Where programs go', code: setupCfg, notes: [
        ['[develop]', 'Settings for when you build with --symlink-install.', 'ros2 run may not find programs that were built that way.'],
        ['script_dir', 'Puts programs in lib/robot_greeter, where ros2 run looks.', 'No executable found.'],
        ['[install]', 'Settings for an ordinary build.', 'The line below belongs to the wrong section.'],
        ['install_scripts', 'The same folder, for an ordinary build.', 'No executable found.'],
      ] },
      { path: `~/robot_ws/src/${PY}/${PY}/greeter.py`, lang: 'py', role: 'The program', code: greeterPy('greeter', 'Hello from my own package'), notes: [
        ['import rclpy', 'Loads the ROS 2 library for Python. This is why package.xml says <depend>rclpy</depend>.', 'NameError in the first line that uses it.'],
        ['from rclpy.node', 'Brings in the class Node.', 'NameError: Node is not defined.'],
        ['def main', 'The function named in setup.py.', 'ros2 run stops with an error, because it cannot find main.'],
        ['rclpy.init', 'Connects to ROS 2.', 'The node cannot be created.'],
        ['node = Node', 'Makes a node called greeter.', 'There is nothing to write a message with.'],
        ['node.get_logger', 'Prints a line with the time and the node name.', 'The program runs silently.'],
        ['node.destroy_node', 'Closes the node.', 'Usually nothing you would notice.'],
        ['rclpy.try_shutdown', 'Disconnects from ROS 2.', 'Usually nothing you would notice in such a small program.'],
      ] },
    ],
    cpp: [
      { path: `~/robot_ws/src/${CPP}/package.xml`, lang: 'xml', role: 'The label', code: xml(CPP, '  <buildtool_depend>ament_cmake</buildtool_depend>\n  <depend>rclcpp</depend>', 'ament_cmake'), notes: xmlNotes },
      { path: `~/robot_ws/src/${CPP}/CMakeLists.txt`, lang: 'cmake', role: 'The assembly sheet', code: cmake, notes: [
        ['cmake_minimum_required', 'The oldest version of CMake that can read this file.', 'CMake warns or stops.'],
        ['project', 'The name. It has to match package.xml.', 'CMake warns, and ROS 2 tools are confused.'],
        ['find_package(ament_cmake', 'Loads the ROS 2 additions to CMake. REQUIRED means “stop if it is missing”.', 'ament_package at the end is an unknown command.'],
        ['find_package(rclcpp', 'Looks for the ROS 2 library for C++. You need one such line for each library.', 'The build stops, because the line with ament_target_dependencies cannot find rclcpp.'],
        ['add_executable', 'Makes a program called greeter from this .cpp file. List more files here if you have them.', 'There is no program.'],
        ['ament_target_dependencies', 'Connects the program with the libraries it uses, so that headers are found and pieces are linked.', 'fatal error: rclcpp/rclcpp.hpp: No such file or directory.'],
        ['install(TARGETS', 'Copies the finished program into install. The next line says where.', 'It builds without errors, and then: No executable found.'],
        ['DESTINATION', 'The folder where ros2 run looks. It ends with the package name.', 'CMake stops, or the program lands where ros2 run does not look.'],
        ['ament_package', 'Registers the package with ROS 2. It has to be the last line.', "Package 'robot_greeter_cpp' not found."],
      ] },
      { path: `~/robot_ws/src/${CPP}/src/greeter.cpp`, lang: 'cpp', role: 'The program', code: greeterCpp('greeter', 'Hello from my own package'), notes: [
        ['#include', 'Loads the ROS 2 library for C++. This is why package.xml and CMakeLists.txt both mention rclcpp.', 'The compiler does not know rclcpp.'],
        ['int main', 'The start of the program.', 'The linker reports an undefined reference to main.'],
        ['rclcpp::init', 'Connects to ROS 2.', 'The node cannot be created.'],
        ['auto node', 'Makes a node called greeter, held in a shared pointer.', 'There is nothing to write a message with.'],
        ['RCLCPP_INFO', 'Prints a line with the time and the node name.', 'The program runs silently.'],
        ['rclcpp::shutdown', 'Disconnects from ROS 2.', 'Usually nothing you would notice in such a small program.'],
        ['return 0', 'Tells the computer that everything went well.', 'Nothing. C++ adds this to main for you.'],
      ] },
    ],
  },
  run: Object.fromEntries([['py', PY, 'ament_python', 'rclpy', 'package.xml, setup.py and greeter.py'], ['cpp', CPP, 'ament_cmake', 'rclcpp', 'package.xml, CMakeLists.txt and src/greeter.cpp']].map(([lang, pkg, type, dep, names]) => [lang, [
    { where: 'mac', say: 'Start your container and step inside.', cmd: 'docker start robot-course\ndocker exec -it robot-course bash' },
    { where: 'box', say: 'Let ROS 2 make the package. --dependencies writes the <code>&lt;depend&gt;</code> lines for you.', cmd: `cd /robot_ws/src\nros2 pkg create --build-type ${type} --license Apache-2.0 ${pkg} --dependencies ${dep}` },
    { where: 'edit', say: `On your Mac, open ~/robot_ws/src/${pkg}. Replace or create ${names} with the code above. Leave the other files alone.` },
    { where: 'box', say: 'Install whatever the packages in src need. rosdep reads every package.xml. Here, everything is there already.', cmd: 'cd /robot_ws\napt-get update\nrosdep update\nrosdep install --from-paths src --ignore-src -y', out: '#All required rosdeps installed successfully', note: 'rosdep warns you about running as root. In this container that is normal.' },
    { where: 'box', say: 'Build, source and run.', cmd: `colcon build --packages-select ${pkg}\nsource install/setup.bash\nros2 run ${pkg} greeter`, out: '[INFO] [time] [greeter]: Hello from my own package' },
    { where: 'box', say: 'Ask ROS 2 what it knows about your package.', cmd: `ros2 pkg executables ${pkg}\nros2 pkg prefix ${pkg}`, out: `${pkg} greeter\n/robot_ws/install/${pkg}` },
    { where: 'mac', say: 'It works, so save it in Git, as in Lesson 4.', cmd: `cd ~/robot_ws\ngit add src/${pkg}\ngit commit -m "Add ${pkg}"` },
  ]])),
  errors: [
    { msg: 'No executable found', cause: { py: 'The package was found, but no program with that name. Look at entry_points in setup.py: is there a line for it, and is the name spelled the same?', cpp: 'The package was found, but no program with that name. Look at install(TARGETS …) in CMakeLists.txt: is the program listed?' }, fix: { py: `ros2 pkg executables ${PY}`, cpp: `ros2 pkg executables ${CPP}` }, then: 'This lists the programs ROS 2 can see. After you fix the file, build and source again.' },
    { msg: { py: "ModuleNotFoundError: No module named '…'", cpp: 'Could not find a package configuration file provided by "…"' }, cause: { py: 'You import a library that is not installed, or a file name in entry_points is wrong.', cpp: 'CMake looked for a library that is not installed. It is probably missing from package.xml too.' }, fix: 'cd /robot_ws\nrosdep install --from-paths src --ignore-src -y', then: 'This only helps if the library is listed in package.xml, so add it there first.' },
    { msg: 'Duplicate package names not supported', cause: 'Two folders in src contain a package.xml with the same name, usually after copying a package.', fix: 'cd /robot_ws\ncolcon list', then: 'Change the name in one of them, in every file that mentions it, or move the copy out of src.' },
  ],
  exercise: {
    task: 'Add a second program called <code>farewell</code> to the same package. It says <code>Goodbye from my own package</code>. Do not create a new package.',
    check: { py: `ros2 run ${PY} farewell`, cpp: `ros2 run ${CPP} farewell` }, expect: '[INFO] [time] [farewell]: Goodbye from my own package',
    checkNote: 'Build, source, and check your answer:',
    hints: ['You need one new file and a change to one existing file.', { py: 'Copy greeter.py to farewell.py, next to it. Change the node name and the text.', cpp: 'Copy greeter.cpp to farewell.cpp, next to it. Change the node name and the text.' }, { py: 'entry_points is a list, so add a second line that looks like the first.', cpp: 'farewell needs its own add_executable and ament_target_dependencies lines, and a place in install(TARGETS …).' }],
    solution: {
      py: [
        { path: `~/robot_ws/src/${PY}/${PY}/farewell.py`, lang: 'py', code: greeterPy('farewell', 'Goodbye from my own package') },
        { path: `~/robot_ws/src/${PY}/setup.py`, lang: 'py', code: setupPy.replace("greeter:main',\n", "greeter:main',\n            'farewell = robot_greeter.farewell:main',\n") },
      ],
      cpp: [
        { path: `~/robot_ws/src/${CPP}/src/farewell.cpp`, lang: 'cpp', code: greeterCpp('farewell', 'Goodbye from my own package') },
        { path: `~/robot_ws/src/${CPP}/CMakeLists.txt`, lang: 'cmake', code: cmake.replace('install(TARGETS greeter', 'add_executable(farewell src/farewell.cpp)\nament_target_dependencies(farewell rclcpp)\n\ninstall(TARGETS greeter farewell') },
      ],
    },
  },
  quiz: [
    { q: 'You write a new program in an existing package, and ros2 run says “No executable found”. Where do you look?', a: [['In package.xml.', 'That file lists what the package needs, not which programs it has.'], ['In setup.py for Python, or CMakeLists.txt for C++.', 'Yes. Each program has to be listed there. Then build again.', 1], ['In the folder install.', 'colcon fills this folder. Fix the instructions, not the result.']] },
    { q: 'Your package works for you. A friend gets “No module named cv2”. What did you forget?', a: [['To list the library in package.xml.', 'Yes. You already had it installed, so you did not notice.', 1], ['To send the install folder.', 'install belongs to one computer. Your friend builds their own.'], ['To choose a licence.', 'A licence is important, but it does not install libraries.']] },
    { q: 'What does rosdep do?', a: [['It builds your packages.', 'That is the job of colcon.'], ['It installs what your packages say they need.', 'Yes. It reads the package.xml files and calls apt for you.', 1], ['It uploads your package.', 'Publishing a package is a separate job. Lesson 45 covers it.']] },
  ],
  sources: [['Creating a package (ROS 2 Jazzy docs)', 'https://docs.ros.org/en/jazzy/Tutorials/Beginner-Client-Libraries/Creating-Your-First-ROS2-Package.html'], ['Managing dependencies with rosdep (ROS 2 Jazzy docs)', 'https://docs.ros.org/en/jazzy/Tutorials/Intermediate/Rosdep.html'], ['ament_cmake user guide (ROS 2 Jazzy docs)', 'https://docs.ros.org/en/jazzy/How-To-Guides/Ament-CMake-Documentation.html'], ['package.xml format 3, REP 149', 'https://www.ros.org/reps/rep-0149.html']],
  cheat: { title: 'Packages', rows: [['ros2 pkg create --build-type ament_python --license Apache-2.0 NAME --dependencies rclpy', 'Make a Python package. Run it in src'], ['ros2 pkg create --build-type ament_cmake --license Apache-2.0 NAME --dependencies rclcpp', 'Make a C++ package. Run it in src'], ['rosdep install --from-paths src --ignore-src -y', 'Install what your packages need'], ['ros2 pkg executables NAME', 'List the programs in a package']] },
};

const DEPS = ['rclpy', 'std_msgs', 'sensor_msgs'];
SCENES.package = Story({
  label: 'rosdep reads package.xml and installs libraries. colcon reads the setup file and installs the program. ros2 run finds it by name.',
  size: { wide: [960, 360], narrow: [360, 470] },
  params: [{ id: 'n', label: 'Libraries you depend on', min: 1, max: 3, step: 1, value: 2, format: (v) => `${v}` }],
  code(p, broken, lang) {
    const deps = DEPS.slice(0, p.n).map((d) => `<depend>${d === 'rclpy' && lang === 'cpp' ? 'rclcpp' : d}</depend>`), pad = [...deps, ...Array(3 - deps.length).fill('')];
    return lang === 'py'
      ? ['# package.xml', ...pad, '', '# setup.py', "entry_points={'console_scripts': [", broken ? "    # the line for greeter is missing" : "    'greeter = robot_greeter.greeter:main',", ']}']
      : ['// package.xml', ...pad, '', '// CMakeLists.txt', 'add_executable(greeter src/greeter.cpp)', broken ? '// install(TARGETS greeter ...) is missing' : 'install(TARGETS greeter DESTINATION lib/robot_greeter_cpp)', ''];
  },
  build(p, broken, narrow, lang) {
    const py = lang === 'py', w = narrow ? 156 : 250, h = narrow ? 58 : 72, x1 = narrow ? 6 : 24, x2 = narrow ? 198 : 420, y = (i) => (narrow ? 12 + i * 92 : 20 + i * 96), x3 = narrow ? 20 : 720, y3 = narrow ? 300 : 20, w3 = narrow ? 320 : 226;
    const names = DEPS.slice(0, p.n).map((d) => (d === 'rclpy' && !py ? 'rclcpp' : d));
    const items = {
      f0: { t: 'box', x: x1, y: y(0), w, h, title: 'package.xml', sub: 'what I need', o: 0 }, f1: { t: 'box', x: x1, y: y(1), w, h, title: py ? 'setup.py' : 'CMakeLists.txt', sub: 'which programs exist', o: 0 }, f2: { t: 'box', x: x1, y: y(2), w, h, title: py ? 'greeter.py' : 'greeter.cpp', sub: 'the code', o: 0 },
      t0: { t: 'box', x: x2, y: y(0), w, h, title: 'rosdep', sub: 'installs libraries', c: 'on', o: 0 }, t1: { t: 'box', x: x2, y: y(1), w, h, title: 'colcon', sub: 'builds and installs', c: 'on', o: 0 }, t2: { t: 'box', x: x2, y: y(2), w, h, title: 'ros2 run', sub: 'starts a program', c: 'on', o: 0 },
      pc: { t: 'box', x: x3, y: y3, w: w3, h: narrow ? 132 : 264, title: 'On this computer', sub: ['nothing yet'], c: 'dim', o: 0 },
      a0: { t: 'line', pts: [[x1 + w, y(0) + h / 2], [x2, y(0) + h / 2]], o: 0 }, a1: { t: 'line', pts: [[x1 + w, y(1) + h / 2], [x2, y(1) + h / 2]], o: 0 }, a2: { t: 'line', pts: [[x1 + w, y(2) + h / 2], [(x1 + w + x2) / 2, y(2) + h / 2], [(x1 + w + x2) / 2, y(1) + h / 2]], o: 0 },
      note: { t: 'txt', big: 1, x: narrow ? 180 : 480, y: narrow ? 456 : 340, text: '' },
    };
    if (!narrow) [0, 1, 2].forEach((i) => { items['b' + i] = { t: 'line', pts: [[x2 + w, y(i) + h / 2], [x3, y(i) + h / 2]], o: 0 }; });
    const link = (i, s) => (narrow ? [] : [[s, 'b' + i, { o: 1 }]]);
    const prog = broken ? [] : ['program: greeter'], hotLine = py ? 7 : 7;
    return { items, live: 1, breakAt: 2, steps: [
      { len: 4.5, hot: [], text: 'A package holds your code and a few files that describe it. Each file has its own reader.', do: [[0.3, 'f0', { o: 1 }], [0.8, 'f1', { o: 1 }], [1.3, 'f2', { o: 1 }], [1.8, 'pc', { o: 1 }]] },
      { len: 5.5, hot: names.map((_, i) => i + 1), text: `rosdep reads package.xml and installs the ${p.n === 1 ? 'library' : `${p.n} libraries`} listed there. A library you forget to list is a library your friend will not have.`, do: [[0.4, 't0', { o: 1 }], [0.7, 'a0', { o: 1 }], ...link(0, 1.6), [2.2, 'pc', { sub: names, c: '' }]] },
      { len: 6, hot: [5, 6, hotLine], text: broken ? `colcon follows ${py ? 'setup.py' : 'CMakeLists.txt'}. The line for greeter is missing, so colcon installs no program. It still says “finished”.` : `colcon follows ${py ? 'setup.py' : 'CMakeLists.txt'}: it takes the code and installs a program under the name greeter.`, do: [[0.4, 't1', { o: 1 }], [0.7, 'a1', { o: 1 }], [1.2, 'a2', { o: 1 }], ...(broken ? [[1.6, 'f1', { c: 'bad' }]] : link(1, 1.8)), [2.4, 'pc', { sub: [...names, ...prog] }]] },
      { len: 6.5, hot: [hotLine], text: broken ? 'ros2 run finds the package, but no program called greeter in it. Add the missing line, build again, and source again.' : `ros2 run robot_greeter${py ? '' : '_cpp'} greeter looks for that name and starts ${py ? 'the function behind it' : 'the program'}.`, do: [[0.4, 't2', { o: 1 }], ...link(2, 1), broken ? [1.4, 'note', { text: 'No executable found', c: 'bad' }] : [1.4, 'note', { text: 'Hello from my own package', c: 'strong' }], ...(broken ? [[1.4, 't2', { c: 'bad' }]] : [])] },
    ] };
  },
});
}

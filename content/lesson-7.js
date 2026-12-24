{
const helper = String.raw`# Builds the whole workspace and loads the result.
# Use it with: source /robot_ws/build.sh

cd /robot_ws
colcon build --symlink-install && source install/setup.bash
`;
const hello = String.raw`def main():
    print('Hi from robot_hello.')


if __name__ == '__main__':
    main()
`;

LESSONS[7] = {
  goal: 'By the end, you will create a package, build it, run it, and know why a program is sometimes “not found”.',
  minutes: 45,
  needs: 'You need the container from Lesson 3.',
  words: ['workspace', 'package', 'colcon', 'source', 'terminal'],
  scene: 'workspace',
  sceneNote: 'Watch what the terminal knows, in the box on the right.',
  problem: `<p>A real robot has dozens of packages. Some are in Python, some in C++, and some need others to be built first. Building each one by hand, in the right order, would take all day.</p>
    <p>Then there is a second problem. You build your package, type <code>ros2 run</code>, and ROS 2 says <strong>package not found</strong>, although you can see it right there on the screen.</p>`,
  analogy: `<p>A workspace is like a bakery. <b>src</b> is the recipe book, where you do the writing. <b>build</b> is the kitchen, full of half-finished dough. <b>install</b> is the shop window, with the finished bread. <b>log</b> is the baker’s diary.</p>
    <p>colcon is the baker. Sourcing is telling a customer where the shop is. Until you do that, the bread exists, but the customer cannot find it.</p>`,
  breaks: 'You tell a customer once, and they remember. A terminal forgets everything when you close it, so every new terminal has to be told again. Your container from Lesson 3 does this for you when a terminal opens.',
  whenTitle: 'Build again when',
  use: ['You changed any C++ code.', 'You added a new file, a new program, or a new package.', 'You changed setup.py, package.xml or CMakeLists.txt.'],
  avoid: ['You only changed the text of a Python file that is already installed, and you built with --symlink-install. Just run it again.', 'You are inside src/. Always build from the top folder of the workspace.', 'You only want to rebuild one package in a large workspace. Use --packages-select to save time.'],
  mistake: 'Many beginners run <code>colcon build</code> inside <code>src</code>, or in their home folder. colcon does not complain. It makes a second build, install and log right there, and you spend an evening wondering why your changes do nothing. If you see src/build, src/install or src/log, those are safe to delete.',
  tree: [
    [0, 'robot_ws/', '', 'Your workspace. Run colcon build from here, and nowhere else.'],
    [1, 'src/', '', 'You write here. Every package gets its own folder.'],
    [2, 'robot_hello/', 'new', 'Your first package. Lesson 8 goes through every file in it.'],
    [3, 'robot_hello/hello.py', 'made', 'A tiny program that says hi.'],
    [1, 'build/', 'made', 'The kitchen: half-finished files. You never need to look inside.'],
    [1, 'install/', 'made', 'The shop window: finished programs, one folder for each package.'],
    [2, 'setup.bash', 'made', 'The file you source. It tells a terminal where your packages are.'],
    [1, 'log/', 'made', 'Full messages from each build. Useful when something fails.'],
    [1, 'build.sh', 'new', 'Your own shortcut for the two commands you type most.'],
  ],
  patternNote: 'This is the rhythm of all ROS 2 work: write, build, source, run.',
  skeleton: { lang: 'bash', label: 'Build and run pattern', code: `cd /robot_ws
colcon build
source install/setup.bash
ros2 run PACKAGE_NAME PROGRAM_NAME
` },
  codeNote: 'ros2 pkg create writes the program for you. The only thing you add is a small shortcut.',
  files: [
    { path: '~/robot_ws/build.sh', lang: 'bash', role: 'Your shortcut', code: helper, notes: [
      ['# ', 'A comment for people.', 'Nothing breaks.'],
      ['cd /robot_ws', 'Goes to the top of the workspace, wherever you were.', 'colcon builds in whatever folder you are in, and makes a mess there.'],
      ['colcon build', 'Builds every package in src. --symlink-install links to your Python files instead of copying them, so that changes work without building again. && means “only if that worked”. Then source loads the result into this terminal.', 'Nothing is built, or it is built but this terminal cannot find it.'],
    ] },
    { path: '~/robot_ws/src/robot_hello/robot_hello/hello.py', lang: 'py', role: 'Made for you by ros2 pkg create', code: hello, notes: [
      ['def main', 'The function that ros2 run starts. setup.py contains its address.', 'ros2 run finds the program, and then stops with an error, because main does not exist.'],
      ["print('Hi", 'Prints a line. This program does not use ROS 2 yet.', 'The program runs and says nothing.'],
      ['if __name__', 'True only when you run the file directly with python3.', 'ros2 run still works.'],
      ['main()', 'Starts the program when you run the file directly.', 'Running the file directly does nothing.'],
    ] },
  ],
  run: [
    { where: 'mac', say: 'Start your container and step inside.', cmd: 'docker start robot-course\ndocker exec -it robot-course bash' },
    { where: 'box', say: 'Create a package with one program in it. Packages always go in src.', cmd: 'cd /robot_ws/src\nros2 pkg create --build-type ament_python --license Apache-2.0 --node-name hello robot_hello' },
    { where: 'box', say: 'Go up to the top folder and build. Then look at the three new folders.', cmd: 'cd /robot_ws\ncolcon build --symlink-install\nls', out: 'Starting >>> robot_hello\nFinished <<< robot_hello\n\nSummary: 1 package finished\nbuild  install  log  src', note: 'You may also see other folders, such as practice_cpp from Lesson 6. If you see a warning about tests_require or a deprecated option, ignore it. Look for the word “finished”.' },
    { where: 'box', say: 'Run it without sourcing, to see the famous error once on purpose.', cmd: 'ros2 run robot_hello hello', out: "Package 'robot_hello' not found" },
    { where: 'box', say: 'Now tell this terminal where your packages are, and try again.', cmd: 'source install/setup.bash\nros2 run robot_hello hello', out: 'Hi from robot_hello.' },
    { where: 'edit', say: 'On your Mac, open hello.py and change the text. Run it again without building. The new text appears, because --symlink-install links to your file.' },
    { where: 'edit', say: 'Create build.sh in ~/robot_ws on your Mac, and paste in the shortcut from above.' },
    { where: 'box', say: 'From now on, one line does everything. It has to start with source: a script you start with bash gets a terminal of its own, and that one forgets everything when it ends.', cmd: 'source /robot_ws/build.sh' },
  ],
  errors: [
    { msg: "Package 'robot_hello' not found", cause: 'This terminal has not been told about your workspace, or the build failed.', fix: 'source /robot_ws/install/setup.bash\nros2 pkg list | grep robot' },
    { msg: 'Your change does nothing', cause: 'You built from the wrong folder, forgot to build C++ code, or are still running the old program in another terminal.', fix: 'ls /robot_ws/src', then: 'If you see build, install or log in this list, you once built inside src. Look at them to be sure, and then delete those three.' },
    { msg: 'Failed <<< robot_hello', cause: 'Something in your package is wrong. The real reason is printed above this line, and often it is the first message.', fix: 'cd /robot_ws\ncolcon build --packages-select robot_hello --event-handlers console_direct+', then: 'This builds only that package, and shows every message as it happens.' },
  ],
  exercise: {
    task: 'Create a second package called <code>robot_goodbye</code> with a program called <code>goodbye</code> that prints <code>See you tomorrow.</code> Build only this package, and run it.',
    check: 'ros2 run robot_goodbye goodbye', expect: 'See you tomorrow.',
    hints: ['Use the same create command with two names changed.', 'colcon build --packages-select NAME builds a single package.', 'A new package means that you have to source again.'],
    solution: [
      { path: '~/robot_ws/src/robot_goodbye/robot_goodbye/goodbye.py', lang: 'py', code: hello.replace('Hi from robot_hello.', 'See you tomorrow.') },
      { path: 'The commands', lang: 'bash', skipFile: true, code: 'cd /robot_ws/src\nros2 pkg create --build-type ament_python --license Apache-2.0 --node-name goodbye robot_goodbye\n# now change the text in goodbye.py\ncd /robot_ws\ncolcon build --symlink-install --packages-select robot_goodbye\nsource install/setup.bash\nros2 run robot_goodbye goodbye\n' },
    ],
  },
  quiz: [
    { q: 'Which folder do you edit files in?', a: [['install', 'colcon replaces these files each time you build, so your changes would be lost.'], ['src', 'Yes. Everything else is made from it.', 1], ['build', 'These are half-finished files that belong to colcon.']] },
    { q: 'You open a new terminal, and ros2 run cannot find your package. It worked a minute ago in the other terminal. Why?', a: [['The new terminal has not been told where your workspace is.', 'Yes. Source install/setup.bash in it.', 1], ['Only one terminal can use ROS 2 at a time.', 'You can use as many as you like. You will soon have four open.'], ['The package was deleted.', 'It is still in install. This terminal just does not know that.']] },
    { q: 'Can you delete build, install and log?', a: [['No, your code is in there.', 'Your code is in src. These three are made from it.'], ['Yes. colcon build makes them again.', 'Yes. It is a good way to start fresh when a build behaves strangely.', 1], ['Only log.', 'All three can be made again.']] },
  ],
  sources: [['Using colcon to build packages (ROS 2 Jazzy docs)', 'https://docs.ros.org/en/jazzy/Tutorials/Beginner-Client-Libraries/Colcon-Tutorial.html'], ['Creating a workspace (ROS 2 Jazzy docs)', 'https://docs.ros.org/en/jazzy/Tutorials/Beginner-Client-Libraries/Creating-A-Workspace/Creating-A-Workspace.html'], ['colcon documentation', 'https://colcon.readthedocs.io/']],
};

const PK = ['robot_hello', 'robot_arm', 'robot_map', 'robot_eyes'];
SCENES.workspace = Story({
  label: 'Packages in src are built by colcon into install. The terminal finds them only after the setup file has been sourced.',
  size: { wide: [960, 350], narrow: [360, 470] }, codeLang: 'bash', codeTitle: 'What you type',
  params: [{ id: 'n', label: 'Packages in src', min: 1, max: 4, step: 1, value: 2, format: (v) => `${v}` }],
  code: (p, broken) => ['cd /robot_ws/src', ...PK.slice(0, p.n).map((x) => `ros2 pkg create --build-type ament_python ${x}`), 'cd /robot_ws', 'colcon build', broken ? '# source install/setup.bash      (forgotten)' : 'source install/setup.bash', 'ros2 run robot_hello hello'],
  build(p, broken, narrow) {
    const n = p.n, h = narrow ? 28 : 38, g = narrow ? 6 : 10, w = narrow ? 104 : 168, top = narrow ? 44 : 66;
    const cols = narrow ? [6, 124, 242] : [14, 216, 418], cw = narrow ? 112 : 188, ch = narrow ? 186 : 262, tb = narrow ? [30, 250, 300, 150] : [650, 40, 296, 200];
    const items = {
      src: { t: 'box', under: 1, x: cols[0], y: 8, w: cw, h: ch, title: 'src', top: 1 }, build: { t: 'box', under: 1, x: cols[1], y: 8, w: cw, h: ch, title: 'build', top: 1, c: 'dim', o: 0 }, inst: { t: 'box', under: 1, x: cols[2], y: 8, w: cw, h: ch, title: 'install', top: 1, c: 'dim', o: 0 },
      term: { t: 'box', x: tb[0], y: tb[1], w: tb[2], h: tb[3], a: 'start', title: 'This terminal knows', sub: ['ROS 2’s own packages'], c: 'on' },
      know: { t: 'line', c: 't', pts: narrow ? [[298, 194], [298, 250]] : [[606, 140], [650, 140]], o: 0 },
      note: { t: 'txt', big: 1, x: narrow ? 180 : 480, y: narrow ? 444 : 320, text: '' },
    };
    const make = [], move = [];
    for (let i = 0; i < n; i++) {
      const y = top + i * (h + g), x = (c) => cols[c] + (cw - w) / 2;
      items['s' + i] = { t: 'box', x: x(0), y, w, h, title: PK[i], o: 0 };
      items['m' + i] = { t: 'tok', c: 'file', x: cols[1] + cw / 2, y: y + h / 2, text: PK[i], w: narrow ? 98 : 150, o: 0 };
      make.push([0.5 + i * 0.4, 's' + i, { o: 1 }]);
      const s = 0.8 + i * 0.7;
      move.push([s, 'm' + i, { o: 1 }, 0.4], [s + 1.4, 'm' + i, { x: cols[2] + cw / 2 }, 1]);
    }
    return { items, live: 1, breakAt: 3, steps: [
      { len: 3.5 + n * 0.4, hot: [0, ...Array.from({ length: n }, (_, i) => i + 1)], text: 'You create packages in src. This is the only folder you write in.', do: make },
      { len: 4 + n * 0.7, hot: [n + 1, n + 2], text: `colcon finds ${n === 1 ? 'the package' : `the ${n} packages`}, works on ${n === 1 ? 'it' : 'them'} in build, and puts the finished programs in install.`, do: [[0.2, 'build', { o: 1 }], [0.2, 'inst', { o: 1 }], ...move] },
      { len: 5, hot: [], text: 'Everything is ready, but the terminal does not know that. It only looks in the places it has been told about.', do: [[0.5, 'inst', { c: 'on' }]] },
      broken
        ? { len: 4.5, hot: [n + 3], text: 'You forget to source, so the terminal’s list stays the same.', do: [[0.5, 'term', { c: 'bad' }]] }
        : { len: 4.5, hot: [n + 3], text: 'source reads install/setup.bash and adds your packages to the list. It counts only for this terminal, and only until you close it.', do: [[0.5, 'know', { o: 1 }], [1, 'term', { sub: ['ROS 2’s own packages', ...PK.slice(0, n)] }]] },
      broken
        ? { len: 6, hot: [n + 4], text: 'ros2 run looks through the list and finds nothing. The package exists. Only the directions are missing.', do: [[0.5, 'note', { text: narrow ? "'robot_hello' not found" : "Package 'robot_hello' not found", c: 'bad' }]] }
        : { len: 6, hot: [n + 4], text: 'ros2 run looks through the list, finds robot_hello in install, and starts its program hello.', do: [[0.5, 'm0', { c: 'file' }], [0.5, 'note', { text: 'Hi from robot_hello.', c: 'strong' }]] },
    ] };
  },
});
}

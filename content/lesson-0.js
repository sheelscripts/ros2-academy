{
const DIR = '~/robot_practice';
const check = String.raw`#!/bin/bash
# Checks whether this Mac is ready for the course. It changes nothing.

chip=$(uname -m)
free=$(df -g "$HOME" | awk 'NR==2 {print $4}')

echo "Chip: $chip"
echo "Free space: $free GB"

if [ "$free" -lt 25 ]; then
  echo "Free up some space first. This course needs about 25 GB."
fi

if docker info > /dev/null 2>&1; then
  echo "Docker: ready"
else
  echo "Docker: not running. Open OrbStack or Docker Desktop, then try again."
fi
`;

LESSONS[0] = {
  goal: 'By the end, you will know what ROS 2 does for a robot, and your Mac will be ready to run it.',
  minutes: 40,
  needs: 'You need nothing but your Mac and an internet connection.',
  words: ['ROS 2', 'node', 'Docker', 'container', 'virtual machine', 'terminal'],
  problem: `<p>A robot has to do many things at once: read a camera, turn the wheels, remember a map, watch the battery. If you write all of that as one big program, two things go wrong.</p>
    <p>First, <strong>one mistake stops everything</strong>. A crash in the screen code also stops the brakes. Second, every part needs its own private way to talk to every other part, so each new part makes the whole robot harder to change.</p>
    <p>ROS 2 solves this. It is not an operating system, despite the name (Robot Operating System). It is a set of free tools and libraries for building a robot out of small programs that share one way of talking.</p>`,
  analogy: `<p>Think of a restaurant kitchen. One person cooks, one washes up, one takes orders. Each does one job, and they all understand the same order slips. If the dishwasher goes home, dinner still gets cooked.</p>
    <p>Each worker is a <b class="c-node">node</b>: one small program with one job. The order slips are messages. ROS 2 is the agreement about what a slip looks like and how it gets passed along.</p>`,
  breaks: 'A kitchen has a head chef who directs everybody. ROS 2 has no central boss. The programs find each other and talk directly.',
  scene: 'whatisros',
  sceneNote: 'Try the slider with ROS 2, then press Break it to take ROS 2 away and move the slider again.',
  whenTitle: 'Use ROS 2 when',
  use: ['Your robot has several jobs running at the same time.', 'You want parts that other people already wrote: navigation, camera drivers, robot arms.', 'You want to test the same code in simulation and on a real robot.'],
  avoid: ['You are blinking a light or reading one button. A small Arduino program is simpler.', 'You need exact timing in millionths of a second, such as controlling a motor’s current. That runs on a small chip, which then talks to ROS 2.', 'You are building an app or a website with no robot in it.'],
  mistake: 'Many beginners try to install ROS 2 directly on macOS. ROS 2 Jazzy is built and tested mainly for Ubuntu Linux, and on a Mac you would spend days fixing problems that have nothing to do with robots. Run Linux inside your Mac instead. <br><br><strong>Docker or a virtual machine?</strong> Start with Docker: it is light, starts in a second, and is also how robot companies ship software. Its weak spot is 3D graphics, which run slowly on a Mac because the processor has to draw them. If Gazebo feels too slow later, a virtual machine (a whole pretend computer, made with an app such as UTM or Parallels) may be smoother, but it uses more memory and disk space. Your code works in both.',
  tree: [
    [0, 'robot_practice/', 'new', 'A folder in your home folder for small experiments. Your real robot code gets its own folder in Lesson 3.'],
    [1, 'check-setup.sh', 'new', 'A list of commands that checks your Mac. Files that end in .sh are shell scripts: commands saved in a file so you can run them all at once.'],
  ],
  patternNote: 'You will meet this question in every lesson: “if this works, do one thing, otherwise do another”. This is how a script asks it.',
  skeleton: { lang: 'bash', label: 'Shell script pattern, not a complete program', code: `#!/bin/bash

if COMMAND_TO_TRY; then
  echo "It worked"
else
  echo "It did not work"
fi
` },
  codeNote: 'You do not need to understand all of this yet. It only looks at your Mac and prints what it finds.',
  files: [{ path: `${DIR}/check-setup.sh`, lang: 'bash', role: 'Setup checker', code: check, notes: [
    ['#!/bin/bash', 'Says which program should read this file. bash is a program that runs commands.', 'It still works when you type bash check-setup.sh, but the file can no longer be started by itself.'],
    ['# Checks', 'A comment: a note for people. The computer skips everything after #.', 'Nothing breaks. The next reader just has to work out what the file is for.'],
    ['chip=', 'Runs uname -m, which prints the type of chip, and saves the answer under the name chip.', 'The “Chip:” line prints nothing after it.'],
    ['free=', 'df lists disk space, and awk picks out one number: the free gigabytes.', 'The comparison below fails, because there is no number to compare.'],
    ['echo "Chip', 'Prints a line. $chip is replaced by the saved answer.', 'You do not see your chip type.'],
    ['echo "Free space', 'Prints the free space in gigabytes.', 'You do not see your free space.'],
    ['if [ "$free"', 'Asks whether free is less than 25. -lt means “less than”.', 'The warning would print every time, even with plenty of space.'],
    ['echo "Free up', 'Only runs when the answer was yes.', 'You get no warning before a download fails for lack of space.'],
    ['if docker info', 'Tries to talk to Docker and throws away what it prints. We only care whether it worked.', 'You would not find out that Docker is closed until a later step fails.'],
    ['echo "Docker: ready', 'Runs when Docker answered.', 'Success would look like silence.'],
    ['else', 'Starts the part that runs when the answer was no.', 'Both messages would print, one after the other.'],
    ['echo "Docker: not', 'Tells you what to do next.', 'You would know something is wrong, but not how to fix it.'],
    ['fi', 'Ends the if. It is “if” backwards.', 'bash stops with “syntax error: unexpected end of file”.'],
  ] }],
  run: [
    { where: 'mac', say: 'Open the Terminal app: press ⌘ and Space together, type Terminal, and press Return. Type this command and press Return. arm64 means you have an Apple chip.', cmd: 'uname -m', out: 'arm64' },
    { where: 'edit', say: 'Install one Docker app. Both are free for personal use. <a href="https://orbstack.dev/" target="_blank" rel="noopener">OrbStack</a> is lighter, and <a href="https://www.docker.com/products/docker-desktop/" target="_blank" rel="noopener">Docker Desktop</a> is the original. Open it once and leave it running. If you already have one, keep it.' },
    { where: 'mac', say: 'Ask Docker to run a tiny test program. It downloads the program, runs it, and prints a greeting.', cmd: 'docker run --rm hello-world', out: 'Hello from Docker!\nThis message shows that your installation appears to be working correctly.' },
    { where: 'mac', say: 'Make a folder for experiments, and open an empty file in TextEdit. Lesson 1 explains these commands.', cmd: `mkdir -p ${DIR}\ntouch ${DIR}/check-setup.sh\nopen -e ${DIR}/check-setup.sh` },
    { where: 'edit', say: 'Copy the script from “The complete code”, paste it into TextEdit, and save with ⌘ and S.' },
    { where: 'mac', say: 'Run your script.', cmd: `bash ${DIR}/check-setup.sh`, out: 'Chip: arm64\nFree space: 98 GB\nDocker: ready', note: 'Your free space will be different.' },
    { where: 'mac', say: 'Now run a real ROS 2 program for the first time. The download is several hundred megabytes, and it only happens once.', cmd: 'docker run --rm ros:jazzy ros2 pkg executables ros2cli', note: 'If it finishes without an error, ROS 2 runs on your Mac. This package has no programs to list, so it is normal to see nothing.' },
  ],
  errors: [
    { msg: 'command not found: docker', cause: 'Docker is not installed, or you have not opened the app yet. Opening it the first time adds the docker command.', fix: 'open -a OrbStack', where: 'mac', then: 'If you chose Docker Desktop, open Docker from your Applications folder instead. Then open a new Terminal window.' },
    { msg: 'failed to connect to the docker API', cause: 'The command exists, but the app behind it is closed. Older versions say “Cannot connect to the Docker daemon”.', fix: 'open -a OrbStack', where: 'mac', then: 'Wait about ten seconds, then try again.' },
    { msg: 'no space left on device', cause: 'ROS 2 with graphics is large. Old Docker images also take up space.', fix: 'docker system df', where: 'mac', then: 'This command only shows what Docker is using and deletes nothing. Free space in Finder first. Lesson 2 shows how to remove an image safely.' },
  ],
  exercise: {
    task: 'Make the script also print your version of macOS, on a line that starts with <code>macOS:</code>. The command that prints the version is <code>sw_vers -productVersion</code>.',
    check: `bash ${DIR}/check-setup.sh`, where: 'mac', expect: 'Chip: arm64\nmacOS: 15.2\nFree space: 98 GB\nDocker: ready',
    hints: ['Look at how the script saves the chip type, and do the same with a new name.', 'You need two new lines: one that saves the answer, and one that prints it.'],
    solution: [{ path: `${DIR}/check-setup.sh`, lang: 'bash', code: check.replace('chip=$(uname -m)\n', 'chip=$(uname -m)\nmacos=$(sw_vers -productVersion)\n').replace('echo "Chip: $chip"\n', 'echo "Chip: $chip"\necho "macOS: $macos"\n') }],
  },
  quiz: [
    { q: 'What is ROS 2?', a: [['An operating system that replaces macOS.', 'The name is misleading. You keep your normal operating system, and ROS 2 runs on top of it.'], ['Tools and libraries that let small robot programs work together.', 'Yes. You write the small programs, and ROS 2 gives them a shared way to talk.', 1], ['A programming language for robots.', 'You write ROS 2 programs in ordinary Python or C++.']] },
    { q: 'The program that shows the robot’s face crashes. The robot is built with ROS 2. What happens to the wheels?', a: [['They keep working, because they are a separate program.', 'Yes. That is one of the main reasons to split a robot into nodes.', 1], ['They stop, because ROS 2 stops when any node crashes.', 'Nodes are separate programs. One crash does not stop the others.'], ['They stop, because the central ROS 2 computer has failed.', 'There is no central computer. Nodes talk to each other directly.']] },
    { q: 'Why does this course start with Docker?', a: [['Because ROS 2 cannot run without it.', 'ROS 2 runs directly on Ubuntu Linux. Docker is how you get Ubuntu on a Mac.'], ['Because it gives your Mac the Linux system that ROS 2 is made for.', 'Yes. It is also how many teams deliver robot software.', 1], ['Because it makes 3D graphics faster.', 'It is the other way round: 3D graphics are the slow part of Docker on a Mac.']] },
  ],
  sources: [['ROS 2 Jazzy documentation', 'https://docs.ros.org/en/jazzy/index.html'], ['Supported platforms, REP 2000', 'https://www.ros.org/reps/rep-2000.html'], ['Official ros image (Docker Hub)', 'https://hub.docker.com/_/ros'], ['OrbStack documentation', 'https://docs.orbstack.dev/']],
  cheat: { title: 'Check your setup', rows: [['docker info', 'Is Docker running? Prints details, or an error', 'mac'], ['docker system df', 'How much disk space Docker uses', 'mac']] },
};

const NAMES = ['camera', 'wheels', 'screen', 'map', 'arm', 'voice'];
SCENES.whatisros = Story({
  label: 'Several robot programs, each connected once to ROS 2. When one stops, the others keep working.',
  size: { wide: [960, 330], narrow: [360, 300] }, codeLang: 'bash', codeTitle: 'What you type or write',
  params: [{ id: 'n', label: 'Programs in the robot', min: 3, max: 6, step: 1, value: 4, format: (v) => `${v}` }],
  code: (p, broken) => broken
    ? ['# Code you have to write yourself, one for each pair', ...NAMES.slice(0, p.n).flatMap((a, i) => NAMES.slice(i + 1, p.n).map((b) => `${a}_talks_to_${b}.py`))]
    : ['# Each program starts on its own', ...NAMES.slice(0, p.n).map((x) => `ros2 run my_robot ${x}`), '', '# See who is running', 'ros2 node list'],
  build(p, broken, narrow) {
    const n = p.n, W = narrow ? 360 : 960, gap = narrow ? 5 : 24, w = (W - gap * (n + 1)) / n, y = narrow ? 14 : 24, h = narrow ? 58 : 76;
    const x = (i) => gap + i * (w + gap), mid = (i) => x(i) + w / 2, by = narrow ? 200 : 214, bh = narrow ? 52 : 60, note = narrow ? 280 : 306;
    const items = { band: { t: 'box', x: gap, y: by, w: W - gap * 2, h: bh, c: 'tp', title: narrow ? 'ROS 2: one shared way to talk' : 'ROS 2: one shared way for programs to talk', o: 0 }, count: { t: 'txt', big: 1, x: W / 2, y: note, text: '', o: 0 } };
    const start = [], join = [], pairs = n * (n - 1) / 2;
    for (let i = 0; i < n; i++) {
      items['b' + i] = { t: 'box', x: x(i), y, w, h, c: 'nd', title: NAMES[i], sub: narrow && n > 5 ? 'on' : 'running', o: 0 };
      start.push([i * 0.2, 'b' + i, { o: 1 }, 0.5]);
      if (!broken) { items['l' + i] = { t: 'line', c: 't', pts: [[mid(i), y + h], [mid(i), by]], o: 0 }; join.push([1 + i * 0.15, 'l' + i, { o: 1 }, 0.5]); }
    }
    if (broken) {
      let k = 0;
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++, k++) {
        const deep = y + h + 14 + k * ((by + bh - y - h - 20) / pairs), a = mid(i) + (j - i - n / 2) * w * 0.12, b = mid(j) - (j - i - n / 2) * w * 0.12;
        items['p' + k] = { t: 'line', c: 'bad', pts: [[a, y + h], [a, deep], [b, deep], [b, y + h]], o: 0 };
        join.push([0.4 + k * 0.12, 'p' + k, { o: 1 }, 0.4]);
      }
      return { items, breakAt: 1, live: 1, steps: [
        { len: 4, hot: [0], text: 'The same robot, but without ROS 2. Each program still does one job.', do: start },
        { len: 6, hot: [...Array(pairs)].map((_, i) => i + 1), text: `Now every pair of programs needs its own private way to talk. ${n} programs need ${pairs} separate links, and you have to write and fix all of them.`, do: [...join, [1, 'count', { text: `${pairs} links to write yourself`, c: 'bad', o: 1 }]] },
        { len: 6, hot: [0], text: 'Move the slider to add a program. The number of links grows much faster than the number of programs. Press Fix it to bring ROS 2 back.', do: [] },
      ] };
    }
    const tok = narrow ? 'photo' : 'picture', go = (id, to, s) => [[s, id, { y: by }, 0.7], [s + 0.8, id, { x: mid(to) }, 0.9], [s + 1.8, id, { y: y + h + 14 }, 0.7], [s + 2.6, id, { o: 0 }, 0.3]];
    for (const [id, i] of [['m1', 0], ['m2', 0], ['m3', 0]]) items[id] = { t: 'tok', x: mid(i), y: y + h + 14, text: tok, o: 0, w: narrow ? 42 : 72 };
    return { items, live: 1, steps: [
      { len: 5, hot: [...Array(n)].map((_, i) => i + 1), text: 'A robot is many small programs, each with one job. In ROS 2, each running program is called a node.', do: start },
      { len: 5, hot: [0], text: `Each node connects once, to ROS 2. ${n} programs need only ${n} connections. Move the slider to add more.`, do: [[0.2, 'band', { o: 1 }], ...join, [1.8, 'count', { text: `${n} connections, all the same kind`, o: 1 }]] },
      { len: 5.5, hot: [1], text: 'The camera shares a picture. Any program that wants it can have it, and the camera does not need to know who they are.', do: [[0.3, 'm1', { o: 1 }, 0.3], [0.3, 'm2', { o: 1 }, 0.3], ...go('m1', 1, 0.8), ...go('m2', 2, 0.8)] },
      { len: 6, hot: [3], text: 'The screen program crashes. The camera and the wheels carry on, because they are separate programs.', do: [[0.3, 'b2', { c: 'bad', sub: 'crashed' }], [0.3, 'l2', { o: 0.15 }], [1.4, 'm3', { o: 1 }, 0.3], ...go('m3', 1, 1.9)] },
      { len: 5.5, hot: [n + 3], text: 'The green bar is not a computer in the middle. It is a library inside every program, so there is no single part that can take the whole robot down.', do: [[0.3, 'b2', { c: 'nd', sub: narrow && n > 5 ? 'on' : 'running' }], [0.3, 'l2', { o: 1 }], [0.3, 'count', { text: 'No central computer' }]] },
    ] };
  },
});
}

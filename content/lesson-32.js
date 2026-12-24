{
const DIR = '~/robot_ws', dockerfile = `# Stage 1: the workshop. It has compilers and tools, and is thrown away afterwards.
FROM ros:jazzy AS workshop
WORKDIR /robot_ws

COPY src/robot_safety/package.xml src/robot_safety/
RUN apt-get update && rosdep install --from-paths src --ignore-src -y

COPY src/robot_safety src/robot_safety
RUN . /opt/ros/jazzy/setup.sh && colcon build --packages-select robot_safety

# Stage 2: what the robot gets.
FROM ros:jazzy-ros-core
RUN useradd --create-home robot
COPY docker/start.sh /start.sh
COPY --from=workshop /robot_ws/install /robot_ws/install

USER robot
STOPSIGNAL SIGINT
HEALTHCHECK --interval=10s --timeout=8s --start-period=20s --start-interval=2s \\
  CMD ["bash", "/start.sh", "ros2", "topic", "echo", "--once", "/cmd_vel"]
ENTRYPOINT ["bash", "/start.sh"]
CMD ["/robot_ws/install/robot_safety/lib/robot_safety/safety_stop"]
`, start = `#!/bin/bash
# Loads ROS 2 and the robot's own packages, then becomes the program you asked for.
set -e
source /opt/ros/jazzy/setup.bash
source /robot_ws/install/setup.bash
exec "$@"
`, ignore = `# Send only what the recipe needs. Everything else stays outside.
*
!src/robot_safety
!docker
**/__pycache__
`;
const notes = [
  ['# ', 'A comment for people.', 'Nothing breaks.'],
  ['FROM ros:jazzy AS', 'Begins the first stage, and calls it workshop. This image has compilers, colcon and rosdep.', 'There are no tools to build with.'],
  ['WORKDIR', 'The folder in which everything happens.', 'The files land in the top folder, among those of the system.'],
  ['COPY src/robot_safety/package.xml', 'Copies only the list of what the package needs. It rarely changes, so the slow next step can be used again.', 'rosdep has no list to read.'], ['COPY src/robot_safety_cpp/package.xml', 'Copies only the list of what the package needs. It rarely changes, so the slow next step can be used again.', 'rosdep has no list to read.'],
  ['RUN apt-get', 'Installs what is on the list. This is the slow step, because it downloads.', 'The build stops as soon as a library is missing.'],
  ['COPY src', 'Now the code itself. It changes all the time, so it comes as late as possible.', 'There is nothing to build.'],
  ['RUN . /opt', 'Loads ROS 2, and builds your package. The dot is the short form of source. The simple shell of Docker only knows this one.', 'There is no finished program.'],
  ['FROM ros:jazzy-ros-core', 'Begins the second stage, from a much smaller image. Everything from the workshop is gone, unless you fetch it.', 'The robot gets compilers and tools that it never uses.'],
  ['RUN useradd', 'Creates a user called robot, who is not allowed to do everything.', 'The line USER further down fails.'],
  ['COPY docker/start.sh', 'The small script that loads ROS 2 first.', 'The container does not start, because its first program is missing.'],
  ['COPY --from=workshop', 'Fetches the finished programs from the first stage, and nothing else.', 'The image has no robot program in it.'],
  ['USER', 'From here on, everything runs as this user.', 'The program runs as root, the user who may do everything. If somebody breaks in, they can do everything as well.'],
  ['STOPSIGNAL', 'docker stop then sends the same signal as Ctrl+C.', 'ROS 2 programs still stop, but with an error in the log.'],
  ['HEALTHCHECK', 'Asks every 10 seconds: are you all right? For the first 20 seconds, it asks more often and is patient.', 'Docker only knows that the program is running, and not whether it is working. A program that hangs looks healthy.'],
  ['CMD ["bash", "/start.sh", "ros2", "topic"', 'The question itself: does a message arrive on /cmd_vel? Your node always sends, even if it is only 0. This line belongs to HEALTHCHECK.', 'HEALTHCHECK does not know what to ask.'],
  ['ENTRYPOINT', 'Runs first, whatever program comes afterwards.', 'The program does not find ROS 2.'],
  ['CMD ["/robot_ws', 'The program to start, if you do not name another one. It is the program itself, and not ros2 run. The reason comes further down, under the errors.', 'The container starts, does nothing, and ends.'],
];
LESSONS[32] = {
  goal: 'By the end, you will pack your safety node into an image that contains only what a robot needs, starts by itself, and says whether it is healthy.',
  minutes: 75,
  needs: 'You need Lessons 2 and 31.',
  words: ['image', 'layer', 'Dockerfile', 'container', 'health check', 'rosdep'],
  scene: 'layers', whenTitle: 'Build an image for the robot when',
  sceneNote: 'The slider chooses what you change before you build again.',
  problem: `<p>Your image from Lesson 3 is a complete workshop: Gazebo, RViz, a desktop, compilers. It is more than 6 GB large. The computer on your robot is small, and its Wi-Fi is slow. It needs <strong>one small program</strong>, and not the workshop.</p>
    <p>And there is a second annoyance. You change one line of code, build the image again, and wait for minutes, because everything is installed anew.</p>`,
  analogy: `<p>A carpenter builds a chair in the workshop. The customer gets the chair, and not the saw, the glue and the sawdust. This is called a <strong>multi-stage build</strong>: one stage to build in, and one that you deliver.</p>
    <p>And the carpenter works in the right order. The glue takes a day to dry. So they glue first, and choose the colour last. If the customer wants another colour, only the last step has to be done again. In Docker, each step is a <strong>layer</strong>, and finished layers are kept.</p>`,
  breaks: 'A carpenter sees that a leg is still fine, although the seat has changed. Docker does not look so closely. As soon as one layer has changed, it does all the later ones again, even if they have nothing to do with it. That is why the order matters so much.',
  use: ['The software has to run on another computer: on a robot, or in the cloud.', 'You want to know exactly what is running there, and be able to go back.', 'Several robots should be exactly the same.'],
  avoid: ['You are writing and trying things out. For that, your large container with the shared folder is better, because it needs no new image after each change.', 'The computer on the robot is tiny, such as a microcontroller. It has no Linux, so it cannot run Docker.'],
  mistake: 'Many beginners write <code>COPY . .</code> at the top of the Dockerfile. It works. But now every changed letter makes all the later layers invalid, and everything is installed again. <strong>What rarely changes comes first, and what often changes comes last.</strong>',
  tree: ROS.both((l) => [
    [0, 'robot_ws/', '', 'Docker builds from here, so the recipe is at the top.'],
    [1, 'Dockerfile', 'new', 'The recipe for the image on the robot.'],
    [1, '.dockerignore', 'new', 'What Docker does not get to see. It works like .gitignore.'],
    [1, 'docker/start.sh', 'new', 'The first program in the container. It loads ROS 2.'],
    [1, `src/robot_safety${l === 'cpp' ? '_cpp' : ''}/`, '', 'The package from Lesson 31.'],
  ]),
  patternNote: 'Two stages: the first one builds, and the second one takes only the result.',
  skeleton: { lang: 'docker', label: 'A multi-stage build', code: `FROM BIG_IMAGE_WITH_TOOLS AS workshop
COPY LIST_OF_WHAT_IS_NEEDED .
RUN INSTALL_IT
COPY CODE .
RUN BUILD_IT

FROM SMALL_IMAGE
COPY --from=workshop RESULT .
CMD ["PROGRAM"]
` },
  codeNote: 'This image is not the one from Lesson 3. That one stays your workshop. This one is called robot-app, and it is for the robot.',
  files: ROS.both((l) => [
    { path: `${DIR}/Dockerfile`, lang: 'docker', role: 'The recipe', code: ROS.safety(dockerfile)[l], notes },
    { path: `${DIR}/docker/start.sh`, lang: 'bash', role: 'Loads ROS 2', code: start, notes: [
      ['#!/bin/bash', 'Says that bash should read this file.', 'Nothing here, because the Dockerfile already says bash.'], ['# ', 'A comment for people.', 'Nothing breaks.'], ['set -e', 'Stops if something fails.', 'The program starts without ROS 2, and the error is harder to understand.'],
      ['source /opt', 'Loads ROS 2.', 'The program does not find the libraries of ROS 2.'], ['source /robot_ws', 'Loads your packages.', 'ros2 does not find your package.'],
      ['exec "$@"', 'Turns into the program that you asked for. "$@" stands for all the words that come after start.sh.', 'bash stays in between, and the signal to stop never reaches your program.'],
    ] },
    { path: `${DIR}/.dockerignore`, lang: 'ini', role: 'What stays outside', code: ROS.safety(ignore)[l], notes: [
      ['# ', 'A comment for people.', 'Nothing breaks.'], ['*', 'Leave out everything.', 'Docker reads the whole workspace each time, with build, log and perhaps your secrets.'], ['!src', 'Except this package.', 'COPY does not find the package.'], ['!docker', 'And except this folder.', 'COPY does not find start.sh.'], ['**/__pycache__', 'But leave out the leftovers of Python, wherever they are.', 'The layer counts as changed, although you have changed nothing.'],
    ] },
  ]),
  run: [
    { where: 'mac', say: 'Create the folder and the files, paste in the code, and save. In Finder, files that begin with a dot are hidden. In your editor, you can see them.', cmd: 'cd ~/robot_ws\nmkdir -p docker\ntouch Dockerfile .dockerignore docker/start.sh' },
    { where: 'mac', say: 'Build the image. The first time, it has to download the two images from which it starts.', cmd: 'docker build -t robot-app .' },
    { where: 'mac', say: 'Build it once more, without any change.', cmd: 'docker build -t robot-app .', out: '…\n => CACHED [workshop 3/6] COPY src/robot_safety/package.xml src/robot_safety/\n => CACHED [workshop 4/6] RUN apt-get update && rosdep install …\n…', note: 'CACHED means: nothing has changed, so Docker takes the finished layer. It takes about a second.' },
    { where: 'mac', say: 'Compare the sizes.', cmd: 'docker images robot-app\ndocker images robot-desktop', note: 'In our test, robot-app had 737 MB, and robot-desktop 6.35 GB. Most of the smaller one is ROS 2 itself. Your own part is less than 1 MB.' },
    { where: 'mac', say: 'Start it. --init and -it are not needed, because the program does not talk to you.', cmd: 'docker run -d --name safety-test robot-app\nsleep 8\ndocker ps --filter name=safety-test', out: 'CONTAINER ID   IMAGE       …   STATUS                    …   NAMES\n3f1c…          robot-app   …   Up 8 seconds (healthy)    …   safety-test', note: 'If it says “health: starting”, wait a few seconds, and look again.' },
    { where: 'mac', say: 'Who is running in there, and what does it send? docker exec does not go through start.sh by itself, so you have to call it.', cmd: 'docker exec safety-test id\ndocker exec safety-test bash /start.sh ros2 topic echo --once /cmd_vel --field twist.linear', out: 'uid=1001(robot) gid=1001(robot) groups=1001(robot)\nx: 0.0\ny: 0.0\nz: 0.0\n---', note: 'It sends 0, because nobody has a wish, and it sees nothing. That is what it should do.' },
    { where: 'mac', say: 'Stop it, and remove this test container. There is nothing in it that you need.', cmd: 'docker stop safety-test\ndocker rm safety-test' },
  ],
  errors: [
    { msg: 'docker stop takes 10 seconds', cause: 'The program does not hear the signal to stop. After 10 seconds, Docker switches it off by force. This happens when something stands between Docker and your program, such as <code>ros2 run</code> or a shell. We measured it: with ros2 run it took 10 seconds, and without it less than one.', fix: ROS.safety('CMD ["/robot_ws/install/robot_safety/lib/robot_safety/safety_stop"]'), lang: 'docker', label: 'Start the program itself', then: 'On a robot, this matters. A program that is switched off by force cannot stop the wheels first.' },
    { msg: 'failed to compute cache key: … "/src/…": not found', cause: 'COPY does not find the file. Either the path is wrong, or .dockerignore leaves it out.', fix: 'cat ~/robot_ws/.dockerignore', where: 'mac', then: 'The lines with ! are the exceptions. Your package has to be there.' },
    { msg: 'exec format error', cause: 'The image was built for another kind of processor. Your Mac has arm64, like a Raspberry Pi. Many PCs have amd64.', fix: 'docker image inspect robot-app --format "{{.Architecture}}"', where: 'mac', then: 'If the robot has a PC inside, build with docker build --platform linux/amd64. That is slow on a Mac. In Lesson 35, GitHub does it for you.' },
  ],
  exercise: {
    task: 'A robot stands in front of you. Which version is on it? Give the image a build argument called <code>VERSION</code>, with <code>dev</code> as the default, and keep it in the variable <code>ROBOT_VERSION</code>. Put it in a place where a new number does <strong>not</strong> make Docker install everything again.',
    check: 'cd ~/robot_ws\ndocker build -t robot-app --build-arg VERSION=v0.9.0 .\ndocker run --rm robot-app printenv ROBOT_VERSION', where: 'mac', expect: 'v0.9.0',
    hints: ['ARG VERSION=dev creates an argument that only exists while building.', 'ENV ROBOT_VERSION=$VERSION keeps it for later, when the container is running.', 'The number changes with each version, so it belongs near the end, after all the COPY lines of the second stage.'],
    solution: ROS.both((l) => [{ path: `${DIR}/Dockerfile`, lang: 'docker', code: ROS.safety(dockerfile)[l].replace('\nUSER robot\n', '\nARG VERSION=dev\nENV ROBOT_VERSION=$VERSION\n\nUSER robot\n') }]),
  },
  quiz: [
    { q: 'You change one line in your Python or C++ file. Which layers does Docker build again?', a: [['All of them.', 'Only if you put COPY for the code at the very top.'], ['Only the one with the code.', 'Everything after it is done again as well.'], ['The one with the code, and all that come after it.', 'Yes. The slow installation comes before it, so it is kept.', 1]] },
    { q: 'Where are the compilers in the finished image?', a: [['In a hidden folder.', 'They are not there at all.'], ['Nowhere. They stayed in the first stage.', 'Yes. Only what COPY --from fetches gets into the second stage.', 1], ['Docker deletes them at the end.', 'Deleting would not help. An earlier layer would still contain them.']] },
    { q: 'The program is running, but it hangs, and sends nothing any more. What does Docker say without a health check?', a: [['Up', 'Yes. Docker only sees that the program exists. It does not know what it should be doing.', 1], ['Unhealthy', 'It can only say so if you have told it what healthy means.'], ['Exited', 'The program has not ended. It is only stuck.']] },
  ],
  sources: [['Multi-stage builds (Docker docs)', 'https://docs.docker.com/build/building/multi-stage/'], ['How Docker uses layers again (Docker docs)', 'https://docs.docker.com/build/cache/'], ['Dockerfile reference, also for HEALTHCHECK and STOPSIGNAL', 'https://docs.docker.com/reference/dockerfile/'], ['The official ROS images', 'https://hub.docker.com/_/ros']],
  cheat: { title: 'Images for the robot', rows: [['docker build -t robot-app .', 'Build the image', 'mac'], ['docker history IMAGE', 'Which layer is how large?', 'mac'], ['docker run -d --name NAME IMAGE', 'Start it in the background', 'mac'], ['docker logs NAME', 'What has it printed?', 'mac']] },
};

const WHAT = ['', 'The code', 'package.xml', 'The base image'];
SCENES.layers = Story({
  label: 'A stack of image layers. After a change, one layer and all layers above it are built again, and the time adds up.',
  size: { wide: [960, 420], narrow: [360, 580] }, codeLang: 'docker', codeTitle: 'The first stage of the Dockerfile',
  params: [{ id: 'w', label: 'You change', min: 1, max: 3, step: 1, value: 1, format: (v) => WHAT[v] }],
  code: (p, broken) => broken ? ['FROM ros:jazzy AS workshop', 'COPY . .', 'RUN apt-get update && rosdep install ...', 'RUN colcon build ...'] : ['FROM ros:jazzy AS workshop', 'COPY src/robot_safety/package.xml ...', 'RUN apt-get update && rosdep install ...', 'COPY src/robot_safety ...', 'RUN colcon build ...'],
  build(p, broken, narrow) {
    const box = (r, more) => ({ t: 'box', x: r[0], y: r[1], w: r[2], h: r[3], ...more });
    const L = broken ? [['Base image', 20], ['COPY everything', 1], ['Install', 40], ['Build', 6]] : [['Base image', 20], ['COPY package.xml', 1], ['Install', 40], ['COPY the code', 1], ['Build', 6]];
    const first = p.w === 3 ? 0 : broken || p.w === 2 ? 1 : 3, n = L.length, total = L.slice(first).reduce((a, l) => a + l[1], 0), all = L.reduce((a, l) => a + l[1], 0);
    const w = narrow ? 230 : 380, x = narrow ? 10 : 40, h = narrow ? 50 : 56, bottom = narrow ? 350 : 392, Y = (i) => bottom - (i + 1) * (h + 8) + 8;
    const items = {}; L.forEach(([title], i) => { items['l' + i] = box([x, Y(i), w, h], { title, sub: 'finished', c: 'nd' }); items['s' + i] = { t: 'txt', x: x + w + 14, y: Y(i) + h / 2 + 5, a: 'start', text: '' }; });
    items.ch = box(narrow ? [10, 372, 340, 56] : [620, 50, 310, 70], { title: WHAT[p.w], sub: 'you change something here', c: 'dim' });
    items.sum = box(narrow ? [10, 440, 340, 56] : [620, 160, 310, 70], { title: 'This build takes', sub: '?', c: 'dim' });
    items.note = { t: 'txt', big: 1, x: narrow ? 180 : 775, y: narrow ? 530 : 290, text: '' };
    items.ex = { t: 'txt', x: narrow ? 180 : 775, y: narrow ? 560 : 330, text: 'The seconds are examples' };
    const again = (i) => i >= first; let t = 0.4;
    const redo = L.map((l, i) => { if (!again(i)) return [[0.3, 'l' + i, { c: 'dim', sub: 'taken from the cache' }], [0.3, 's' + i, { text: '0 s' }]]; const d = Math.max(0.5, l[1] / 14), at = t; t += d; return [[at, 'l' + i, { c: 'on', sub: 'working …' }], [at + d, 'l' + i, { c: broken && i > 1 && p.w === 1 ? 'bad' : 'nd', sub: 'built again' }], [at + d, 's' + i, { text: l[1] + ' s' }]]; }).flat();
    const slow = broken && p.w === 1;
    return { items, live: 1, breakAt: 1, steps: [
      { len: 5, hot: [], text: `The image is finished. Each step of the recipe has left a layer, from bottom to top. Now you change something: ${['', 'your code', 'the list of what you need', 'the image you start from'][p.w]}.`, do: [[1, 'ch', { c: 'on' }]] },
      { len: Math.max(6, t + 1.6), hot: L.map((_, i) => i).filter(again), text: slow ? 'All files are copied in one step, before the installation. Docker only sees “something has changed”, and installs everything again, although the list is the same.' : first === 3 ? 'Docker goes from bottom to top. The first three layers are the same as before, so it takes them from its cache. Only the code and the build are new.' : first === 0 ? 'The lowest layer has changed. Everything else stands on it, so everything has to be built again.' : 'The list of what you need has changed. Docker has to install again, and everything above it follows.', do: [...redo, [t + 0.4, 'sum', { c: slow ? 'bad' : 'nd', sub: `${total} s instead of ${all} s` }]] },
      { len: 5.5, hot: slow ? [1] : first === 3 ? [1, 2, 3] : [], text: slow ? 'You pay for the installation after every single change of the code. Copy the list first, install, and copy the code only afterwards.' : first === 3 ? 'You change the code a hundred times a day, and the list once a month. So the order of this recipe saves you the slow step almost every time.' : 'This is slow, but it rarely happens. What often changes stands as high as possible.', do: [[0.4, 'note', slow ? { text: 'The wrong order', c: 'bad' } : { text: first === 3 ? 'Quick' : 'Slow, but rare', c: 'strong' }]] }] };
  },
});
}

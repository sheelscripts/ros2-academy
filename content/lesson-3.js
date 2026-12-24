{
const DIR = '~/robot_docker';
const dockerfile = String.raw`# Start from the official ROS 2 Jazzy image
FROM ros:jazzy

# Add RViz, Gazebo, and a small desktop you can open in a browser
RUN apt-get update && apt-get install -y --no-install-recommends \
    ros-jazzy-desktop \
    ros-jazzy-ros-gz \
    libgl1-mesa-dri \
    tigervnc-standalone-server \
    novnc \
    websockify \
    openbox \
    xterm \
    && rm -rf /var/lib/apt/lists/*

# Draw windows on screen number 1, using the processor instead of a graphics card
ENV DISPLAY=:1
ENV LIBGL_ALWAYS_SOFTWARE=1

# Load ROS 2, and your workspace if it exists, in every new terminal
RUN echo 'source /opt/ros/jazzy/setup.bash' >> /root/.bashrc
RUN echo '[ -f /robot_ws/install/setup.bash ] && source /robot_ws/install/setup.bash' >> /root/.bashrc

COPY start-desktop.sh /usr/local/bin/start-desktop.sh
WORKDIR /robot_ws
CMD ["bash", "/usr/local/bin/start-desktop.sh"]
`;
const start = String.raw`#!/bin/bash
set -e

# Remove leftovers from the last time this container ran
rm -f /tmp/.X1-lock /tmp/.X11-unix/X1

# A screen that exists only in memory
Xvnc :1 -geometry 1440x900 -depth 24 -SecurityTypes None -localhost yes &
until [ -S /tmp/.X11-unix/X1 ]; do sleep 0.2; done

# Window frames, so you can move and close windows
openbox &

# Show that screen as a web page on port 6080
exec websockify --web /usr/share/novnc 6080 localhost:5901
`;

LESSONS[3] = {
  goal: 'By the end, you will have a complete ROS 2 computer inside your Mac, with Gazebo and RViz windows in your browser.',
  minutes: 75,
  needs: 'You need Lesson 2 and about 10 GB of free space. The download takes 10 to 30 minutes, so start it before a break.',
  words: ['image', 'container', 'volume', 'VNC', 'workspace'],
  scene: 'desktop',
  sceneNote: 'Follow one picture from Gazebo to your browser. Real pictures travel much faster than this.',
  problem: `<p>ROS 2 runs in a container now, but a container has <strong>no screen</strong>. Type <code>rviz2</code> and it fails, because there is nowhere to draw a window. You need windows to see your robot: Gazebo shows a pretend world, and RViz shows what the robot believes about the world.</p>
    <p>You also do not want to install everything again tomorrow, or lose your code when a container is removed.</p>`,
  analogy: `<p>Imagine a robot working in a closed room. You cannot go in, so you put a camera in front of its screen and watch on a monitor in your office. You also run a long cable from your own keyboard and mouse into the room.</p>
    <p>The closed room is the container. The camera and cable are called VNC. Your monitor is a tab in your browser.</p>`,
  breaks: 'There is no real screen in the container at all. A program called Xvnc pretends to be one, and keeps the picture in memory. That is also why 3D is slow: there is no graphics card behind it, so the processor draws every dot.',
  whenTitle: 'Use this setup when',
  use: ['You learn ROS 2 on a Mac, as in this course.', 'You want to open RViz or Gazebo without a Linux computer.', 'You want the same setup on another computer. Copy two files and build.'],
  avoid: ['Your simulation has large, detailed worlds or several cameras. A Linux computer with a graphics card does better.', 'You only run nodes without windows. The plain ros:jazzy image is smaller and starts the same way.', 'You want to reach the desktop from another computer. This setup has no password, so it is only safe on your own Mac.'],
  mistake: 'Many guides tell you to publish the port with <code>-p 6080:6080</code>. That lets every device on your network open the desktop and control it. Put <code>127.0.0.1:</code> in front, as this lesson does. It means “only this computer”.',
  tree: [
    [0, 'robot_docker/', 'new', 'The recipe for your robot computer. You rarely change it.'],
    [1, 'Dockerfile', 'new', 'Lists everything to install.'],
    [1, 'start-desktop.sh', 'new', 'Runs each time the container starts. It starts the pretend screen.'],
    [0, 'robot_ws/', 'new', 'Your workspace: all your robot code for the rest of the course. The container sees it as /robot_ws.'],
    [1, 'src/', 'new', 'Your packages go here, from Lesson 7 on.'],
  ],
  patternNote: 'This is the command that creates a container from your image. You use it once, and after that you start and stop the same container.',
  skeleton: { lang: 'bash', label: 'docker run pattern', code: `docker run -d \\
  --name CONTAINER_NAME \\
  -p 127.0.0.1:PORT_ON_MAC:PORT_INSIDE \\
  -v FOLDER_ON_MAC:FOLDER_INSIDE \\
  IMAGE_NAME
` },
  codeNote: 'A backslash \\ at the end of a line means “this command continues on the next line”.',
  files: [
    { path: `${DIR}/Dockerfile`, lang: 'docker', role: 'The recipe', code: dockerfile, notes: [
      ['# ', 'A comment for people.', 'Nothing breaks.'],
      ['FROM ros:jazzy', 'Starts from the official image, which already has Ubuntu 24.04 and ROS 2 Jazzy.', 'You would have to install ROS 2 yourself.'],
      ['RUN apt-get', 'Runs a command while building. apt-get is the app store of Ubuntu: update refreshes the list, and install -y installs without asking.', 'None of the programs below are installed.'],
      ['ros-jazzy-desktop', 'RViz, demo programs and other tools for people with a screen.', 'rviz2: command not found.'],
      ['ros-jazzy-ros-gz', 'Gazebo Harmonic, and the bridge that connects it to ROS 2.', 'gz: command not found.'],
      ['libgl1-mesa-dri', 'Draws 3D pictures using the processor.', 'Gazebo and RViz may fail to open a 3D window.'],
      ['tigervnc-standalone-server', 'The pretend screen, Xvnc.', 'The container stops right after it starts.'],
      ['novnc', 'The web page that shows the screen in your browser.', 'The browser says “404 not found”.'],
      ['websockify', 'Carries the picture between the pretend screen and the web page.', 'The container stops, because the last command in start-desktop.sh does not exist.'],
      ['openbox', 'Adds frames to windows, so you can move and close them.', 'Windows open in the corner, and you cannot move them.'],
      ['xterm', 'A simple terminal inside the desktop.', 'Nothing important. It is handy when you right-click the desktop.'],
      ['&& rm -rf', 'Deletes the downloaded lists after installing. && means “if that worked, then”.', 'The image works, but is larger than it needs to be.'],
      ['ENV DISPLAY', 'Tells every program which screen to draw on.', 'Programs say “could not connect to display”.'],
      ['ENV LIBGL', 'Tells 3D programs to use the processor.', 'Some 3D programs look for a graphics card first, and may show warnings or fail.'],
      ["RUN echo 'source", 'Adds a line to .bashrc, a file that runs whenever you open a terminal in the container. This one loads ROS 2.', 'You have to type the source command in every new terminal.'],
      ["RUN echo '[ -f", 'Does the same for your own packages, but only if you have built some.', 'ros2 run does not find your packages until you source them yourself.'],
      ['COPY', 'Copies your start script into the image.', 'The container stops, because there is no script to run.'],
      ['WORKDIR', 'New terminals start in your workspace.', 'You start in the top folder, and have to type cd /robot_ws.'],
      ['CMD', 'What to run when the container starts: the desktop.', 'The container runs a plain shell and stops immediately.'],
    ] },
    { path: `${DIR}/start-desktop.sh`, lang: 'bash', role: 'Starts the desktop', code: start, notes: [
      ['#!/bin/bash', 'Says that bash should read this file.', 'Nothing here, because the Dockerfile already says bash.'],
      ['set -e', 'Stops if a command fails.', 'Errors get hidden, and you see only an empty web page.'],
      ['# ', 'A comment for people.', 'Nothing breaks.'],
      ['rm -f', 'Deletes two marker files from the last run. They only say “screen 1 is in use”.', 'The desktop starts the first time, but may not after a restart.'],
      ['Xvnc', 'Starts pretend screen number 1, 1440 by 900 dots. It has no password, and accepts connections only from inside the container. & means “keep running in the background”.', 'There is no screen, so the next line waits forever.'],
      ['until', 'Waits until the screen is ready, checking five times a second.', 'openbox may start too early and fail.'],
      ['openbox', 'Starts the program that draws window frames.', 'You cannot move windows.'],
      ['exec', 'Starts the web page on port 6080 and keeps running, which keeps the container alive. 5901 is where Xvnc listens for screen 1.', 'The script ends, so the container stops.'],
    ] },
  ],
  run: [
    { where: 'mac', say: 'Make the folders and the two files, then paste in the code and save.', cmd: `mkdir -p ${DIR} ~/robot_ws/src\ncd ${DIR}\ntouch Dockerfile start-desktop.sh\nopen -e Dockerfile start-desktop.sh` },
    { where: 'mac', say: 'Build the image. This is the long one.', cmd: `cd ${DIR}\ndocker build -t robot-desktop .`, note: 'If it stops halfway because of a network problem, run it again.' },
    { where: 'mac', say: 'Create your robot computer. It is called robot-course, and you will use it in every later lesson.', cmd: 'docker run -d \\\n  --name robot-course \\\n  -p 127.0.0.1:6090:6080 \\\n  -v ~/robot_ws:/robot_ws \\\n  robot-desktop', note: 'The Mac side of the port is 6090 because 6080 is often taken by other robot desktops.' },
    { where: 'edit', say: 'Open <a href="http://localhost:6090/vnc.html?autoconnect=true&resize=scale" target="_blank" rel="noopener">localhost:6090/vnc.html?autoconnect=true&amp;resize=scale</a> in your browser. You see an empty grey or black screen. That is the desktop, waiting for a window.' },
    { where: 'mac', say: 'Step inside the container. Your prompt changes to something like root@4f2a:/robot_ws#.', cmd: 'docker exec -it robot-course bash' },
    { where: 'box', say: 'Check ROS 2 with two demo programs. The & runs the first one in the background.', cmd: 'ros2 run demo_nodes_cpp talker &\nros2 run demo_nodes_py listener', out: "[INFO] [time] [talker]: Publishing: 'Hello World: 1'\n[INFO] [time] [listener]: I heard: [Hello World: 1]", note: 'Press Ctrl+C to stop the listener, then type kill %1 to stop the talker.' },
    { where: 'box', say: 'Open RViz and look at the browser tab. Press Ctrl+C in the terminal to close it.', cmd: 'rviz2' },
    { where: 'box', say: 'Open Gazebo with a few simple shapes. The first start can take a minute.', cmd: 'gz sim shapes.sdf', note: 'Drag with the left mouse button to move the view, and scroll to zoom. Slow is normal here.' },
    { where: 'mac', say: 'Finished for today? Type exit, then stop the container. Next time, start it again. Your code in ~/robot_ws stays on your Mac.', cmd: 'docker stop robot-course\ndocker start robot-course' },
  ],
  errors: [
    { msg: 'port is already allocated', cause: 'Another program on your Mac already uses port 6090. Docker has created the container, but could not start it.', fix: 'docker rm robot-course', where: 'mac', then: 'This is safe, because the container never started. Then repeat the docker run command with a different first number, such as 6091, and use that number in the browser.' },
    { msg: 'could not connect to display', cause: 'The program does not know about the pretend screen, or the screen is not running.', fix: 'echo $DISPLAY\nls /tmp/.X11-unix', then: 'You want to see :1 and X1. If X1 is missing, type exit and run docker restart robot-course.' },
    { msg: 'The container name "/robot-course" is already in use', cause: 'You already made the container. docker run creates a new one, and docker start wakes the one you have.', fix: 'docker start robot-course', where: 'mac' },
  ],
  exercise: {
    task: 'Make the desktop larger, 1600 by 1000, and add the small program <code>tree</code>, which draws your folders as a tree. Then rebuild, and replace the old container with a new one. Docker repeats only the steps from your first change on, so leave the long install step alone.',
    check: `cd ${DIR}\ndocker build -t robot-desktop .\ndocker stop robot-course\ndocker rm robot-course\ndocker run -d --name robot-course -p 127.0.0.1:6090:6080 -v ~/robot_ws:/robot_ws robot-desktop\ndocker exec robot-course tree --version`, where: 'mac', expect: 'tree v2.1.1 © 1996 - 2023 by Steve Baker, Thomas Moore, Francesc Rocher, Florian Sesser, Kyosuke Tokoro',
    checkNote: 'Check your answer. Removing the container is safe here: your code is in ~/robot_ws on your Mac.',
    hints: ['One change belongs in each file.', 'Write a new RUN line below the long one. If you add tree to the long one, it works too, but Docker downloads everything again.', 'The screen size is part of the line that starts Xvnc.'],
    solution: [
      { path: `${DIR}/Dockerfile`, lang: 'docker', code: dockerfile.replace('# Draw windows', '# Small extras, in their own step so that rebuilding stays quick\nRUN apt-get update && apt-get install -y tree\n\n# Draw windows') },
      { path: `${DIR}/start-desktop.sh`, lang: 'bash', code: start.replace('1440x900', '1600x1000') },
    ],
  },
  quiz: [
    { q: 'What does -v ~/robot_ws:/robot_ws do?', a: [['It copies the folder into the container once.', 'It is not a copy. Both sides see the same files, all the time.'], ['It shares the folder, so your code stays on your Mac even if the container is removed.', 'Yes. You edit on the Mac, and the container sees the change at once.', 1], ['It sets the version of ROS 2.', 'The version comes from the image, in the FROM line.']] },
    { q: 'Tomorrow you want to continue. Which command do you use?', a: [['docker run', 'docker run tries to make a second container, and complains that the name is taken.'], ['docker build', 'You only build again when the Dockerfile or start script changes.'], ['docker start robot-course', 'Yes. It wakes the container you already have.', 1]] },
    { q: 'Gazebo is slow on your Mac. Why?', a: [['Because the processor draws the 3D pictures instead of a graphics card.', 'Yes. Small worlds are fine for learning. For big ones, use a Linux computer.', 1], ['Because ROS 2 is slow.', 'ROS 2 messages take very little time. The drawing is the slow part.'], ['Because the browser downloads Gazebo each time.', 'Gazebo is installed in the image. The browser only shows its picture.']] },
  ],
  sources: [['Official ros image (Docker Hub)', 'https://hub.docker.com/_/ros'], ['Install Gazebo with ROS', 'https://gazebosim.org/docs/harmonic/ros_installation/'], ['noVNC', 'https://novnc.com/'], ['Publishing ports safely (Docker docs)', 'https://docs.docker.com/engine/network/port-publishing/']],
  cheat: { title: 'Your robot computer', rows: [['docker start robot-course', 'Start it', 'mac'], ['docker exec -it robot-course bash', 'Open a terminal inside. Repeat for more terminals', 'mac'], ['docker stop robot-course', 'Stop it', 'mac'], ['rviz2', 'Open RViz in the browser desktop, localhost:6090/vnc.html'], ['gz sim shapes.sdf', 'Open Gazebo with a sample world']] },
};

SCENES.desktop = Story({
  label: 'Gazebo draws on a pretend screen inside the container. The picture travels through a port to a browser on the Mac, and clicks travel back.',
  size: { wide: [960, 340], narrow: [360, 470] }, codeLang: 'bash', codeTitle: 'The commands behind it',
  params: [{ id: 'n', label: 'Pictures per second', min: 1, max: 5, step: 1, value: 2, format: (v) => `${v}` }],
  code: (p, broken) => ['Xvnc :1 -geometry 1440x900 &', 'openbox &', 'websockify --web /usr/share/novnc 6080 localhost:5901', '', broken ? 'docker run -d --name robot-course robot-desktop' : 'docker run -d --name robot-course -p 127.0.0.1:6090:6080 robot-desktop', 'gz sim shapes.sdf'],
  build(p, broken, narrow) {
    const items = narrow ? {
      room: { t: 'box', under: 1, x: 6, y: 6, w: 348, h: 306, c: 'open', a: 'start', title: 'Container (Linux)', top: 1 },
      gz: { t: 'box', x: 80, y: 40, w: 200, h: 56, title: 'Gazebo', sub: 'draws a picture', c: 'nd', o: 0 },
      scr: { t: 'box', x: 80, y: 136, w: 200, h: 56, title: 'Pretend screen :1', sub: 'Xvnc', o: 0 },
      web: { t: 'box', x: 80, y: 232, w: 200, h: 56, title: 'Web page', sub: 'port 6080', o: 0 },
      mac: { t: 'box', x: 60, y: 376, w: 240, h: 64, title: 'Browser on your Mac', sub: 'localhost:6090', c: 'on', o: 0 },
      l1: { t: 'line', pts: [[180, 96], [180, 136]], o: 0 }, l2: { t: 'line', pts: [[180, 192], [180, 232]], o: 0 }, l3: { t: 'line', c: broken ? 'bad' : '', pts: [[180, 288], [180, 376]], o: 0 },
    } : {
      room: { t: 'box', under: 1, x: 10, y: 10, w: 664, h: 262, c: 'open', a: 'start', title: 'Container (Linux)', top: 1 },
      gz: { t: 'box', x: 34, y: 100, w: 150, h: 84, title: 'Gazebo', sub: 'draws a picture', c: 'nd', o: 0 },
      scr: { t: 'box', x: 254, y: 100, w: 176, h: 84, title: 'Pretend screen :1', sub: 'Xvnc', o: 0 },
      web: { t: 'box', x: 500, y: 100, w: 150, h: 84, title: 'Web page', sub: 'port 6080', o: 0 },
      mac: { t: 'box', x: 744, y: 88, w: 206, h: 108, title: 'Browser on your Mac', sub: 'localhost:6090', c: 'on', o: 0 },
      l1: { t: 'line', pts: [[184, 142], [254, 142]], o: 0 }, l2: { t: 'line', pts: [[430, 142], [500, 142]], o: 0 }, l3: { t: 'line', c: broken ? 'bad' : '', pts: [[650, 142], [744, 142]], o: 0 },
    };
    const spot = narrow ? [[180, 116], [180, 212], [180, 340]] : [[219, 142], [465, 142], [708, 142]];
    items.note = { t: 'txt', big: 1, x: narrow ? 180 : 480, y: narrow ? 460 : 316, text: '' };
    const trip = (id, s, text) => { items[id] = { t: 'tok', c: 'file', x: spot[0][0], y: spot[0][1], text, w: narrow ? 46 : 58, o: 0 }; return [[s, id, { o: 1 }, 0.2], [s + 0.5, id, { o: 0 }, 0.15], [s + 0.65, id, { x: spot[1][0], y: spot[1][1] }, 0.01], [s + 0.7, id, { o: 1 }, 0.15], [s + 1.2, id, { o: 0 }, 0.15], [s + 1.35, id, { x: spot[2][0], y: spot[2][1] }, 0.01], [s + 1.4, id, { o: 1 }, 0.15], [s + 1.95, id, { o: 0 }, 0.15]]; };
    const show = (...ids) => ids.map((id, i) => [0.4 + i * 0.5, id, { o: 1 }]);
    const first = trip('p0', 1.4, 'picture').slice(0, broken ? 5 : 8), stream = [];
    for (let i = 0; i < p.n * (broken ? 4 : 6); i++) stream.push(...trip('q' + i, 0.3 + i / p.n, `${i + 1}`).slice(0, broken ? 5 : 8));
    items.click = { t: 'tok', x: spot[2][0], y: spot[2][1], text: 'click', c: 'alarm', w: narrow ? 46 : 58, o: 0 };
    const back = [[0.5, 'click', { o: 1 }, 0.2], [1.2, 'click', { o: 0 }, 0.15], [1.4, 'click', { x: spot[1][0], y: spot[1][1] }, 0.01], [1.45, 'click', { o: 1 }, 0.15], [2.1, 'click', { o: 0 }, 0.15], [2.3, 'click', { x: spot[0][0], y: spot[0][1] }, 0.01], [2.35, 'click', { o: 1 }, 0.15], [3.1, 'click', { o: 0 }, 0.2]];
    const base = [
      { len: 4.5, hot: [0], text: 'A container has no monitor. Xvnc pretends to be one, and keeps the picture in memory.', do: show('scr') },
      { len: 4.5, hot: [2], text: 'websockify turns that screen into a web page, on port 6080 inside the container. A port is a numbered door for network traffic.', do: show('web', 'l2') },
      { len: 5, hot: [4], text: broken ? 'This time you forget -p. The door exists inside the container, but nothing connects it to your Mac.' : '-p connects door 6090 on your Mac to door 6080 in the container. 127.0.0.1 means that only your own Mac may use it.', do: show('mac', 'l3') },
      { len: 5, hot: [5], text: broken ? 'Gazebo runs and draws, and the web page has the picture. It cannot get out.' : 'Gazebo opens a window and draws on the pretend screen. The picture travels to your browser.', do: [...show('gz', 'l1'), ...first] },
    ];
    return { items, live: 5, breakAt: 2, steps: broken ? [...base, { len: 6, hot: [4], text: 'Gazebo keeps drawing, but the browser says that the site cannot be reached. The fix is to remove the container and run it again with -p.', do: [...stream, [0.4, 'mac', { c: 'bad', sub: 'cannot be reached' }], [0.4, 'note', { text: 'No open door', c: 'bad' }]] }] : [...base,
      { len: 4.5, hot: [2, 4], text: 'Your clicks and keys go the other way, through the same door.', do: back },
      { len: 8.5, hot: [5], text: 'This repeats many times each second. On a Mac the processor draws every picture, so a big world gives you fewer of them.', do: [...stream, [0.3, 'note', { text: `${p.n} pictures per second` }]] }] };
  },
});
}

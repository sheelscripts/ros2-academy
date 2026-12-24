{
const DIR = '~/robot_ws', compose = `services:
  safety:
    build: .
    image: robot-app
    environment:
      ROS_DOMAIN_ID: 42

  driver:
    image: robot-app
    pull_policy: never
    depends_on: [safety]
    environment:
      ROS_DOMAIN_ID: 42
    command: >
      ros2 topic pub -r 10 /cmd_vel_wanted geometry_msgs/msg/TwistStamped
      "{twist: {linear: {x: 0.4}}}"

  lidar:
    image: robot-app
    pull_policy: never
    depends_on: [safety]
    environment:
      ROS_DOMAIN_ID: 42
    command: >
      ros2 topic pub -r 10 /scan sensor_msgs/msg/LaserScan
      "{range_max: 8.0, ranges: [\${WALL:-5.0}]}"
`;
const T = '/cmd_vel_wanted';
LESSONS[33] = {
  goal: 'By the end, one command will start several containers that talk to each other over ROS 2, and you will know why nodes sometimes do not find each other.',
  minutes: 60,
  needs: 'You need Lesson 32.',
  words: ['Compose', 'container', 'discovery', 'domain ID', 'YAML', 'topic'],
  scene: 'compose', whenTitle: 'Use Compose when',
  sceneNote: 'The slider sets the distance that the pretend lidar reports.',
  problem: `<p>A robot is more than one program: safety, lidar, driver, camera. Each one gets its own container, so that you can replace one without touching the others. Soon you have five long <code>docker run</code> commands, and you have to type them in the right order, <strong>every time</strong>.</p>
    <p>And then the nodes do not see each other. Each one is running, there is no error, and still nothing arrives.</p>`,
  analogy: `<p>Compose is like the score for an orchestra. The score says who plays, and what. The conductor raises the baton once, and everybody begins. Without a score, you would have to go to each musician and explain their part.</p>
    <p>ROS 2 nodes are like people with walkie-talkies. There is no list of names. Each one calls “I am here!” into the room, and whoever hears it answers. This is called <strong>discovery</strong>. It only works if everybody is in the same building, and on the <strong>same channel</strong>. The channel is a number, the <strong>domain ID</strong>.</p>`,
  breaks: 'On a walkie-talkie, everybody hears everything. In ROS 2, only the calling is for everybody. After that, two nodes talk to each other directly, and only about the topics that both know. And a wall does not weaken the signal: either the network lets the calls through, or it does not.',
  use: ['Several containers belong together.', 'Somebody else should be able to start everything with one command.', 'You want to have the start commands in Git, and not only in your head.'],
  avoid: ['It is a single container that you start once. docker run is enough.', 'The programs always belong together and always change together. Then one container with a launch file is simpler.', 'You have to manage hundreds of computers. Compose only knows one. Lesson 37 shows what there is for more.'],
  mistake: 'Two people in the same office both use domain 0, because it is the default. Then one of them presses a key, and <strong>the other one’s robot drives off</strong>. Give each robot a number of its own. 0 to 101 are safe on every system.',
  tree: [
    [0, 'robot_ws/', '', 'Your workspace.'],
    [1, 'compose.yaml', 'new', 'The score: which containers, and with which settings.'],
    [1, 'Dockerfile', '', 'The recipe from Lesson 32. Compose uses it.'],
  ],
  patternNote: 'Each service is one container. Here is what docker run would have on its command line.',
  skeleton: { lang: 'yaml', label: 'A service in Compose', code: `services:
  NAME:
    image: IMAGE
    environment:
      ROS_DOMAIN_ID: NUMBER
    command: PROGRAM AND ITS WORDS
` },
  codeNote: 'There is no robot here, only its nerves. The driver always asks for 0.4 m/s. The lidar always sees the same distance. Both are ros2 topic pub from Lesson 20, so you do not have to write a node for them. For all three, the same image is enough, because it already contains ROS 2.',
  files: [{ path: `${DIR}/compose.yaml`, lang: 'yaml', role: 'Three containers', code: compose, notes: [
    ['services:', 'The list of containers begins.', 'Compose says that there are no services.'], ['safety:', 'The first one: your node. The name is also its address in the network.', 'There is nobody who brakes.'], ['build: .', 'If there is no image yet, build it with the Dockerfile in this folder.', 'You have to build it by hand first.'], ['image: robot-app', 'The name of the image.', 'Compose makes up a name for safety. The other two do not know what to start.'],
    ['environment:', 'Variables for this container.', 'There is no domain ID, so it uses 0.'], ['ROS_DOMAIN_ID', 'The channel. It has to be the same for all three.', 'This one uses 0, and the others do not hear it.'],
    ['driver:', 'The second one: pretends to be a person who wants to drive.', 'Nobody has a wish, so the speed stays 0.'], ['lidar:', 'The third one: pretends to be the lidar.', 'The node is blind, so the speed stays 0.'], ['pull_policy', 'Take the image that is here, and do not look for it on the internet.', 'Compose may ask Docker Hub for robot-app, and get an error, because it is only on your computer.'], ['depends_on', 'Start safety first. That is also how the image gets built first.', 'On the very first start, the image may not exist yet.'],
    ['command: >', 'What to run instead of the CMD in the Dockerfile. The > joins the following lines into one.', 'It starts a second safety node.'], ['ros2 topic pub -r 10 /cmd_vel_wanted', 'Sends ten times a second to this topic.', 'There is no command.'], ['"{twist', 'The message: 0.4 m/s forward.', 'It sends 0.'], ['ros2 topic pub -r 10 /scan', 'Sends ten times a second to this topic.', 'There is no command.'], ['"{range_max', 'A scan with a single ray, straight ahead. ${WALL:-5.0} means: take the variable WALL, and if there is none, 5.0.', 'It sends an empty scan.'],
  ] }],
  run: [
    { where: 'mac', say: 'Create the file, paste in the code, and save.', cmd: 'cd ~/robot_ws\ntouch compose.yaml' },
    { where: 'mac', say: 'Start all three. up creates and starts them, -d puts them into the background, and --wait waits until they are healthy.', cmd: 'docker compose up -d --wait', out: ' Container robot_ws-lidar-1   Healthy\n Container robot_ws-driver-1  Healthy\n Container robot_ws-safety-1  Healthy' },
    { where: 'mac', say: 'How are they?', cmd: 'docker compose ps' },
    { where: 'mac', say: 'What does your node send to the wheels? The way is free, so it lets the full wish through.', cmd: 'docker compose exec safety bash /start.sh \\\n  ros2 topic echo --once /cmd_vel --field twist.linear.x', out: '0.4\n---' },
    { where: 'mac', say: 'Now move the wall closer, to 65 cm. Compose notices that only the lidar has changed, and replaces only this container.', cmd: 'WALL=0.65 docker compose up -d --wait\ndocker compose exec safety bash /start.sh \\\n  ros2 topic echo --once /cmd_vel --field twist.linear.x', out: '0.1999999863760812\n---', note: 'Half the speed, halfway between 1.0 and 0.3. You know this number from the test in Lesson 31.' },
    { where: 'mac', say: 'Take away the lidar, and look again after a second.', cmd: 'docker compose stop lidar\ndocker compose exec safety bash /start.sh \\\n  ros2 topic echo --once /cmd_vel --field twist.linear.x', out: '0.0\n---', note: 'It is blind, so it stops. That is the most important line of the whole lesson.' },
    { where: 'mac', say: 'Read what the containers have printed. -f follows along. Stop it with Ctrl+C.', cmd: 'docker compose logs -f driver' },
    { where: 'mac', say: 'End everything. down removes the three containers and their network. The image and your files stay.', cmd: 'docker compose down' },
  ],
  errors: [
    { msg: 'Everything is running, but no messages arrive', cause: 'The nodes do not find each other. Go through three questions: do all of them have the same ROS_DOMAIN_ID? Are they in the same network? Does the network let “calls to everybody” (multicast) through?', fix: 'docker compose exec driver printenv ROS_DOMAIN_ID\ndocker compose exec safety printenv ROS_DOMAIN_ID', where: 'mac', then: 'Many company and school networks block multicast. Then you can name the other computers yourself, with the variable ROS_STATIC_PEERS. The page about discovery in the ROS 2 documentation shows how.' },
    { msg: 'Topics appear in the list, but the messages do not come, with network_mode: host', cause: 'On a real robot, containers often share the network of the computer. ROS 2 then takes both for programs on the same computer, and wants to hand over messages through shared memory. But each container has its own memory.', fix: 'network_mode: host\nipc: host', lang: 'yaml', label: 'In compose.yaml, for every service that has to talk to the others', then: 'ipc: host lets them share the memory as well. This also takes away a wall between the containers, so use it only for your own ones.' },
    { msg: 'services.driver.command … or: did not find expected key', cause: 'The spaces at the beginning of a line are wrong. In YAML, they say what belongs where, and tabs are not allowed.', fix: 'docker compose config', where: 'mac', then: 'This reads the file, and shows how Compose understands it. If it finds a mistake, it names the line.' },
  ],
  exercise: {
    task: 'Add a fourth container called <code>watch</code>. It should print all the time what your node sends to the wheels, so that you can read it in the logs.',
    check: 'cd ~/robot_ws\nWALL=0.65 docker compose up -d --wait\nsleep 3\ndocker compose logs watch --tail 2\ndocker compose down', where: 'mac', expect: 'watch-1  | 0.1999999863760812\nwatch-1  | ---',
    hints: ['It is almost the same as driver. Only the command is another one.', 'You have just used the right command, with ros2 topic echo. Without --once, it goes on.', 'It may start before there is a topic /cmd_vel, and then it gives up. If you write the type geometry_msgs/msg/TwistStamped after the topic, it waits.', 'It has to be on the same channel.'],
    solution: [{ path: `${DIR}/compose.yaml`, lang: 'yaml', code: compose + `
  watch:
    image: robot-app
    pull_policy: never
    depends_on: [safety]
    environment:
      ROS_DOMAIN_ID: 42
    command: >
      ros2 topic echo /cmd_vel geometry_msgs/msg/TwistStamped
      --field twist.linear.x
` }],
  },
  quiz: [
    { q: 'How does a ROS 2 node find the others?', a: [['It asks a central server.', 'That is how ROS 1 worked. In ROS 2, there is none by default.'], ['It calls into the network, and the others answer.', 'Yes. This is why the network and the domain ID matter so much.', 1], ['You write all addresses into compose.yaml.', 'The file only says what to start. You only need addresses if the network blocks the calls.']] },
    { q: 'Two robots drive in the same hall. How do you prevent them from hearing each other’s commands?', a: [['Give them different domain IDs.', 'Yes. Namespaces from Lesson 17 are another way, if they should work together.', 1], ['Give them different images.', 'The image does not matter. They would still be on the same channel.'], ['Start them one after the other.', 'Discovery never ends. The second one is found as soon as it appears.']] },
    { q: 'You change WALL, and type docker compose up again. What happens to the container safety?', a: [['It is started again as well.', 'Only what has changed is replaced.'], ['It carries on, untouched.', 'Yes. On a robot, this means: a new camera program does not interrupt the brakes.', 1], ['It is removed.', 'Only docker compose down does that.']] },
  ],
  sources: [['Docker Compose (Docker docs)', 'https://docs.docker.com/compose/'], ['The Compose file, all settings', 'https://docs.docker.com/reference/compose-file/services/'], ['The domain ID (ROS 2 Jazzy docs)', 'https://docs.ros.org/en/jazzy/Concepts/Intermediate/About-Domain-ID.html'], ['Discovery, and how to limit it (ROS 2 Jazzy docs)', 'https://docs.ros.org/en/jazzy/Tutorials/Advanced/Improved-Dynamic-Discovery.html'], ['Shared memory and Docker (Fast DDS docs)', 'https://fast-dds.docs.eprosima.com/en/latest/docker/shm_docker.html']],
  cheat: { title: 'Compose', rows: [['docker compose up -d --wait', 'Start everything, and wait until it is healthy', 'mac'], ['docker compose ps', 'How are the containers?', 'mac'], ['docker compose logs -f NAME', 'Read along what one of them prints', 'mac'], ['docker compose down', 'Remove the containers and their network', 'mac']] },
};

SCENES.compose = Story({
  label: 'Three containers in one network. Driver and lidar send to the safety node, which sends a safe speed. On another channel, nothing arrives.',
  size: { wide: [960, 420], narrow: [360, 580] }, codeLang: 'yaml', codeTitle: 'compose.yaml, in short',
  params: [{ id: 'd', label: 'Distance to the wall', min: 0.2, max: 1.4, step: 0.15, value: 0.65, format: (v) => `${(+v).toFixed(2)} m` }],
  code: (p, broken) => ['driver:   ROS_DOMAIN_ID: 42', `lidar:    ROS_DOMAIN_ID: ${broken ? '43   # one number too many' : '42'}`, `          ranges: [${(+p.d).toFixed(2)}]`, 'safety:   ROS_DOMAIN_ID: 42'],
  build(p, broken, narrow) {
    const box = (r, more) => ({ t: 'box', x: r[0], y: r[1], w: r[2], h: r[3], ...more }), d = +p.d, v = d <= 0.3 ? 0 : d >= 1 ? 0.4 : 0.4 * (d - 0.3) / 0.7, out = broken ? 0 : v, F = (x) => x.toFixed(2);
    const D = narrow ? [20, 52, 150, 70] : [50, 70, 190, 84], L = narrow ? [190, 52, 150, 70] : [50, 250, 190, 84], S = narrow ? [80, 236, 200, 74] : [430, 160, 200, 84], W = narrow ? [80, 452, 200, 62] : [750, 160, 180, 84];
    const items = {
      net: box(narrow ? [6, 6, 348, 326] : [16, 16, 660, 388], { title: '', c: '', under: 1 }), nt: { t: 'txt', x: narrow ? 180 : 346, y: narrow ? 30 : 42, text: 'the network that Compose creates' },
      d: box(D, { title: 'driver', sub: 'channel 42', c: 'dim' }), l: box(L, { title: 'lidar', sub: `channel ${broken ? 43 : 42}`, c: 'dim' }), s: box(S, { title: 'safety', sub: 'channel 42', c: 'dim' }), w: box(W, { title: 'Wheels', sub: '0.00 m/s', c: '' }),
      a: { t: 'line', c: 't', o: 0, pts: narrow ? [[95, 122], [140, 236]] : [[240, 112], [430, 186]] }, b: { t: 'line', c: broken ? 'bad' : 't', o: 0, pts: narrow ? [[265, 122], [220, 236]] : [[240, 292], [430, 218]] }, c: { t: 'line', c: 't', o: 0, pts: narrow ? [[180, 310], [180, 452]] : [[630, 202], [750, 202]] },
      m1: { t: 'tok', o: 0, x: narrow ? 100 : 278, y: narrow ? 135 : 127, text: '0.40', w: narrow ? 44 : 52 }, m2: { t: 'tok', o: 0, x: narrow ? 260 : 278, y: narrow ? 135 : 277, text: F(d), w: narrow ? 44 : 52, c: broken ? 'alarm' : '' }, m3: { t: 'tok', o: 0, x: narrow ? 180 : 646, y: narrow ? 350 : 202, text: F(out), w: narrow ? 44 : 52 },
      note: { t: 'txt', big: 1, x: narrow ? 180 : 840, y: narrow ? 552 : 300, text: '' },
    };
    const end = narrow ? [[136, 222], [224, 222]] : [[398, 173], [398, 231]], stop = narrow ? [246, 172] : [330, 255];
    return { items, live: 1, breakAt: 1, steps: [
      { len: 5.5, hot: [0, 1, 3], text: broken ? 'One command starts all three. Each one calls into the network: “I am here!” But the lidar calls on channel 43, and the other two listen on 42.' : 'One command starts all three. Each one calls into the network: “I am here!” All are on channel 42, so they find each other.', do: [[0.4, 'd', { c: 'nd' }], [0.9, 'l', { c: broken ? 'bad' : 'nd' }], [1.4, 's', { c: 'nd' }], [2.6, 'a', { o: 1 }], [3.1, 'b', { o: broken ? 0.5 : 1 }], [3.6, 'c', { o: 1 }]] },
      { len: 6, hot: [0, 2], text: broken ? `The wish arrives. The distance of ${F(d)} m does not. safety does not even know that there is a lidar, so it reports no error.` : `The driver asks for 0.40 m/s, and the lidar reports ${F(d)} m. Both messages reach safety.`, do: [[0.4, 'm1', { o: 1 }, 0.2], [0.8, 'm1', { x: end[0][0], y: end[0][1] }, 1.4], [2.4, 'm1', { o: 0 }, 0.2], [0.4, 'm2', { o: 1 }, 0.2], [0.8, 'm2', broken ? { x: stop[0], y: stop[1] } : { x: end[1][0], y: end[1][1] }, broken ? 0.8 : 1.4], [broken ? 3 : 2.4, 'm2', { o: 0 }, 0.2], [2.6, 's', { c: 'on', sub: broken ? 'no scan, so stop' : `safe: ${F(v)} m/s` }]] },
      { len: 6, hot: [3], text: broken ? 'Without a scan, safety sends 0. The robot stands still, and that is the right decision. Now you know where to look: compare the channels.' : v === 0 ? 'The wall is too close. safety sends 0, and the robot stops, whatever the driver wants.' : v < 0.399 ? `safety lets only ${F(v)} m/s through, because the wall is close.` : 'The way is free, so safety passes on the whole wish.', do: [[0.4, 'm3', { o: 1 }, 0.2], [0.8, 'm3', narrow ? { y: 434 } : { x: 716 }, 1.2], [2.2, 'm3', { o: 0 }, 0.2], [2.3, 'w', { sub: `${F(out)} m/s`, c: out ? 'nd' : 'dim' }], [2.6, 'note', broken ? { text: 'Nothing moves', c: 'bad' } : { text: out ? 'It drives' : 'It stops', c: 'strong' }]] }] };
  },
});
}

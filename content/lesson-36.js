{
const DIR = '~/robot_deploy', compose = `services:
  safety:
    image: \${REGISTRY:-localhost:5001}/robot-app:\${TAG:?Use deploy.sh to start a version}
    network_mode: host
    restart: unless-stopped
    environment:
      ROS_DOMAIN_ID: 42
    logging:
      driver: local
      options:
        max-size: 10m
        max-file: "3"
`, deploy = `#!/bin/bash
# bash deploy.sh VERSION: start this version. If it is not healthy, go back to the old one.
set -e
cd "$(dirname "$0")"
new="\${1:?Which version? For example: bash deploy.sh v1.0.0}"
old=$(cat version 2>/dev/null || true)

start() {
  TAG="$1" docker compose up -d --wait --wait-timeout 60
}

TAG="$new" docker compose pull

if start "$new"; then
  echo "$new" > version
  echo "Now running $new"
  exit 0
fi

echo "$new is not healthy"
if [ -n "$old" ]; then
  start "$old"
  echo "Back on $old"
fi
exit 1
`, REG = 'localhost:5001/robot-app';
LESSONS[36] = {
  goal: 'By the end, one command will bring a new version onto the robot, check whether it is healthy, and go back by itself if it is not.',
  minutes: 60,
  needs: 'You need Lesson 35, with the practice registry still running.',
  words: ['deployment', 'rollback', 'health check', 'registry', 'Compose', 'script'],
  scene: 'deploy', whenTitle: 'Deploy like this when',
  sceneNote: 'The slider sets how long the new version needs until it works.',
  problem: `<p>The robot stands in a warehouse, two hours away. You connect to it, stop the old program, copy the new one, and start it. It does not start. The old one is <strong>already overwritten</strong>.</p>
    <p>Now the robot stands in the way of the forklifts, and you try to remember what was on it this morning.</p>`,
  analogy: `<p>A climber does not let go of the old hold before the new one is firm. They reach out, pull a little, and only then shift their weight. If the new hold breaks off, they still hang on the old one.</p>
    <p>Bringing software onto a robot is called <strong>deployment</strong>. A good one does the same: fetch the new version while the old one is running, start it, test it, and if it does not hold, go back. Going back is called <strong>rollback</strong>.</p>`,
  breaks: 'The climber never lets go completely. Our script does: between stopping the old container and starting the new one, there are a few seconds without a program. So a robot must stand still during a deployment, in a safe place. Large websites start the new version next to the old one. With a robot, both would grab the same wheels.',
  use: ['The robot runs without you, and has to come back after a power cut.', 'There is more than one robot, or more than one person who brings software onto it.', 'A bad version would cost you a journey.'],
  avoid: ['You are developing, and the robot stands next to you. Then a shared folder and colcon build on the robot are faster.', 'The robot is moving, or people are near it. Wait.', 'You cannot reach it if something goes wrong with the network itself. First make sure of a second way in.'],
  mistake: 'Many people connect to the robot, and repair something there by hand, “just quickly”. It works, until the next deployment wipes it away. <strong>What is on the robot comes from the registry, and from nowhere else.</strong> Repair it in Git, and make a new version.',
  tree: [
    [0, 'robot_deploy/', 'new', 'This folder stands for the robot. It is not part of your workspace.'],
    [1, 'compose.yaml', 'new', 'What runs on the robot, and how.'],
    [1, 'deploy.sh', 'new', 'Changes the version, and goes back if necessary.'],
    [1, 'version', 'made', 'The version that worked last. deploy.sh writes it.'],
  ],
  patternNote: 'Every safe deployment has this form, no matter which tool does it.',
  skeleton: { lang: 'bash', label: 'Change, check, go back', code: `FETCH_NEW_VERSION            # the old one is still running

if START_AND_CHECK_NEW_VERSION; then
  REMEMBER_NEW_VERSION
else
  START_OLD_VERSION
  REPORT_FAILURE
fi
` },
  codeNote: 'There is no code on the robot, no compiler and no Git. It has Docker, and these two files. For this lesson, a folder on your Mac plays the robot. The last step shows what is different with a real one.',
  files: [
    { path: `${DIR}/compose.yaml`, lang: 'yaml', role: 'What runs on the robot', code: compose, notes: [
      ['services:', 'The list of containers begins.', 'Compose says that there are no services.'], ['safety:', 'Your safety node. On a complete robot, more services follow.', 'There is nothing to start.'],
      ['image:', 'Which image, and from where? REGISTRY has a default. TAG has none, on purpose: with :? it stops with this message.', 'There is nothing to start. And with a default for TAG, somebody would start a version without knowing which one.'],
      ['network_mode', 'Uses the network of the robot directly. Then nodes in other containers and on your laptop find it more easily.', 'The container gets a network of its own, and nobody outside sees its topics.'],
      ['restart:', 'Starts again after a crash, and after switching the robot on. Only if you stop it yourself does it stay off.', 'After a power cut, the robot stands there without a safety node.'],
      ['environment:', 'Variables for this container.', 'It uses channel 0.'], ['ROS_DOMAIN_ID', 'The channel of this robot, from Lesson 33.', 'It may hear the commands for another robot.'],
      ['logging:', 'What happens with everything that the program prints?', 'Docker keeps all of it, for ever.'], ['driver: local', 'Keep it on this computer, in a form that saves space.', 'The form json-file is used, which takes more space.'], ['options:', 'The settings for it.', 'It uses its defaults.'], ['max-size', 'After 10 MB, a new file begins.', 'You leave it to a default.'], ['max-file', 'Only the newest three stay. A robot runs for months, and its memory card is small.', 'You leave it to a default.'],
    ] },
    { path: `${DIR}/deploy.sh`, lang: 'bash', role: 'Changes the version', code: deploy, notes: [
      ['#!/bin/bash', 'Says that bash should read this file.', 'Nothing here, because you start it with the word bash.'], ['# ', 'A comment for people.', 'Nothing breaks.'], ['set -e', 'Stops at the first command that fails. In an if, a command may fail.', 'It carries on, even if the new version could not be fetched.'], ['cd "$(dirname', 'Goes to the folder of this script.', 'It does not find compose.yaml if you call it from somewhere else.'],
      ['new=', 'The first word after the name of the script. If there is none, it stops with this message.', 'It tries to start a version without a name.'], ['old=', 'Which version worked last? The very first time, there is no such file, and that is all right.', 'There is no way back.'],
      ['start() {', 'A small function, because we need this command twice.', 'bash does not know the word start.'], ['TAG="$1" docker compose up', 'Starts this version, and waits until it is healthy, but not longer than 60 seconds. The question comes from HEALTHCHECK in your Dockerfile.', 'The function does nothing. And without --wait, it would call everything a success.'],
      ['TAG="$new" docker compose pull', 'Fetches the new version. The old one is still running.', 'It is fetched after stopping the old one. With slow Wi-Fi, the robot stands there for minutes.'], ['if start "$new"', 'Is the new one healthy?', 'Nobody checks.'], ['echo "$new" >', 'Yes: remember it.', 'Next time, it goes back to a version that is too old, or to none.'], ['echo "Now', 'Says what is running.', 'It works, but you do not know it.'], ['exit 0', 'The end. 0 means that all is well.', 'It carries on, and goes back at once.'], ['fi', 'The end of the if.', 'bash stops with a syntax error.'],
      ['echo "$new is not', 'No: say so.', 'You do not know why the old one is running.'], ['if [ -n "$old"', 'Is there an old one at all? The first time, there is none.', 'It tries to start a version without a name.'], ['start "$old"', 'Then start the old one again. It is still on the robot, so this also works without a network.', 'The robot is left with a broken version.'], ['echo "Back', 'Says what is running now.', 'It works, but you do not know it.'], ['exit 1', 'Something went wrong. Another script, or GitHub, can see that.', 'It looks like a success.'],
    ] },
  ],
  run: [
    { where: 'mac', say: 'Create the folder and the two files, paste in the code, and save.', cmd: 'mkdir -p ~/robot_deploy\ncd ~/robot_deploy\ntouch compose.yaml deploy.sh' },
    { where: 'mac', say: 'Bring the first version onto “the robot”.', cmd: 'bash deploy.sh v1.0.0', out: '…\n Container robot_deploy-safety-1  Healthy\nNow running v1.0.0' },
    { where: 'mac', say: 'And now the better one.', cmd: 'bash deploy.sh v1.0.1\ndocker ps --filter name=robot_deploy --format "{{.Image}}  {{.Status}}"', out: '…\nNow running v1.0.1\nlocalhost:5001/robot-app:v1.0.1  Up 6 seconds (healthy)' },
    { where: 'mac', say: 'Now build a broken version on purpose. It starts, but does not do its job. Many real mistakes look like this.', cmd: `printf 'FROM ${REG}:v1.0.1\\nCMD echo "Cannot find the lidar"; exec sleep infinity\\n' | docker build -t ${REG}:v1.0.2 -\ndocker push ${REG}:v1.0.2` },
    { where: 'mac', say: 'Bring it onto the robot, and watch what happens. It takes about a minute.', cmd: 'bash deploy.sh v1.0.2\ndocker ps --filter name=robot_deploy --format "{{.Image}}  {{.Status}}"', out: '…\ncontainer robot_deploy-safety-1 is unhealthy\nv1.0.2 is not healthy\n…\nBack on v1.0.1\nlocalhost:5001/robot-app:v1.0.1  Up 6 seconds (healthy)', note: 'You did not have to do anything. The robot runs the version that worked before.' },
    { where: 'mac', say: 'With a real robot, two things are different: you copy the files with scp, and start the script through ssh. “robot” is the name or address of its computer. Put its wheels off the ground first.', cmd: "ssh robot 'mkdir -p robot_deploy'\nscp compose.yaml deploy.sh robot:robot_deploy/\nssh robot 'REGISTRY=ghcr.io/your-name bash robot_deploy/deploy.sh v1.0.1'", note: 'We could not test this step, because we have no robot. Your image on ghcr.io is private at first. So the robot has to sign in once with docker login ghcr.io, and a key that may only read (read:packages).' },
    { where: 'mac', say: 'When you have finished the exercise as well, clean up. The first line removes the container of “the robot”, and the second one the practice registry with the images in it.', cmd: 'TAG=v1.0.1 docker compose down\ndocker rm -f practice-registry' },
  ],
  errors: [
    { msg: 'required variable TAG is missing a value: Use deploy.sh to start a version', cause: 'You called docker compose yourself. That is the message from compose.yaml, and it does its job.', fix: 'cat version\nTAG=$(cat version) docker compose ps', where: 'mac', then: 'To look at something, give the version as in the second line. To change something, use deploy.sh.' },
    { msg: 'failed to resolve reference "localhost:5001/robot-app:v9": … not found', cause: 'This version is not in the registry. A typing mistake, or the workflow has not finished yet. The old version keeps running, because the script stops before it touches anything.', fix: 'curl -s http://localhost:5001/v2/robot-app/tags/list', where: 'mac' },
    { msg: 'http: server gave HTTP response to HTTPS client', cause: 'The robot tries to fetch from the registry on your Mac. Docker only allows an unencrypted registry on the same computer. That is a protection.', fix: "ssh robot 'REGISTRY=ghcr.io/your-name bash robot_deploy/deploy.sh v1.0.1'", where: 'mac', then: 'Use a registry with encryption, such as ghcr.io. The practice registry is only for practising.' },
  ],
  exercise: {
    task: 'When a version fails, you want to know why. But going back removes the broken container, and what it printed is lost. Let <code>deploy.sh</code> show the <strong>last 20 lines</strong> of the broken version before it goes back.',
    check: 'cd ~/robot_deploy\nbash deploy.sh v1.0.2 2> /dev/null', where: 'mac', expect: 'v1.0.2 is not healthy\nsafety-1  | Cannot find the lidar\nBack on v1.0.1',
    hints: ['You know docker compose logs from Lesson 33. --tail 20 shows only the last 20 lines.', 'compose.yaml needs TAG for every command, also for this one.', 'It has to come after “is not healthy”, and before the old one is started.'],
    solution: [{ path: `${DIR}/deploy.sh`, lang: 'bash', code: deploy.replace('echo "$new is not healthy"\n', 'echo "$new is not healthy"\nTAG="$new" docker compose logs --tail 20\n') }],
  },
  quiz: [
    { q: 'Why does the script fetch the new version before it stops the old one?', a: [['So that the robot is without a program only for a few seconds, and not for the whole download.', 'Yes. And if the download fails, nothing at all has happened.', 1], ['Because Docker does not allow it the other way round.', 'It would. It would only be a bad idea.'], ['To save space.', 'It even needs more space for a moment, because both are there.']] },
    { q: 'The new version runs, but its health check fails. What does deploy.sh do?', a: [['It waits until somebody comes.', 'Then the robot would stand there all night.'], ['It starts the last version that worked, and reports an error.', 'Yes. The robot works, and you can look for the mistake in peace.', 1], ['It deletes the new version from the registry.', 'The registry stays as it is. You may need the version to find the mistake.']] },
    { q: 'You find a small mistake directly on the robot. How do you repair it?', a: [['With docker exec, in the running container.', 'The next deployment throws your repair away.'], ['In Git, then as a new version through the same script.', 'Yes. Then all robots get it, it has been tested, and everybody can see what has changed.', 1], ['With an editor in compose.yaml on the robot.', 'Then this robot is different from all others, and nobody knows it.']] },
  ],
  sources: [['docker compose up, also --wait (Docker docs)', 'https://docs.docker.com/reference/cli/docker/compose/up/'], ['Starting containers automatically (Docker docs)', 'https://docs.docker.com/engine/containers/start-containers-automatically/'], ['The network of the computer (Docker docs)', 'https://docs.docker.com/engine/network/drivers/host/'], ['Where the output goes: the local driver (Docker docs)', 'https://docs.docker.com/engine/logging/drivers/local/']],
  cheat: { title: 'On the robot', rows: [['bash deploy.sh v1.0.1', 'Change to this version, or go back by itself', 'mac'], ['docker logs --tail 50 NAME', 'What has it printed last?', 'mac'], ['docker inspect --format "{{.State.Health.Status}}" NAME', 'Is it healthy?', 'mac']] },
};

SCENES.deploy = Story({
  label: 'The robot fetches a new version while the old one is running, starts it, and waits for a healthy answer. If none comes, it starts the old one again.',
  size: { wide: [960, 390], narrow: [360, 560] }, codeLang: 'bash', codeTitle: 'deploy.sh, in short',
  params: [{ id: 'n', label: 'The new version works after', min: 10, max: 90, step: 10, value: 20, format: (v) => `${v} s` }],
  code: (p, broken) => ['docker compose pull                      # v1.1.0', broken ? 'docker compose up -d                     # and do not wait' : 'docker compose up -d --wait --wait-timeout 60', 'echo "Now running v1.1.0"', broken ? '# no way back' : 'start v1.0.1; echo "Back on v1.0.1"      # if it is not healthy'],
  build(p, broken, narrow) {
    const box = (r, more) => ({ t: 'box', x: r[0], y: r[1], w: r[2], h: r[3], ...more }), n = p.n, ok = n <= 60, shown = broken ? n : Math.min(n, 60);
    const items = {
      reg: box(narrow ? [60, 10, 240, 60] : [20, 90, 190, 84], { title: 'Registry', sub: 'v1.0.1, v1.1.0', c: 'nd' }), rob: box(narrow ? [10, 140, 340, 250] : [330, 20, 610, 270], { title: 'The robot', sub: '', c: '', under: 1, top: 1 }),
      old: box(narrow ? [26, 184, 308, 56] : [354, 86, 260, 84], { title: 'v1.0.1', sub: 'running, healthy', c: 'nd' }), nw: box(narrow ? [26, 252, 308, 56] : [656, 86, 260, 84], { title: 'v1.1.0', sub: 'not here yet', c: 'dim' }),
      l: { t: 'line', pts: narrow ? [[180, 70], [180, 140]] : [[210, 132], [330, 132]] }, p: { t: 'tok', c: 'file', o: 0, text: 'v1.1.0', w: narrow ? 58 : 70, x: narrow ? 180 : 254, y: narrow ? 92 : 132 },
      clock: { t: 'fn', n: 0, o: 0, draw(put, s, id, t, nar) {
        if (s.o < 0.01) return; const x = nar ? 40 : 370, w = nar ? 280 : 530, y = nar ? 356 : 236, X = (v) => x + v / 90 * w;
        Rover.line(put, '<cb', [[x, y], [x + w, y]], '', s.o * 0.4); Rover.line(put, '<cf', [[x, y], [X(s.n), y]], !broken && s.n >= 60 && !ok ? 'bad' : 'ac', s.o);
        if (!broken) Rover.line(put, '<cl', [[X(60), y - 9], [X(60), y + 9]], 'bad', s.o); Rover.text(put, 'ct', x, y - 14, `${Math.round(s.n)} s after the start`, nar, '', s.o, 'start'); if (!broken) Rover.text(put, 'cg', X(60), y + 26, 'gives up at 60 s', nar, '', s.o);
      } },
      note: { t: 'txt', big: 1, x: narrow ? 180 : 635, y: narrow ? 440 : 336, text: '' }, n2: { t: 'txt', x: narrow ? 180 : 635, y: narrow ? 468 : 364, text: '' } };
    const end = broken ? { text: `${n} s without brakes`, c: 'bad' } : ok ? { text: 'Now running v1.1.0', c: 'strong' } : { text: 'Back on v1.0.1', c: 'strong' };
    return { items, live: 1, breakAt: 1, steps: [
      { len: 5, hot: [0], text: 'The robot fetches the new version. Meanwhile, the old one keeps running, so nothing can go wrong yet.', do: [[0.4, 'p', { o: 1 }, 0.2], [0.8, 'p', narrow ? { y: 118 } : { x: 288 }, 1.2], [2.2, 'p', { o: 0 }, 0.2], [2.4, 'nw', { sub: 'fetched, not started' }]] },
      { len: 6, hot: [1], text: broken ? `The new version starts, and nobody waits for its answer. The script reports success at once. But it only works after ${n} s.` : `The old one stops, and the new one starts. Now the script waits for a healthy answer, for 60 s at most. This version needs ${n} s.`, do: [[0.3, 'old', { c: 'dim', sub: 'stopped, still here' }], [0.8, 'nw', { c: 'on', sub: 'health: starting' }], [1, 'clock', { o: 1 }], [1.2, 'clock', { n: shown }, 2.6], ...(broken ? [[1.2, 'note', { text: '“Now running v1.1.0”' }]] : []), [4, 'nw', broken || ok ? { c: broken ? 'on' : 'nd', sub: `healthy after ${n} s` } : { c: 'bad', sub: 'no answer in 60 s' }]] },
      { len: 6, hot: broken ? [2, 3] : [ok ? 2 : 3], text: broken ? `For ${n} s, everybody believed that the robot was ready, and it had no working safety node. If the version had never worked, nobody would have gone back either.` : ok ? 'It is healthy. The script remembers this version, for the next time that something goes wrong.' : 'There is no healthy answer. The script starts the old version again. It is still on the robot, so this takes only a few seconds.', do: [...(!broken && !ok ? [[0.4, 'nw', { c: 'dim', sub: 'stopped' }], [0.8, 'old', { c: 'nd', sub: 'running, healthy' }]] : []), [1, 'note', end]] }] };
  },
});
}

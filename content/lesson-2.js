{
const DIR = '~/robot_practice/counter';
const dockerfile = String.raw`# A tiny image that counts how often the robot has started
FROM ubuntu:24.04
WORKDIR /app
COPY count.sh .
CMD ["bash", "count.sh"]
`;
const count = String.raw`#!/bin/bash
# Adds one to a number saved in /data, so we can see what survives.

set -e

mkdir -p /data
file=/data/count.txt
count=0

if [ -f "$file" ]; then
  count=$(cat "$file")
fi

count=$((count + 1))
echo "$count" > "$file"
echo "Starts so far: $count"
`;

LESSONS[2] = {
  goal: 'By the end, you will build your own image, run containers from it, and know how to keep your files safe.',
  minutes: 60,
  needs: 'You need Docker running (Lesson 0) and basic terminal commands (Lesson 1).',
  words: ['image', 'container', 'Dockerfile', 'registry', 'volume', 'virtual machine'],
  scene: 'docker',
  sceneNote: 'Watch the number in the Mac folder, then press Break it to run without a volume.',
  problem: `<p>You write robot code on your Mac. It works. Your friend tries it and gets twenty errors: a different Linux version, a missing library, an older Python. This is called <strong>“it works on my machine”</strong>.</p>
    <p>Writing a long list of install steps does not solve it, because people skip steps and versions change. You need a way to hand over the whole working setup, not only the code.</p>`,
  analogy: `<p>A Dockerfile is a recipe. An image is a frozen meal made from that recipe. A container is one portion, heated and on a plate. You can heat many portions from the same frozen meal, and each one tastes the same in every kitchen.</p>
    <p>A registry is the shop’s freezer, where you pick up meals that others made. Docker Hub is the biggest one.</p>`,
  breaks: 'When you add salt to one plate, the frozen meal does not change. The same is true here, and it surprises people: changes inside a container disappear when you remove it. To keep something, store it in a volume, which is a folder on your Mac that the container can see.',
  whenTitle: 'Use a container when',
  use: ['You need Linux software, such as ROS 2, on a Mac or Windows computer.', 'Everyone on a team should have the same setup.', 'You want to try something without filling your computer with it.'],
  avoid: ['You need fast 3D graphics on a Mac. A virtual machine or a real Linux computer does better.', 'You need a different system kernel, the core of an operating system. A container borrows the one it runs on, while a virtual machine brings its own.', 'A single small Python script with no extra libraries works fine without it.'],
  mistake: 'Beginners often install things by hand inside a running container. It works until the container is removed, and then nobody remembers the steps. Put every install step in the Dockerfile, and rebuild.',
  tree: [
    [0, 'robot_practice/', '', 'Your folder for experiments.'],
    [1, 'counter/', 'new', 'Everything Docker needs for this image lives in one folder.'],
    [2, 'Dockerfile', 'new', 'The recipe. The name is exactly Dockerfile, with no ending such as .txt.'],
    [2, 'count.sh', 'new', 'The script that runs inside the container.'],
    [2, 'data/', 'made', 'The folder you share with the container. Docker shows it inside as /data.'],
    [3, 'count.txt', 'made', 'The saved number. It survives because it is on your Mac.'],
  ],
  patternNote: 'Nearly every Dockerfile follows these steps: start from something, add what you need, copy your files, and say what to run.',
  skeleton: { lang: 'docker', label: 'Dockerfile pattern, not a complete file', code: `FROM IMAGE_TO_START_FROM
RUN COMMAND_THAT_INSTALLS_SOMETHING
WORKDIR FOLDER_INSIDE
COPY FILE_ON_YOUR_MAC WHERE_TO_PUT_IT
CMD ["PROGRAM", "TO", "START"]
` },
  codeNote: 'The recipe has four steps, and the script it runs is ordinary bash from Lesson 1.',
  files: [
    { path: `${DIR}/Dockerfile`, lang: 'docker', role: 'The recipe', code: dockerfile, notes: [
      ['# A tiny', 'A comment for people.', 'Nothing breaks.'],
      ['FROM', 'Starts from an image that already exists: Ubuntu 24.04, downloaded from Docker Hub.', 'The build stops at once. Every Dockerfile needs something to start from.'],
      ['WORKDIR', 'Makes the folder /app inside the image and goes into it, like mkdir and cd together.', 'Your file lands in the top folder / and gets mixed up with system files.'],
      ['COPY', 'Copies count.sh from your Mac into the image. The dot means “the folder we are in”.', 'The image has no script, so the container stops with “No such file or directory”.'],
      ['CMD', 'The command to run when a container starts. It does not run while building.', 'The container starts the default program of Ubuntu, a shell, and ends straight away.'],
    ] },
    { path: `${DIR}/count.sh`, lang: 'bash', role: 'The script inside', code: count, notes: [
      ['#!/bin/bash', 'Says that bash should read this file.', 'Nothing here, because the Dockerfile already says bash.'],
      ['# Adds', 'A comment for people.', 'Nothing breaks.'],
      ['set -e', 'Stops the script as soon as something fails.', 'It might print a number that was never saved.'],
      ['mkdir -p /data', 'Makes sure the folder /data exists inside the container.', 'Without a volume there is no /data, so saving fails.'],
      ['file=', 'Saves the location of the file under a short name.', 'The lines below look for a file with an empty name.'],
      ['count=0', 'Starts at zero, in case there is no saved number yet.', 'The first run still works, because bash treats an empty name as zero. Being clear is safer.'],
      ['if [ -f', 'Asks whether the file exists. -f means “is this a file?”.', 'The first run fails, because there is nothing to read.'],
      ['count=$(cat', 'Reads the saved number.', 'The count is 1 every time, even with a volume.'],
      ['fi', 'Ends the if.', 'bash stops with a syntax error.'],
      ['count=$((', 'Adds one. Double brackets mean “do the maths”.', 'The number never goes up.'],
      ['echo "$count" >', 'Writes the new number to the file, replacing the old one.', 'Nothing is remembered.'],
      ['echo "Starts', 'Prints the number, so you can see it.', 'The count works, but you cannot see it.'],
    ] },
  ],
  run: [
    { where: 'mac', say: 'Make the folder and two empty files. Open both, paste in the code above, and save.', cmd: `mkdir -p ${DIR}/data\ncd ${DIR}\ntouch Dockerfile count.sh\nopen -e Dockerfile count.sh` },
    { where: 'mac', say: 'Build the image. -t gives it a name, and the dot means “the recipe is in this folder”.', cmd: `cd ${DIR}\ndocker build -t robot-counter .`, note: 'You see one line for each step of the recipe. Build again and it takes a moment, because Docker reuses steps that have not changed.' },
    { where: 'mac', say: 'Run a container twice. --rm removes each container when it ends.', cmd: 'docker run --rm robot-counter\ndocker run --rm robot-counter', out: 'Starts so far: 1\nStarts so far: 1', note: 'It says 1 both times. The saved number was removed together with the container.' },
    { where: 'mac', say: 'Now share a folder. -v connects a folder on your Mac (before the colon) to a folder inside (after the colon).', cmd: `docker run --rm -v ${DIR}/data:/data robot-counter\ndocker run --rm -v ${DIR}/data:/data robot-counter\ncat ${DIR}/data/count.txt`, out: 'Starts so far: 1\nStarts so far: 2\n2' },
    { where: 'mac', say: 'Start a container that stays alive in the background, and look at it. -d means “in the background”.', cmd: 'docker run -d --name sleeper ubuntu:24.04 sleep 600\ndocker ps', note: 'docker ps lists running containers. Add -a to see stopped ones too.' },
    { where: 'mac', say: 'Step inside it. Your prompt changes, because you are now in Linux. Type exit to come back.', cmd: 'docker exec -it sleeper bash' },
    { where: 'mac', say: 'Stop the container and remove it. This deletes everything saved only inside sleeper, which is nothing important.', cmd: 'docker stop sleeper\ndocker rm sleeper', note: 'Images stay until you remove them with docker rmi NAME. Never paste docker system prune without reading its question: it deletes every stopped container.' },
  ],
  errors: [
    { msg: 'failed to read dockerfile: open Dockerfile: no such file or directory', cause: 'You are in the wrong folder, or TextEdit saved the file as Dockerfile.txt.', fix: `cd ${DIR}\nls`, where: 'mac', then: 'If you see Dockerfile.txt, rename it: mv Dockerfile.txt Dockerfile' },
    { msg: 'The container name "/sleeper" is already in use', cause: 'A container with that name still exists, perhaps stopped. docker run always makes a new one.', fix: 'docker start sleeper', where: 'mac', then: 'This starts the old one again. If you do not need what is inside it, remove it with docker rm sleeper.' },
    { msg: 'You changed the script, but the container does the old thing', cause: 'The image is a frozen copy. It holds the file as it was when you built it.', fix: 'docker build -t robot-counter .', where: 'mac', then: 'Rebuild after every change to a file that is copied in.' },
  ],
  exercise: {
    task: 'Give the robot a name. The container should print <code>scout has started 1 times</code>. Set the name in the Dockerfile with <code>ENV ROBOT_NAME=scout</code>, then use another name without rebuilding, by adding <code>-e ROBOT_NAME=helper</code> to docker run.',
    check: 'docker build -t robot-counter .\ndocker run --rm robot-counter\ndocker run --rm -e ROBOT_NAME=helper robot-counter', where: 'mac', expect: 'scout has started 1 times\nhelper has started 1 times',
    hints: ['ENV sets a value that every program in the container can read. Put it anywhere between FROM and CMD.', 'In the script, $ROBOT_NAME is replaced by the name.', 'You only need to change the last line of count.sh.'],
    solution: [
      { path: `${DIR}/Dockerfile`, lang: 'docker', code: dockerfile.replace('WORKDIR /app\n', 'ENV ROBOT_NAME=scout\nWORKDIR /app\n') },
      { path: `${DIR}/count.sh`, lang: 'bash', code: count.replace('echo "Starts so far: $count"', 'echo "$ROBOT_NAME has started $count times"') },
    ],
  },
  quiz: [
    { q: 'What is the difference between an image and a container?', a: [['An image is the frozen package, and a container is a running copy of it.', 'Yes. One image can start as many containers as you like.', 1], ['An image is a picture of the screen.', 'The word is confusing. Here it means a package of files.'], ['They are two words for the same thing.', 'People mix them up, but removing a container does not remove its image.']] },
    { q: 'You saved a file inside a container without a volume, then ran docker rm. Where is the file?', a: [['In the image.', 'The image never changes while a container runs.'], ['On your Mac.', 'Only files in a shared folder (-v) are on your Mac.'], ['Gone.', 'Yes. That is why your robot code will live in a shared folder.', 1]] },
    { q: 'How is a virtual machine different from a container?', a: [['It is the same thing with a different name.', 'They feel similar, but one of them carries much more with it.'], ['It includes a complete operating system, so it is heavier but more independent.', 'Yes. A container shares the core of the system it runs on, so it starts in a moment.', 1], ['It can only run Windows.', 'A virtual machine can run almost any operating system.']] },
  ],
  sources: [['Docker: what is a container?', 'https://docs.docker.com/get-started/docker-concepts/the-basics/what-is-a-container/'], ['Dockerfile reference', 'https://docs.docker.com/reference/dockerfile/'], ['Volumes and bind mounts', 'https://docs.docker.com/engine/storage/'], ['docker run reference', 'https://docs.docker.com/reference/cli/docker/container/run/']],
  cheat: { title: 'Docker', rows: [['docker build -t NAME .', 'Make an image from the Dockerfile in this folder', 'mac'], ['docker ps -a', 'List containers, including stopped ones', 'mac'], ['docker exec -it NAME bash', 'Step inside a running container', 'mac'], ['docker logs NAME', 'See what a container has printed', 'mac'], ['docker stop NAME', 'Stop a container. Its files stay until you use docker rm', 'mac']] },
};

SCENES.docker = Story({
  label: 'A Dockerfile becomes an image made of layers. Containers start from the image and save a number in a folder on the Mac.',
  size: { wide: [960, 350], narrow: [360, 450] }, codeLang: 'docker', codeTitle: 'The recipe, then what you type',
  params: [{ id: 'n', label: 'Times you run a container', min: 1, max: 4, step: 1, value: 2, format: (v) => `${v}` }],
  code: (p, broken) => ['FROM ubuntu:24.04', 'WORKDIR /app', 'COPY count.sh .', 'CMD ["bash", "count.sh"]', '', 'docker build -t robot-counter .', broken ? 'docker run --rm robot-counter' : 'docker run --rm -v ./data:/data robot-counter'],
  build(p, broken, narrow) {
    const lw = narrow ? 166 : 250, lh = narrow ? 34 : 46, lx = narrow ? 8 : 24, ly = narrow ? 170 : 236;
    const items = { img: { t: 'txt', big: 1, c: 'strong', x: lx + lw / 2, y: narrow ? 26 : 36, text: 'Image', o: 0 } };
    const layers = ['Ubuntu 24.04', 'folder /app', 'count.sh', 'what to run'];
    layers.forEach((title, i) => { items['y' + i] = { t: 'box', x: lx, y: ly - i * (lh + 6) - (narrow ? 26 : 40), w: lw, h: lh, title, o: 0 }; });
    const cx = narrow ? 190 : 360, cw = narrow ? 162 : 250, cy = narrow ? 60 : 90, ch = narrow ? 92 : 130;
    items.box = { t: 'box', x: cx, y: cy, w: cw, h: ch, c: 'on', title: 'Container 1', sub: ['starting'], o: 0 };
    const mx = narrow ? 60 : 700, my = narrow ? 280 : 90, mw = narrow ? 240 : 236;
    items.mac = { t: 'box', x: mx, y: my, w: mw, h: narrow ? 92 : 130, c: broken ? 'dim' : '', title: 'Folder on your Mac', sub: [broken ? 'not connected' : 'empty'], o: 0 };
    const from = narrow ? [cx + cw / 2, cy + ch] : [cx + cw, cy + ch / 2], to = narrow ? [cx + cw / 2, my] : [mx, cy + ch / 2];
    items.pipe = { t: 'line', c: broken ? 'bad' : '', pts: [from, to], o: 0 };
    items.note = { t: 'txt', big: 1, x: narrow ? 180 : 480, y: narrow ? 424 : 318, text: '', o: 1 };
    const inset = narrow ? [0, 14] : [22, 0];
    const runs = [], each = 3.6;
    for (let i = 0; i < p.n; i++) {
      const s = i * each, seen = broken ? 1 : i + 1;
      items['m' + i] = { t: 'tok', c: 'file', x: from[0] + inset[0], y: from[1] + inset[1], text: `${seen}`, w: narrow ? 26 : 34, o: 0 };
      runs.push([s, 'box', { title: `Container ${i + 1}`, sub: ['reading the number'], o: 1 }, 0.5], [s + 1, 'box', { sub: [`Starts so far: ${seen}`] }]);
      if (!broken) runs.push([s + 1, 'm' + i, { o: 1 }, 0.2], [s + 1.2, 'm' + i, { x: to[0] - inset[0], y: to[1] - inset[1] }, 0.8], [s + 2, 'm' + i, { o: 0 }, 0.2], [s + 2.1, 'mac', { sub: [`count.txt: ${seen}`] }]);
      runs.push([s + 2.8, 'box', { o: 0 }, 0.5]);
    }
    return { items, live: 3, breakAt: 2, steps: [
      { len: 5, hot: [0, 1, 2, 3, 5], text: 'docker build reads the recipe from top to bottom. Each step adds a layer on top of the last one.', do: layers.map((_, i) => [0.4 + i * 0.9, 'y' + i, { o: 1, y: ly - i * (lh + 6) }, 0.7]) },
      { len: 3.5, hot: [5], text: 'The finished stack is an image. It is frozen: nothing that happens later can change it.', do: [[0.3, 'img', { o: 1 }]] },
      { len: 4.5, hot: [6], text: broken ? 'This time you forget -v, so the container has no connection to your Mac.' : '-v connects a folder on your Mac to the folder /data inside the container. This is called a volume.', do: [[0.4, 'mac', { o: 1 }], [1.2, 'pipe', { o: 1 }], [1.2, 'box', { o: 1 }]] },
      { len: p.n * each + 0.4, hot: [6], text: broken ? 'Every container starts from the same frozen image and finds no saved number. It always says 1.' : 'Each container runs, saves its number through the volume, and is removed. The next one finds the number and carries on.', do: runs },
      { len: 4.5, hot: [6], text: broken ? 'The numbers were removed together with the containers. If this had been your robot code, it would be gone.' : 'All containers are gone, and the image is unchanged. The number is safe, because it was on your Mac all along.', do: [[0.3, 'note', { text: broken ? 'Nothing was saved' : `Saved on your Mac: ${p.n}`, c: broken ? 'bad' : 'strong' }]] },
    ] };
  },
});
}

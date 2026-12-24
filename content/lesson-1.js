{
const DIR = '~/robot_practice';
const script = String.raw`#!/bin/bash
# Makes a practice folder and writes a small robot diary.

set -e

mkdir -p ~/robot_practice/logs
cd ~/robot_practice

for step in 1 2 3; do
  echo "Step $step: battery ok" >> logs/drive.txt
  sleep 1
done

echo "Saved in: $(pwd)/logs"
cat logs/drive.txt
`;

LESSONS[1] = {
  goal: 'By the end, you will move around your computer, make files, and run a script using only the keyboard.',
  minutes: 45,
  needs: 'You need the Terminal app, which every Mac has.',
  words: ['terminal', 'command', 'folder path', 'home folder', 'script'],
  scene: 'terminal',
  sceneNote: 'The yellow box shows where your terminal is “standing”.',
  problem: `<p>Robots usually have no screen and no mouse. The computer inside is reached from another room, through text. ROS 2 is also controlled by typing commands.</p>
    <p>Without the terminal, you are stuck at the first step. Worse, many beginners copy commands without knowing <strong>where</strong> the terminal is, and then files land in the wrong place or “cannot be found”.</p>`,
  analogy: `<p>Finder is like pointing at things in a shop. The terminal is like phoning the shop: you have to say exactly what you want, but you can ask for a hundred things in one sentence.</p>
    <p>When you phone, the shop assistant is always standing in one aisle. “Bring me the red box” means the red box <em>in this aisle</em>. Your terminal is also always standing in one folder, and it looks there first.</p>`,
  breaks: 'A shop assistant asks “are you sure?” before doing something strange. The terminal does not. If you tell it to delete a file, the file is gone, and it does not go to the Bin.',
  whenTitle: 'Use the terminal when',
  use: ['You run ROS 2, Docker or Git.', 'You control a computer that has no screen, such as the one in a robot.', 'You repeat the same steps often. Save them in a script.'],
  avoid: ['You want to look through photos or drag a few files. Finder is quicker.', 'You are about to delete something and are not sure what it is. Look at it in Finder first.', 'A website tells you to paste a command that you do not understand. Find out what it does first.'],
  mistake: 'Beginners often answer a “permission denied” message by putting <code>sudo</code> in front of the command. sudo means “do this as the administrator, and do not stop me”. Usually the real problem is a wrong folder or a file you have not made runnable.',
  tree: [
    [0, '~', '', 'Your home folder. The ~ sign is short for it. On a Mac it is /Users/ followed by your user name.'],
    [1, 'robot_practice/', 'new', 'The folder for your experiments.'],
    [2, 'first-robot.sh', 'new', 'The script you write in this lesson.'],
    [2, 'logs/', 'made', 'The script makes this folder.'],
    [3, 'drive.txt', 'made', 'The robot’s diary. It grows by three lines each time you run the script.'],
  ],
  patternNote: 'Almost every command has this shape. Options change how it works, and usually start with a dash.',
  skeleton: { lang: 'bash', label: 'The shape of a command', code: `COMMAND  OPTIONS  WHAT_TO_WORK_ON

# for example:
ls       -l       logs
` },
  codeNote: 'A script is only a list of commands, run from top to bottom.',
  files: [{ path: `${DIR}/first-robot.sh`, lang: 'bash', role: 'Your first script', code: script, notes: [
    ['#!/bin/bash', 'Says that the program bash should read this file.', 'It still works when you type bash first, but the file can no longer be started by itself.'],
    ['# Makes', 'A comment for people. The computer skips it.', 'Nothing breaks.'],
    ['set -e', 'Stops the script as soon as one command fails.', 'If a folder could not be made, the script would carry on and write files in the wrong place.'],
    ['mkdir -p', 'Makes the folder logs, and any folders above it that are missing. -p also means “do not complain if it already exists”.', 'The next lines fail with “No such file or directory”.'],
    ['cd ~', 'Moves into the practice folder. cd means “change directory”, and a directory is a folder.', 'The script writes to whichever folder you happened to be in.'],
    ['for step in', 'Repeats the lines down to done, with step set to 1, then 2, then 3.', 'You would have to write the same line three times.'],
    ['echo "Step', 'echo prints text. >> sends it to the end of a file instead of the screen. A single > would replace the whole file.', 'The diary stays empty.'],
    ['sleep 1', 'Waits for one second.', 'Everything still works, only faster.'],
    ['done', 'Marks the end of the part that repeats.', 'bash stops with a syntax error, because the loop never ends.'],
    ['echo "Saved', 'Prints where the file is. $(pwd) is replaced by the answer to the command pwd, “which folder am I in?”.', 'You would have to remember where the file went.'],
    ['cat logs', 'Prints everything in the file.', 'The file is still made, but you do not see it.'],
  ] }],
  run: [
    { where: 'mac', say: 'Ask where you are. pwd means “print working directory”.', cmd: 'pwd', out: '/Users/yourname' },
    { where: 'mac', say: 'Make a folder and go into it. Then list what is inside. ls prints nothing, because the folder is empty (or it shows the script from Lesson 0).', cmd: `mkdir -p ${DIR}\ncd ${DIR}\nls` },
    { where: 'mac', say: 'Make a file with one line of text, look at it, copy it, rename the copy, and delete the copy.', cmd: 'echo "hello robot" > hello.txt\ncat hello.txt\ncp hello.txt copy.txt\nmv copy.txt old.txt\nrm old.txt\nls', out: 'hello robot\nhello.txt', note: 'cp copies, mv moves or renames, and rm deletes for good. There is no undo for rm.' },
    { where: 'edit', say: 'Three habits that save hours: press Tab to finish a long name for you, press the up arrow to bring back your last command, and press Ctrl+C (not ⌘C) to stop a program that is running.' },
    { where: 'mac', say: 'Make an empty script file and open it in TextEdit. Paste the script from “The complete code” and save.', cmd: `touch ${DIR}/first-robot.sh\nopen -e ${DIR}/first-robot.sh` },
    { where: 'mac', say: 'Run it. Run it a second time, and the diary has six lines.', cmd: `bash ${DIR}/first-robot.sh`, out: 'Saved in: /Users/yourname/robot_practice/logs\nStep 1: battery ok\nStep 2: battery ok\nStep 3: battery ok' },
    { where: 'mac', say: 'Give yourself permission to start the file directly. chmod +x means “make this file runnable”. The ./ means “in this folder”.', cmd: `cd ${DIR}\nchmod +x first-robot.sh\n./first-robot.sh` },
  ],
  errors: [
    { msg: 'No such file or directory', cause: 'Either the name is misspelled, or your terminal is standing in a different folder. It is nearly always the folder.', fix: 'pwd\nls', where: 'mac', then: 'pwd tells you where you are, and ls shows what is there. If the file is not in the list, use cd to go to the right folder.' },
    { msg: 'permission denied: ./first-robot.sh', cause: 'The file exists, but nobody has said that it may be run as a program.', fix: 'chmod +x first-robot.sh', where: 'mac' },
    { msg: 'command not found', cause: 'The first word is not a program your terminal knows. Check the spelling, and check for a missing space: cd.. is wrong, cd .. is right.', fix: 'cd ..', where: 'mac' },
  ],
  exercise: {
    task: 'Write a script called <code>backup.sh</code> in the same folder. It copies <code>logs/drive.txt</code> to <code>logs/drive-backup.txt</code>, then prints how many lines the backup has. The command <code>wc -l < FILE</code> counts the lines in a file.',
    check: `bash ${DIR}/backup.sh`, where: 'mac', expect: 'Lines saved:        9', checkNote: 'Check your answer. Your number depends on how often you ran the first script:',
    hints: ['Start with the same first lines as first-robot.sh, including set -e and cd.', 'Copy with cp FROM TO.', 'To put an answer inside a sentence, use $( ) the way first-robot.sh uses $(pwd).'],
    solution: [{ path: `${DIR}/backup.sh`, lang: 'bash', code: String.raw`#!/bin/bash
# Copies the robot diary and counts its lines.

set -e

cd ~/robot_practice
cp logs/drive.txt logs/drive-backup.txt
echo "Lines saved: $(wc -l < logs/drive-backup.txt)"
` }],
  },
  quiz: [
    { q: 'You type cat hello.txt and see “No such file or directory”, but you know the file exists. What do you check first?', a: [['Which folder the terminal is in, with pwd.', 'Yes. The terminal only looks in the folder it is standing in.', 1], ['Whether you need sudo.', 'sudo gives you more power, but it does not move you to the right folder.'], ['Whether the Mac needs a restart.', 'A restart changes nothing here, because the file is simply in another folder.']] },
    { q: 'What is the difference between > and >>?', a: [['Nothing. They are the same.', 'They look alike, but one of them can destroy a file.'], ['> replaces the file, and >> adds to the end.', 'Yes. Mixing them up is a common way to lose a log.', 1], ['> writes, and >> reads.', 'Both write. To read a file, use cat.']] },
    { q: 'A program keeps printing and will not stop. What do you press?', a: [['⌘C', 'On a Mac, ⌘C copies text. It does not stop a program.'], ['Ctrl+C', 'Yes. You will use this to stop almost every ROS 2 program.', 1], ['Close the window every time.', 'That often works, but some programs keep running in the background. Ctrl+C lets them clean up.']] },
  ],
  sources: [['Terminal User Guide (Apple)', 'https://support.apple.com/guide/terminal/welcome/mac'], ['The Linux command line for beginners (Ubuntu)', 'https://ubuntu.com/tutorials/command-line-for-beginners']],
  cheat: { title: 'Terminal', rows: [['pwd', 'Where am I?', 'mac'], ['ls', 'What is in this folder?', 'mac'], ['cd FOLDER', 'Go into a folder. cd .. goes up one, and cd alone goes home', 'mac'], ['cat FILE', 'Show what is in a file', 'mac'], ['chmod +x FILE', 'Allow a file to run as a program', 'mac']] },
};

const DEEP = ['logs', '2027', 'may'];
SCENES.terminal = Story({
  label: 'Folders inside folders. A yellow box marks the folder the terminal is in, and it moves with each cd command.',
  size: { wide: [960, 340], narrow: [360, 400] }, codeLang: 'bash', codeTitle: 'What you type',
  params: [{ id: 'n', label: 'How deep you go', min: 1, max: 3, step: 1, value: 1, format: (v) => `${v} folder${v > 1 ? 's' : ''}` }],
  code: (p, broken) => ['pwd', 'mkdir robot_practice', 'cd robot_practice', 'echo "hello robot" > hello.txt', `mkdir -p ${DEEP.slice(0, p.n).join('/')}`, `cd ${DEEP.slice(0, p.n).join('/')}`, broken ? 'cat hello.txt' : `cat ${'../'.repeat(p.n)}hello.txt`],
  build(p, broken, narrow) {
    const w = narrow ? 158 : 210, h = narrow ? 38 : 46, X = (d) => (narrow ? 8 + d * 26 : 30 + d * 64), Y = (r) => (narrow ? 10 + r * 48 : 14 + r * 62);
    const items = {}, names = ['~', 'robot_practice', ...DEEP.slice(0, p.n)], up = '../'.repeat(p.n);
    names.forEach((name, d) => {
      items['f' + d] = { t: 'box', x: X(d), y: Y(d), w, h, title: d ? name : '~ (home)', c: d ? '' : 'here', o: d ? 0 : 1 };
      if (d) items['k' + d] = { t: 'line', pts: [[X(d - 1) + 13, Y(d - 1) + h], [X(d - 1) + 13, Y(d) + h / 2], [X(d), Y(d) + h / 2]], o: 0 };
    });
    const fx = narrow ? 222 : 400, fy = Y(1), ox = narrow ? 8 : 640, oy = narrow ? 300 : 60, last = names.length - 1;
    items.file = { t: 'box', x: fx, y: fy, w: narrow ? 128 : 170, h, title: 'hello.txt', c: 'on', o: 0 };
    items.fk = { t: 'line', pts: [[X(1) + w, fy + h / 2], [fx, fy + h / 2]], o: 0 };
    items.out = { t: 'box', x: ox, y: oy, w: narrow ? 344 : 296, h: narrow ? 84 : 130, a: 'start', title: 'The terminal answers', sub: [''], mono: 1, o: 1 };
    const here = (from, to, at) => [[at, 'f' + from, { c: '' }], [at, 'f' + to, { c: 'here' }]];
    const walk = names.slice(2).flatMap((_, i) => here(i + 1, i + 2, 0.6 + i * 0.9)), arrive = 0.6 + p.n * 0.9;
    return { items, live: 4, breakAt: 5, steps: [
      { len: 4, hot: [0], text: 'A new terminal starts in your home folder. pwd asks “where am I?”.', do: [[0.8, 'out', { sub: ['/Users/yourname'] }]] },
      { len: 4, hot: [1], text: 'mkdir makes a folder inside the one you are in. You have not moved.', do: [[0.6, 'out', { sub: ['(nothing: it worked)'] }], [0.6, 'f1', { o: 1 }], [0.6, 'k1', { o: 1 }]] },
      { len: 3.5, hot: [2], text: 'cd moves you into it. From now on, commands look here first.', do: here(0, 1, 0.8) },
      { len: 4, hot: [3], text: 'echo prints text, and > puts it into a new file in the folder you are in.', do: [[0.8, 'file', { o: 1 }], [0.8, 'fk', { o: 1 }]] },
      { len: 3 + p.n * 1.2, hot: [4, 5], text: `Now you go ${p.n} folder${p.n > 1 ? 's' : ''} deeper. The file stays where it was.`, do: [...names.slice(2).flatMap((_, i) => [[0.3 + i * 0.2, 'f' + (i + 2), { o: 1 }], [0.3 + i * 0.2, 'k' + (i + 2), { o: 1 }]]), ...walk.map(([a, ...r]) => [a + 0.6, ...r])] },
      broken
        ? { len: 6, hot: [6], text: 'You ask for hello.txt, but the terminal only looks in the yellow folder. The file exists, just not here. This is the most common beginner error.', do: [[0.8, 'out', { sub: ['cat: hello.txt:', 'No such file or directory'], c: 'bad' }], [0.8, 'file', { c: '' }]] }
        : { len: 6, hot: [6], text: `Each ../ means “one folder up”. ${up} goes back up to the folder that holds the file.`, do: [[0.8, 'out', { sub: ['hello robot'] }], [0.8, 'file', { c: 'here' }]] },
    ] };
  },
});
}

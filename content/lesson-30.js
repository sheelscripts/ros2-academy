{
const DIR = '~/robot_ws/tools', check = `#!/bin/bash
# Builds and tests the packages you name, and stops at the first problem.
set -e
cd "$(dirname "$0")/.."
source /opt/ros/jazzy/setup.bash
export ROS_DOMAIN_ID=77

PACKAGES="\${*:-robot_description robot_gazebo}"

echo "== Build: $PACKAGES"
colcon build --packages-select $PACKAGES
source install/setup.bash

echo "== Test: $PACKAGES"
colcon test --packages-select $PACKAGES
for package in $PACKAGES; do
  colcon test-result --verbose --test-result-base "build/$package"
done

echo "== All checks passed"
`;
LESSONS[30] = {
  goal: 'By the end, you will know what DevOps means for a robot, and one single command will tell you whether your robot software is all right.',
  minutes: 45,
  needs: 'You need your workspace from Lesson 29, and Git from Lesson 4.',
  words: ['DevOps', 'CI', 'CD', 'deployment', 'script', 'Git'],
  scene: 'devops', whenTitle: 'Automate a step when',
  sceneNote: 'The slider sets how many changes you collect before you check them.',
  problem: `<p>Your robot drives. A friend wants the same software on a second robot. You copy the folder, forget one package, and nothing starts. You fix it on the robot, late in the evening. Next week, you copy again, and <strong>your fix is gone</strong>.</p>
    <p>Then somebody asks: which version is on which robot? Did anybody test it? Nobody knows. The code is good. The way from your computer to the robot is not.</p>`,
  analogy: `<p>Think of a bakery. A good recipe is not enough. Somebody tastes the dough, somebody weighs every loaf, somebody packs and delivers, and somebody listens when a customer says that the bread was too salty. Then the recipe gets better, and it begins again.</p>
    <p><strong>DevOps</strong> is this whole circle for software: write, check, pack, deliver, watch, and learn from it. The word is made of “development” and “operations”. It means that the same people care about both.</p>`,
  breaks: 'In a bakery, people taste. In DevOps, computers do most of the tasting, because they never get tired and never skip a step. And a bad loaf hurts nobody, while a bad robot can. So for robots, a person with a hand on the stop button is still part of the circle.',
  use: ['You have done it by hand twice, and you will do it again.', 'It is easy to forget a step, and forgetting it hurts.', 'Somebody else has to be able to do it without you.'],
  avoid: ['You do it once a year. Write down the steps instead.', 'You do not yet know the right steps. Do it by hand until you do. Otherwise you automate a mistake.', 'Somebody has to judge, for example whether it is safe to drive now. Leave that to a person.'],
  mistake: 'Many people think that DevOps is a <strong>tool</strong> or a <strong>job title</strong>, and begin with the biggest tool they have heard of. In companies, there really are DevOps engineers, who build the tools for the others. But a small script that everybody uses is worth more than a large system that nobody understands.',
  tree: [
    [0, 'robot_ws/', '', 'Your workspace, and your Git repository from Lesson 4.'],
    [1, 'tools/', 'new', 'Small helpers for the people who work on the robot. They do not run on the robot.'],
    [2, 'check.sh', 'new', 'Builds and tests, and says yes or no.'],
    [1, 'src/', '', 'Your packages.'],
    [1, 'build/', 'made', 'Here, colcon also keeps the results of the tests.'],
  ],
  patternNote: 'Every automatic check has the same form: do one thing, and stop at the first problem.',
  skeleton: { lang: 'bash', label: 'A check', code: `#!/bin/bash
set -e                    # stop at the first problem

echo "== FIRST STEP"
COMMAND_THAT_FAILS_WHEN_SOMETHING_IS_WRONG

echo "== NEXT STEP"
ANOTHER_COMMAND

echo "== All checks passed"
` },
  codeNote: 'The whole script rests on one agreement: every program ends with a number. 0 means “all is well”, and anything else means “something went wrong”. Computers read this number, and people read the text.',
  files: [{ path: `${DIR}/check.sh`, lang: 'bash', role: 'One command for all checks', code: check, notes: [
    ['#!/bin/bash', 'Says that bash should read this file.', 'Nothing here, because you start it with the word bash.'],
    ['# ', 'A comment for people.', 'Nothing breaks.'],
    ['set -e', 'Stops at the first command that fails.', 'The script carries on after an error, and says at the end that all is well. That is worse than no check.'],
    ['cd "$(dirname', 'Goes to the workspace, one folder above this script. So it does not matter where you call it from.', 'It only works if you stand in the right folder.'],
    ['source /opt', 'Loads ROS 2. In Lesson 34, this script runs on a computer where nobody has done that before.', 'On a fresh computer, it does not find the packages of ROS 2.'],
    ['export ROS_DOMAIN_ID', 'Gives the tests a radio channel of their own. Lesson 33 explains it.', 'If your simulation is running at the same time, the tests hear its messages, and may fail.'],
    ['PACKAGES=', 'The packages that you typed after the name of the script. If you typed none, it takes these two.', 'colcon does not know what to build.'],
    ['echo "== ', 'Says what comes next.', 'It still works, but you do not see which step has failed.'],
    ['colcon build', 'Builds the packages. Fails if one cannot be built.', 'It tests the old version.'],
    ['source install', 'Loads what has just been built.', 'The tests do not find your packages.'],
    ['colcon test --packages', 'Runs all the tests of these packages. It only writes down the results.', 'There are no results, or old ones.'],
    ['for package', 'Does the next line for each package.', 'You only see one package.'],
    ['colcon test-result', 'Reads the results, and fails if a test has failed. --verbose also says which one.', 'Failed tests go unnoticed, because colcon test does not stop for them.'],
    ['done', 'The end of the loop.', 'bash stops with a syntax error.'],
  ] }],
  run: [
    ROS.start,
    { where: 'box', say: 'Create the folder.', cmd: 'mkdir -p /robot_ws/tools' },
    { where: 'edit', say: 'Create the file check.sh in ~/robot_ws/tools, paste in the code, and save.' },
    { where: 'box', say: 'Check your two robot packages.', cmd: 'cd /robot_ws\nbash tools/check.sh', out: '== Build: robot_description robot_gazebo\n…\nSummary: 2 packages finished\n== Test: robot_description robot_gazebo\n…\nSummary: 0 tests, 0 errors, 0 failures, 0 skipped\nSummary: 0 tests, 0 errors, 0 failures, 0 skipped\n== All checks passed', note: 'There are 0 tests. So this only proves that both packages can be built. The next lesson changes that.' },
    { where: 'box', say: 'Look at the number at the end. $? is the number of the last command.', cmd: 'echo $?', out: '0' },
    { where: 'box', say: 'Now ask for a package that does not exist, and look at the number again.', cmd: 'bash tools/check.sh robot_dream\necho $?', out: "== Build: robot_dream\n[…] WARNING:colcon.colcon_core.package_selection:ignoring unknown package 'robot_dream' in --packages-select\n\nSummary: 0 packages finished\n…\ncolcon test-result: error: argument --test-result-base: Path 'build/robot_dream' does not exist\n2", note: 'colcon itself only warns, and that is easy to miss. But there are no results for this package, so the last step fails. Any number except 0 means trouble. Always test a check with something that is wrong.' },
    { where: 'mac', say: 'It works, so save it.', cmd: 'cd ~/robot_ws\ngit add tools/check.sh\ngit status\ngit commit -m "Add one command for all checks"' },
  ],
  errors: [
    { msg: 'colcon: command not found', cause: 'You are in a Mac terminal. colcon lives in the container.', fix: 'docker exec -it robot-course bash', where: 'mac' },
    { msg: '$\'\\r\': command not found', cause: 'The file was saved with Windows line endings. This happens when code has travelled through a Windows computer or some web pages.', fix: "sed -i 's/\\r$//' /robot_ws/tools/check.sh", then: 'This removes the invisible sign at the end of each line.' },
    { msg: 'It says “All checks passed”, but something is broken', cause: 'The check does not test this, or an error gets lost on the way, for example because of <code>|| true</code> or a missing <code>set -e</code>.', fix: 'grep -n "set -e\\||| true" /robot_ws/tools/check.sh', then: 'For every bug that slips through, ask: which check would have found it? Then add this check.' },
  ],
  exercise: {
    task: 'Add a third check: is the robot file from Lesson 23 still valid? It should only run if <code>robot_description</code> is in the list of packages.',
    check: 'bash /robot_ws/tools/check.sh | tail -n 9', expect: '== Robot file\nrobot name is: rover\n---------- Successfully Parsed XML ---------------\nroot Link: base_link has 5 child(ren)\n    child(1):  camera\n    child(2):  caster\n    child(3):  laser\n    child(4):  left_wheel\n    child(5):  right_wheel\n== All checks passed'.replace('== Robot file\n', ''),
    hints: ['You need two commands from Lesson 23: xacro and check_urdf.', 'It has to come after source install/setup.bash, because the robot file looks for another package.', 'In bash, [[ " $PACKAGES " == *" robot_description "* ]] asks whether the word is in the list. The spaces make sure that it is the whole word.'],
    solution: [{ path: `${DIR}/check.sh`, lang: 'bash', code: check.replace('echo "== All checks passed"', `if [[ " $PACKAGES " == *" robot_description "* ]]; then
  echo "== Robot file"
  xacro src/robot_description/urdf/robot.urdf.xacro > /tmp/robot.urdf
  check_urdf /tmp/robot.urdf
fi

echo "== All checks passed"`) }],
  },
  quiz: [
    { q: 'What is the best first step into DevOps for a small robot project?', a: [['Install Kubernetes.', 'That is a tool for hundreds of computers. It would only give you more work.'], ['Turn the steps that you repeat into one script.', 'Yes. It helps from the first day, and the larger tools use the same script later.', 1], ['Hire a DevOps engineer.', 'For a large team, that can make sense. For a small one, everybody does a little.']] },
    { q: 'A script prints “ERROR”, but ends with the number 0. What does an automatic system think?', a: [['That it has failed.', 'It does not read the text.'], ['That all is well.', 'Yes. Only the number counts. This is why set -e matters.', 1], ['It asks a person.', 'It only does that if somebody has set it up that way.']] },
    { q: 'You check after every change, and your friend checks once a month. Both find a bug. Who finds the cause faster?', a: [['You. Only one change can be the cause.', 'Yes. Small steps are the most important idea in this part of the course.', 1], ['Your friend, because they have more experience by then.', 'Their month of changes contains a hundred possible causes.'], ['Both equally fast.', 'The number of possible causes is very different.']] },
  ],
  sources: [['DORA, research on how software teams work well', 'https://dora.dev/capabilities/'], ['Running tests from the command line (ROS 2 Jazzy docs)', 'https://docs.ros.org/en/jazzy/Tutorials/Intermediate/Testing/CLI.html'], ['colcon test-result (colcon docs)', 'https://colcon.readthedocs.io/en/released/reference/verb/test-result.html']],
  cheat: { title: 'Checks', rows: [['bash tools/check.sh PACKAGE', 'Build and test, and stop at the first problem'], ['echo $?', 'Did the last command work? 0 means yes'], ['colcon test-result --verbose', 'Which tests have failed?']] },
};

SCENES.devops = Story({
  label: 'Changes to the robot code go around a circle: write, check, pack, deliver, watch. A faulty change is found at the check, or only on the robot.',
  size: { wide: [960, 380], narrow: [360, 560] }, codeLang: 'bash', codeTitle: 'The circle as commands',
  params: [{ id: 'n', label: 'Changes per check', min: 1, max: 9, step: 1, value: 3, format: (v) => `${v}` }],
  code: (p, broken) => ['git commit            # write', broken ? '# nobody checks' : 'bash tools/check.sh   # check', 'docker build          # pack', 'bash deploy.sh        # deliver', 'ros2 topic echo /diagnostics   # watch'],
  build(p, broken, narrow) {
    const box = (r, more) => ({ t: 'box', x: r[0], y: r[1], w: r[2], h: r[3], ...more }), names = [['Write', 'you'], ['Check', broken ? 'left out' : 'a script'], ['Pack', 'an image'], ['Deliver', 'to the robot'], ['Watch', 'how is it?']];
    const at = narrow ? [[10, 96], [130, 96], [250, 96], [250, 216], [70, 216]] : [[20, 110], [210, 110], [400, 110], [590, 110], [780, 110]], w = narrow ? 100 : 160, h = narrow ? 58 : 76, items = {};
    names.forEach(([title, sub], i) => { items['b' + i] = box([...at[i], w, h], { title, sub, c: i === 1 && broken ? 'dim' : 'nd' }); });
    const mid = (i) => [at[i][0] + w / 2, at[i][1] + h / 2];
    [[0, 1], [1, 2], [2, 3], [3, 4]].forEach(([a, b]) => { const A = at[a], B = at[b]; items['l' + a] = { t: 'line', pts: A[1] !== B[1] ? [[A[0] + w / 2, A[1] + h], [B[0] + w / 2, B[1]]] : B[0] > A[0] ? [[A[0] + w, A[1] + h / 2], [B[0], B[1] + h / 2]] : [[A[0], A[1] + h / 2], [B[0] + w, B[1] + h / 2]] }; });
    items.back = { t: 'line', c: 't', o: 0, pts: narrow ? [[70, 245], [40, 245], [40, 154]] : [[860, 186], [860, 236], [100, 236], [100, 186]] };
    items.bt = { t: 'txt', o: 0, x: narrow ? 48 : 480, y: narrow ? 194 : 260, a: narrow ? 'start' : 'middle', text: 'what you have learnt' };
    const bad = Math.ceil(p.n / 2) - 1, gap = narrow ? 32 : 46, x0 = (narrow ? 180 : 480) - (p.n - 1) * gap / 2, y0 = narrow ? 32 : 42;
    for (let i = 0; i < p.n; i++) items['t' + i] = { t: 'tok', x: x0 + i * gap, y: y0, text: String(i + 1), w: narrow ? 26 : 34, c: 'file', o: 0 };
    items.cap = { t: 'txt', x: narrow ? 180 : 480, y: narrow ? 66 : 82, text: `${p.n} change${p.n > 1 ? 's' : ''}, not checked yet`, o: 0 };
    items.r = box(narrow ? [10, 330, 340, 74] : [300, 286, 360, 70], { title: 'Where is the bug?', sub: '?', c: 'dim' });
    items.note = { t: 'txt', big: 1, x: narrow ? 180 : 480, y: narrow ? 440 : 374, text: '' };
    const all = (ch, d) => Array.from({ length: p.n }, (_, i) => [d, 't' + i, ch]);
    const steps = [{ len: 5, hot: [0], text: `You write ${p.n === 1 ? 'one change' : `${p.n} changes`}. One of them contains a bug, and you do not know it yet.`, do: [[0.3, 'b0', { c: 'on' }], ...Array.from({ length: p.n }, (_, i) => [0.5 + i * 0.25, 't' + i, { o: 1 }, 0.2]), [0.6, 'cap', { o: 1 }], [3.6, 'b0', { c: 'nd' }]] }];
    const tell = `one of ${p.n} change${p.n > 1 ? 's' : ''}`;
    if (broken) steps.push(
      { len: 6, hot: [1, 2, 3], text: 'Nobody checks. The bug is packed and delivered like everything else, and all looks well.', do: [[0.6, 'b2', { c: 'on' }], [1.8, 'b2', { c: 'nd' }], [1.8, 'b3', { c: 'on' }], [3, 'b3', { c: 'nd' }], [3, 'cap', { text: 'delivered, and still not checked' }]] },
      { len: 6, hot: [4], text: `The robot finds the bug, in front of a customer. Now you have to search in ${tell}, and in everything that has happened since.`, do: [[0.4, 'b4', { c: 'bad', sub: 'it hits a wall' }], [1, 't' + bad, { c: 'alarm' }], [1.2, 'r', { c: 'bad', sub: `${tell}, found on the robot` }]] },
      { len: 5, hot: [4], text: 'You have learnt something, but it was expensive. A check would have cost one minute.', do: [[0.4, 'back', { o: 1 }], [0.4, 'bt', { o: 1 }]] });
    else steps.push(
      { len: 6, hot: [1], text: `The check finds the bug before anybody else sees it. It must be in ${tell}. ${p.n === 1 ? 'You know at once where to look.' : p.n > 5 ? 'That is a long search.' : 'That is a short search.'}`, do: [[0.4, 'b1', { c: 'on' }], [1.4, 'b1', { c: 'bad', sub: 'stop' }], [1.6, 't' + bad, { c: 'alarm' }], [1.8, 'r', { c: p.n > 5 ? 'bad' : 'nd', sub: `${tell}, found by the script` }]] },
      { len: 6, hot: [2, 3], text: 'You repair it, and check again. Only now does the software go on: packed into an image, and delivered to the robot.', do: [[0.3, 't' + bad, { c: 'file' }], [0.6, 'b1', { c: 'nd', sub: 'passed' }], [0.6, 'cap', { text: 'all checked' }], [0.6, 'r', { title: 'The bug is repaired', c: 'nd' }], [1.6, 'b2', { c: 'on' }], [2.8, 'b2', { c: 'nd' }], [2.8, 'b3', { c: 'on' }], [4, 'b3', { c: 'nd' }]] },
      { len: 6, hot: [4], text: 'You watch how the robot does, and learn something for the next change. Then the circle begins again.', do: [[0.4, 'b4', { c: 'on' }], [1.6, 'back', { o: 1 }], [1.6, 'bt', { o: 1 }], [3, 'b0', { c: 'on' }]] });
    return { items, live: 1, breakAt: 1, steps };
  },
});
}

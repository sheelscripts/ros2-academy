{
const FILE = '~/robot_ws/.github/workflows/check.yml', yml = `name: Check

on:
  push:
    branches: [main]
  pull_request:

permissions:
  contents: read

jobs:
  check:
    runs-on: ubuntu-24.04
    container: ros:jazzy
    timeout-minutes: 20
    steps:
      - uses: actions/checkout@v7
      - name: Install what the package needs
        run: |
          apt-get update
          rosdep update
          rosdep install --from-paths src/robot_safety --ignore-src -y
      - name: Build and test
        run: bash tools/check.sh robot_safety
`;
LESSONS[34] = {
  goal: 'By the end, GitHub will build and test your robot software after every push, on a fresh computer, and show a green tick or a red cross.',
  minutes: 60,
  needs: 'You need Lesson 31, and the GitHub repository from Lesson 4.',
  words: ['CI', 'GitHub Actions', 'workflow', 'runner', 'branch', 'container'],
  scene: 'ci', whenTitle: 'Let GitHub check when',
  sceneNote: 'The slider sets the number that you commit: at which distance should the robot stop?',
  problem: `<p>You have a script that checks everything. But you have to remember to start it. On a Friday evening, you change “only one small thing”, and push without checking. On Monday, your friend gets your code, and <strong>nothing works</strong>.</p>
    <p>Or it is the other way round: on your computer, everything passes. On your friend’s computer, a library is missing, which you installed by hand months ago.</p>`,
  analogy: `<p>Think of the door of a train that closes by itself. Nobody has to remember it, and the train does not leave while a door is open.</p>
    <p><strong>Continuous integration</strong>, or CI, is this door for your code. After every push, a computer at GitHub that has never seen your project gets your code, installs what it needs, and runs your checks. Then it is thrown away. If your code works there, it does not depend on something that only exists on your Mac.</p>`,
  breaks: 'The door really does stop the train. CI at first only lights a red lamp. Somebody can still merge, unless you also set a rule in GitHub that forbids it. For private repositories, this rule needs a paid plan.',
  use: ['The code is on GitHub, and more than one person works on it. You in three months count as another person.', 'The checks take a few minutes, and nobody wants to wait for them.', 'You contribute to open source. Almost every ROS project checks your change like this, as you will see in Lesson 41.'],
  avoid: ['The test needs the real robot. Then you need a computer of your own next to the robot, and a person who watches.', 'You try things out every few minutes. Run the script on your own computer first. It answers sooner.', 'The test sometimes fails for no reason. Repair it first. Otherwise, people learn to ignore the red cross.'],
  mistake: 'Many people write all the build commands into the workflow file. Then there are two truths: one on your computer, and one at GitHub. They drift apart, and you can only test the second one by pushing. <strong>Let the workflow call your script</strong>, and nothing else.',
  tree: [
    [0, 'robot_ws/', '', 'Your workspace, and your repository.'],
    [1, '.github/workflows/', 'new', 'GitHub looks for workflows in exactly this folder.'],
    [2, 'check.yml', 'new', 'When to check, on which computer, and how.'],
    [1, 'tools/check.sh', '', 'The script from Lesson 30. It does the real work.'],
  ],
  patternNote: 'Every workflow answers three questions: when, where, and what?',
  skeleton: { lang: 'yaml', label: 'A workflow', code: `name: NAME
on: WHEN
jobs:
  JOB:
    runs-on: KIND_OF_COMPUTER
    steps:
      - uses: SOMETHING_THAT_OTHERS_HAVE_WRITTEN
      - run: YOUR_COMMAND
` },
  codeNote: 'The computer of GitHub has an Intel or AMD processor, and your Mac has an ARM one. For the tests, this is even useful: you find out whether your code works on both.',
  files: ROS.both((l) => [{ path: FILE, lang: 'yaml', role: 'The workflow', code: ROS.safety(yml)[l], notes: [
    ['name: Check', 'The name that you see on GitHub.', 'GitHub shows the path of the file instead.'], ['on:', 'When should it run?', 'GitHub does not accept the file.'], ['push:', 'After a push.', 'It does not run after a push.'], ['branches:', 'But only for the branch main. For all others, the next line is responsible.', 'With a pull request, it runs twice for each push.'], ['pull_request:', 'And for every pull request, before anything is merged.', 'You only find out after merging that something is broken.'],
    ['permissions:', 'What may this workflow do?', 'It gets the default rights, and depending on your settings, they are larger than necessary.'], ['contents: read', 'Only read the code. It does not need more.', 'It has no rights at all, and in a private repository, it cannot even get the code.'],
    ['jobs:', 'The list of jobs begins.', 'GitHub does not accept the file.'], ['check:', 'The first and only job. You choose the name.', 'GitHub does not accept the file.'], ['runs-on:', 'A fresh computer with Ubuntu 24.04.', 'GitHub does not accept the file.'], ['container:', 'Everything happens inside this image, the same one as in your Dockerfile.', 'ROS 2 is missing, and rosdep: not found.'], ['timeout-minutes', 'After 20 minutes, it gives up.', 'A test that hangs runs for 6 hours, and uses up your free minutes.'],
    ['steps:', 'What to do, one after the other. If a step fails, the job ends with a red cross.', 'GitHub does not accept the file.'], ['- uses: actions/checkout', 'Gets your code. This step was written by GitHub, and @v7 is its version.', 'The computer is empty, and the script is not there.'], ['- name: Install', 'A heading for the next step.', 'GitHub shows the first line of the command instead.'], ['run: |', 'A command. With the sign |, several lines may follow.', 'The step has nothing to do.'],
    ['apt-get update', 'Gets the list of programs that can be installed.', 'It cannot find any programs.'], ['rosdep update', 'Gets the list that says which program belongs to which name in package.xml.', 'rosdep says that your rosdep installation has not been initialised yet.'], ['rosdep install', 'Reads your package.xml, and installs what is on it.', 'Something is missing as soon as you use a library that is not in the image.'],
    ['- name: Build', 'A heading for the next step.', 'GitHub shows the command instead.'], ['run: bash', 'Your script from Lesson 30. If it ends with a number other than 0, there is a red cross.', 'The tick is always green, because nothing is checked.'],
  ] }]),
  run: ROS.both((l) => [
    { where: 'mac', say: 'Create the folder and the file, paste in the code, and save.', cmd: 'cd ~/robot_ws\nmkdir -p .github/workflows\ntouch .github/workflows/check.yml' },
    { where: 'mac', say: 'Test the workflow before you push. This starts the same image, copies your saved files into it like a fresh computer, and does the same steps. It takes a few minutes.', cmd: `cd ~/robot_ws\ngit add .github tools src/${l === 'py' ? 'robot_safety' : 'robot_safety_cpp'}\ngit commit -m "Check every push"\ngit archive HEAD | docker run --rm -i ros:jazzy bash -c '\n  mkdir /code && cd /code && tar -x\n  apt-get update && rosdep update\n  rosdep install --from-paths src/${l === 'py' ? 'robot_safety' : 'robot_safety_cpp'} --ignore-src -y\n  bash tools/check.sh ${l === 'py' ? 'robot_safety' : 'robot_safety_cpp'}'`, out: '…\n== All checks passed', note: 'git archive HEAD packs exactly what is in your last commit. If you forgot to add a file, you notice it here, and not on GitHub.' },
    { where: 'mac', say: 'Send it to GitHub. If it says that your token has no “workflow” permission, run gh auth refresh -s workflow once, and push again.', cmd: 'git push' },
    { where: 'mac', say: 'Watch it work. You can also see it in your browser, on the page of your repository, under Actions.', cmd: 'gh run watch', note: 'We did not run this step on GitHub itself, because that would have needed an account. We checked the file with the tool actionlint, and ran all its commands in the same image.' },
    { where: 'mac', say: 'Now see the red cross once. Make a branch, change the 0.0 in the rule to 0.1, and push. Then open a pull request.', cmd: `git switch -c try-a-mistake\nopen -e ${l === 'py' ? 'src/robot_safety/robot_safety/rules.py' : 'src/robot_safety_cpp/include/robot_safety_cpp/rules.hpp'}\ngit commit -am "A mistake on purpose"\ngit push -u origin try-a-mistake\ngh pr create --fill\ngh pr checks --watch` },
    { where: 'mac', say: 'Close it, and go back to main. The first command also deletes the branch, here and on GitHub. That is all right, because it only contains the mistake.', cmd: 'gh pr close try-a-mistake --delete-branch\ngit switch main' },
  ]),
  errors: [
    { msg: 'Nothing happens after the push', cause: 'The file is not in .github/workflows, or it does not end with .yml or .yaml. Or you pushed another branch than main, and there is no pull request.', fix: 'git ls-files .github', where: 'mac', then: 'You want to see .github/workflows/check.yml. If there is nothing, you forgot git add.' },
    { msg: 'It works on your computer, but not on GitHub', cause: 'Something is on your computer that is not in the project: a file that you have not committed, or a library that is missing in package.xml. This is exactly what CI is there for.', fix: 'git status --short', where: 'mac', then: 'Then read the log, and look for the <strong>first</strong> error. The later ones usually follow from it. gh run view --log-failed shows only the step that has failed.' },
    { msg: 'You have an error in your yaml syntax on line …', cause: 'The spaces at the beginning of a line are wrong. YAML does not allow tabs.', fix: 'git diff .github', where: 'mac', then: 'Compare the line with the code above. Lines that belong together have to begin in the same column.' },
  ],
  exercise: {
    task: 'A test fails on GitHub, and the log on the screen is not enough. Let the workflow keep the folder <code>log</code> for you to download, but <strong>only if something has failed</strong>. Use the ready-made step <code>actions/upload-artifact@v7</code>.',
    check: 'cd ~/robot_ws\ngrep -A 5 "Build and test" .github/workflows/check.yml', where: 'mac', expect: ROS.safety('      - name: Build and test\n        run: bash tools/check.sh robot_safety\n      - name: Keep the logs\n        if: failure()\n        uses: actions/upload-artifact@v7\n        with:'),
    hints: ['A step can have a condition. It is called if.', 'if: failure() means: only if an earlier step has failed.', 'The ready-made step needs two values under with: a name, and a path.'],
    solution: ROS.both((l) => [{ path: FILE, lang: 'yaml', code: ROS.safety(yml)[l] + '      - name: Keep the logs\n        if: failure()\n        uses: actions/upload-artifact@v7\n        with:\n          name: colcon-logs\n          path: log\n' }]),
  },
  quiz: [
    { q: 'Why does CI use a fresh computer every time?', a: [['Because GitHub has so many of them.', 'It would be easier for them to keep one for you.'], ['So that nothing is forgotten that only exists on your computer.', 'Yes. What works there works because of what is in the project.', 1], ['Because it is faster.', 'It is even slower, because everything has to be installed each time.']] },
    { q: 'The cross is red, but you are sure that your change is fine. What do you do?', a: [['Merge anyway.', 'After a few times, nobody looks at the cross any more.'], ['Delete the test.', 'Then you will never know whether it was right.'], ['Read the log, and find out what the test says.', 'Yes. Either your change is wrong, or the test is. Both are worth knowing.', 1]] },
    { q: 'What belongs in the workflow file?', a: [['As little as possible: when, where, and a call of your own script.', 'Yes. You can run the script everywhere, but the workflow only at GitHub.', 1], ['All commands to build and test.', 'Then you can only try them out by pushing.'], ['The code of the tests.', 'It belongs to the package, as in Lesson 31.']] },
  ],
  sources: [['Workflows (GitHub docs)', 'https://docs.github.com/en/actions/concepts/workflows-and-actions/workflows'], ['All settings in a workflow file (GitHub docs)', 'https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax'], ['The computers of GitHub (GitHub docs)', 'https://docs.github.com/en/actions/reference/runners/github-hosted-runners'], ['Rules for branches (GitHub docs)', 'https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches'], ['Ready-made steps for ROS', 'https://github.com/ros-tooling/setup-ros']],
  cheat: { title: 'GitHub Actions', rows: [['gh run watch', 'Watch the checks', 'mac'], ['gh run view --log-failed', 'Show only what has failed', 'mac'], ['gh pr checks', 'How are the checks of this pull request?', 'mac']] },
};

SCENES.ci = Story({
  label: 'A commit goes to a fresh computer at GitHub, which installs, builds and tests. Only if all steps pass may it join the main version.',
  size: { wide: [960, 400], narrow: [360, 580] }, codeLang: 'yaml', codeTitle: 'In check.yml, and in the test',
  params: [{ id: 's', label: 'You commit: stop at', min: 0, max: 0.4, step: 0.1, value: 0.3, format: (v) => `${(+v).toFixed(1)} m` }],
  code: (p, broken) => ['- uses: actions/checkout@v7', '- run: rosdep install ...', broken ? '- run: colcon build          # and no tests' : '- run: bash tools/check.sh robot_safety', '', broken ? '# nobody asks: does it stop at 0.2 m?' : 'the test asks: does it stop at 0.2 m?'],
  build(p, broken, narrow) {
    const box = (r, more) => ({ t: 'box', x: r[0], y: r[1], w: r[2], h: r[3], ...more }), good = +p.s >= 0.199, pass = broken || good, s = (+p.s).toFixed(1);
    const names = ['Get the code', 'Install', 'Build', 'Test'], R = narrow ? [10, 114, 340, 262] : [240, 20, 430, 360];
    const items = {
      you: box(narrow ? [60, 10, 240, 58] : [16, 156, 176, 84], { title: 'Your commit', sub: `stop at ${s} m`, c: 'nd' }), r: box(R, { title: 'A fresh computer at GitHub', sub: 'waiting', c: '', under: 1 }),
      main: box(narrow ? [60, 434, 240, 60] : [740, 156, 204, 84], { title: 'main', sub: 'the version for all', c: 'dim' }),
      a: { t: 'line', pts: narrow ? [[180, 68], [180, 114]] : [[192, 198], [240, 198]] }, b: { t: 'line', o: 0.3, pts: narrow ? [[180, 376], [180, 434]] : [[670, 198], [740, 198]] },
      note: { t: 'txt', big: 1, x: narrow ? 180 : 842, y: narrow ? 530 : 290, text: '' }, n2: { t: 'txt', x: narrow ? 180 : 842, y: narrow ? 556 : 318, text: '' } };
    names.forEach((title, i) => { items['s' + i] = box(narrow ? [24, 164 + i * 51, 312, 44] : [264, 84 + i * 72, 382, 60], { title, sub: narrow ? '' : 'not yet', c: 'dim', top: narrow ? 0 : 1 }); });
    const step = (i, at, len, ok, sub) => [[at, 's' + i, { c: 'on', sub: narrow ? '' : 'working …' }], [at + len, 's' + i, { c: ok ? 'nd' : 'bad', sub: narrow ? '' : sub }]];
    return { items, live: 2, breakAt: 2, steps: [
      { len: 5, hot: [0], text: `You push a commit. In it, the robot stops ${s} m before a wall. GitHub starts a computer that has never seen your project.`, do: [[0.6, 'you', { c: 'on' }], [2, 'you', { c: 'nd' }], [2, 'r', { sub: 'at work' }], ...step(0, 2.4, 1.2, true, 'done')] },
      { len: 5, hot: [1, 2], text: 'It installs what is on your list, and builds. If something only exists on your Mac, it fails here.', do: [...step(1, 0.4, 1.8, true, 'done'), ...step(2, 2.4, 1.4, true, 'done')] },
      { len: 6, hot: [2, 4], text: broken ? 'Somebody forgot the tests. The computer has built the code, and that is all. Nobody asks whether the robot stops.' : good ? `Then it runs your tests. With a wall at 0.2 m, the robot has to stand still. It stops at ${s} m already, so the test passes.` : `Then it runs your tests. With a wall at 0.2 m, the robot has to stand still. But it only stops at ${s} m, so the test fails.`, do: broken ? [[0.4, 's3', { c: 'bad', sub: narrow ? '' : 'left out', title: narrow ? 'Test: left out' : 'Test' }]] : step(3, 0.4, 1.8, good, good ? 'passed' : 'failed') },
      { len: 6, hot: broken ? [4] : [], text: broken ? (good ? 'The tick is green. This time, the number is a good one, by luck. Move the slider to 0.1, and it is green as well.' : `The tick is green, although the robot only stops at ${s} m. A check that cannot fail is worse than none, because people trust it.`) : good ? 'All steps have passed. There is a green tick, and the commit may join the version for all.' : 'There is a red cross. The mistake stays with you, and the version for all is still good.', do: [[0.4, 'r', { sub: pass ? 'all steps passed' : 'a step has failed' }], [0.8, 'b', { o: pass ? 1 : 0.3, c: pass ? '' : 'bad' }], [1.2, 'main', { c: pass ? (good ? 'nd' : 'bad') : 'dim', sub: pass ? `stops at ${s} m` : 'unchanged' }], [1.4, 'note', pass ? { text: 'Green tick', c: good && !broken ? 'strong' : 'bad' } : { text: 'Red cross', c: 'bad' }], [1.6, 'n2', { text: broken ? 'but nothing was tested' : '' }]] }] };
  },
});
}

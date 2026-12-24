{
const PKG = { py: 'robot_safety', cpp: 'robot_safety_cpp' };
const READY = `"""Checks whether a package could be shown to the world."""
import re
import sys
from pathlib import Path
import xml.etree.ElementTree as ET

folder = Path(sys.argv[1] if len(sys.argv) > 1 else '.')
root = ET.parse(folder / 'package.xml').getroot()
name = root.findtext('name')
emails = [m.get('email', '') for m in root.findall('maintainer')]
checks = {
    'The name has only small letters, digits and _':
        re.fullmatch(r'[a-z][a-z0-9_]+', name) is not None,
    'The version is higher than 0.0.0':
        root.findtext('version') != '0.0.0',
    'There is a real description':
        'TODO' not in root.findtext('description'),
    'There is a licence':
        'TODO' not in root.findtext('license'),
    'There is a file LICENSE':
        (folder / 'LICENSE').exists(),
    'There is a file README.md':
        (folder / 'README.md').exists(),
    'The maintainer can be reached':
        all('@' in e and 'example.com' not in e and 'todo' not in e
            for e in emails),
    'It says where the code lives':
        any(u.get('type') == 'repository' for u in root.findall('url')),
}

print(f'== {name}')
for text, good in checks.items():
    print('ok     ' if good else 'MISSING', text)
sys.exit(0 if all(checks.values()) else 1)
`;
LESSONS[45] = {
  goal: 'By the end, you will have a plan for the next 90 days that fits your week. And you will know how your own package gets to the place where everybody can install it with apt.',
  minutes: 50,
  needs: 'You need Lessons 31 and 44.',
  words: ['maintainer', 'working group', 'release', 'bloom', 'rosdistro', 'licence'],
  scene: 'ninety', whenTitle: 'Publish your own package when',
  sceneNote: 'The slider sets your hours per week. How long each task takes is only our estimate. Yours will be different.',
  problem: `<p>You are full of energy. You are going to write a driver, repair Nav2, and publish a package, all in January. In the second week, you have a cold. In the third, nothing is finished, and you do not dare to look at it. <strong>Most people do not stop because it is too hard, but because their first success comes too late.</strong></p>`,
  analogy: `<p>Think of learning to run. Whoever begins with a marathon stops after three days. The plan for beginners says: this week, three times for ten minutes. It looks too easy. But after each week, you have done what was on the list, and you want to go on.</p>
    <p>So the 90 days begin with something that takes an evening.</p>`,
  breaks: 'When you run, everything depends on you. Here, you also wait for others: for an answer, a review, a decision. So always have a second small thing to do while you wait.',
  use: ['It solves a problem that others have too, and you have not found a package that already does.', 'You use it yourself. Then you notice when it breaks.', 'You can look after it for a year or two, for about an hour a month.'],
  avoid: ['A similar package exists already. Improve that one. It has users and a maintainer who will be glad.', 'It only fits your own robot. Then a public repository is enough, without a release.', 'It contains something from your employer. Ask first, and get the answer in writing.'],
  mistake: 'Beginners publish everything at once, and then never look at it again. A package without a maintainer does more harm than none, because people build robots on it. <strong>A small package that somebody looks after is worth more than a big one that nobody answers for.</strong> And if you stop, write it in the README. That is no shame.',
  tree: ROS.both((l) => [
    [0, 'contrib/release_ready.py', 'new', 'Checks whether a package could be shown to the world.'],
    [0, `robot_ws/src/${l === 'py' ? 'robot_safety' : 'robot_safety_cpp'}/`, '', 'Your package from Lesson 31. It is only the example here, and is not published.'],
    [1, 'package.xml', 'changed', 'Gets your real address, and the place where the code lives.'],
    [1, 'LICENSE', 'new', 'What everybody may do with it.'],
    [1, 'README.md', 'new', 'What it does, how to start it, and what it cannot do.'],
    [1, 'CHANGELOG.rst', 'made', 'What has changed in each version. A tool begins it for you.'],
  ]),
  patternNote: 'With these few lines, a package gets into rosdistro, the big list of all ROS packages. One pull request to github.com/ros/rosdistro adds them. This is also a small first contribution that you now know how to make.',
  skeleton: { lang: 'yaml', label: 'An entry in the list of all ROS packages', code: `  NAME_OF_THE_REPOSITORY:
    source:
      type: git
      url: https://github.com/YOU/NAME_OF_THE_REPOSITORY.git
      version: BRANCH
    status: maintained
` },
  codeNote: 'The people who look after the list check every new package by hand. This program asks some of the same questions before, so that you do not lose a week.',
  lineNote: '',
  files: [{ path: '~/contrib/release_ready.py', lang: 'py', role: 'Is the package ready?', code: READY, notes: [
    ['"""Checks', 'Says what the program is for.', 'It works, but nobody knows what it does.'], ['import re', 'Brings in patterns for text.', 'NameError: re is not defined.'], ['import sys', 'Brings in access to the words after the command.', 'NameError: sys is not defined.'], ['from pathlib', 'Brings in a tool for folders and files.', 'NameError: Path is not defined.'], ['import xml', 'Brings in a reader for XML files.', 'NameError: ET is not defined.'],
    ['folder = ', 'Which package? If you say nothing, it is the folder that you are in.', 'The program does not know where to look.'], ['root = ', 'Opens the passport of the package.', 'There is nothing to check.'], ['name = ', 'What is it called?', 'The first check fails.'], ['emails = ', 'The addresses of all who look after it.', 'The check of the addresses fails.'], ['checks = {', 'A list: each question gets True or False.', 'There is nothing to print.'],
    ["'The name has", 'The first question.', 'It is not asked.'], ["re.fullmatch", 'The rule for names: it begins with a letter, and then come small letters, digits and _.', 'A name such as My-Robot is only refused later.'], ["'The version is", 'The next question.', 'It is not asked.'], ["root.findtext('version')", '0.0.0 is what the tool writes when it makes a package.', 'You publish a version that says “not begun yet”.'], ["'There is a real", 'The next question.', 'It is not asked.'], ["'TODO' not in root.findtext('description')", 'Has the text of the tool been replaced?', 'Everybody can read “TODO: Package description”.'], ["'There is a licence'", 'The next question.', 'It is not asked.'], ["'TODO' not in root.findtext('license')", 'Has a licence been filled in?', 'Without one, nobody may use it.'], ["'There is a file LICENSE'", 'The next question.', 'It is not asked.'], ["(folder / 'LICENSE')", 'Is the text of the licence there too?', 'The reviewer turns it down.'], ["'There is a file README", 'The next question.', 'It is not asked.'], ["(folder / 'README.md')", 'Is there a page that explains it?', 'Nobody knows how to start it.'], ["'The maintainer can", 'The next question.', 'It is not asked.'], ["all('@' in e", 'Is there a real address, and not the one from the template?', 'Nobody can report a mistake to you.'], ['for e in emails', 'It has to be right for every one of them.', 'Python complains, because e does not exist.'], ["'It says where", 'The last question.', 'It is not asked.'], ["any(u.get", 'Is there an address of the kind repository?', 'Your script who.sh from Lesson 39 finds nothing.'],
    ["print(f'== {name}')", 'A heading.', 'You do not see which package it is about.'], ['for text, good', 'Goes through all the questions.', 'You do not see any result.'], ["print('ok", 'ok, or MISSING, and the question.', 'You do not see any result.'], ['sys.exit', '0 if everything is there, and otherwise 1.', 'Other scripts think that all is well.'],
  ] }],
  run: ROS.both((l) => { const pkg = l === 'py' ? 'robot_safety' : 'robot_safety_cpp'; return [
    { where: 'edit', say: `<strong>Your 90 days.</strong> Copy this list, and cross out what does not fit:<br>
      <strong>Week 1: arrive.</strong> Make an account in the forum and in the chat. Read along, and say hello if you like. Repair one unclear sentence in the documentation.<br>
      <strong>Weeks 2 to 4: help.</strong> Repeat two reported mistakes, and write down what you see. Answer one question at Robotics Stack Exchange.<br>
      <strong>Weeks 5 to 8: the first code.</strong> One of your three issues from Lesson 44. Or add a test where there is none.<br>
      <strong>Weeks 9 to 11: go deeper.</strong> A second repair in the same project. Now people know you there. Listen in on a meeting of a working group.<br>
      <strong>Weeks 12 and 13: look back.</strong> What did you enjoy? Choose one project, and stay with it. Tidy up a package of your own.` },
    { where: 'edit', say: `<strong>Working groups</strong> meet by video, for example the one for the client libraries, which looks after rclpy and rclcpp. Guests may listen, and nobody has to say anything. The dates are in the calendar of the OSRA and in the forum, and the groups are described in the <a href="https://github.com/openrobotics/osra-policies-and-procedures" target="_blank" rel="noopener">charters</a>.` },
    { where: 'edit', say: `<strong>Google Summer of Code</strong> pays beginners for a project in open source, with a mentor, for about 90, 175 or 350 hours. You have to be at least 18, and there are a few more conditions. Whoever already contributes regularly is no longer a beginner. Open Robotics has taken part in earlier years. Whether it does so again, you see in the list of the organisations, which appears at the beginning of the year. Talk to the mentors before you apply, and write the application yourself.` },
    { where: 'mac', say: 'Now your own package. Make the program, paste it in, and save.', cmd: 'cd ~/contrib\ntouch release_ready.py\nopen -e release_ready.py' },
    { where: 'mac', say: 'Is your safety node ready for the world?', cmd: `python3 ~/contrib/release_ready.py ~/robot_ws/src/${pkg}`, out: `== ${pkg}\nok      The name has only small letters, digits and _\nok      The version is higher than 0.0.0\nok      There is a real description\nok      There is a licence\nMISSING There is a file LICENSE\nMISSING There is a file README.md\nMISSING The maintainer can be reached\nMISSING It says where the code lives` },
    ROS.start,
    { where: 'box', say: 'Install two tools: one that begins the list of changes, and bloom, which makes releases.', cmd: 'apt-get update\napt-get install -y python3-bloom python3-catkin-pkg' },
    { where: 'box', say: 'Try the list of changes in a copy, with a history of its own. The tool makes it from your commits, so good messages pay off.', cmd: `cp -r /robot_ws/src/${pkg} /tmp/trial\ncd /tmp/trial\ngit init -q\ngit config user.name "Your Name"\ngit config user.email you@example.com\ngit add .\ngit commit -q -m "Stop in front of a wall"\ncatkin_generate_changelog --all\ncat CHANGELOG.rst`, out: `…\nChangelog for package ${pkg}\n…\nForthcoming\n-----------\n* Stop in front of a wall\n* Contributors: Your Name` },
    { where: 'edit', say: `<strong>The way to apt install</strong>, so that you know it when you need it. Do not do it with this practice package:<br>
      1. The code is in a public repository, with a licence.<br>
      2. A pull request to <a href="https://github.com/ros/rosdistro" target="_blank" rel="noopener">ros/rosdistro</a> adds it to the list, as in the pattern above. Somebody looks at it.<br>
      3. You ask for a place for your releases at <a href="https://github.com/ros2-gbp/ros2-gbp-github-org" target="_blank" rel="noopener">ros2-gbp</a>, with a form.<br>
      4. <code>catkin_generate_changelog</code>, and then <code>catkin_prepare_release</code>, which raises the version and sets a tag.<br>
      5. <code>bloom-release --new-track --rosdistro jazzy --track jazzy NAME</code> prepares everything, and opens a pull request.<br>
      6. The build farm builds it for all computers. After the next big update of the distribution, everybody can install it with <code>apt install ros-jazzy-NAME</code>.` },
  ]; }),
  errors: [
    { msg: "FileNotFoundError: [Errno 2] No such file or directory: 'package.xml'", cause: 'The program is looking in a folder that is not a package.', fix: ROS.both((l) => `python3 ~/contrib/release_ready.py ~/robot_ws/src/${PKG[l]}`), where: 'mac', then: 'Name the folder in which package.xml lies.' },
    { msg: 'bash: catkin_generate_changelog: command not found', cause: 'The tool is not installed in this container. The name is old: catkin was the build system of ROS 1.', fix: 'apt-get update\napt-get install -y python3-catkin-pkg', then: 'Then try it again.' },
    { msg: 'You have not done anything for three weeks', cause: 'The next step on your list is too big, or it depends on somebody else.', fix: 'python3 /contrib/find_issues.py', then: 'Choose something that takes one evening. If you have promised somebody something, tell them that it will take longer, or that somebody else may have it. The command runs in the container robot-contrib.' },
  ],
  exercise: {
    task: `Make your safety package from Lesson 31 ready: a LICENSE, a README.md that says what it does and what it does not do, your address, and the place where the code lives. The program has to say ok eight times.`,
    check: ROS.both((l) => `python3 ~/contrib/release_ready.py ~/robot_ws/src/${PKG[l]} | grep -c "^ok"`), where: 'mac', expect: '8',
    hints: ['For the licence, copy the file from Lesson 43. You made it in my_angles.', 'The address of the maintainer is in package.xml. It may be the private one that GitHub offers you. example.com does not count.', 'The place belongs right after the licence: <url type="repository">https://github.com/YOU/robot_ws</url>'],
    solution: ROS.both((l) => { const pkg = PKG[l], dir = `~/robot_ws/src/${pkg}`; return [
      { path: 'Mac terminal', lang: 'bash', skipFile: true, code: `cp ~/contrib/my_angles/LICENSE ${dir}/
cd ${dir}
sed -i.bak 's#you@example.com#YOU@users.noreply.github.com#' package.xml
sed -i.bak 's#  <license>.*#&\\
  <url type="repository">https://github.com/YOU/robot_ws</url>#' package.xml
rm package.xml.bak
` },
      { path: `${dir}/README.md`, lang: 'text', code: `# ${pkg}

Stops a robot in front of a wall.

It listens to /scan and /cmd_vel_wanted, and sends safe commands to /cmd_vel.

Start it with: ros2 run ${pkg} safety_stop

It is not a certified safety system. It does not see glass,
and nothing that is above or below the lidar.
` }]; }),
  },
  quiz: [
    { q: 'You have three hours a week. What is a good first month?', a: [['Write a driver for a new sensor.', 'It is a good idea for later. After a month, you would still have nothing that helps anybody.'], ['Repair a sentence in the documentation, repeat two reported mistakes, and answer a question.', 'Yes. Each of them is done in one evening, and people get to know you.', 1], ['Read everything first, and then begin.', 'Nobody ever finishes reading. You learn most by doing something small.']] },
    { q: 'What does bloom do?', a: [['It writes the code for your package.', 'You do that.'], ['It prepares a version of your package, so that the build farm can make apt packages of it.', 'Yes. It also opens the pull request to rosdistro.', 1], ['It tests your package on a real robot.', 'Nobody does that for you.']] },
    { q: 'You no longer have time for your package, and twelve people use it. What is right?', a: [['Delete the repository.', 'Then twelve robots no longer build.'], ['Say it in the README, and ask whether somebody would like to take it over.', 'Yes. That is honest, and often somebody does.', 1], ['Say nothing. They will notice.', 'They lose days, because they wait for an answer.']] },
  ],
  sources: [['Releasing a package (ROS 2 docs)', 'https://docs.ros.org/en/rolling/Developer-Tools/Build/Releasing/Releasing-a-Package.html'], ['Getting into the list of all packages (ROS 2 docs)', 'https://docs.ros.org/en/rolling/Developer-Tools/Build/Releasing/Index-Your-Packages.html'], ['The first release with bloom (ROS 2 docs)', 'https://docs.ros.org/en/rolling/Developer-Tools/Build/Releasing/First-Time-Release.html'], ['What the reviewers of rosdistro look at', 'https://github.com/ros/rosdistro/blob/master/REVIEW_GUIDELINES.md'], ['Names of packages (REP 144)', 'https://reps.openrobotics.org/rep-0144/'], ['Questions about Google Summer of Code', 'https://developers.google.com/open-source/gsoc/faq'], ['Project governance and meetings (ROS 2 docs)', 'https://docs.ros.org/en/rolling/The-ROS2-Project/Governance.html']],
  cheat: { title: 'Your own package for everybody', rows: [['python3 ~/contrib/release_ready.py FOLDER', 'What is missing?', 'mac'], ['catkin_generate_changelog --all', 'Begin the list of changes'], ['catkin_prepare_release', 'Raise the version, and set a tag'], ['bloom-release --rosdistro jazzy --track jazzy NAME', 'Release a new version']] },
};

const JOBS = [['A sentence in the docs', 5], ['Repeat two reports', 6], ['The first small repair', 16], ['A second repair', 14], ['Your own package', 24]];
SCENES.ninety = Story({
  label: 'Thirteen weeks and five tasks. If the small ones come first, there is a success in the first weeks. If the big one comes first, you wait a long time.',
  size: { wide: [960, 400], narrow: [360, 560] }, codeLang: 'text', codeTitle: 'Your list',
  params: [{ id: 'h', label: 'Hours per week', min: 1, max: 8, step: 1, value: 4, format: (v) => `${v} h` }],
  code: (p, broken) => (broken ? [...JOBS].reverse() : JOBS).map(([name, h], i) => `${i + 1}. ${name.padEnd(24)} ${String(h).padStart(2)} h`),
  build(p, broken, narrow) {
    const h = +p.h, list = broken ? [...JOBS].reverse() : JOBS, x0 = narrow ? 14 : 250, bw = narrow ? 332 : 670, X = (w) => x0 + w / 13 * bw, top = narrow ? 44 : 30, row = narrow ? 76 : 54, bh = narrow ? 26 : 30;
    let sum = 0; const span = list.map(([name, n]) => { const a = sum / h; sum += n; return [name, a, sum / h]; }), first = span[0][2], done = span.filter(([, , b]) => b <= 13.001).length, wk = (w) => { const n = Math.ceil(w - 0.001); return `week ${n}`; };
    const items = { g: { t: 'fn', w: 0, draw(put, s) {
      span.forEach(([name, a, b], i) => {
        const y = top + i * row, end = Math.min(b, 13), now = Math.min(end, s.w), full = s.w >= b - 0.001 && b <= 13.001;
        Rover.text(put, 'n' + i, narrow ? x0 : x0 - 14, narrow ? y - 8 : y + 20, name, narrow, full ? 'strong' : '', 1, narrow ? 'start' : 'end');
        put('<b' + i, 'rect', { x: x0, y, width: bw, height: bh, class: 'thing', opacity: 0.35 });
        if (now > a) put('d' + i, 'rect', { x: X(a).toFixed(1), y, width: Math.max(1, X(now) - X(a)).toFixed(1), height: bh, class: 'thing ' + (full ? 'nd' : 'on') });
      });
      const y1 = top + 4 * row + bh; Rover.line(put, 'now', [[X(s.w), top - 4], [X(s.w), y1 + 8]], '', 0.7);
      Rover.text(put, 't', narrow ? 180 : x0 + bw / 2, y1 + 32, `day ${Math.round(s.w * 7)} of 91`, narrow, 't');
    } },
      note: { t: 'txt', big: 1, x: narrow ? 180 : x0 + bw / 2, y: narrow ? 470 : 346, text: '' }, n2: { t: 'txt', x: narrow ? 180 : x0 + bw / 2, y: narrow ? 500 : 374, text: '' } };
    const f = Math.min(first, 13), late = first > 13.001, name = list[0][0];
    return { items, live: 1, breakAt: 0, steps: [
      { len: 1 + Math.max(2, f * 0.6), hot: [0], text: broken ? (late ? `You begin with the biggest: your own package. With ${h} ${h === 1 ? 'hour' : 'hours'} a week, it is not finished after 90 days.` : `You begin with the biggest: your own package. It is finished in ${wk(first)}. Until then, there is nothing to show.`) : `You begin with the smallest. “${name}” is done in ${wk(first)}, and you see that it works.`, do: [[0.4, 'g', { w: f }, Math.max(1.6, f * 0.6)]] },
      { len: 1 + Math.max(1.5, (13 - f) * 0.5), hot: [1, 2, 3, 4], text: late ? 'Nothing else on the list has even begun.' : 'Then comes one after the other. While you wait for an answer, you begin with the next one.', do: late ? [] : [[0.4, 'g', { w: 13 }, Math.max(1.2, (13 - f) * 0.5)]] },
      { len: 6.5, hot: [], text: broken ? (done === 5 ? 'With this many hours, you manage everything all the same. But the first success came late, and most people do not hold out that long.' : `After 90 days, ${done === 0 ? 'nothing is' : done === 1 ? 'one task is' : `${done} tasks are`} finished. Compare it with the other order.`) : done === 5 ? 'Everything is finished within 90 days. If you have this much time, that is great. Nobody expects it.' : `After 90 days, ${done} of 5 are finished. That is a good result, because every one of them has helped somebody.`, do: [[0.4, 'note', { text: `${done} of 5 finished`, c: broken && done < 5 ? 'bad' : 'strong' }], [0.8, 'n2', { text: late ? 'and no success yet' : `the first success: ${wk(first)}` }]] }] };
  },
});
}

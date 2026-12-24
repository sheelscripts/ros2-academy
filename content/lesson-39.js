{
LESSONS[39] = {
  goal: 'By the end, you will know which group looks after what, and for any package on your computer you will find out in seconds who looks after it, and where to ask.',
  minutes: 35,
  needs: 'You need Lessons 3 and 4. If you like, you can do Lessons 39 to 41 right after Lesson 4.',
  words: ['open source', 'maintainer', 'issue', 'working group', 'REP', 'package'],
  scene: 'whereto', whenTitle: 'Ask in public when',
  sceneNote: 'The slider chooses what you want to say.',
  problem: `<p>You have found a mistake in a tutorial. You would like to tell somebody. But whom? There is a forum, a chat, a question site, and more than a hundred places on GitHub. You are afraid of bothering the wrong person, so you say nothing. <strong>The next beginner makes the same mistake tomorrow.</strong></p>`,
  analogy: `<p>Think of a small town. The <strong>town council</strong> decides on the rules and the money. Each <strong>club</strong> looks after its own thing: the football pitch, the library, the choir. And there are the <strong>people who live there</strong>. Anybody can report a broken lamp, and anybody can help to paint the library.</p>
    <p>In open robotics, the council is called the OSRA. The clubs are projects such as ROS and Gazebo. And you have just moved in.</p>`,
  breaks: 'In a town, you belong because you live there, and the lamps are repaired by paid staff. Here, you belong because you take part. Many of the people who answer you do so in their free time, so an answer can take days or weeks.',
  use: ['Somebody else could have the same question. In public, one answer helps everybody.', 'You want to know whether something is a mistake or on purpose.', 'You want to help, and do not know where to begin.'],
  avoid: ['It is a security hole. Write to security@openrobotics.org, so that it can be repaired before attackers read about it.', 'You have not searched yet. Most first questions have an answer already.', 'It contains secrets: passwords, your address, or the plans of your employer. What is public stays public.'],
  mistake: 'Beginners write a private message to a person whose name they have seen. That person may be on holiday, or may have left the project, and nobody else can help. <strong>Ask the place, and not the person.</strong>',
  tree: [
    [0, 'robot_ws/tools/', '', 'Your own small helpers. If the folder does not exist yet, you make it below.'],
    [1, 'who.sh', 'new', 'Tells you who looks after a package, and where to ask.'],
    [0, '/opt/ros/jazzy/share/', '', 'Every installed ROS 2 package has a folder here.'],
    [1, 'turtlesim/package.xml', '', 'The passport of the package: name, version, licence, people and addresses.'],
  ],
  patternNote: 'You know package.xml from Lesson 7, or you will meet it there. It is written for computers and for people. The lines below are the ones for people.',
  skeleton: { lang: 'xml', label: 'The lines for people in every package.xml', code: `<name>PACKAGE</name>
<version>1.2.3</version>
<maintainer email="WHO@WHERE">WHO LOOKS AFTER IT</maintainer>
<license>WHAT YOU MAY DO WITH IT</license>
<url type="bugtracker">WHERE TO REPORT MISTAKES</url>
<url type="repository">WHERE THE CODE LIVES</url>
` },
  codeNote: 'The script finds the passport of a package and prints the lines for people. It mixes two languages: bash finds the file, and Python reads it.',
  lineNote: '',
  files: [{ path: '~/robot_ws/tools/who.sh', lang: 'bash', role: 'Shows who looks after a package', code: `#!/bin/bash
# bash who.sh PACKAGE: who looks after this package, and where do I ask?
source /opt/ros/jazzy/setup.bash
set -e
package="\${1:?Which package? For example: bash who.sh turtlesim}"
file="$(ros2 pkg prefix "$package")/share/$package/package.xml"

python3 - "$file" <<'PYTHON'
import sys
import xml.etree.ElementTree as ET

root = ET.parse(sys.argv[1]).getroot()
print('Package:   ', root.findtext('name'), root.findtext('version'))
print('Licence:   ', ', '.join(x.text for x in root.findall('license')))
print('Looked after by:', ', '.join(x.text for x in root.findall('maintainer')))
for url in root.findall('url'):
    print(f"{url.get('type', 'website')}: {url.text}")
PYTHON
`, notes: [
    ['#!/bin/bash', 'Says that this file is for bash.', 'It works here, because you start it with bash.'], ['# bash who.sh', 'A comment that says how to use it.', 'Nothing changes. But in a year you will be glad of it.'], ['source /opt/ros', 'Makes the ros2 command available.', 'ros2: command not found, if your terminal has not done it already.'], ['set -e', 'Stops at the first error.', 'It goes on with an empty path, and you get a confusing error.'],
    ['package="${1:?', 'Takes the first word after the name of the script. If there is none, it prints the text after the question mark, and stops.', 'If you forget the name, you get a strange error.'], ['file="$(ros2', 'Asks ROS 2 where the package is, and adds the way to its passport.', 'The script does not know which file to read.'], ['python3 - ', 'Starts Python with the lines below, up to the word PYTHON. The - means: the program comes from here. "$file" is passed on to it.', 'bash tries to run Python code, and fails.'],
    ['import sys', 'Brings in access to the words after the command.', 'NameError: sys is not defined.'], ['import xml', 'Brings in a reader for XML files.', 'NameError: ET is not defined.'], ['root = ', 'Opens the passport. root is its outermost tag.', 'There is nothing to print.'], ["print('Package", 'Prints the name and the version.', 'The line is missing.'], ["print('Licence", 'Prints the licence. Some packages have several.', 'The line is missing.'], ["print('Looked", 'Prints all the people who look after it.', 'The line is missing.'], ['for url', 'Goes through all addresses in the passport.', 'You do not see where to ask.'], ['print(f"{url', 'Prints what kind of address it is, and the address. If the kind is missing, it is a website.', 'The loop has nothing to do, and Python complains.'], ['PYTHON', 'The end of the Python part.', 'bash warns that it never found the end.'],
  ] }],
  run: [
    { where: 'edit', say: `First the map. You do not have to learn it by heart.<br>
      <strong>OSRF</strong>, the Open Source Robotics Foundation: a non-profit organisation. The name Open Robotics belongs to it as well.<br>
      <strong>OSRA</strong>, the Open Source Robotics Alliance: since 2024, it governs ROS, Gazebo, Open-RMF and more. Companies and people are members. A committee, the TGC, keeps an eye on all the projects.<br>
      <strong>PMC</strong>, the project management committee: each project has one. It decides on the daily business.<br>
      <strong>Committers</strong>: people who may accept changes into certain repositories. Someone who helps well for a long time can be asked to become one.<br>
      <strong>Working groups</strong>: people who meet about one subject, usually by video.<br>
      <strong>Nav2</strong> (driving) and <strong>MoveIt</strong> (arms): big projects with their own teams and their own rules.` },
    { where: 'mac', say: 'Make the folder and the file. Paste in the code above, and save.', cmd: 'mkdir -p ~/robot_ws/tools\ncd ~/robot_ws\ntouch tools/who.sh\nopen -e tools/who.sh' },
    ROS.start,
    { where: 'box', say: 'Who looks after the turtle?', cmd: 'bash /robot_ws/tools/who.sh turtlesim', out: 'Package:    turtlesim 1.8.4\nLicence:    BSD\nLooked after by: Alejandro Hernandez Cordero\nwebsite: http://www.ros.org/wiki/turtlesim\nbugtracker: https://github.com/ros/ros_tutorials/issues\nrepository: https://github.com/ros/ros_tutorials', note: 'The version can be a newer one. The line bugtracker is the one you need when something is broken.' },
    { where: 'box', say: 'Not every package says as much. Here, only the people and the licence are there.', cmd: 'bash /robot_ws/tools/who.sh ros_gz_sim', out: 'Package:    ros_gz_sim 1.0.25\nLicence:    Apache 2.0\nLooked after by: Aditya Pande, Alejandro Hernandez', note: 'Then look it up at <a href="https://index.ros.org/" target="_blank" rel="noopener">index.ros.org</a>. Type in the name, and you find the repository.' },
    { where: 'edit', say: `Now you only have to know which place is for what:<br>
      <strong>“How do I …?”</strong> → <a href="https://robotics.stackexchange.com/" target="_blank" rel="noopener">Robotics Stack Exchange</a>.<br>
      <strong>A mistake in one package</strong> → an issue in its repository.<br>
      <strong>A mistake in the documentation</strong> → an issue in <a href="https://github.com/ros2/ros2_documentation/issues" target="_blank" rel="noopener">ros2_documentation</a>.<br>
      <strong>You cannot tell which package it is</strong> → an issue in <a href="https://github.com/ros2/ros2/issues" target="_blank" rel="noopener">ros2/ros2</a>.<br>
      <strong>An idea, or something big</strong> → <a href="https://discourse.openrobotics.org/" target="_blank" rel="noopener">Open Robotics Discourse</a>, the forum.<br>
      <strong>A quick word</strong> → the chat, <a href="https://openrobotics.zulipchat.com/" target="_blank" rel="noopener">Zulip</a>.<br>
      <strong>A security hole</strong> → by email to security@openrobotics.org.` },
  ],
  errors: [
    { msg: 'Package not found', cause: 'The package is not installed in this container, or the name has a typing mistake.', fix: 'ros2 pkg list | grep turtle', then: 'You want to see the exact name. If it is not installed, look for it at index.ros.org.' },
    { msg: 'line 5: 1: Which package? For example: bash who.sh turtlesim', cause: 'You did not say which package. The script stops on purpose.', fix: 'bash /robot_ws/tools/who.sh turtlesim' },
    { msg: 'bash: /robot_ws/tools/who.sh: No such file or directory', cause: 'The file is in another folder, or TextEdit has added .txt to the name.', fix: 'ls ~/robot_ws/tools', where: 'mac', then: 'You want to see who.sh. If it says who.sh.txt, rename it: mv ~/robot_ws/tools/who.sh.txt ~/robot_ws/tools/who.sh' },
  ],
  exercise: {
    task: 'Many packages do not say where to report mistakes. Let the script notice it: if there is <strong>no address of the kind bugtracker</strong>, it should print a tip with the address of the package at index.ros.org.',
    check: 'bash /robot_ws/tools/who.sh ros_gz_sim | tail -n 1\nbash /robot_ws/tools/who.sh turtlesim | tail -n 1', expect: 'No bugtracker. Try https://index.ros.org/p/ros_gz_sim/\nrepository: https://github.com/ros/ros_tutorials',
    hints: ['Collect the kinds of all addresses first. Then ask whether bugtracker is among them.', "url.get('type') gives you the kind of one address.", "any(url.get('type') == 'bugtracker' for url in root.findall('url')) is True if at least one fits. Put not in front of it."],
    solution: [{ path: '~/robot_ws/tools/who.sh', lang: 'bash', code: `#!/bin/bash
# bash who.sh PACKAGE: who looks after this package, and where do I ask?
source /opt/ros/jazzy/setup.bash
set -e
package="\${1:?Which package? For example: bash who.sh turtlesim}"
file="$(ros2 pkg prefix "$package")/share/$package/package.xml"

python3 - "$file" <<'PYTHON'
import sys
import xml.etree.ElementTree as ET

root = ET.parse(sys.argv[1]).getroot()
print('Package:   ', root.findtext('name'), root.findtext('version'))
print('Licence:   ', ', '.join(x.text for x in root.findall('license')))
print('Looked after by:', ', '.join(x.text for x in root.findall('maintainer')))
for url in root.findall('url'):
    print(f"{url.get('type', 'website')}: {url.text}")
PYTHON
`.replace("url.text}\")\nPYTHON", "url.text}\")\nif not any(url.get('type') == 'bugtracker' for url in root.findall('url')):\n    print(f\"No bugtracker. Try https://index.ros.org/p/{root.findtext('name')}/\")\nPYTHON") }],
  },
  quiz: [
    { q: 'Your own node does not receive any messages, and you do not know why. Where do you ask?', a: [['In an issue at ros2/ros2.', 'Issues are for mistakes in ROS 2 itself. Your question would be closed, or moved.'], ['At Robotics Stack Exchange.', 'Yes. “How do I …?” belongs there, and the next person finds the answer.', 1], ['In an email to a committer.', 'They get a lot of mail, and nobody else would profit from the answer.']] },
    { q: 'You have noticed that somebody could take over any robot with a certain message. What do you do?', a: [['Open an issue at once, so that everybody is warned.', 'Attackers read it too, and there is no repair yet.'], ['Write to security@openrobotics.org.', 'Yes. The team can repair it first, and announce it afterwards.', 1], ['Nothing. They surely know.', 'Perhaps nobody knows. Better twice than never.']] },
    { q: 'What does a committer do?', a: [['Checks changes, and may accept them into certain repositories.', 'Yes. Most of them began with small contributions, like you.', 1], ['Is the only one who may suggest a change.', 'Anybody may suggest one.'], ['Is paid by the foundation for it.', 'Some are paid by their employer, and many are not paid at all.']] },
  ],
  sources: [['Project governance (ROS 2 docs)', 'https://docs.ros.org/en/rolling/The-ROS2-Project/Governance.html'], ['Contributing to ROS (ROS 2 docs)', 'https://docs.ros.org/en/rolling/The-ROS2-Project/Contributing.html'], ['The Open Source Robotics Alliance', 'https://osralliance.org/'], ['Charters of the projects and groups', 'https://github.com/openrobotics/osra-policies-and-procedures'], ['The Open Source Robotics Foundation', 'https://www.openrobotics.org/'], ['Every ROS package (ROS Index)', 'https://index.ros.org/']],
  cheat: { title: 'Where to ask', rows: [['bash /robot_ws/tools/who.sh PACKAGE', 'Who looks after it, and where to report mistakes'], ['ros2 pkg xml PACKAGE', 'The whole passport of a package']] },
};

const SAY = ['How do I …?', 'A package is broken', 'The docs are wrong', 'A security hole', 'A big idea'];
const PLACE = [['Robotics Stack Exchange', 'questions and answers'], ['Issue at the package', 'its own repository'], ['Issue at ros2_documentation', 'the pages at docs.ros.org'], ['security@openrobotics.org', 'not public'], ['Open Robotics Discourse', 'the forum']];
SCENES.whereto = Story({
  label: 'You have something to say, and five places to say it. Each kind of message belongs to one of them. If everything goes to the same place, most of it is lost.',
  size: { wide: [960, 400], narrow: [360, 570] }, codeLang: 'text', codeTitle: 'Your message',
  params: [{ id: 'k', label: 'You want to say', min: 0, max: 4, step: 1, value: 2, format: (v) => SAY[v] }],
  code: (p, broken) => [`What:    ${SAY[p.k]}`, 'First:   search, somebody may have asked before', `Where:   ${broken ? 'the first issue tracker I can find' : PLACE[p.k][0]}`, `Who:     ${p.k == 3 && !broken ? 'only the security team can read it' : 'everybody can read it'}`],
  build(p, broken, narrow) {
    const k = +p.k, to = broken ? 1 : k, good = to === k, lane = narrow ? 26 : 520;
    const R = (i) => narrow ? [52, 128 + i * 66, 300, 56] : [560, 12 + i * 77, 384, 66], mid = (i) => R(i)[1] + R(i)[3] / 2;
    const items = {
      you: { t: 'box', x: narrow ? 60 : 16, y: narrow ? 8 : 150, w: narrow ? 240 : 230, h: narrow ? 56 : 90, title: 'You', sub: SAY[k], c: 'nd' },
      way: { t: 'line', o: 0.3, pts: narrow ? [[60, 36], [lane, 36], [lane, mid(to)], [52, mid(to)]] : [[246, 195], [lane, 195], [lane, mid(to)], [560, mid(to)]] },
      m: { t: 'tok', c: k === 3 ? 'alarm' : 'file', text: '?', w: 28, o: 0, x: narrow ? lane : 290, y: narrow ? 60 : 195 },
      note: { t: 'txt', big: 1, x: narrow ? 180 : 250, y: narrow ? 488 : 300, text: '' }, n2: { t: 'txt', x: narrow ? 180 : 250, y: narrow ? 514 : 328, text: '' } };
    PLACE.forEach(([title, sub], i) => { const r = R(i); items['p' + i] = { t: 'box', x: r[0], y: r[1], w: r[2], h: r[3], title, sub, c: '' }; });
    const LOST = ['It gets closed: not a mistake', 'Right, by luck', 'Moved, days later', 'Attackers read it first', 'Too big for this place'];
    return { items, live: 1, breakAt: 1, steps: [
      { len: 5, hot: [0, 1], text: 'You have something to say. Before you write, you search: with a bit of luck, the answer is already there.', do: [[0.4, 'you', { c: 'on' }]] },
      { len: 5.5, hot: [2], text: broken ? 'You take the first place that you know, whatever it is about.' : `“${SAY[k]}” belongs to exactly one of the five places.`, do: [[0.2, 'way', { o: 1 }], [0.4, 'm', { o: 1 }, 0.2], ...(narrow ? [[0.8, 'm', { y: mid(to) }, 2]] : [[0.8, 'm', { x: lane }, 1.2], [2, 'm', { y: mid(to) }, 1.2]]), [3.4, 'p' + to, { c: good ? 'on' : 'bad' }]] },
      { len: 6, hot: [3], text: good ? (broken ? 'This time, it is the right place, by luck. Move the slider, and see what happens to the rest.' : k === 3 ? 'Only a few people can read it. They repair it, and only then does everybody hear about it.' : 'The people who can help read this place. And whoever has the same problem tomorrow finds the answer.') : k === 3 ? 'Everybody can read it, attackers too, and there is no repair yet. This is the one mistake that does real harm.' : 'The people who read this place cannot help. If you are lucky, somebody sends you on.', do: [[0.4, 'p' + to, { c: good ? 'nd' : 'bad', sub: good ? 'somebody can help here' : 'nobody can help here' }], ...(good ? [] : [[0.8, 'p' + k, { c: 'open', sub: 'here, they would have helped' }]]), [0.8, 'note', good ? { text: broken ? 'Right, by luck' : 'It arrives', c: broken ? 'bad' : 'strong' } : { text: LOST[k], c: 'bad' }]] }] };
  },
});
}

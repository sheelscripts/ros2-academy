{
const HEAD = { py: `import math


def normalize(angle):
    """Return the same direction, as an angle between -pi and pi."""
    if angle > math.pi:
        angle -= 2 * math.pi
    if angle < -math.pi:
        angle += 2 * math.pi
    return angle
`, cpp: `#pragma once

#include <cmath>

// Returns the same direction, as an angle between -pi and pi.
inline double normalize(double angle)
{
  if (angle > M_PI) {
    angle -= 2 * M_PI;
  }
  if (angle < -M_PI) {
    angle += 2 * M_PI;
  }
  return angle;
}
` }, TRY = { py: `import math

from angles import normalize

# A robot that has turned three times, and then a little more.
angle = 3 * 2 * math.pi + 0.5
print(f'Expected: 0.50   Got: {normalize(angle):.2f}')
`, cpp: `#include <cstdio>

#include "angles.hpp"

int main()
{
  // A robot that has turned three times, and then a little more.
  const double angle = 3 * 2 * M_PI + 0.5;
  std::printf("Expected: 0.50   Got: %.2f\\n", normalize(angle));
  return 0;
}
` };
const LIB = { py: 'angles.py', cpp: 'angles.hpp' }, REP = { py: 'reproduce.py', cpp: 'reproduce.cpp' };
const RUN = { py: 'python3 reproduce.py', cpp: 'g++ -std=c++17 reproduce.cpp -o /tmp/reproduce && /tmp/reproduce' };
const D = '~/contrib/robot_angles/';
LESSONS[40] = {
  goal: 'By the end, you will know five ways to help, from easy to hard, and you will have made a tiny program that shows a mistake to anybody in one second. That alone is a real contribution.',
  minutes: 45,
  needs: 'You need Lessons 3 and 4.',
  words: ['issue', 'maintainer', 'open source', 'radian', 'function'],
  scene: 'report', whenTitle: 'Report a mistake when',
  sceneNote: 'The slider sets how often the robot has turned around.',
  problem: `<p>Your robot is told to turn a little to the left. Instead, it spins round and round. It worked all morning. You write: <strong>“The robot goes crazy, please help!”</strong> Three days later, there is one answer: “What did you do, exactly?” Nobody can repair what nobody can see.</p>`,
  analogy: `<p>Think of a visit to the garage. “My car makes a noise” costs the mechanic half a day. “It rattles at the front left, only when I brake, and only below 30” costs five minutes.</p>
    <p>The second driver cannot repair cars either. But they have done half of the work. <strong>That is how you can help a project without writing any code for it.</strong></p>`,
  breaks: 'The mechanic has your car in the garage. A maintainer has never seen your robot, your computer or your program. So you have to send something that shows the mistake without any of them.',
  use: ['You can make it happen again, or you can say how often it happens.', 'You use the newest version of your distribution, and it still happens.', 'You have searched, and nobody has reported it yet.'],
  avoid: ['The mistake is in your own code. Making the small example often shows you that, and it saves everybody some time.', 'There is already an issue. Then add what you know there: your version, or a shorter example. “Me too” alone does not help.', 'It is really a question. Lesson 39 shows the right place.'],
  mistake: 'Beginners believe that only code counts, and begin with a big new feature. Then nobody has time to check 2,000 lines from a stranger. <strong>Start at the top of the list below.</strong> A repaired sentence in a tutorial is read by thousands of people.',
  tree: ROS.both((l) => [
    [0, 'contrib/', 'new', 'A folder for everything that has to do with other people’s projects.'],
    [1, 'robot_angles/', 'new', 'A tiny project to practise on. It has a mistake.'],
    [2, LIB[l], 'new', 'One function. Can you see the mistake?'],
    [2, REP[l], 'new', 'Shows the mistake, as short as possible.'],
    [2, '.gitignore', 'new', 'Names what does not belong in Git.'],
  ]),
  patternNote: 'A good report always has the same five parts. Many projects show you a form with exactly these fields.',
  skeleton: { lang: 'text', label: 'A report that helps', code: `Title: WHAT GOES WRONG, AND WHEN

Version: UBUNTU, ROS 2 DISTRIBUTION, VERSION OF THE PACKAGE
Steps to see it: THE SHORTEST WAY, TO COPY
Expected: WHAT SHOULD HAPPEN
Got: WHAT REALLY HAPPENS, WITH THE WHOLE ERROR AS TEXT
What I tried: ALSO WHAT DID NOT HELP
` },
  codeNote: 'A robot that turns left three times faces the same way as before. So the angles 0.5 and 3 × 2π + 0.5 are the same direction. normalize is meant to find the small number. The second file shows that it does not always do so.',
  lineNote: '',
  files: ROS.both((l) => [
    { path: D + LIB[l], lang: l, role: 'The project, with its mistake', code: HEAD[l] },
    { path: D + REP[l], lang: l, role: 'Shows the mistake', code: TRY[l] },
  ]),
  notes: {
    py: [
      ['import math', 'Brings in pi.', 'NameError: math is not defined.'], ['from angles', 'Brings in the function that you want to examine.', 'NameError: normalize is not defined.'], ['def normalize', 'Takes any angle, in radians. A full turn is 2π, about 6.28.', 'There is no function to call.'], ['"""Return', 'Says what the function promises.', 'It works, but nobody can say what is right and what is wrong.'],
      ['if angle > math.pi', 'Is it more than half a turn to the left?', 'Angles that are too big stay too big.'], ['angle -= ', 'Takes away one full turn. One, and never more.', 'Angles that are too big stay too big.'], ['if angle < -math.pi', 'Is it more than half a turn to the right?', 'Angles that are too small stay too small.'], ['angle += ', 'Adds one full turn.', 'Angles that are too small stay too small.'], ['return angle', 'Gives back the result.', 'You get None instead of a number.'],
      ['# A robot', 'Says in one sentence what the numbers mean.', 'The reader has to guess where 3 comes from.'], ['angle = 3', 'The smallest example that shows the mistake: three turns, and a little.', 'There is nothing to examine.'], ["print(f'Expected", 'Prints what should come out, next to what does come out. :.2f means two digits after the point.', 'You see one number, and do not know whether it is right.'],
    ],
    cpp: [
      ['#pragma once', 'Makes sure that the file is only read once per program.', 'If two files load it, the compiler complains.'], ['#include <cmath>', 'Loads π, which is called M_PI here.', 'The compiler does not know M_PI.'], ['#include <cstdio>', 'Loads printf.', 'The compiler does not know std::printf.'], ['#include "angles.hpp"', 'Loads the function that you want to examine.', 'The compiler does not know normalize.'], ['// Returns', 'Says what the function promises.', 'It works, but nobody can say what is right and what is wrong.'],
      ['inline double', 'Takes any angle, in radians. A full turn is 2π, about 6.28. inline allows several files to load it.', 'There is no function to call.'], ['if (angle > M_PI)', 'Is it more than half a turn to the left?', 'Angles that are too big stay too big.'], ['angle -= ', 'Takes away one full turn. One, and never more.', 'Angles that are too big stay too big.'], ['if (angle < -M_PI)', 'Is it more than half a turn to the right?', 'Angles that are too small stay too small.'], ['angle += ', 'Adds one full turn.', 'Angles that are too small stay too small.'], ['return angle', 'Gives back the result.', 'The number you get back is random.'],
      ['int main', 'The starting point of the program.', 'The program cannot be linked.'], ['// A robot', 'Says in one sentence what the numbers mean.', 'The reader has to guess where 3 comes from.'], ['const double angle', 'The smallest example that shows the mistake: three turns, and a little.', 'There is nothing to examine.'], ['std::printf', 'Prints what should come out, next to what does come out. %.2f means two digits after the point.', 'You see one number, and do not know whether it is right.'], ['return 0', 'Says that all went well.', 'In main, C++ does it by itself.'],
    ],
  },
  run: ROS.both((l) => [
    { where: 'edit', say: `Five ways to help, from easy to hard:<br>
      <strong>1. Improve the documentation.</strong> You are a beginner. You are the only one who still notices what is not explained.<br>
      <strong>2. See whether you can repeat a reported mistake.</strong> “I see it too, on Jazzy, version 1.8.4, with these three commands” saves a maintainer an hour.<br>
      <strong>3. Answer questions</strong> at Robotics Stack Exchange, about things that you have just learned.<br>
      <strong>4. Add a test</strong> for something that nobody tests yet.<br>
      <strong>5. Repair a small mistake.</strong> This is Lesson 41.` },
    { where: 'mac', say: 'Make the project and both files. Paste in the code above, and save.', cmd: `mkdir -p ${D}\ncd ${D}\ntouch ${LIB[l]} ${REP[l]}\nopen -e ${LIB[l]} ${REP[l]}` },
    { where: 'mac', say: 'Start a second container, only for contributions. It sees the folder contrib, and nothing from your robot. You need this command only once.', cmd: 'docker run -d \\\n  --name robot-contrib \\\n  -p 127.0.0.1:6091:6080 \\\n  -v ~/contrib:/contrib \\\n  robot-desktop' },
    { where: 'mac', say: 'Step inside. Tomorrow, you need docker start robot-contrib first.', cmd: 'docker exec -it robot-contrib bash' },
    { where: 'box', say: 'Look at the mistake.', cmd: `cd /contrib/robot_angles\n${RUN[l]}`, out: 'Expected: 0.50   Got: 13.07', note: 'A robot that is told to turn by 13.07 spins around twice. That is the crazy robot from the beginning.' },
    { where: 'box', say: 'Now make it smaller. Change the 3 to a 1, save, and run it again. Then try 2.', cmd: RUN[l], out: 'Expected: 0.50   Got: 0.50', note: 'With 1, all is well, and with 2 it is wrong. So the title of your report is: “normalize is wrong after two or more turns”. Put the 3 back at the end.' },
    { where: 'box', say: 'Every report needs the versions. These commands tell you.', cmd: "grep PRETTY_NAME /etc/os-release\necho $ROS_DISTRO\nros2 pkg xml turtlesim -t version", out: 'PRETTY_NAME="Ubuntu 24.04.5 LTS"\njazzy\n1.8.4', note: 'The last line shows the version of one package. For your report, put in the package that it is about.' },
    { where: 'mac', say: 'Save the project in Git. You need it in the next lesson.', cmd: `cd ${D}\ngit init -b main\necho "__pycache__/" > .gitignore\ngit add .gitignore ${LIB[l]} ${REP[l]}\ngit commit -m "Start robot_angles"`, out: `[main (root-commit) 4b1f0de] Start robot_angles\n 3 files changed, …`, note: 'The folder __pycache__ is made by Python. It does not belong in Git, so its name is in .gitignore.' },
  ]),
  errors: [
    { msg: { py: "ModuleNotFoundError: No module named 'angles'", cpp: 'fatal error: angles.hpp: No such file or directory' }, cause: { py: 'Python looks for angles.py next to reproduce.py, and it is not there.', cpp: 'The compiler looks for angles.hpp next to reproduce.cpp, and it is not there.' }, fix: 'ls /contrib/robot_angles', then: 'You want to see both files, without .txt at the end.' },
    { msg: 'The container name "/robot-contrib" is already in use', cause: 'You already made it. docker run always creates a new one, and docker start wakes the one you have.', fix: 'docker start robot-contrib\ndocker exec -it robot-contrib bash', where: 'mac' },
    { msg: 'It works on my computer', cause: 'This is what a maintainer writes when your example needs something that only you have: a file, a setting, or another version.', fix: ROS.both((l) => `docker run --rm -v ~/contrib/robot_angles:/new -w /new robot-desktop bash -c "${RUN[l]}"`), where: 'mac', then: 'This runs your example in a brand-new container. If it shows the mistake there, it will do so anywhere.' },
  ],
  exercise: {
    task: 'Write the report for this mistake, as a file <code>report.md</code> next to the code. Use the pattern above. Somebody who has never seen your computer must be able to repeat it by copying. <strong>Do not post it anywhere</strong>, because this project only exists on your Mac.',
    check: `cd ${D}\ngrep -c -E "^(Title|Version|Steps to see it|Expected|Got|What I tried):" report.md`, where: 'mac', expect: '6',
    hints: ['Begin with the title. It says what is wrong and when, without “crazy” and without “help”.', 'Under the steps, put the few lines that somebody can copy, and nothing else.', 'Say where it begins: one turn is fine, and two are not. That is the most valuable sentence of all.'],
    solution: ROS.both((l) => [{ path: D + 'report.md', lang: 'text', code: `Title: normalize is wrong after two or more turns

Version: Ubuntu 24.04, ROS 2 Jazzy, robot_angles, first commit
Steps to see it: in the folder of the project, run
    ${RUN[l]}
Expected: 0.50, because three full turns do not change the direction
Got: 13.07
What I tried: with 1 turn, the result is right. With 2 or more, it is wrong.
The function takes away one turn only, however big the angle is.
` }]),
  },
  quiz: [
    { q: 'Which first contribution is the best idea?', a: [['A new feature with 2,000 lines.', 'Checking it takes days, and nobody knows you yet.'], ['Repairing an unclear sentence in a tutorial that has just confused you.', 'Yes. It is small, you can judge it, and it helps the next person.', 1], ['Writing the code of a package in a nicer style.', 'That changes many lines and repairs nothing. Most projects say no.']] },
    { q: 'What makes a report valuable?', a: [['That it is polite and long.', 'Polite is good. But long texts hide what matters.'], ['A short example that anybody can run, with what you expected and what you got.', 'Yes. The maintainer sees the mistake within a minute.', 1], ['A photo of the screen.', 'Nobody can copy text from a photo, or search for it.']] },
    { q: 'You find an issue that describes your mistake exactly. What do you do?', a: [['Open a new one, so that it gets noticed.', 'Then the information is in two places, and somebody has to clean up.'], ['Add your version and your shorter example to it.', 'Yes. Each new fact brings the repair closer.', 1], ['Write “+1, please repair this quickly!”', 'That sends an email to everybody, and says nothing new. A thumbs-up on the first post does the same quietly.']] },
  ],
  sources: [['Reporting an issue (ROS 2 docs)', 'https://docs.ros.org/en/rolling/The-ROS2-Project/Contributing/Reporting-an-issue.html'], ['Triaging an issue (ROS 2 docs)', 'https://docs.ros.org/en/rolling/The-ROS2-Project/Contributing/Triaging-an-issue.html'], ['Contributing to the documentation (ROS 2 docs)', 'https://docs.ros.org/en/rolling/The-ROS2-Project/Contributing/Contributing-to-documentation.html'], ['Short, self-contained, correct examples', 'https://sscce.org/'], ['Robotics Stack Exchange', 'https://robotics.stackexchange.com/']],
  cheat: { title: 'Reporting a mistake', rows: [['grep PRETTY_NAME /etc/os-release', 'Which Ubuntu?'], ['echo $ROS_DISTRO', 'Which ROS 2 distribution?'], ['ros2 pkg xml PACKAGE -t version', 'Which version of a package?'], ['docker exec -it robot-contrib bash', 'Step into the container for contributions', 'mac']] },
};

SCENES.report = Story({
  label: 'A robot has turned around several times, and a function returns a wrong angle. A report with a short example lets a stranger see the same mistake.',
  size: { wide: [960, 400], narrow: [360, 600] },
  params: [{ id: 'n', label: 'The robot has turned', min: 0, max: 5, step: 1, value: 3, format: (v) => `${v} times` }],
  code: (p, broken, lang) => lang === 'py'
    ? [`angle = ${p.n} * 2 * math.pi + 0.5`, 'if angle > math.pi:', '    angle -= 2 * math.pi   # one turn, once', '', broken ? '“The robot goes crazy, please help!”' : "print(f'Expected: 0.50   Got: {normalize(angle):.2f}')"]
    : [`double angle = ${p.n} * 2 * M_PI + 0.5;`, 'if (angle > M_PI) {', '  angle -= 2 * M_PI; }    // one turn, once', '', broken ? '“The robot goes crazy, please help!”' : 'printf("Expected: 0.50   Got: %.2f", normalize(angle));'],
  build(p, broken, narrow) {
    const n = +p.n, full = n * 2 * Math.PI + 0.5, got = full > Math.PI ? full - 2 * Math.PI : full, ok = Math.abs(got - 0.5) < 0.01, extra = Math.round((got - 0.5) / (2 * Math.PI)), g = got.toFixed(2);
    const cx = narrow ? 92 : 160, cy = narrow ? 96 : 150, r = narrow ? 66 : 110, card = narrow ? [10, 200, 340, 192] : [350, 30, 330, 250];
    const items = {
      dial: { t: 'fn', a: 0, draw(put, s) {
        put('<ring', 'circle', { cx, cy, r, class: 'thing', opacity: 0.6 });
        Rover.top(put, 'rob', cx, cy, s.a, narrow ? 190 : 320);
        Rover.text(put, 'ang', cx, cy + r + 24, `${s.a.toFixed(2)} radians`, narrow, 't');
      } },
      real: { t: 'txt', x: narrow ? 262 : cx, y: narrow ? 70 : 320, text: '' }, calc: { t: 'txt', big: 1, x: narrow ? 262 : cx, y: narrow ? 104 : 350, text: '' },
      card: { t: 'box', x: card[0], y: card[1], w: card[2], h: card[3], title: 'Your report', sub: '', c: '', under: 1, top: 1 },
      m: { t: 'box', x: narrow ? 60 : 734, y: narrow ? 436 : 110, w: narrow ? 240 : 210, h: narrow ? 60 : 90, title: 'A maintainer', sub: 'has not seen your robot', c: 'dim' },
      go: { t: 'line', o: 0.2, pts: narrow ? [[180, 392], [180, 436]] : [[680, 155], [734, 155]] },
      note: { t: 'txt', big: 1, x: narrow ? 180 : 839, y: narrow ? 536 : 250, text: '' }, n2: { t: 'txt', x: narrow ? 180 : 839, y: narrow ? 562 : 278, text: '' } };
    const lines = broken ? ['The robot goes crazy,', 'please help!'] : [`Turns: ${n}`, 'Expected: 0.50', `Got: ${g}`, 'Version: Jazzy'];
    lines.forEach((text, i) => { items['l' + i] = { t: 'txt', a: 'start', o: 0, text, x: card[0] + 24, y: card[1] + (narrow ? 66 : 84) + i * (narrow ? 32 : 42), c: 't' }; });
    return { items, live: 1, breakAt: 1, steps: [
      { len: 6, hot: [0, 1, 2], text: `The robot turns around ${n} times, and then a little more. It faces the direction 0.50. The function takes away one turn, and says ${g}.`, do: [[0.4, 'dial', { a: full }, 3.4], [4, 'real', { text: 'expected: 0.50' }], [4.4, 'calc', { text: `got: ${g}`, c: ok ? 'strong' : 'bad' }]] },
      { len: 5.5, hot: [4], text: broken ? 'You are annoyed, and write what you feel. The numbers that you have seen are not in it.' : ok ? 'There is no mistake here. That is worth knowing too: it only begins with two turns.' : 'You write down what you did, what you expected, and what you got. Four lines are enough.', do: lines.map((_, i) => [0.4 + i * 0.7, 'l' + i, { o: 1 }, 0.4]) },
      { len: 6, hot: broken ? [4] : [0, 4], text: broken ? `Nobody knows that it was ${n} turns. The maintainer has to ask, waits for you, and asks again. Many reports end here.` : ok ? 'The maintainer runs it, and all is well. Move the slider to 2 or more: then the example shows the mistake.' : `The maintainer copies your line, and sees ${g} as well. The robot would turn around ${extra} ${extra === 1 ? 'time' : 'times'} too often. Now it can be repaired.`, do: [[0.3, 'go', { o: 1, c: broken ? 'bad' : '' }], [0.9, 'm', broken ? { c: 'bad', sub: 'What did you do?' } : { c: 'on', sub: `sees ${g} as well` }], [1.4, 'note', broken ? { text: 'Days go by', c: 'bad' } : { text: 'One minute later', c: 'strong' }], [1.6, 'n2', { text: broken ? 'question, answer, question' : ok ? 'all is well with this one' : 'the cause is clear' }]] }] };
  },
});
}

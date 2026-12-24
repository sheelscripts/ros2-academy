{
const TOUR = `#!/bin/bash
# bash tour.sh FOLDER: a first look at a repository that you do not know.
set -e
cd "\${1:?Which folder? For example: bash tour.sh ros_tutorials}"

echo "== Packages"
git ls-files | grep 'package.xml$'

echo "== Kinds of files"
git ls-files | grep -o '\\.[a-z]*$' | sort | uniq -c | sort -rn | head -n 5

echo "== Where programs start"
git grep -lE '^int main|^def main'

echo "== Tests"
git ls-files | grep -i 'test' | head -n 5

echo "== Longest source files"
git ls-files | grep -E '\\.(py|cpp|hpp)$' | xargs wc -l | sort -rn | grep -v ' total$' | head -n 5
`;
LESSONS[42] = {
  goal: 'By the end, you will find the one line that matters in a program that you have never seen. You will do it with the real source code of turtlesim, and prove it by changing the program.',
  minutes: 60,
  needs: 'You need Lesson 40, with the container robot-contrib. turtlesim is a small program for practising, in which a turtle drives over the screen.',
  words: ['upstream', 'colcon', 'package', 'commit', 'function', 'topic'],
  scene: 'search', whenTitle: 'Read code from the outside in when',
  sceneNote: 'The slider chooses the word that you search for. The numbers come from the real turtlesim for Jazzy.',
  problem: `<p>You want to help with turtlesim. You open the first file, and read. After 40 minutes, you know what the first 300 lines do, and have forgotten the first 100. There are 1,400 to go, and turtlesim is tiny. <strong>Nobody reads a program like a novel, not even its authors.</strong></p>`,
  analogy: `<p>Think of a big city that you do not know. Nobody learns the whole map. You ask: “Where is the post office?”, walk there, look around at the next corners, and go home.</p>
    <p>A program is the same. You need one place, and the way to it. <strong>The best signpost is something that you have seen on the screen:</strong> an error message, the name of a topic, or the text on a button.</p>`,
  breaks: 'A post office stands in one place. In a program, one thing can be spread over several files: the message is in one, the number that decides is in another. So after the first find, you look at who uses it.',
  use: ['You are looking for a mistake that you can see on the screen.', 'You want to repair something small.', 'You want to know why something is the way it is. The history of Git answers that.'],
  avoid: ['The documentation answers your question. That is faster.', 'It is about how several programs work together. rqt_graph from Lesson 20 shows you that better than any code.', 'You want to learn the whole project. Then begin with its README and its tests, because tests show how a thing is meant to be used.'],
  mistake: 'Beginners search for a word that they would have chosen, such as “collision”, and find nothing, because the author wrote “wall”. <strong>Search for what is really there:</strong> copy a piece of the message. Leave out the numbers, because the program only fills them in when it runs.',
  tree: [
    [0, 'contrib/', '', 'From Lesson 40.'],
    [1, 'tour.sh', 'new', 'A first look at any repository.'],
    [1, 'turtle_ws/', 'new', 'A workspace only for this experiment.'],
    [2, 'src/ros_tutorials/', 'new', 'The real source code of turtlesim.'],
    [3, 'turtlesim/package.xml', '', 'What is it, and what does it need?'],
    [3, 'turtlesim/CHANGELOG.rst', '', 'What has changed over the years?'],
    [3, 'turtlesim/include/turtlesim/', '', 'The headers: which parts are there? A good place to begin.'],
    [3, 'turtlesim/src/turtle.cpp', 'changed', 'One turtle: how it moves, and where it stops.'],
    [3, 'turtlesim/tutorials/', '', 'Small programs that use the turtle, such as the one for the arrow keys.'],
  ],
  patternNote: 'Four questions, always in this order. Most of the time, you have found your place after the second one.',
  skeleton: { lang: 'bash', label: 'Finding your way in unknown code', code: `git grep -n "A PIECE OF THE MESSAGE"       # where is it?
git grep -n "NAME_FOUND_THERE"             # who uses it?
git log --oneline -S"NAME" -- FOLDER       # since when, and in which change?
git blame -L 10,20 FILE                    # who wrote these lines, and why?
` },
  codeNote: 'This script answers five questions about any repository, within a second. git ls-files lists only the files that belong to the project, and nothing that was built.',
  lineNote: 'The sign | passes the lines on to the next command. You can try each command on its own, and add the next one step by step.',
  files: [{ path: '~/contrib/tour.sh', lang: 'bash', role: 'A first look at a repository', code: TOUR, notes: [
    ['#!/bin/bash', 'Says that this file is for bash.', 'It works here, because you start it with bash.'], ['# bash tour.sh', 'A comment that says how to use it.', 'Nothing changes for the computer.'], ['set -e', 'Stops at the first error.', 'It goes on in the wrong folder.'], ['cd "${1:?', 'Goes into the folder that you name. Without a name, it stops and prints the text.', 'It looks at the folder that you happen to be in.'],
    ['echo "== Packages"', 'A heading.', 'You have to guess what the lines mean.'], ["git ls-files | grep 'package.xml$'", 'Which ROS packages are in here? The $ means: at the end of the line.', 'You do not see how the project is divided.'], ['echo "== Kinds', 'A heading.', 'You have to guess what the lines mean.'], ["git ls-files | grep -o", 'Cuts off the endings, such as .cpp, counts them, and shows the five most frequent.', 'You do not see whether it is Python or C++.'], ['echo "== Where', 'A heading.', 'You have to guess what the lines mean.'], ['git grep -lE', 'Which files contain a main? That is where each program starts. -l prints only the names, and -E allows the sign | for “or”.', 'You do not know where to begin.'],
    ['echo "== Tests"', 'A heading.', 'You have to guess what the lines mean.'], ["git ls-files | grep -i 'test'", 'Files with test in their name. -i ignores capital letters.', 'You miss the best examples of how to use the code.'], ['echo "== Longest', 'A heading.', 'You have to guess what the lines mean.'], ["git ls-files | grep -E '", 'Counts the lines of each source file, and shows the five longest. The most important code is often there.', 'You do not see where the weight of the project is.'],
  ] }],
  run: [
    { where: 'mac', say: 'Fetch the source code, in the version for Jazzy. You know the address from Lesson 39: it is in the passport of the package.', cmd: 'mkdir -p ~/contrib/turtle_ws/src\ncd ~/contrib/turtle_ws/src\ngit clone -b jazzy https://github.com/ros/ros_tutorials.git' },
    { where: 'mac', say: 'Make the script, paste in the code above, and save.', cmd: 'cd ~/contrib\ntouch tour.sh\nopen -e tour.sh' },
    { where: 'mac', say: 'Take the tour.', cmd: 'bash tour.sh turtle_ws/src/ros_tutorials', out: '== Packages\nturtlesim/package.xml\n== Kinds of files\n  11 .png\n   6 .cpp\n   5 .srv\n   3 .hpp\n   2 .msg\n== Where programs start\nturtlesim/src/turtlesim.cpp\nturtlesim/tutorials/draw_square.cpp\nturtlesim/tutorials/mimic.cpp\nturtlesim/tutorials/teleop_turtle_key.cpp\n== Tests\n== Longest source files\n     373 turtlesim/tutorials/teleop_turtle_key.cpp\n     348 turtlesim/src/turtle.cpp\n     341 turtlesim/src/turtle_frame.cpp\n     …', note: 'So it is C++, there are four programs, and there is no file with tests. That would be an idea for a contribution.' },
    { where: 'mac', say: 'Now the hunt. When the turtle drives to the edge of its window, it complains: “Oh no! I hit the wall!” Where is that?', cmd: 'cd ~/contrib/turtle_ws/src/ros_tutorials\ngit grep -n "hit the wall"', out: 'turtlesim/src/turtle.cpp:289:      nh_->get_logger(), "Oh no! I hit the wall! (Clamping from [x=%f, y=%f])",', note: 'One hit: file turtle.cpp, line 289.' },
    { where: 'mac', say: 'Look around there. -B 6 also shows the six lines before each hit.', cmd: "git grep -n -B 6 \"hit the wall\"", out: '…-284-  // Clamp to screen size\n…-285-  if (pos_.x() < 0 || pos_.x() > canvas_width ||\n…-286-    pos_.y() < 0 || pos_.y() > canvas_height)\n…-287-  {\n…-288-    RCLCPP_WARN(\n…', note: 'Here is the wall: it is the edge of the picture.' },
    { where: 'mac', say: 'And do you remember normalize from Lesson 40? turtlesim has the same task. How does it do it?', cmd: 'git grep -n -A 4 "double normalizeAngle"', out: 'turtlesim/src/turtle.cpp:56:static double normalizeAngle(double angle)\nturtlesim/src/turtle.cpp-57-{\nturtlesim/src/turtle.cpp-58-  return angle - (TWO_PI * std::floor((angle + PI) / (TWO_PI)));\nturtlesim/src/turtle.cpp-59-}\n…', note: 'floor counts how many full turns there are, and all of them are taken away. So this one can do many turns.' },
    { where: 'mac', say: 'Since when has it been there, and why? -S searches the history for the change that brought this word in.', cmd: 'git log --oneline -S"normalizeAngle" -- turtlesim', out: '28448f0 Add RotateAbsolute action to turtlesim (#62)', note: 'The number 62 is the pull request. At github.com/ros/ros_tutorials/pull/62, you can read what they talked about.' },
    { where: 'edit', say: 'Finding is good, and proving is better. Open ~/contrib/turtle_ws/src/<wbr>ros_tutorials/turtlesim/src/<wbr>turtle.cpp, go to line 289, and change <strong>Oh no! I hit the wall!</strong> into <strong>The turtle is at the wall!</strong> Save.' },
    { where: 'mac', say: 'Step into the container for contributions.', cmd: 'docker start robot-contrib\ndocker exec -it robot-contrib bash' },
    { where: 'box', say: 'Build your own turtlesim. It takes about a minute.', cmd: 'cd /contrib/turtle_ws\ncolcon build --packages-select turtlesim\nsource install/setup.bash\nros2 pkg prefix turtlesim', out: 'Summary: 1 package finished [47.4s]\n/contrib/turtle_ws/install/turtlesim', note: 'The last line is important: the terminal now uses yours, and not the installed one in /opt/ros/jazzy.' },
    { where: 'box', say: 'Start it, and let the turtle drive into the wall. You see the picture at <a href="http://localhost:6091/vnc.html?autoconnect=true&amp;resize=scale" target="_blank" rel="noopener">localhost:6091</a>, the desktop of this container. The sign & lets the first program run in the background.', cmd: "ros2 run turtlesim turtlesim_node &\nsleep 2\ntimeout 8 ros2 topic pub -r 5 /turtle1/cmd_vel geometry_msgs/msg/Twist '{linear: {x: 4.0}}' > /dev/null\nkill %1", out: '[WARN] [time] [turtlesim]: The turtle is at the wall! (Clamping from [x=11.152889, y=5.544445])\n[WARN] [time] [turtlesim]: The turtle is at the wall! (Clamping from [x=11.152889, y=5.544445])\n…', note: 'You have changed a real ROS program.' },
  ],
  errors: [
    { msg: 'git grep prints nothing at all', cause: 'Nobody has written that text like this. Perhaps your piece contains a number that is only filled in later, or it goes over two lines.', fix: 'git grep -n -i "wall"', where: 'mac', then: 'Take fewer words. -i ignores capital letters. If there is still nothing, the text comes from another package.' },
    { msg: 'Your change does not show up', cause: 'The terminal still uses the installed package, because you have not loaded your workspace.', fix: 'source /contrib/turtle_ws/install/setup.bash\nros2 pkg prefix turtlesim', then: 'You want to see /contrib/turtle_ws/install/turtlesim. Then start the program again.' },
    { msg: "fatal: not a git repository (or any of the parent directories): .git", cause: 'You are in the wrong folder. The repository begins in ros_tutorials, and not in turtle_ws.', fix: 'cd ~/contrib/turtle_ws/src/ros_tutorials\ngit status', where: 'mac' },
  ],
  exercise: {
    task: 'If you stop sending commands, the turtle <strong>stops after one second</strong>. Find the line that decides it. Then change it so that the turtle drives on for <strong>three</strong> seconds, build it, and try it.',
    check: 'cd ~/contrib/turtle_ws/src/ros_tutorials\ngit diff -U0 | grep "Duration"', where: 'mac', expect: '-  if (nh_->now() - last_command_time_ > rclcpp::Duration(1.0, 0)) {\n+  if (nh_->now() - last_command_time_ > rclcpp::Duration(3.0, 0)) {',
    hints: ['The turtle has to remember when the last command came. Which topic brings the commands?', 'git grep -n "cmd_vel" leads you to a callback. Look at what this callback remembers in its first line.', 'git grep -n "last_command_time_" shows you every place that uses it. One of them compares it with a duration.'],
    solution: [{ path: 'Mac terminal, then the container', lang: 'bash', skipFile: true, code: `cd ~/contrib/turtle_ws/src/ros_tutorials
git grep -n "cmd_vel" -- turtlesim/src       # leads to velocityCallback
git grep -n "last_command_time_"             # line 268 compares it
sed -i.bak 's/Duration(1.0, 0)/Duration(3.0, 0)/' turtlesim/src/turtle.cpp
rm turtlesim/src/turtle.cpp.bak

docker exec -it robot-contrib bash
cd /contrib/turtle_ws
colcon build --packages-select turtlesim
source install/setup.bash
ros2 run turtlesim turtlesim_node &
sleep 2
ros2 topic pub --once /turtle1/cmd_vel geometry_msgs/msg/Twist '{linear: {x: 1.0}}'
sleep 4
ros2 topic echo /turtle1/pose --once         # x is about 3 more than at the start, 5.54
kill %1
` }],
  },
  quiz: [
    { q: 'You see the message “Clamping from [x=11.15, y=5.54]”. What do you search for?', a: [['The whole message.', 'The numbers are only filled in while the program runs. In the code, there is a %f instead.'], ['Clamping from', 'Yes. This part is always the same, so it is in the code exactly like this.', 1], ['collision', 'Perhaps the author never used this word. Search for what you have seen.']] },
    { q: 'You have found a strange line, and want to delete it. What do you do first?', a: [['Delete it, and see what happens.', 'On your own computer, you may. But nothing visible may happen, although something important is now missing.'], ['Look with git blame or git log -S for the change that it came with.', 'Yes. The pull request often explains why it is there.', 1], ['Ask the author by email.', 'The answer is often already in the history, for everybody to read.']] },
    { q: 'You have changed the source code and built it, but the program behaves as before. Why?', a: [['The terminal still uses the installed version.', 'Yes. ros2 pkg prefix shows you which one it is, and source changes it.', 1], ['ROS programs cannot be changed.', 'You have just done it.'], ['You have to restart the Mac.', 'It is enough to load your workspace, and to start the program again.']] },
  ],
  sources: [['The source code of turtlesim', 'https://github.com/ros/ros_tutorials/tree/jazzy'], ['git grep (Git docs)', 'https://git-scm.com/docs/git-grep'], ['Searching the history (Pro Git)', 'https://git-scm.com/book/en/v2/Git-Tools-Searching'], ['Building your own version over an installed one (ROS 2 Jazzy docs)', 'https://docs.ros.org/en/jazzy/Tutorials/Beginner-Client-Libraries/Creating-A-Workspace/Creating-A-Workspace.html']],
  cheat: { title: 'Reading unknown code', rows: [['git grep -n "TEXT"', 'Where is it?', 'mac'], ['git grep -n -A 5 -B 5 "TEXT"', 'With five lines around it', 'mac'], ['git log --oneline -S"TEXT"', 'Which change brought it in?', 'mac'], ['git blame -L 10,20 FILE', 'Who wrote these lines?', 'mac'], ['ros2 pkg prefix PACKAGE', 'Which version does this terminal use?']] },
};

// Counted in turtlesim for Jazzy: the length of each file, and the lines in which each word occurs.
const FILES = [['qos.hpp', 43], ['turtle.hpp', 143], ['turtle_frame.hpp', 124], ['turtle.cpp', 348], ['turtle_frame.cpp', 341], ['turtlesim.cpp', 65], ['draw_square.cpp', 211], ['mimic.cpp', 64], ['teleop_turtle_key.cpp', 373]];
const HITS = [
  ['turtle', [[34,41],[38,39,40,41,42,43,58,64,67,78,79,81,82,84,85,92,93,105,106,107,108,109,110,114,115,141],[33,52,53,56,89,90,92,93,105,109,110,114,117,123],[29,41,42,43,44,45,46,47,53,63,65,81,82,84,87,92,97,101,115,140,141,158,159,166,167,184,185,193,302,303,311,313,343,344,345,348],[29,44,45,51,97,100,101,102,103,104,105,106,107,108,109,110,111,114,115,117,118,121,134,138,148,154,156,157,173,174,178,188,189,191,192,194,198,216,221,232,242,245,249,290,291,299,300,305,306,324,333,334,341],[33,44,54],[37,39,49,50,53,54,73,187,188,194],[30,33,39,41,43,48,57],[38,47,187,192,193,194,196,207,308,335,336,366,368]]],
  ['velocity', [[],[76,104],[],[77,79,120,307,308],[],[],[88],[51,52],[]]],
  ['last_command_time_', [[],[118],[],[113,122,263,268],[],[],[],[],[]]],
  ['hit the wall', [[],[],[],[289],[],[],[],[],[]]],
];
SCENES.search = Story({
  label: 'Nine files, drawn as bars. The longer the bar, the longer the file. A good search word marks one line, and a poor one marks more than a hundred.',
  size: { wide: [960, 420], narrow: [360, 560] }, codeLang: 'bash', codeTitle: 'In your Mac terminal',
  params: [{ id: 'k', label: 'You search for', min: 0, max: 3, step: 1, value: 3, format: (v) => HITS[v][0] }],
  code: (p, broken) => broken ? ['less turtlesim/include/turtlesim/qos.hpp', 'less turtlesim/include/turtlesim/turtle.hpp', '# … and so on, file after file'] : [`git grep -n "${HITS[p.k][0]}"`, '', '# file : line : text'],
  build(p, broken, narrow) {
    const [word, hits] = HITS[p.k], all = hits.flat().length, files = hits.filter((h) => h.length).length, total = 1712;
    let before = 0, first = 0; FILES.some(([, n], i) => { if (hits[i].length) { first = before + hits[i][0]; return true; } before += n; });
    const x0 = narrow ? 138 : 230, bw = narrow ? 208 : 690, top = narrow ? 20 : 16, row = narrow ? 45 : 36, bh = narrow ? 20 : 20, X = (n) => x0 + n / 373 * bw;
    const items = { g: { t: 'fn', read: 0, find: 0, draw(put, s) {
      let sum = 0;
      FILES.forEach(([name, n], i) => {
        const y = top + i * row, seen = Math.max(0, Math.min(n, s.read - sum)), lit = s.find * FILES.length > i; sum += n;
        put('b' + i, 'rect', { x: x0, y, width: (n / 373 * bw).toFixed(1), height: bh, class: 'thing' });
        if (seen > 0.5) put('r' + i, 'rect', { x: x0, y, width: (seen / 373 * bw).toFixed(1), height: bh, class: 'thing on' });
        if (lit) hits[i].forEach((h, j) => put(`h${i}_${j}`, 'rect', { x: (X(h) - 1.5).toFixed(1), y: y - 3, width: 3, height: bh + 6, class: 'thing ' + (all <= 5 ? 'nd' : 'bad') }));
        Rover.text(put, 't' + i, x0 - 10, y + bh / 2 + 5, name, narrow, lit && hits[i].length ? 'strong' : '', 1, 'end');
      });
      if (broken) Rover.text(put, 'cnt', narrow ? 180 : 575, narrow ? 446 : 352, `${Math.round(s.read)} of ${total} lines read`, narrow, 't');
    } },
      note: { t: 'txt', big: 1, x: narrow ? 180 : 575, y: narrow ? 486 : 382, text: '' }, n2: { t: 'txt', x: narrow ? 180 : 575, y: narrow ? 514 : 408, text: '' } };
    const s = (n, one, many) => `${n} ${n === 1 ? one : many}`, tell = `${s(all, 'line', 'lines')} in ${s(files, 'file', 'files')}`;
    const say = [`The word is everywhere in this project. ${all} hits help you no more than none.`, `${all} hits are few enough to look at each one. Two of them lead you to the function that receives the commands.`, `Five hits, and one of them compares the time with one second. That is the solution of the exercise below.`, 'Exactly one hit, in line 289 of turtle.cpp. You have seen the text on the screen, and there it is.'][p.k];
    return { items, live: 1, breakAt: 1, steps: [
      { len: 4.5, hot: [], text: `turtlesim has nine files with ${total.toLocaleString('en')} lines. You want to find the place that has to do with “${word}”.`, do: [] },
      broken ? { len: 7.5, hot: [0, 1, 2], text: `You begin at the top, and read. The word appears for the first time after ${first} lines.`, do: [[0.4, 'g', { read: first }, 5.6], [6.2, 'g', { find: 1 }, 0.8]] }
        : { len: 5, hot: [0], text: `git grep looks through all lines at once, and marks the ones that contain “${word}”.`, do: [[0.6, 'g', { find: 1 }, 1.8], [2.8, 'note', { text: tell, c: all <= 10 ? 'strong' : 'bad' }]] },
      { len: 6.5, hot: broken ? [2] : [2], text: broken ? (first < 200 ? 'You have been quick this time. But the first place is rarely the right one, and you have seen none of the others.' : 'By now, you have forgotten how it began. And in rclcpp or Nav2, it would be a hundred times as much.') : say, do: [[0.4, 'note', broken ? { text: `${first} lines, for the first hit`, c: 'bad' } : {}], [0.8, 'n2', { text: broken ? 'git grep needs a fraction of a second' : all > 10 ? 'take a longer piece of the text' : 'look at the lines around it' }]] }] };
  },
});
}

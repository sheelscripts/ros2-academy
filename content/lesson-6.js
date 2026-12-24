{
const DIR = '~/robot_ws/practice_cpp';
const hpp = String.raw`#pragma once

#include <string>

class Robot
{
public:
  explicit Robot(const std::string & name);
  void move(double metres);
  double position() const;

private:
  std::string name_;
  double position_ = 0.0;
};
`;
const cpp = String.raw`#include "robot.hpp"

#include <iostream>

Robot::Robot(const std::string & name)
: name_(name)
{
}

void Robot::move(double metres)
{
  position_ += metres;
  std::cout << name_ << " is at " << position_ << " m" << std::endl;
}

double Robot::position() const
{
  return position_;
}
`;
const main = String.raw`#include <functional>
#include <iostream>
#include <memory>
#include <vector>

#include "robot.hpp"

void drive(
  std::shared_ptr<Robot> robot,
  const std::vector<double> & steps,
  std::function<void()> when_done)
{
  for (double metres : steps) {
    robot->move(metres);
  }
  when_done();
}

int main()
{
  auto scout = std::make_shared<Robot>("scout");
  auto report = [scout]() {
      std::cout << "Finished after " << scout->position() << " m" << std::endl;
    };
  drive(scout, {0.5, 0.5, 1.0}, report);
  return 0;
}
`;
const build = 'cd /robot_ws/practice_cpp\ng++ -std=c++17 -Wall -c robot.cpp -o robot.o\ng++ -std=c++17 -Wall -c main.cpp -o main.o\ng++ robot.o main.o -o robot\n./robot';

LESSONS[6] = {
  goal: 'By the end, you will be able to read a C++ ROS 2 node, and know what to do when it does not build.',
  minutes: 90,
  needs: 'You need Lesson 5, because the ideas are the same, and the container from Lesson 3. You can also skip C++ for now and come back later: this course always teaches Python first.',
  words: ['compiler', 'linker', 'header', 'shared pointer', 'lambda'],
  scene: 'cpp',
  sceneNote: 'Python runs your text directly. C++ turns it into a program first, and this is how.',
  problem: `<p>Python is quick to write, but slow to run. A camera sends 30 pictures a second, each with a million dots. For work like that, most robots use C++.</p>
    <p>C++ is stricter. A program goes through several steps before it runs, and each step has its own errors. Without knowing the steps, <code>undefined reference to Robot::move</code> looks like nonsense, although it says exactly what is missing.</p>`,
  analogy: `<p>Imagine publishing a cookbook with several authors. Each author writes one chapter and has it printed. That is <strong>compiling</strong>. At the end, a bookbinder puts the chapters together. That is <strong>linking</strong>.</p>
    <p>One chapter may say “make the sauce from the sauce chapter”. A <strong>header</strong> is the table of contents: it promises that a sauce chapter exists. If nobody hands that chapter to the bookbinder, the book cannot be finished.</p>`,
  breaks: 'You can read a chapter before the book is bound. You cannot run a compiled C++ file until it has been linked into a program.',
  whenTitle: 'Use C++ when',
  use: ['The code handles a lot of data: cameras, lidar, maps.', 'It has to react very quickly and evenly, such as a wheel controller.', 'You change an existing ROS 2 package that is written in C++. Many are.'],
  avoid: ['You are trying out an idea. Python is faster to write and change.', 'The node only connects other parts or makes simple decisions.', 'You are new to both. Get it working in Python, then write it again in C++.'],
  mistake: 'Beginners who come from Python write <code>Robot * robot = new Robot("scout")</code> because old tutorials do. Then you have to delete the object yourself, at the right moment, exactly once. Use <code>std::make_shared</code>. It deletes the object when nobody uses it any more.',
  tree: [
    [0, 'robot_ws/', '', 'Your workspace. This lesson uses it only because the container can see it.'],
    [1, 'practice_cpp/', 'new', 'A folder for this lesson. It is not a ROS 2 package, so colcon ignores it.'],
    [2, 'robot.hpp', 'new', 'The header: what a Robot can do. Other files include it.'],
    [2, 'robot.cpp', 'new', 'How a Robot does it.'],
    [2, 'main.cpp', 'new', 'The program that uses a Robot.'],
    [2, 'robot.o, main.o', 'made', 'Compiled pieces. o stands for object file. They cannot run by themselves.'],
    [2, 'robot', 'made', 'The finished program. On Linux, programs usually have no ending.'],
  ],
  patternNote: 'The class goes in the header, and the details go in the .cpp file. Small ROS 2 nodes often put everything into one .cpp file instead.',
  skeleton: { lang: 'cpp', label: 'C++ pattern, not a complete program', code: `// In the .hpp file: what it can do
class NAME
{
public:
  NAME();
  void DO_SOMETHING(double input);

private:
  double something_ = 0.0;
};

// In the .cpp file: how it does it
NAME::NAME() {}

void NAME::DO_SOMETHING(double input)
{
  something_ = input;
}
` },
  codeNote: 'This is the same robot as in Lesson 5. Curly brackets show what belongs together, and most lines end with a semicolon.',
  files: [
    { path: `${DIR}/robot.hpp`, lang: 'cpp', role: 'The header: what a robot can do', code: hpp, notes: [
      ['#pragma once', 'Read this file only once, even if several files include it.', 'You may see “redefinition of class Robot” in larger programs.'],
      ['#include <string>', 'Loads std::string, the type for text. std is short for “standard library”.', 'The compiler may not know what std::string is.'],
      ['class Robot', 'Starts a plan called Robot, as in Python.', 'Nothing knows what a Robot is.'],
      ['public:', 'Everything below can be used from outside.', 'main cannot create or move the robot, because everything in a class is private at first.'],
      ['explicit Robot', 'The constructor: the setup function, like __init__. const … & means “let me read the original, without copying or changing it”. explicit stops C++ from turning a text into a Robot by accident.', 'You cannot give the robot a name.'],
      ['void move', 'Promises a function called move. void means that it gives nothing back. double is a precise decimal number.', 'Calling move fails: “has no member named move”.'],
      ['double position() const', 'Promises a function that gives back a number. const means that it does not change the robot.', 'Nobody outside can ask where the robot is.'],
      ['private:', 'Everything below can only be used inside the class.', 'It works, but any code could set the position to nonsense.'],
      ['std::string name_', 'The robot’s own name. The _ at the end is a habit that marks data belonging to the class.', 'There is nowhere to keep the name.'],
      ['double position_', 'The robot’s own position, starting at 0.', 'There is nowhere to keep the position.'],
    ] },
    { path: `${DIR}/robot.cpp`, lang: 'cpp', role: 'The details', code: cpp, notes: [
      ['#include "robot.hpp"', 'Loads your own header. Quotes mean “look in this folder first”.', '“Robot has not been declared”.'],
      ['#include <iostream>', 'Loads std::cout, which prints text.', '“cout is not a member of std”.'],
      ['Robot::Robot', 'The details of the constructor. Robot:: means “the one that belongs to Robot”.', 'The linker reports an undefined reference to Robot::Robot.'],
      [': name_(name)', 'Fills name_ before anything else happens.', 'The robot has an empty name.'],
      ['void Robot::move', 'The details of move.', 'The linker reports an undefined reference to Robot::move.'],
      ['position_ += metres', 'Adds to the robot’s own position. C++ needs no self here.', 'The robot reports 0 forever.'],
      ['std::cout', 'Prints a line. << hands each piece to the screen, and std::endl ends the line.', 'The robot moves, but you do not see it.'],
      ['double Robot::position', 'The details of position.', 'The linker reports an undefined reference to Robot::position.'],
      ['return position_', 'Gives the number back to whoever asked.', 'The compiler warns, and the answer is unpredictable.'],
    ] },
    { path: `${DIR}/main.cpp`, lang: 'cpp', role: 'The program', code: main, notes: [
      ['#include <functional>', 'Loads std::function, a type that can hold a callback.', 'The compiler does not know std::function.'],
      ['#include <iostream>', 'Loads std::cout for printing.', 'std::cout is unknown.'],
      ['#include <memory>', 'Loads shared pointers.', 'The compiler may not find std::make_shared.'],
      ['#include <vector>', 'Loads std::vector, the C++ list.', 'The compiler does not know std::vector.'],
      ['#include "robot.hpp"', 'Loads the promises about Robot. The details are not needed here.', '“Robot was not declared”.'],
      ['void drive', 'Starts a function that needs three inputs, listed on the next lines.', 'main has nothing to call.'],
      ['std::shared_ptr<Robot> robot', 'The first input: a shared pointer to a Robot. The type inside < > says what it points to.', 'drive does not know which robot to move.'],
      ['const std::vector', 'The second input: a list of decimal numbers, read without copying it.', 'drive does not know how far to go.'],
      ['std::function', 'The third input: a function that takes nothing, (), and gives nothing back, void.', 'There is no callback.'],
      ['for (double', 'Goes through the list. metres becomes each number in turn.', 'Nothing moves.'],
      ['robot->move', 'Calls move on the robot. Use -> with a pointer, and a dot with an ordinary object.', 'Nothing moves.'],
      ['when_done()', 'Runs the callback.', 'You never hear that the drive is finished.'],
      ['int main', 'Every C++ program starts here. int means that it gives back a whole number.', 'The linker reports an undefined reference to main.'],
      ['auto scout', 'Builds a Robot and holds it in a shared pointer. auto means “work out the type for me”.', 'There is no robot.'],
      ['auto report', 'Stores a lambda, which is a function without a name. [scout] lets it use scout.', 'There is nothing to hand over.'],
      ['std::cout', 'Prints how far the robot went. It runs later, when the callback is called.', 'The callback runs, but you do not see it.'],
      ['};', 'Ends the lambda.', 'The compiler expects more code and stops.'],
      ['drive(scout', 'Drives three steps, then calls report.', 'The robot exists, but does nothing.'],
      ['return 0', 'Tells the computer that everything went well.', 'Nothing. C++ adds this to main for you.'],
    ] },
  ],
  run: [
    { where: 'mac', say: 'Make the folder and three files, then paste in the code and save.', cmd: `mkdir -p ${DIR}\ncd ${DIR}\ntouch robot.hpp robot.cpp main.cpp\nopen -e robot.hpp robot.cpp main.cpp` },
    { where: 'mac', say: 'Start your container and step inside.', cmd: 'docker start robot-course\ndocker exec -it robot-course bash' },
    { where: 'box', say: 'Compile each .cpp file into an object file. -c means “compile only”, -o names the result, and -Wall turns on helpful warnings. No output means success.', cmd: build.split('\n').slice(0, 3).join('\n') },
    { where: 'box', say: 'Link the two pieces into one program, and run it.', cmd: build.split('\n').slice(3).join('\n'), out: 'scout is at 0.5 m\nscout is at 1 m\nscout is at 2 m\nFinished after 2 m' },
    { where: 'edit', say: 'Now change a number in main.cpp and run ./robot again. Nothing changes, because the program is still the old one. In C++ you have to build after every change. In ROS 2, one command does all of this for you: colcon build, in Lesson 7.' },
  ],
  errors: [
    { msg: "undefined reference to `Robot::move(double)'", cause: 'The header promised move, but the linker was not given a file that contains it. Either robot.o is missing from the last command, or you never wrote the function.', fix: 'g++ robot.o main.o -o robot', then: 'In ROS 2, the same error usually means that a .cpp file is missing from CMakeLists.txt.' },
    { msg: "error: expected ';' before …", cause: 'A semicolon is missing, usually on the line above the one in the message. The bracket that closes a class needs one too.', fix: '};', lang: 'cpp', label: 'The end of a class', then: 'Always fix the first error first. The others are often caused by it.' },
    { msg: 'fatal error: robot.hpp: No such file or directory', cause: 'The compiler cannot find the header. Check the spelling and the folder.', fix: 'ls /robot_ws/practice_cpp', then: 'For a ROS 2 header, the package is missing from CMakeLists.txt. Lesson 8 covers that.' },
  ],
  exercise: {
    task: 'Teach the robot to turn. Add a function <code>turn(double degrees)</code> that adds to a new variable <code>heading_</code> and prints <code>scout faces 90 degrees</code>. Call it in main, after the drive.',
    check: build, expect: 'scout is at 0.5 m\nscout is at 1 m\nscout is at 2 m\nFinished after 2 m\nscout faces 90 degrees',
    hints: ['You need to change all three files: the promise, the details, and the call.', 'turn looks almost exactly like move.', 'scout is a pointer, so call the function with ->.'],
    solution: [
      { path: `${DIR}/robot.hpp`, lang: 'cpp', code: hpp.replace('  void move(double metres);\n', '  void move(double metres);\n  void turn(double degrees);\n').replace('  double position_ = 0.0;\n', '  double position_ = 0.0;\n  double heading_ = 0.0;\n') },
      { path: `${DIR}/robot.cpp`, lang: 'cpp', code: cpp.replace('double Robot::position', 'void Robot::turn(double degrees)\n{\n  heading_ += degrees;\n  std::cout << name_ << " faces " << heading_ << " degrees" << std::endl;\n}\n\ndouble Robot::position') },
      { path: `${DIR}/main.cpp`, lang: 'cpp', code: main.replace('  return 0;', '  scout->turn(90.0);\n  return 0;') },
    ],
  },
  quiz: [
    { q: 'You changed main.cpp and ran ./robot, but it does the same as before. Why?', a: [['The program was built from the old text. Compile and link again.', 'Yes. This is the biggest difference from Python in daily work.', 1], ['C++ files are locked after the first build.', 'You can change them whenever you like.'], ['You need to restart the container.', 'The container is fine. The program on disk is simply the old one.']] },
    { q: 'What belongs in a header file?', a: [['A list of what the code offers.', 'Yes. Other files include it, so they know what they can call.', 1], ['The finished program.', 'The finished program is made by the linker.'], ['Only comments.', 'Comments are welcome, but the compiler needs the promises.']] },
    { q: 'Why does ROS 2 use shared pointers so often?', a: [['They make the code shorter.', 'They are longer to write, in fact.'], ['Several parts can use the same object, and it is deleted when the last one is finished with it.', 'Yes. Your node, ROS 2 and a callback may all need the same thing.', 1], ['Python needs them.', 'Python looks after its objects by itself.']] },
  ],
  sources: [['C++ reference', 'https://en.cppreference.com/w/'], ['Learn C++, a free course', 'https://www.learncpp.com/'], ['ROS 2 code style', 'https://docs.ros.org/en/jazzy/The-ROS2-Project/Contributing/Code-Style-Language-Versions.html']],
};

const MORE = ['robot', 'arm', 'camera'];
SCENES.cpp = Story({
  label: 'Each C++ file is compiled into an object file. The linker joins the object files into one program.',
  size: { wide: [960, 350], narrow: [360, 450] }, codeLang: 'bash', codeTitle: 'What you type',
  params: [{ id: 'n', label: 'Number of .cpp files', min: 2, max: 4, step: 1, value: 2, format: (v) => `${v}` }],
  code(p, broken) {
    const f = ['main', ...MORE.slice(0, p.n - 1)];
    return [...f.map((x) => `g++ -c ${x}.cpp -o ${x}.o`), `g++ ${f.filter((x) => !broken || x !== 'robot').map((x) => x + '.o').join(' ')} -o robot`, './robot'];
  },
  build(p, broken, narrow) {
    const f = ['main', ...MORE.slice(0, p.n - 1)], n = f.length, w = narrow ? 104 : 180, h = narrow ? 40 : 46, gap = narrow ? 14 : 16;
    const y = (i) => (narrow ? 72 : 78) + i * (h + gap), x1 = narrow ? 6 : 20, x2 = narrow ? 150 : 330, mid = y(0) + (n * (h + gap) - gap) / 2;
    const px = narrow ? 70 : 660, py = narrow ? 336 : Math.max(78, mid - 40), pw = narrow ? 220 : 250, ph = narrow ? 60 : 80;
    const items = {
      hdr: { t: 'box', x: x1, y: narrow ? 8 : 10, w: narrow ? 130 : 180, h: narrow ? 36 : 42, title: 'robot.hpp', c: 'dim', o: 0 },
      prog: { t: 'box', x: px, y: py, w: pw, h: ph, title: 'Program: robot', sub: 'not built', c: 'dim', o: 0 },
      note: { t: 'txt', big: 1, x: narrow ? 180 : 480, y: narrow ? 436 : 334, text: '' },
    };
    const s1 = [[0.3, 'hdr', { o: 1 }]], s2 = [], s3 = [], s4 = [[0.3, 'prog', { o: 1 }]], names = [], skip = (name) => broken && name === 'robot';
    f.forEach((name, i) => {
      items['c' + i] = { t: 'box', x: x1, y: y(i), w, h, title: `${name}.cpp`, o: 0 };
      items['o' + i] = { t: 'box', x: x2, y: y(i), w, h, title: `${name}.o`, c: 'on', o: 0 };
      items['a' + i] = { t: 'line', pts: [[x1 + w, y(i) + h / 2], [x2, y(i) + h / 2]], o: 0 };
      const end = narrow ? [x2 + w, y(i) + h / 2] : [x2 + w, y(i) + h / 2];
      const pts = narrow ? [end, [x2 + w + 22 + i * 14, end[1]], [x2 + w + 22 + i * 14, py + 12 + i * 12], [px + pw, py + 12 + i * 12]] : [end, [px - 40, end[1]], [px - 40, py + ph / 2], [px, py + ph / 2]];
      items['l' + i] = { t: 'line', c: skip(name) ? 'bad' : '', pts, o: 0 };
      items['h' + i] = { t: 'tok', c: 'file', x: x1 + w + (narrow ? 20 : 70), y: narrow ? 26 : 31, text: 'hpp', w: narrow ? 34 : 46, o: 0 };
      s1.push([0.7 + i * 0.3, 'c' + i, { o: 1 }]);
      s2.push([0.4 + i * 0.5, 'h' + i, { o: 1 }, 0.2], [0.8 + i * 0.5, 'h' + i, { y: y(i) + h / 2, x: x1 + w + (narrow ? 20 : 34) }, 0.9], [2 + i * 0.5, 'h' + i, { o: 0 }, 0.3]);
      s3.push([0.4 + i * 0.7, 'a' + i, { o: 1 }, 0.4], [0.8 + i * 0.7, 'o' + i, { o: 1 }]);
      if (!skip(name)) s4.push([0.8 + i * 0.4, 'l' + i, { o: 1 }]); else s4.push([0.8, 'o' + i, { c: 'bad' }]);
      names.push(i);
    });
    return { items, live: 2, breakAt: 3, steps: [
      { len: 4.5, hot: [], text: 'You write several .cpp files, and a header that lists what a Robot can do.', do: s1 },
      { len: 3.5 + n * 0.5, hot: names, text: '#include copies the header into each file. Now main.cpp knows that move() exists, but not how it works.', do: s2 },
      { len: 3 + n * 0.7, hot: names, text: 'The compiler turns each .cpp file into an object file, one at a time. Grammar mistakes, such as a missing semicolon, show up here.', do: s3 },
      broken
        ? { len: 7, hot: [n], text: 'robot.o was left out. The header promised move(), but nobody delivers it, so the linker stops: undefined reference to Robot::move.', do: [...s4, [2.2, 'prog', { c: 'bad', sub: 'undefined reference' }], [2.2, 'note', { text: 'No program was made', c: 'bad' }]] }
        : { len: 5.5, hot: [n], text: 'The linker joins the pieces. Every promise in the header must now be kept by one of them.', do: [...s4, [1 + n * 0.4, 'prog', { c: 'on', sub: 'ready' }]] },
      { len: 5, hot: [n + 1], text: broken ? 'Without a program, there is nothing to run. Add robot.o to the list to fix it.' : 'Now the program runs, and it no longer needs your text. After you change a file, build again.', do: broken ? [] : [[0.6, 'prog', { sub: 'scout is at 0.5 m', c: 'here' }]] },
    ] };
  },
});
}

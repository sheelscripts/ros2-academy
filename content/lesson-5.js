{
const DIR = '~/robot_practice/python';
const code = String.raw`# A pretend robot, to practise the Python that ROS 2 needs.


class Robot:

    def __init__(self, name):
        self.name = name
        self.position = 0.0

    def move(self, metres):
        self.position += metres
        print(f'{self.name} is at {self.position:.1f} m')


class SafeRobot(Robot):

    def __init__(self, name, limit):
        super().__init__(name)
        self.limit = limit

    def move(self, metres):
        if self.position + metres > self.limit:
            print(f'{self.name} refuses: {self.limit:.1f} m is the limit')
        else:
            super().move(metres)


def drive(robot, steps, when_done):
    for metres in steps:
        robot.move(metres)
    when_done(robot)


def report(robot):
    print(f'{robot.name} has finished')


def main():
    scout = Robot('scout')
    helper = SafeRobot('helper', 1.0)
    drive(scout, [0.5, 0.5, 1.0], report)
    drive(helper, [0.5, 1.0], report)


if __name__ == '__main__':
    main()
`;

LESSONS[5] = {
  goal: 'By the end, you will be able to read every line of a Python ROS 2 node, because you have built the same shapes yourself.',
  minutes: 75,
  needs: 'You need Lesson 1. Python 3 came with the developer tools you installed in Lesson 4.',
  words: ['function', 'class', 'object', 'self', 'inheritance', 'callback'],
  scene: 'python',
  sceneNote: 'The box on the left is the plan. The boxes on the right are two robots made from it.',
  problem: `<p>Python is a large language, and most courses start with chapters you will not need for months. Then you open a ROS 2 example, and the first line is <code>class DistanceSensor(Node):</code> followed by <code>super().__init__('distance_sensor')</code>. It looks like magic, so you copy it without understanding it, and you cannot fix it when it breaks.</p>
    <p>ROS 2 nodes use only a handful of Python ideas, always in the same arrangement. Learn those first.</p>`,
  analogy: `<p>A <strong>class</strong> is like the building plan of a house. You cannot live in the plan, but you can build many houses from it. Each house is an <strong>object</strong>. Paint one door red, and the other houses do not change.</p>
    <p><strong>self</strong> means “this house”. <strong>Inheritance</strong> is taking an existing plan and adding a garage, without drawing the whole house again. A <strong>callback</strong> is leaving your phone number: “call me when the paint is dry”.</p>`,
  breaks: 'A finished house no longer needs its plan. A Python object keeps using its class all the time: each time you call robot.move(), Python looks the instructions up in the class.',
  whenTitle: 'Use a class when',
  use: ['Some data and the functions that change it belong together, such as a robot and its position.', 'You need several of the same thing, each with its own data.', 'You write a ROS 2 node. Nearly all of them are classes.'],
  avoid: ['You need one calculation, such as turning degrees into radians. A plain function is enough.', 'You only want to group a few values. A list or a dictionary will do.', 'You are tempted to inherit only to save typing. Inherit when the new thing really is a kind of the old thing.'],
  mistake: 'Beginners write <code>when_done(robot)</code> where they mean <code>when_done</code>. With brackets, the function runs right now. Without brackets, you hand it over, so that somebody else can run it later. ROS 2 timers and subscriptions need the version without brackets.',
  tree: [
    [0, 'robot_practice/', '', 'Your folder for experiments.'],
    [1, 'python/', 'new', 'A folder for this lesson.'],
    [2, 'robot.py', 'new', 'All the code. Files that end in .py contain Python.'],
  ],
  patternNote: 'This is the skeleton of a ROS 2 node with ROS 2 taken out. In Lesson 10, NEW_CLASS is your node, and OLD_CLASS is Node.',
  skeleton: { lang: 'py', label: 'Python pattern, not a complete program', code: `class NEW_CLASS(OLD_CLASS):

    def __init__(self):
        super().__init__()          # set up the old part first
        self.SOMETHING = VALUE      # then remember your own data

    def DO_SOMETHING(self, INPUT):
        self.SOMETHING = INPUT


def main():
    thing = NEW_CLASS()
    thing.DO_SOMETHING(5)
` },
  codeNote: 'In Python, the spaces at the start of a line have a meaning: they show which lines belong together. Use four spaces for each level, and never the Tab character.',
  files: [{ path: `${DIR}/robot.py`, lang: 'py', role: 'The whole program', code, notes: [
    ['# A', 'A comment for people. Python skips it.', 'Nothing breaks.'],
    ['class Robot', 'Starts a plan called Robot. Everything indented below belongs to it.', 'Python does not know what Robot is: NameError.'],
    ['class SafeRobot', 'Starts a second plan. The name in brackets means that it begins with everything Robot can do. This is inheritance.', 'helper cannot be created. Without (Robot), it would have no position and no name.'],
    ['def __init__(self, name, limit)', 'The setup function of SafeRobot. It needs one more value than Robot does.', 'You cannot give the helper a limit.'],
    ['def __init__(self, name)', 'The setup function. Python runs it once for each new object. self is the object being made, and Python fills it in for you.', 'Robot(‘scout’) fails, because nobody accepts the name.'],
    ['super().__init__(name)', 'Runs the setup function of the old class, Robot. super() means “the class I inherited from”.', 'The helper has no name and no position: AttributeError.'],
    ['self.name', 'Stores the name inside this object, so that other functions can use it later.', 'name disappears when the setup is over.'],
    ['self.position = 0.0', 'Every new robot starts at 0 metres. 0.0 with a dot is a decimal number, called a float.', 'move() fails the first time, because there is nothing to add to.'],
    ['self.limit', 'Stores the limit inside this object.', 'The check in move() fails: AttributeError.'],
    ['def move', 'A function that belongs to the class. SafeRobot has its own version, which replaces the one from Robot.', 'Calling robot.move() fails. If only the SafeRobot version is missing, the helper uses the ordinary one and ignores its limit.'],
    ['self.position += metres', 'Adds metres to the position of this robot. a += b is short for a = a + b.', 'The robot reports 0.0 m forever.'],
    ["print(f'{self.name} is", 'Prints a line. The f in front lets you put values between { }. :.1f means “one decimal place”.', 'The robot moves, but you do not see it.'],
    ["print(f'{self.name} refuses", 'Explains why the robot did not move.', 'The robot stays still, and you wonder why.'],
    ["print(f'{robot.name} has", 'Prints that this robot is ready.', 'The callback runs, but you do not see it.'],
    ['if self.position', 'Asks whether the move would go past the limit. > means “greater than”.', 'The helper never refuses.'],
    ['else:', 'Otherwise: the move is allowed.', 'Without it, the next line would be a mistake in the indentation.'],
    ['super().move(metres)', 'Uses the ordinary move from Robot, so you do not have to write it again.', 'The helper never moves, even when it is allowed to.'],
    ['def drive', 'An ordinary function outside any class. It takes a robot, a list of steps, and a function to call at the end.', 'main() fails: NameError.'],
    ['for metres in steps', 'Goes through the list. metres becomes each number in turn.', 'You would have to write one line for every step.'],
    ['robot.move(metres)', 'Calls move on whichever robot was handed in. Python chooses the right version for that robot.', 'Nothing moves.'],
    ['when_done(robot)', 'Calls the function that was handed over. This is the moment of the callback.', 'You never hear that the drive is finished.'],
    ['def report', 'The callback itself: what to do when the drive is over.', 'main() fails, because report does not exist.'],
    ['def main', 'The start of the program, by habit.', 'The last line fails: NameError.'],
    ['scout =', 'Builds one object from the plan Robot and calls it scout.', 'There is a plan, but no robot.'],
    ['helper =', 'Builds one object from the plan SafeRobot, with a limit of 1 metre.', 'There is no second robot.'],
    ['drive(scout', 'Drives scout in three steps. The square brackets make a list. report has no brackets, because we hand it over and do not run it yet.', 'scout never moves.'],
    ['drive(helper', 'Drives helper in two steps. The second one is too far.', 'helper never moves.'],
    ['if __name__', 'True only when you run this file directly, and not when another file imports it.', 'The program would also start when somebody only wants to borrow your Robot class.'],
    ['main()', 'Starts everything.', 'Python reads the file, learns the plans, and ends without doing anything.'],
  ] }],
  run: [
    { where: 'mac', say: 'Check that Python is there.', cmd: 'python3 --version', out: 'Python 3.9.6', note: 'Any version from 3.9 up is fine for this lesson.' },
    { where: 'mac', say: 'Python can also answer one line at a time, which is good for trying things. Type python3, then these lines. Type exit() to leave.', cmd: `python3 -c "speed = 0.5; print(speed * 10)"\npython3 -c "names = ['scout', 'helper']; print(names[0], len(names))"`, out: '5.0\nscout 2', note: 'Lists count from 0, so names[0] is the first one. -c runs a line directly, so you do not need a file.' },
    { where: 'mac', say: 'Make the file, paste in the code, and save.', cmd: `mkdir -p ${DIR}\ntouch ${DIR}/robot.py\nopen -e ${DIR}/robot.py`, note: 'TextEdit may change straight quotes into curly ones, and Python does not accept those. A code editor such as Visual Studio Code avoids this, and colours your code.' },
    { where: 'mac', say: 'Run it.', cmd: `python3 ${DIR}/robot.py`, out: 'scout is at 0.5 m\nscout is at 1.0 m\nscout is at 2.0 m\nscout has finished\nhelper is at 0.5 m\nhelper refuses: 1.0 m is the limit\nhelper has finished' },
  ],
  errors: [
    { msg: 'IndentationError: expected an indented block', cause: 'A line that ends in a colon needs at least one line below it that starts further to the right.', fix: 'def move(self, metres):\n    self.position += metres', lang: 'py', label: 'What it should look like', then: 'Use four spaces, and do not mix spaces with tabs.' },
    { msg: "AttributeError: 'Robot' object has no attribute 'position'", cause: 'You used self.position before anything was stored in it. Often self. is missing in __init__, or super().__init__() was forgotten in a class that inherits.', fix: 'self.position = 0.0', lang: 'py', label: 'Inside __init__' },
    { msg: 'TypeError: move() takes 1 positional argument but 2 were given', cause: 'The function in the class has no self. Python always hands over the object first, so the count is one higher than you expect.', fix: 'def move(self, metres):', lang: 'py', label: 'What it should look like' },
  ],
  exercise: {
    task: 'Add a class <code>BatteryRobot</code> that inherits from <code>Robot</code>. It starts with 20 percent battery, and each metre uses 10 percent. If there is not enough battery for a move, it prints <code>NAME needs charging</code> and does not move. Drive it 1 metre, then 1.5 metres.',
    check: `python3 ${DIR}/robot.py`, where: 'mac', expect: 'courier is at 1.0 m\ncourier needs charging\ncourier has finished',
    checkNote: 'Check your answer. These lines should appear at the end:',
    hints: ['Copy the shape of SafeRobot. It also refuses some moves.', 'In __init__, call super().__init__(name) first, then store self.battery = 20.0.', 'In move, work out needed = metres * 10 and compare it with self.battery. If you do move, take needed away from the battery.'],
    solution: [{ path: `${DIR}/robot.py`, lang: 'py', code: code.replace('def drive(robot', String.raw`class BatteryRobot(Robot):

    def __init__(self, name):
        super().__init__(name)
        self.battery = 20.0

    def move(self, metres):
        needed = metres * 10
        if needed > self.battery:
            print(f'{self.name} needs charging')
        else:
            self.battery -= needed
            super().move(metres)


def drive(robot`).replace("    drive(helper, [0.5, 1.0], report)\n", "    drive(helper, [0.5, 1.0], report)\n    drive(BatteryRobot('courier'), [1.0, 1.5], report)\n") }],
  },
  quiz: [
    { q: 'You make two robots from the same class and move only the first. Where is the second one?', a: [['At the same place as the first.', 'They share a plan, but not their data.'], ['Still at 0, because each object has its own position.', 'Yes. That is what self keeps apart.', 1], ['It does not exist until you move it.', 'It exists as soon as you write Robot(...).']] },
    { q: 'What is wrong with create_timer(0.5, self.send())?', a: [['Nothing.', 'Look at the last pair of brackets.'], ['The brackets run send right away, instead of handing it over.', 'Yes. The timer would receive the result of send, not the function itself.', 1], ['0.5 has to be a whole number.', 'Decimal numbers are fine. This one means half a second.']] },
    { q: 'class DistanceSensor(Node): what does (Node) do?', a: [['It gives the class the name Node.', 'The name of the class is DistanceSensor.'], ['It creates a node straight away.', 'This only describes a plan. The object is made later, with DistanceSensor().'], ['It starts the plan with everything Node can already do.', 'Yes. That is why your class can use create_publisher without you writing it.', 1]] },
  ],
  sources: [['The Python tutorial: classes', 'https://docs.python.org/3/tutorial/classes.html'], ['The Python tutorial: functions', 'https://docs.python.org/3/tutorial/controlflow.html#defining-functions'], ['ROS 2 code style', 'https://docs.ros.org/en/jazzy/The-ROS2-Project/Contributing/Code-Style-Language-Versions.html']],
};

SCENES.python = Story({
  label: 'Two robots are made from one class. Moving one changes only its own position. A callback runs at the end.',
  size: { wide: [960, 330], narrow: [360, 420] }, codeLang: 'py',
  params: [{ id: 'n', label: 'Metres in scout.move()', min: 1, max: 5, step: 1, value: 3, format: (v) => `${v} m` }],
  code: (p, broken) => ['class Robot:', '    def __init__(self, name):', '        self.name = name', '        self.position = 0', '    def move(self, metres):', broken ? '        position = metres        # self. is missing' : '        self.position += metres', '', "scout = Robot('scout')", "helper = Robot('helper')", `scout.move(${p.n})`, 'when_done(scout)'],
  build(p, broken, narrow) {
    const b = narrow ? { plan: [6, 10, 150, 124], a: [196, 10, 158, 76], c: [196, 106, 158, 76], tx: 20, tw: 320, y1: 262, y2: 318, note: [180, 400] } : { plan: [16, 24, 230, 150], a: [330, 24, 250, 86], c: [650, 24, 250, 86], tx: 60, tw: 840, y1: 200, y2: 256, note: [480, 312] };
    const box = ([x, y, w, h], more) => ({ t: 'box', x, y, w, h, ...more }), at = (m) => b.tx + (narrow ? 26 : 34) + m * (b.tw - (narrow ? 52 : 68)) / 5, tw = narrow ? 50 : 64;
    const items = {
      plan: box(b.plan, { title: 'class Robot', sub: ['name', 'position', 'move(metres)'], c: 'dim', o: 0 }),
      a: box(b.a, { title: 'scout', sub: 'position = 0', c: 'on', o: 0 }), c: box(b.c, { title: 'helper', sub: 'position = 0', c: 'on', o: 0 }),
      r1: { t: 'line', pts: [[b.tx, b.y1 + 18], [b.tx + b.tw, b.y1 + 18]], o: 0 }, r2: { t: 'line', pts: [[b.tx, b.y2 + 18], [b.tx + b.tw, b.y2 + 18]], o: 0 },
      s: { t: 'tok', c: 'file', x: at(0), y: b.y1, text: 'scout', w: tw, o: 0 }, h: { t: 'tok', c: 'file', x: at(0), y: b.y2, text: 'helper', w: tw, o: 0 },
      num: { t: 'tok', c: 'alarm', x: b.a[0] + b.a[2] / 2, y: b.a[1] + b.a[3] + (narrow ? 10 : 24), text: `${p.n}`, w: 32, o: 0 },
      note: { t: 'txt', big: 1, x: b.note[0], y: b.note[1], text: '' },
    };
    const build = (id, line, tok) => [[0.5, id, { o: 1 }], [1.1, line, { o: 1 }], [1.1, tok, { o: 1 }]];
    return { items, live: 3, breakAt: 3, steps: [
      { len: 4.5, hot: [0, 1, 2, 3, 4], text: 'A class is a plan. It says what every robot will have, but no robot exists yet.', do: [[0.5, 'plan', { o: 1 }]] },
      { len: 4.5, hot: [7, 1, 2, 3], text: 'Robot(\'scout\') builds an object from the plan. __init__ runs once and gives it a name and a position.', do: build('a', 'r1', 's') },
      { len: 4.5, hot: [8, 1, 2, 3], text: 'The same plan builds a second object. It has its own name and its own position.', do: build('c', 'r2', 'h') },
      broken
        ? { len: 6.5, hot: [9, 4, 5], text: 'Without self., Python makes a temporary name that vanishes when move ends. There is no error, but scout does not move.', do: [[0.5, 'num', { o: 1 }], [1.8, 'num', { o: 0 }], [2, 'a', { c: 'bad' }], [2, 'note', { text: 'position is still 0', c: 'bad' }]] }
        : { len: 6.5, hot: [9, 4, 5], text: `scout.move(${p.n}) runs with self = scout, so only scout’s position changes. helper stays where it is.`, do: [[0.5, 'num', { o: 1 }], [1.6, 'num', { o: 0 }, 0.4], [1.8, 'a', { sub: `position = ${p.n}` }], [1.8, 's', { x: at(p.n) }, 1.6], [1.8, 'note', { text: `scout moved ${p.n} m, helper 0 m` }]] },
      { len: 5.5, hot: [10], text: 'when_done(scout) runs a function that someone handed over earlier. That is a callback. ROS 2 uses the same trick for timers and messages.', do: [[0.6, 'note', { text: broken ? 'scout has finished, at 0 m' : 'scout has finished', c: broken ? 'bad' : 'strong' }]] },
    ] };
  },
});
}

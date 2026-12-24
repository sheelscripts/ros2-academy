{
const FIX = { py: `import math


def normalize(angle):
    """Return the same direction, as an angle between -pi and pi."""
    return math.remainder(angle, 2 * math.pi)
`, cpp: `#pragma once

#include <cmath>

// Returns the same direction, as an angle between -pi and pi.
inline double normalize(double angle)
{
  return std::remainder(angle, 2 * M_PI);
}
` }, TEST = { py: `import math

from angles import normalize


def test_small_angles_stay_the_same():
    assert math.isclose(normalize(0.5), 0.5)


def test_one_turn_does_not_matter():
    assert math.isclose(normalize(2 * math.pi + 0.5), 0.5)


def test_many_turns_do_not_matter():
    assert math.isclose(normalize(3 * 2 * math.pi + 0.5), 0.5)
    assert math.isclose(normalize(-3 * 2 * math.pi - 0.5), -0.5)
`, cpp: `#include <gtest/gtest.h>

#include "angles.hpp"

TEST(Normalize, SmallAnglesStayTheSame)
{
  EXPECT_NEAR(normalize(0.5), 0.5, 1e-9);
}

TEST(Normalize, OneTurnDoesNotMatter)
{
  EXPECT_NEAR(normalize(2 * M_PI + 0.5), 0.5, 1e-9);
}

TEST(Normalize, ManyTurnsDoNotMatter)
{
  EXPECT_NEAR(normalize(3 * 2 * M_PI + 0.5), 0.5, 1e-9);
  EXPECT_NEAR(normalize(-3 * 2 * M_PI - 0.5), -0.5, 1e-9);
}
` };
const LIB = { py: 'angles.py', cpp: 'angles.hpp' }, TF = { py: 'test_angles.py', cpp: 'test_angles.cpp' };
const RUN = { py: 'python3 -m pytest -q', cpp: 'g++ -std=c++17 test_angles.cpp -lgtest -lgtest_main -o /tmp/test && /tmp/test' };
const D = '~/contrib/my_angles/';
LESSONS[41] = {
  goal: 'By the end, you will have done the whole journey of a contribution once, from the mistake to the accepted repair, on a small GitHub that lives on your own Mac. Nobody can see your mistakes there.',
  minutes: 70,
  needs: 'You need Lesson 40, with its project robot_angles and the container robot-contrib.',
  words: ['fork', 'upstream', 'pull request', 'review', 'branch', 'commit', 'CI'],
  scene: 'pullrequest', whenTitle: 'Make a pull request when',
  sceneNote: 'The slider sets how often the reviewer asks for a change.',
  problem: `<p>You know how to repair <code>normalize</code>. But the project is not yours, and you are not allowed to change it. That is good, because otherwise anybody could break the robots of thousands of people. <strong>How does your repair get in, although you have no key?</strong></p>`,
  analogy: `<p>Think of a cookbook in a library. You may not write in it. But you may copy it, improve a recipe in your copy, and say to the librarian: “Look, page 12, I have made it better. Would you like to have it?” The librarian reads it, perhaps asks for something, and then puts it into the real book.</p>
    <p>Your copy at GitHub is called a <strong>fork</strong>. The original is called <strong>upstream</strong>. And your question “Would you like to have it?” is a <strong>pull request</strong>.</p>`,
  breaks: 'A librarian swaps one page. Git compares line by line, so several people can improve the same page at the same time. And your copy does not follow the original by itself: you have to fetch the news yourself.',
  use: ['The change is small, and it does one thing.', 'There is an issue for it, and you have said there that you are working on it.', 'You have tested it yourself, and you can explain every line.'],
  avoid: ['It is a big idea. Ask in the forum or in an issue first, otherwise you may work for weeks on something that nobody wants.', 'Somebody else is already working on it. Offer to test theirs.', 'It mixes several things. Make several small pull requests instead.'],
  mistake: 'Beginners work directly on main in their fork. After the first pull request, main in the fork and main in the project have a different history, and every later step fails. <strong>Always make a branch first.</strong> Press “Break it” to see what happens otherwise.',
  tree: ROS.both((l) => [
    [0, 'contrib/', '', 'From Lesson 40.'],
    [1, 'robot_angles/', '', 'The project, with its mistake.'],
    [1, 'practice.sh', 'new', 'Builds the small GitHub.'],
    [1, 'upstream.git/', 'made', 'Plays the project at GitHub. You only read from it.'],
    [1, 'fork.git/', 'made', 'Plays your copy at GitHub. You may write to it.'],
    [1, 'my_angles/', 'made', 'Your copy on the Mac. This is where you work.'],
    [2, LIB[l], 'changed', 'Repaired.'],
    [2, TF[l], 'new', 'Proves that it is repaired, today and in ten years.'],
    [1, 'maintainer/', 'made', 'The desk of the person who accepts your change. You play this part too.'],
  ]),
  patternNote: 'You will use these commands for every contribution, to any project. The names origin (your fork) and upstream (the original) are the ones that everybody uses.',
  skeleton: { lang: 'bash', label: 'Every contribution', code: `git fetch upstream                         # get the news
git switch -c NAME-OF-THE-CHANGE upstream/main
# change, test, look at it with git diff
git add FILES
git commit -s -m "WHAT IT DOES"
git push -u origin NAME-OF-THE-CHANGE      # to your fork
# now open the pull request
` },
  codeNote: 'The repair is a single line. The remainder is what is left over after you have taken away as many full turns as fit. That works for one turn and for a million. The test covers what already worked, and what did not.',
  lineNote: '',
  files: ROS.both((l) => [
    { path: '~/contrib/practice.sh', lang: 'bash', role: 'Builds the small GitHub', code: `#!/bin/bash
# Builds a small GitHub on your own computer: a project, your fork, and your clone.
set -e
cd ~/contrib

git clone --bare robot_angles upstream.git
git clone --bare upstream.git fork.git

git clone fork.git my_angles
cd my_angles
git remote add upstream ../upstream.git
git fetch upstream
git remote -v
`, notes: [
      ['#!/bin/bash', 'Says that this file is for bash.', 'It works here, because you start it with bash.'], ['# Builds', 'A comment that says what it is for.', 'Nothing changes for the computer.'], ['set -e', 'Stops at the first error.', 'It goes on in the wrong folder.'], ['cd ~/contrib', 'Goes to your folder for contributions.', 'The copies end up wherever you happen to be.'],
      ['git clone --bare robot_angles', 'Makes the original. --bare means: only the history, without files to work on. That is how GitHub stores it.', 'There is no project that you could contribute to.'], ['git clone --bare upstream', 'Makes your fork. At GitHub, the button Fork does this.', 'You have no copy that you may write to.'], ['git clone fork.git', 'Copies your fork to your Mac, with files. Git calls the place it came from origin.', 'You have nothing to work on.'], ['cd my_angles', 'Goes into the copy.', 'The next line fails, because this is not a repository.'],
      ['git remote add', 'Tells your copy where the original is, under the name upstream.', 'You can never fetch the news.'], ['git fetch upstream', 'Fetches the news from there. Your files stay as they are.', 'Your copy does not know upstream/main.'], ['git remote -v', 'Shows both addresses.', 'It works, but you do not see it.'],
    ] },
    { path: D + LIB[l], lang: l, role: 'The repair', code: FIX[l] },
    { path: D + TF[l], lang: l, role: 'The proof', code: TEST[l] },
  ]),
  notes: {
    py: [
      ['import math', 'Brings in pi and the remainder.', 'NameError: math is not defined.'], ['from angles', 'Brings in the function to be tested.', 'NameError: normalize is not defined.'], ['def normalize', 'The same name and the same promise as before. Nobody who uses it has to change anything.', 'There is no function to call.'], ['"""Return', 'Says what the function promises.', 'It works, but nobody can say what is right.'], ['return math.remainder', 'Takes away as many full turns as needed, and gives back the rest, between -π and π.', 'You get None instead of a number.'],
      ['def test_small', 'What already worked has to go on working.', 'You might break it, and nobody would notice.'], ['assert math.isclose(normalize(0.5)', 'A small angle stays as it is. isclose allows for tiny rounding errors.', 'The test tests nothing.'], ['def test_one', 'The case that the old code could do as well.', 'You might break it, and nobody would notice.'], ['assert math.isclose(normalize(2 *', 'One full turn does not change the direction.', 'The test tests nothing.'], ['def test_many', 'The case from the issue. With the old code, this test fails.', 'In a year, somebody could bring the mistake back.'], ['assert math.isclose(normalize(3', 'Three turns to the left.', 'The left side is not tested.'], ['assert math.isclose(normalize(-3', 'Three turns to the right.', 'The right side is not tested.'],
    ],
    cpp: [
      ['#pragma once', 'Makes sure that the file is only read once per program.', 'If two files load it, the compiler complains.'], ['#include <cmath>', 'Loads π and the remainder.', 'The compiler does not know M_PI.'], ['#include <gtest', 'Loads GoogleTest, which you may know from Lesson 31.', 'The compiler does not know TEST.'], ['#include "angles.hpp"', 'Loads the function to be tested.', 'The compiler does not know normalize.'], ['// Returns', 'Says what the function promises.', 'It works, but nobody can say what is right.'], ['inline double', 'The same name and the same promise as before. Nobody who uses it has to change anything.', 'There is no function to call.'], ['return std::remainder', 'Takes away as many full turns as needed, and gives back the rest, between -π and π.', 'The number you get back is random.'],
      ['TEST(Normalize, Small', 'What already worked has to go on working.', 'You might break it, and nobody would notice.'], ['EXPECT_NEAR(normalize(0.5)', 'A small angle stays as it is. The last number allows for tiny rounding errors.', 'The test tests nothing.'], ['TEST(Normalize, One', 'The case that the old code could do as well.', 'You might break it, and nobody would notice.'], ['EXPECT_NEAR(normalize(2 *', 'One full turn does not change the direction.', 'The test tests nothing.'], ['TEST(Normalize, Many', 'The case from the issue. With the old code, this test fails.', 'In a year, somebody could bring the mistake back.'], ['EXPECT_NEAR(normalize(3', 'Three turns to the left.', 'The left side is not tested.'], ['EXPECT_NEAR(normalize(-3', 'Three turns to the right.', 'The right side is not tested.'],
    ],
  },
  run: ROS.both((l) => [
    { where: 'mac', say: 'Make the script, paste it in, save, and build your small GitHub.', cmd: 'cd ~/contrib\ntouch practice.sh\nopen -e practice.sh' },
    { where: 'mac', say: 'The first part of the journey: <strong>fork</strong> and <strong>clone</strong>.', cmd: 'bash practice.sh', out: 'Cloning into bare repository \'upstream.git\'...\n…\norigin    /Users/you/contrib/fork.git (fetch)\norigin    /Users/you/contrib/fork.git (push)\nupstream  ../upstream.git (fetch)\nupstream  ../upstream.git (push)', note: 'With a real project, you click Fork on its page. Or one command does it all, the name upstream included: gh repo fork OWNER/PROJECT --clone' },
    { where: 'mac', say: 'A <strong>branch</strong> of its own, before you change anything.', cmd: 'cd ~/contrib/my_angles\ngit switch -c fix-many-turns upstream/main', out: "Switched to a new branch 'fix-many-turns'\nbranch 'fix-many-turns' set up to track 'upstream/main'." },
    { where: 'mac', say: `First the test, and only the test. Paste in the code of ${TF[l]}, and save.`, cmd: `touch ${TF[l]}\nopen -e ${TF[l]}` },
    { where: 'mac', say: 'Go into the container, and see the test fail. That is what you want: now you know that it can find the mistake.', cmd: 'docker start robot-contrib\ndocker exec -it robot-contrib bash' },
    { where: 'box', say: 'Two pass, and one fails.', cmd: `cd /contrib/my_angles\n${RUN[l]}`, out: l === 'py' ? 'FAILED test_angles.py::test_many_turns_do_not_matter - assert False\n1 failed, 2 passed in 0.02s' : '[  PASSED  ] 2 tests.\n[  FAILED  ] 1 test, listed below:\n[  FAILED  ] Normalize.ManyTurnsDoNotMatter' },
    { where: 'edit', say: `Now the repair. Open ~/contrib/my_angles/${LIB[l]}, replace what is in it with the code above, and save.` },
    { where: 'box', say: 'And again.', cmd: RUN[l], out: l === 'py' ? '...                                                    [100%]\n3 passed in 0.01s' : '[==========] 3 tests from 1 test suite ran. (0 ms total)\n[  PASSED  ] 3 tests.' },
    { where: 'mac', say: 'Read your own change first, as if a stranger had written it. Then <strong>commit</strong> and <strong>push</strong>. -s signs it, and Lesson 43 explains what for.', cmd: `cd ~/contrib/my_angles\ngit diff\ngit add ${LIB[l]} ${TF[l]}\ngit commit -s -m "Handle angles of many turns"\ngit push -u origin fix-many-turns`, out: `…\nTo /Users/you/contrib/fork.git\n * [new branch]      fix-many-turns -> fix-many-turns\nbranch 'fix-many-turns' set up to track 'origin/fix-many-turns'.` },
    { where: 'edit', say: `At GitHub, a yellow bar with the button <strong>Compare &amp; pull request</strong> appears now. You write what changes and why, and add “Fixes #12”, with the number of the issue. Then the issue closes by itself when the change is accepted. After that, <strong>CI</strong> runs all tests, as in Lesson 34. For somebody new, a maintainer may have to allow it first.` },
    { where: 'mac', say: 'Now change sides. You are the maintainer. Fetch the suggestion and <strong>review</strong> it: what does it change, and how?', cmd: 'cd ~/contrib\ngit clone upstream.git maintainer\ncd maintainer\ngit fetch ../fork.git fix-many-turns\ngit diff HEAD...FETCH_HEAD', out: `Cloning into 'maintainer'...\ndone.\nFrom ../fork\n * branch            fix-many-turns -> FETCH_HEAD\ndiff --git a/${LIB[l]} b/${LIB[l]}\n…`, note: 'If a long text fills the window, press q to leave it.' },
    { where: 'mac', say: 'It is good, so <strong>merge</strong> it. --squash turns all commits of the branch into one. Most ROS projects do it like this.', cmd: 'git merge --squash FETCH_HEAD\ngit commit -m "Handle angles of many turns (#1)"\ngit push', out: 'Squash commit -- not updating HEAD\n…\n   9c1d2e3..a7b8c9d  main -> main' },
    { where: 'mac', say: 'Back to you. Fetch the news, bring your fork up to date, and tidy up. -D deletes the branch, although Git does not recognise the squashed commit.', cmd: 'cd ~/contrib/my_angles\ngit switch main\ngit fetch upstream\ngit merge --ff-only upstream/main\ngit push origin main\ngit branch -D fix-many-turns\ngit push origin --delete fix-many-turns\ngit log --oneline', out: '…\na7b8c9d Handle angles of many turns (#1)\n9c1d2e3 Start robot_angles', note: 'Your change is now part of the project. You have done the whole journey.' },
    { where: 'mac', say: 'If you like, do it once more at the real GitHub, in a private repository of your own. You will see the buttons and the pages, and still nobody watches. Nobody can fork their own project, so the branch goes directly into it.', cmd: 'cd ~/contrib/robot_angles\ngh repo create robot_angles --private --source=. --push\ngh issue create --title "normalize is wrong after two or more turns" --body "Expected 0.50, got 13.07"\ngit switch -c fix-many-turns\n# repair it here, as above, then:\ngit commit -s -a -m "Handle angles of many turns"\ngit push -u origin fix-many-turns\ngh pr create --title "Handle angles of many turns" --body "Fixes #1"\ngh pr view --web', note: 'Look around on the page: Conversation, Commits, Checks, Files changed. Then choose Squash and merge.' },
  ]),
  errors: [
    { msg: 'fatal: Not possible to fast-forward, aborting.', cause: 'You have worked on main, and its history is now different from the one in the project.', fix: 'git branch rescue\ngit fetch upstream\ngit reset --hard upstream/main\ngit push --force-with-lease origin main', where: 'mac', then: 'The first line keeps your work under the name rescue. Commit everything before you do this, because reset --hard throws away changes that are not in a commit.' },
    { msg: 'remote: Permission to ros2/examples.git denied to you.', cause: 'You tried to push to the original, and not to your fork.', fix: 'git remote -v\ngit push -u origin NAME-OF-THE-BRANCH', where: 'mac', then: 'You want to see your own name in the address of origin.' },
    { msg: "fatal: destination path 'upstream.git' already exists and is not an empty directory.", cause: 'You have run practice.sh before. Your small GitHub is already there.', fix: 'cd ~/contrib/my_angles\ngit remote -v', where: 'mac', then: 'If you want to start all over, move the four folders upstream.git, fork.git, my_angles and maintainer to the Trash first.' },
  ],
  exercise: {
    task: 'Do the journey a second time, alone. The project has no README. Add a file <code>README.md</code> with the line <code># robot_angles</code> and one sentence about what it does, on a branch called <code>add-readme</code>. Then play the maintainer, and accept it as <code>Add a README (#2)</code>. At the end, your main has to be up to date.',
    check: 'cd ~/contrib/my_angles\ngit fetch upstream\ngit status -sb | head -n 1\ngit log --oneline upstream/main | cut -d " " -f 2-', where: 'mac', expect: '## main...origin/main\nAdd a README (#2)\nHandle angles of many turns (#1)\nStart robot_angles',
    hints: ['The pattern at the top has the steps for you, and the commands above have the ones for the maintainer.', 'The desk of the maintainer already exists. Go there, and get the news with git pull first.', 'At the end: switch to main, fetch upstream, merge --ff-only, and push to origin.'],
    solution: [{ path: 'Mac terminal', lang: 'bash', skipFile: true, code: `cd ~/contrib/my_angles
git fetch upstream
git switch -c add-readme upstream/main
echo "# robot_angles" > README.md
echo "Finds the same direction as a small angle." >> README.md
git add README.md
git commit -s -m "Add a README"
git push -u origin add-readme

cd ~/contrib/maintainer
git pull
git fetch ../fork.git add-readme
git diff HEAD...FETCH_HEAD
git merge --squash FETCH_HEAD
git commit -m "Add a README (#2)"
git push

cd ~/contrib/my_angles
git switch main
git fetch upstream
git merge --ff-only upstream/main
git push origin main
git branch -D add-readme
` }],
  },
  quiz: [
    { q: 'What is the difference between origin and upstream?', a: [['origin is your copy at GitHub, and upstream is the original project.', 'Yes. You push to origin, and you fetch the news from upstream.', 1], ['origin is on your Mac, and upstream is at GitHub.', 'Both are at GitHub. Your Mac has a third copy.'], ['There is none. They are two words for the same thing.', 'Then your repair would have to be in the original at once, and you are not allowed to do that.']] },
    { q: 'Why do you write the test before the repair?', a: [['Because Git demands it.', 'Git does not care.'], ['Because you see that it fails with the mistake. Only then does “passed” mean something.', 'Yes. A test that has never failed might not test anything.', 1], ['Because the reviewer then has less to read.', 'It is even a little more. But the test shows them that your repair is needed.']] },
    { q: 'The reviewer asks for a small change. What do you do?', a: [['Close the pull request and open a new one.', 'Then the conversation is lost.'], ['Make another commit on the same branch, and push it.', 'Yes. The pull request updates itself, and the reviewer sees only what is new.', 1], ['Wait. The reviewer will do it.', 'They are waiting for you. Try to answer within a week, so that nobody forgets what it was about.']] },
  ],
  sources: [['Making a pull request (ROS 2 docs)', 'https://docs.ros.org/en/rolling/The-ROS2-Project/Contributing/Making-a-PR.html'], ['Reviewing a pull request (ROS 2 docs)', 'https://docs.ros.org/en/rolling/The-ROS2-Project/Contributing/Reviewing-a-PR.html'], ['Forking a repository (GitHub docs)', 'https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/working-with-forks/fork-a-repo'], ['Pull requests from a fork (GitHub docs)', 'https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/proposing-changes-to-your-work-with-pull-requests/creating-a-pull-request-from-a-fork'], ['math.remainder (Python docs)', 'https://docs.python.org/3/library/math.html#math.remainder'], ['std::remainder (C++ reference)', 'https://en.cppreference.com/w/cpp/numeric/math/remainder'], ['gh repo fork (GitHub CLI)', 'https://cli.github.com/manual/gh_repo_fork']],
  cheat: { title: 'Contributing', rows: [['gh repo fork OWNER/PROJECT --clone', 'Your own copy, at GitHub and on the Mac', 'mac'], ['git switch -c NAME upstream/main', 'A new branch, from the newest version', 'mac'], ['git commit -s -m "WHAT IT DOES"', 'Save, with your signature', 'mac'], ['git push -u origin NAME', 'Send the branch to your fork', 'mac'], ['git merge --ff-only upstream/main', 'Bring your main up to date', 'mac']] },
};

SCENES.pullrequest = Story({
  label: 'Three copies of a project: the original, your fork and your Mac. A repair travels from your Mac to the original, and comes back as one commit.',
  size: { wide: [960, 470], narrow: [360, 580] }, codeLang: 'bash', codeTitle: 'What you type',
  params: [{ id: 'r', label: 'The reviewer asks for changes', min: 0, max: 3, step: 1, value: 1, format: (v) => v == 0 ? 'never' : v == 1 ? 'once' : `${v} times` }],
  code: (p, broken) => ['gh repo fork OWNER/PROJECT --clone', broken ? '# no branch: you work on main' : 'git switch -c fix upstream/main', 'git commit -s -m "Handle angles of many turns"', `git push ${broken ? 'origin main' : '-u origin fix'}`, '# they squash and merge', 'git merge --ff-only upstream/main'],
  build(p, broken, narrow) {
    const n = 1 + +p.r, Y = narrow ? [64, 218, 372] : [24, 154, 284], X = (i) => narrow ? 14 + i * 48 : 220 + i * 80, w = narrow ? 42 : 66, h = narrow ? 30 : 38, up = 6;
    const names = ['The project (upstream)', 'Your fork (origin)', 'Your Mac'], fixY = (l) => broken ? Y[l] : Y[l] + h + 10;
    const items = { note: { t: 'txt', big: 1, x: narrow ? 180 : 480, y: narrow ? 520 : 416, text: '' }, more: { t: 'txt', x: narrow ? 180 : 480, y: narrow ? 546 : 446, text: '' } };
    names.forEach((text, l) => { items['n' + l] = { t: 'txt', a: 'start', c: 'strong', text, x: narrow ? 14 : 16, y: narrow ? Y[l] - 14 : Y[l] + 24 }; items['l' + l] = { t: 'line', o: l ? 0 : 0.5, pts: [[X(0), Y[l] + h / 2], [X(1) + w, Y[l] + h / 2]] }; });
    const c = (id, l, i, title, more = {}) => { items[id] = { t: 'box', x: X(i), y: Y[l], w, h, title, sub: '', c: 'nd', ...more }; };
    [0, 1, 2].forEach((l) => [0, 1].forEach((i) => c(`c${l}${i}`, l, i, `${i + 1}`, { o: l ? 0 : 1 })));
    for (let i = 0; i < n; i++) [2, 1].forEach((l) => c(`f${l}${i}`, l, 2 + i, i ? `fix ${i + 1}` : 'fix', { y: fixY(l), c: 'on', o: 0 }));
    [0, 1, 2].forEach((l) => c('m' + l, l, up, '3', { c: 'ac', o: 0 }));
    const rounds = [...Array(n).keys()].slice(1);
    return { items, live: 2, breakAt: 1, steps: [
      { len: 5, hot: [0], text: 'The project has two commits. You make a copy at GitHub, your fork, and then a copy of it on your Mac.', do: [...[0, 1].map((i) => [0.5, `c1${i}`, { o: 1 }, 0.6]), [0.5, 'l1', { o: 0.5 }], ...[0, 1].map((i) => [2, `c2${i}`, { o: 1 }, 0.6]), [2, 'l2', { o: 0.5 }]] },
      { len: 5.5, hot: [1, 2, 3], text: broken ? 'You repair the mistake directly on main, and push it to your fork. It works, and nothing warns you.' : 'You make a branch for the repair, and commit it there. main stays as it was. Then you push the branch to your fork.', do: [[0.5, 'f20', { o: 1 }, 0.6], [2.4, 'f10', { o: 1 }, 0.6]] },
      { len: 4.5 + (n - 1) * 1.8, hot: [2, 3], text: n === 1 ? 'You open the pull request. The tests pass, and the reviewer has nothing to add.' : `You open the pull request. The reviewer asks for something ${n === 2 ? 'once' : n - 1 + ' times'}. Each time, you add a commit to the same branch, and the pull request updates itself.`, do: [[0.3, 'note', { text: 'Pull request open', c: '' }], ...rounds.flatMap((i) => [[0.8 + (i - 1) * 1.8, `f2${i}`, { o: 1 }, 0.5], [1.6 + (i - 1) * 1.8, `f1${i}`, { o: 1 }, 0.5]])] },
      { len: 5, hot: [4], text: `It is accepted. ${n === 1 ? 'Your commit becomes' : `Your ${n} commits become`} one new commit in the project, with a new number.`, do: [[0.8, 'm0', { o: 1 }, 0.6], [0.8, 'note', { text: 'Merged', c: 'strong' }]] },
      { len: 6.5, hot: [5], text: broken ? `You want to fetch the news, but Git refuses. Your main has ${n === 1 ? 'a commit' : `${n} commits`} that the project does not know, and the project has one that you do not have.` : 'You fetch the news, and delete the branch. All three are the same again, and you are ready for the next contribution.', do: broken ? [[0.6, 'note', { text: 'fatal: Not possible to fast-forward', c: 'bad' }], ...[...Array(n).keys()].flatMap((i) => [[1, `f1${i}`, { c: 'bad' }], [1, `f2${i}`, { c: 'bad' }]]), [1.4, 'more', { text: 'and so it will be for every later contribution' }]] : [[0.5, 'm2', { o: 1 }, 0.6], [1.4, 'm1', { o: 1 }, 0.6], ...[...Array(n).keys()].flatMap((i) => [[2.4, `f2${i}`, { o: 0 }, 0.5], [2.4, `f1${i}`, { o: 0 }, 0.5]]), [3, 'note', { text: 'All three are the same', c: 'strong' }]] }] };
  },
});
}

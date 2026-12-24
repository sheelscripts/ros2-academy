{
const DIR = '~/robot_ws';
const ignore = String.raw`# Made by colcon build. Anyone can make these again.
build/
install/
log/

# Leftovers from Python and macOS
__pycache__/
.DS_Store

# Never publish passwords or keys
.env
`;
const readme = String.raw`# My robot

A small two-wheeled robot that I am building while I learn ROS 2.

## How to build it

    cd /robot_ws
    colcon build
    source install/setup.bash
`;

LESSONS[4] = {
  goal: 'By the end, every version of your robot code will be saved, and a copy will be on GitHub.',
  minutes: 60,
  needs: 'You need the folder ~/robot_ws from Lesson 3 and a free GitHub account, which you create yourself at github.com.',
  words: ['Git', 'repository', 'commit', 'branch', 'GitHub'],
  scene: 'git',
  sceneNote: 'Each numbered box is one saved snapshot.',
  problem: `<p>Your robot drove perfectly yesterday. Today you changed five files, and now it spins in circles. Which change did it? Without a history, you are left with folders called <code>robot_final</code>, <code>robot_final2</code> and <code>robot_final_REALLY</code>.</p>
    <p>It gets worse with two people: you email files around and overwrite each other’s work. And if your laptop breaks, everything is gone.</p>`,
  analogy: `<p>Git works like save points in a game. You save before a hard part. If it goes badly, you load the last save. A branch is like playing the same game from one save point in two different ways, and keeping the better result.</p>
    <p>GitHub is the cloud copy of your save points. Git works without it, on your own computer.</p>`,
  breaks: 'In a game, saving covers everything. In Git, you choose which files go into each save, with git add. A file you never added is not saved, however often you commit.',
  whenTitle: 'Commit when',
  use: ['Something small works: “the wheels turn”.', 'You are about to try something risky. Save first, or make a branch.', 'You stop for the day.'],
  avoid: ['Files that a tool makes again, such as build/ and install/. Put them in .gitignore.', 'Passwords, keys and tokens. Once they are on GitHub, treat them as stolen, even if you delete them.', 'Very large files such as videos. GitHub refuses files over 100 MB.'],
  mistake: 'Beginners often type <code>git add .</code> and commit without looking. That is how passwords and thousands of build files get published. Run <code>git status</code> first, and read the list.',
  tree: [
    [0, 'robot_ws/', '', 'Your workspace. Git will keep the history of this folder.'],
    [1, '.git/', 'made', 'The history itself. Files that start with a dot are hidden in Finder. Never edit or delete this folder.'],
    [1, '.gitignore', 'new', 'A list of files that Git should leave alone.'],
    [1, 'README.md', 'new', 'The front page of your project. GitHub shows it to visitors.'],
    [1, 'src/', '', 'Your code. Git does not save empty folders, so it appears on GitHub once it has files.'],
  ],
  patternNote: 'You will type these four lines more than any others.',
  skeleton: { lang: 'bash', label: 'Everyday Git', code: `git status
git add FILE_OR_FOLDER
git commit -m "WHAT_CHANGED"
git push
` },
  codeNote: 'Git needs no code from you, but every robot project should have these two files.',
  files: [
    { path: `${DIR}/.gitignore`, lang: 'ini', role: 'Files to leave out', code: ignore, notes: [
      ['# ', 'A comment for people.', 'Nothing breaks.'],
      ['build/', 'Leaves out the folder where colcon does its work. The / means “a folder”.', 'You publish thousands of files that nobody needs, and that differ on each computer.'],
      ['install/', 'Leaves out the finished programs. Everyone builds their own.', 'Your friend may run your old program instead of their new one.'],
      ['log/', 'Leaves out the notes that colcon writes while building.', 'Every build shows up as a change.'],
      ['__pycache__/', 'Leaves out files that Python makes to start faster.', 'They appear in git status again and again.'],
      ['.DS_Store', 'Leaves out a file in which macOS remembers how you arranged the icons.', 'It annoys everyone who does not use a Mac.'],
      ['.env', 'Leaves out a file in which many projects keep passwords.', 'One careless git add could publish your secrets.'],
    ] },
    { path: `${DIR}/README.md`, lang: 'text', role: 'The front page', code: readme, notes: [
      ['# My', 'A large heading. The ending .md stands for Markdown, a simple way to format text.', 'The page has no title.'],
      ['A small', 'Says in one sentence what this is.', 'Visitors have to read the code to find out.'],
      ['## How', 'A smaller heading.', 'The steps run into the text above.'],
      ['cd /robot_ws', 'Four spaces at the start show the text as code.', 'People have to guess where to start.'],
      ['colcon build', 'The build step. Lesson 7 explains it.', 'People cannot build your robot.'],
      ['source', 'The step everyone forgets.', 'People build your robot and then cannot run it.'],
    ] },
  ],
  run: [
    { where: 'mac', say: 'Check that Git is installed. If macOS offers to install the command line developer tools, accept, and try again afterwards.', cmd: 'git --version', out: 'git version 2.50.1' },
    { where: 'mac', say: 'Tell Git who you are. Do this once per computer. This name and email address appear in every commit, and everyone can see them if the project is public. GitHub offers a private address under Settings, Emails.', cmd: 'git config --global user.name "YOUR NAME"\ngit config --global user.email "YOUR EMAIL"\ngit config --global init.defaultBranch main' },
    { where: 'mac', say: 'Turn your workspace into a repository, and make the two files. Paste in the code above, and save.', cmd: `cd ${DIR}\ngit init\ntouch .gitignore README.md\nopen -e .gitignore README.md` },
    { where: 'mac', say: 'Look, choose, look again, and save.', cmd: 'git status\ngit add .gitignore README.md\ngit status\ngit commit -m "Start my robot project"', out: '[main (root-commit) 3f9c2ab] Start my robot project\n 2 files changed, 20 insertions(+)' },
    { where: 'mac', say: 'Make a branch, change something there, and save it. echo with >> adds a line to the end of the file.', cmd: 'git switch -c add-goal\necho "Goal: drive around the kitchen." >> README.md\ngit diff\ngit commit -am "Describe the goal"', note: 'git diff shows what changed. Lines with + are new. If it fills the screen, press q to leave.' },
    { where: 'mac', say: 'Go back to main, bring the branch in, and delete the branch name. The commits stay.', cmd: 'git switch main\ngit merge add-goal\ngit branch -d add-goal\ngit log --oneline', out: '8d1e0c4 Describe the goal\n3f9c2ab Start my robot project' },
    { where: 'mac', say: 'Install GitHub’s own tool and sign in. It opens your browser. This needs <a href="https://brew.sh/" target="_blank" rel="noopener">Homebrew</a>, a program installer for Mac.', cmd: 'brew install gh\ngh auth login' },
    { where: 'mac', say: 'Create a private repository on GitHub and send your commits there.', cmd: 'gh repo create robot_ws --private --source=. --push', note: 'Private means that only you can see it. You can open it to others later. After this, git push is enough.' },
  ],
  errors: [
    { msg: 'CONFLICT (content): Merge conflict in README.md', cause: 'Two branches changed the same line, and Git will not guess which one you want. Your work is safe.', fix: 'open -e README.md', where: 'mac', then: 'Look for the lines <code>&lt;&lt;&lt;&lt;&lt;&lt;&lt;</code>, <code>=======</code> and <code>&gt;&gt;&gt;&gt;&gt;&gt;&gt;</code>. Keep the text you want, delete those three marker lines, and save. Then run git add README.md and git commit. To give up and go back, run git merge --abort.' },
    { msg: 'fatal: not a git repository', cause: 'Your terminal is in a folder without a history, or you have not run git init yet.', fix: `cd ${DIR}\ngit status`, where: 'mac' },
    { msg: 'rejected … (fetch first)', cause: 'GitHub has commits that your computer does not have yet, perhaps from another computer.', fix: 'git pull --rebase\ngit push', where: 'mac', then: 'Do not use git push --force to get past this. It deletes the commits that are only on GitHub.' },
  ],
  exercise: {
    task: 'Cause a conflict on purpose, and solve it. Make a branch called <code>fast</code> where the last line of the README says <code>Goal: drive fast.</code> Then go back to main, change the same line to <code>Goal: drive safely.</code>, commit, and merge the branch. Keep the safe version.',
    check: 'git status\ntail -n 1 README.md', where: 'mac', expect: 'On branch main\nnothing to commit, working tree clean\nGoal: drive safely.',
    hints: ['You need one commit on each branch, and both have to change the same line.', 'git switch -c fast makes the branch, and git switch main goes back.', 'After you edit the file, git add tells Git that the conflict is solved. Then commit.'],
    solution: [{ path: "~/robot_practice/solve-conflict.sh", lang: 'bash', code: String.raw`#!/bin/bash
# The whole exercise as commands. sed replaces the last line of the file.
cd ~/robot_ws

git switch -c fast
sed -i '' '$ s/.*/Goal: drive fast./' README.md
git commit -am "Drive fast"

git switch main
sed -i '' '$ s/.*/Goal: drive safely./' README.md
git commit -am "Drive safely"

git merge fast                      # stops with CONFLICT, as planned
git checkout --ours README.md       # keep the version from main
git add README.md
git commit -m "Merge fast, keep the safe goal"
git branch -d fast
` }],
  },
  quiz: [
    { q: 'You changed three files and ran git commit, but Git says “no changes added to commit”. Why?', a: [['You have to choose files with git add first.', 'Yes. Git saves only what you picked.', 1], ['The files are too small.', 'Size does not matter. Even one letter is a change.'], ['You are not connected to the internet.', 'Commits are saved on your own computer. Only push and pull need the internet.']] },
    { q: 'What is the difference between commit and push?', a: [['Commit saves on your computer, and push sends the saves to GitHub.', 'Yes. You can commit ten times on a train and push once at home.', 1], ['Commit is for code, and push is for pictures.', 'Both handle every kind of file.'], ['Push also makes a new commit.', 'Push only sends commits that already exist.']] },
    { q: 'You committed a password and pushed it. What do you do first?', a: [['Delete the file and commit again.', 'The old commit still contains the password, and anyone can look at the history.'], ['Change the password.', 'Yes. Treat it as stolen. Cleaning up the history comes second.', 1], ['Make the repository private.', 'Someone may already have copied it. Programs search GitHub for passwords all the time.']] },
  ],
  sources: [['Pro Git, the free official book', 'https://git-scm.com/book/en/v2'], ['Git command reference', 'https://git-scm.com/docs'], ['gh repo create (GitHub CLI)', 'https://cli.github.com/manual/gh_repo_create'], ['Large files on GitHub', 'https://docs.github.com/en/repositories/working-with-files/managing-large-files/about-large-files-on-github']],
  cheat: { title: 'Git', rows: [['git status', 'What has changed, and what is chosen', 'mac'], ['git diff', 'Show the changes line by line', 'mac'], ['git add FILE', 'Choose a file for the next save', 'mac'], ['git commit -m "MESSAGE"', 'Save the chosen files', 'mac'], ['git switch -c NAME', 'Make a branch and go to it', 'mac'], ['git push', 'Send your saves to GitHub', 'mac']] },
};

SCENES.git = Story({
  label: 'A changed file moves from the working folder to the chosen files, then into the history as a commit, and finally to GitHub.',
  size: { wide: [960, 340], narrow: [360, 440] }, codeLang: 'bash', codeTitle: 'What you type',
  params: [{ id: 'n', label: 'Commits on the branch', min: 1, max: 3, step: 1, value: 2, format: (v) => `${v}` }],
  code: () => ['git add README.md', 'git commit -m "Start"', 'git switch -c add-goal', 'git commit -am "Describe the goal"', 'git switch main', 'git merge add-goal', 'git push'],
  build(p, broken, narrow) {
    const items = narrow ? {
      work: { t: 'box', under: 1, x: 6, y: 8, w: 170, h: 88, title: 'Your folder', top: 1 }, pick: { t: 'box', under: 1, x: 184, y: 8, w: 170, h: 88, title: 'Chosen files', top: 1 },
      repo: { t: 'box', under: 1, x: 6, y: 112, w: 348, h: 190, a: 'start', title: 'History on your Mac', top: 1 }, hub: { t: 'box', under: 1, x: 6, y: 318, w: 348, h: 76, a: 'start', title: 'GitHub', top: 1 },
    } : {
      work: { t: 'box', under: 1, x: 10, y: 20, w: 170, h: 250, title: 'Your folder', top: 1 }, pick: { t: 'box', under: 1, x: 196, y: 20, w: 170, h: 250, title: 'Chosen files', top: 1 },
      repo: { t: 'box', under: 1, x: 382, y: 20, w: 366, h: 250, title: 'History on your Mac', top: 1 }, hub: { t: 'box', under: 1, x: 764, y: 20, w: 186, h: 250, title: 'GitHub', top: 1 },
    };
    const A = narrow ? [91, 64] : [95, 130], B = narrow ? [269, 64] : [281, 130], main = narrow ? 180 : 110, side = narrow ? 250 : 200;
    const cx = (i) => (narrow ? 40 + i * 62 : 420 + i * 72), w = narrow ? 30 : 40, n = p.n, mergeX = cx(n + 1);
    items.lm = { t: 'txt', x: narrow ? 340 : 734, y: main - (narrow ? 20 : 26), a: 'end', text: 'main' }; items.lm.o = 0;
    items.lb = { t: 'txt', x: cx(1) - 14, y: side + (narrow ? 32 : 40), a: 'start', text: 'branch add-goal', o: 0 };
    items.file = { t: 'tok', c: 'file', x: A[0], y: A[1], text: 'README', w: narrow ? 64 : 84, o: 0 };
    const commit = (id, x, y, text, o = 0) => { items[id] = { t: 'tok', c: 'file', x, y, text, w, o }; };
    commit('c0', B[0], B[1], '1');
    items.main = { t: 'line', pts: [[cx(0), main], [mergeX, main]], o: 0 };
    items.fork = { t: 'line', pts: [[cx(0), main], [cx(1), side], [cx(n), side]], o: 0 };
    items.join = { t: 'line', c: broken ? 'bad' : '', pts: [[cx(n), side], [mergeX, main]], o: 0 };
    const branch = [];
    for (let i = 1; i <= n; i++) { commit('b' + i, cx(i), side, `${i + 1}`); branch.push([0.6 + i * 0.7, 'b' + i, { o: 1 }]); }
    commit('m', mergeX, main, broken ? '?' : `${n + 2}`);
    commit('other', cx(1), main, 'X');
    const hx = (i) => (narrow ? 40 + i * 62 : 800 + (i % 3) * 57), hy = (i) => (narrow ? 368 : 110 + Math.floor(i / 3) * 60), send = [];
    for (let i = 0; i < n + 2; i++) { commit('h' + i, narrow ? hx(i) : i === 0 ? cx(0) : i <= n ? cx(i) : mergeX, narrow ? hy(i) : i === 0 || i > n ? main : side, `${i + 1}`); send.push([0.4 + i * 0.35, 'h' + i, { o: 1 }, 0.1], [0.5 + i * 0.35, 'h' + i, { x: hx(i), y: hy(i) }, 1]); }
    items.note = { t: 'txt', big: 1, x: narrow ? 180 : 480, y: narrow ? 424 : 314, text: '' };
    const steps = [
      { len: 4, hot: [], text: 'You change a file. For now, the change exists only in your folder, and Git has not saved it.', do: [[0.6, 'file', { o: 1 }]] },
      { len: 4, hot: [0], text: 'git add chooses the file for the next save. Files you do not choose stay out.', do: [[0.6, 'file', { x: B[0], y: B[1] }, 1.2]] },
      { len: 4, hot: [1], text: 'git commit saves a snapshot in the history. Snapshot 1 is now safe on your Mac.', do: [[0.5, 'file', { o: 0 }, 0.3], [0.5, 'c0', { o: 1 }, 0.3], [0.9, 'c0', { x: cx(0), y: main }, 1.2], [1.8, 'lm', { o: 1 }]] },
      { len: 3.5 + n * 0.7, hot: [2, 3], text: 'A branch is a separate line of work. Commit as often as you like: main does not change.', do: [[0.4, 'fork', { o: 1 }], [0.4, 'lb', { o: 1 }], ...branch] },
    ];
    if (broken) steps.push(
      { len: 5, hot: [4], text: 'Meanwhile, someone changes the same line on main. That is commit X.', do: [[0.4, 'main', { o: 1 }], [0.6, 'other', { o: 1 }]] },
      { len: 7, hot: [5], text: 'git merge cannot know which version you want, so it stops and asks. This is a conflict. Nothing is lost: open the file, keep the right line, then add and commit.', do: [[0.4, 'join', { o: 1 }], [0.6, 'm', { o: 1, c: 'lost' }], [0.6, 'note', { text: 'CONFLICT in README.md', c: 'bad' }]] });
    else steps.push(
      { len: 5, hot: [4, 5], text: 'git merge brings the finished work back into main.', do: [[0.4, 'main', { o: 1 }], [0.4, 'join', { o: 1 }], [0.8, 'm', { o: 1 }]] },
      { len: 6, hot: [6], text: 'git push copies the whole history to GitHub. If your Mac breaks tomorrow, nothing is lost.', do: [...send, [2, 'note', { text: `${n + 2} snapshots, saved in two places` }]] });
    return { items, live: 3, breakAt: 4, steps };
  },
});
}

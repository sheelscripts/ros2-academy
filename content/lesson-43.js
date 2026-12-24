{
const PRE = `#!/bin/bash
# bash before_pr.sh [BASE]: checks your branch before you open a pull request.
base="\${1:-upstream/main}"
bad=0

problem() {
  echo "PROBLEM: $1"
  bad=1
}

branch=$(git branch --show-current)
echo "== $branch, compared with $base"
git log --oneline "$base..HEAD"
git diff --stat "$base...HEAD"

case "$branch" in main | master | rolling) problem "Work on a branch of your own" ;; esac
[ -n "$(git log "$base..HEAD")" ] || problem "There is no commit yet"
[ -z "$(git status --porcelain)" ] || problem "There are changes that are not committed"
git diff --check "$base...HEAD" || problem "There are spaces at the end of a line"

for commit in $(git rev-list "$base..HEAD"); do
  author=$(git log -1 --format='%an <%ae>' "$commit")
  git log -1 --format=%B "$commit" | grep -qxF "Signed-off-by: $author" ||
    problem "$(git log -1 --format='%h %s' "$commit"): not signed off by its author"
done

for file in $(git diff --name-only --diff-filter=A "$base...HEAD" -- '*.py' '*.cpp' '*.hpp'); do
  head -n 5 "$file" | grep -qi 'copyright' || problem "$file has no copyright line"
done

[ "$bad" = 0 ] && echo "Ready. Now read every line of the change once more."
exit "$bad"
`;
LESSONS[43] = {
  goal: 'By the end, you will know what you confirm with your signature, what a licence allows, and which rules apply when an AI helps you. And a small script will check your change before anybody else sees it.',
  minutes: 55,
  needs: 'You need Lesson 41, with your copy my_angles.',
  words: ['licence', 'sign-off', 'backport', 'linter', 'commit', 'maintainer', 'CI'],
  scene: 'signoff', whenTitle: 'Read the rules of a project when',
  sceneNote: 'The slider sets how many commits your pull request has.',
  problem: `<p>Your first pull request is open. The repair is good, the tests pass, and still there is a red cross: <strong>DCO: action required</strong>. Below it, somebody writes: “Wrong branch, no licence in the new file, and please say whether you used an AI.” Your code was fine. You just did not know the rules of the house.</p>`,
  analogy: `<p>Think of a shared kitchen in a club. Whoever brings food puts a label on it: who made it, and what is in it. There is a list on the wall: where the knives go, and how to clean the oven. Nobody means it badly. <strong>It only works because everybody can rely on it.</strong></p>
    <p>The label is your <strong>signature</strong> in the commit. The list on the wall is the file CONTRIBUTING.md.</p>`,
  breaks: 'Food is gone tomorrow. Your code may still drive robots in twenty years, and companies have to be able to prove that they may use it. So the label has a legal meaning here, and a missing one really does stop your change.',
  use: ['It is your first contribution there. Read CONTRIBUTING.md and README.md. It takes ten minutes.', 'You add a new file, or copy code from somewhere else.', 'You have used an AI, even for a small part.'],
  avoid: ['You know the project, and only repair a typing mistake. In the core of ROS 2, such small changes do not even need a signature.', 'The rules are only a pretext to put it off. A friendly reviewer helps you with the rest.', 'You want to discuss the rules in your first pull request. That belongs in the forum.'],
  mistake: 'Beginners copy a piece of code from a website, because it works. But without a licence, the author has not allowed anybody to use it. <strong>Copy only what has a licence that fits, and say where it comes from.</strong> The same goes for what an AI has written: you answer for every line.',
  tree: [
    [0, 'contrib/', '', 'From Lesson 40.'],
    [1, 'before_pr.sh', 'new', 'Checks your branch before anybody else sees it.'],
    [1, 'my_angles/', '', 'Your copy from Lesson 41.'],
    [2, 'LICENSE', 'new', 'What everybody may do with the code.'],
    [2, 'CONTRIBUTING.md', 'made', 'The rules for contributions. A ROS tool writes it for you.'],
    [2, 'every code file', 'changed', 'Gets a few lines at the top: who wrote it, and which licence it has.'],
  ],
  patternNote: 'This is what a complete commit looks like. The first line says what it does, as an order: “Handle …”, and not “I have handled …”. The line Generated-by is only there if a tool has written a part of it.',
  skeleton: { lang: 'text', label: 'A commit message for a ROS project', code: `WHAT IT DOES, IN ONE SHORT LINE

WHY IT IS NEEDED, IF THAT IS NOT CLEAR

Generated-by: NAME AND VERSION OF THE TOOL
Signed-off-by: Your Name <you@example.com>
` },
  codeNote: 'The script compares your branch with the project and asks the questions that a reviewer would ask first. It changes nothing.',
  lineNote: 'The three dots in base...HEAD mean: only what your branch has added. With two dots, git log shows your commits.',
  files: [{ path: '~/contrib/before_pr.sh', lang: 'bash', role: 'Checks your branch', code: PRE, notes: [
    ['#!/bin/bash', 'Says that this file is for bash.', 'It works here, because you start it with bash.'], ['# bash before_pr.sh', 'A comment that says how to use it.', 'Nothing changes for the computer.'], ['base="${1:-', 'What to compare with. If you say nothing, it is main in the original project.', 'The script does not know which commits are yours.'], ['bad=0', 'Nothing found yet.', 'The last lines complain, because bad is empty.'],
    ['problem() {', 'A small function of its own, for everything that is not right.', 'Every check has to do both by itself.'], ['echo "PROBLEM', 'Prints what is wrong. $1 is the text behind the call.', 'It fails, but you do not learn why.'], ['bad=1', 'Remembers it. It does not stop, so you see everything at once.', 'At the end, it says that all is well.'],
    ['branch=$(', 'What is the name of your branch?', 'The check for main does not work.'], ['echo "== $branch', 'Prints what is being compared.', 'You do not see which branch it is about.'], ['git log --oneline "$base', 'Shows your commits.', 'You do not see what would be sent.'], ['git diff --stat', 'Shows which files have changed, and by how much. Is there one that you did not expect?', 'You do not notice a file that got in by accident.'],
    ['case "$branch"', 'Are you on main, master or rolling? You know from Lesson 41 what happens then.', 'You work on main, and nobody warns you.'], ['[ -n "$(git log', 'Is there at least one commit? || means: if not, then …', 'You open an empty pull request.'], ['[ -z "$(git status', 'Is everything in a commit? git status prints nothing then.', 'A new file stays on your Mac, and the build fails for everybody else.'], ['git diff --check', 'Finds spaces at the end of lines, and forgotten marks of a conflict.', 'The automatic checks of the project find them later.'],
    ['for commit in', 'Goes through every one of your commits.', 'Nobody checks the signatures.'], ['author=', 'Who wrote this commit?', 'There is nothing to compare with.'], ['git log -1 --format=%B', 'Does the message contain exactly this signature? The name and the address have to be the same as those of the author.', 'You learn of it from the red cross.'], ['problem "$(git log', 'Names the commit that has no signature.', 'You do not know which one it is.'],
    ['done', 'The end of the loop: on to the next one.', 'bash waits for more, and complains at the end of the file.'], ['for file in', 'Goes through all code files that your branch adds. A means: added.', 'Nobody checks the new files.'], ['head -n 5', 'Do the first five lines contain the word copyright?', 'A file without a licence gets in.'],
    ['[ "$bad" = 0 ]', 'If nothing was found, it says so. The best check is still your own eyes.', 'It says nothing when all is well.'], ['exit "$bad"', 'Ends with 0 for good, or 1 for bad, so that other scripts can use it.', 'Other scripts think that all is well.'],
  ] }],
  run: [
    { where: 'edit', say: `What licences are about, in four sentences. <strong>Without a licence, nobody may use your code</strong>, even if it is public. <strong>Apache 2.0, MIT and BSD</strong> allow almost everything, as long as your name stays in it. Most of the ROS 2 core uses Apache 2.0. <strong>GPL</strong> allows it too, but whoever passes on a program with such code has to open the source code of the whole program. So do not copy GPL code into an Apache project. This is an overview, and no legal advice.` },
    { where: 'edit', say: `What you confirm with <strong>Signed-off-by</strong>: “I wrote this, or I am allowed to pass it on under this licence.” That is the <a href="https://developercertificate.org/" target="_blank" rel="noopener">Developer Certificate of Origin</a>, or DCO. Read it once, it is short. Your name and address stay visible for ever. The email address has to be the same as in the commit.` },
    { where: 'mac', say: 'Make the script, paste it in, and save. Then begin a new branch: the project gets a licence.', cmd: 'cd ~/contrib\ntouch before_pr.sh\nopen -e before_pr.sh\ncd my_angles\ngit fetch upstream\ngit switch -c add-licence upstream/main' },
    { where: 'mac', say: 'Step into the container.', cmd: 'docker start robot-contrib\ndocker exec -it robot-contrib bash' },
    { where: 'box', say: 'Ubuntu has the text of the Apache licence. Then a ROS tool checks which files have none.', cmd: 'cd /contrib/my_angles\ncp /usr/share/common-licenses/Apache-2.0 LICENSE\nament_copyright .', out: 'CONTRIBUTING.md: file not found\nangles.py: could not find copyright notice\nreproduce.py: could not find copyright notice\ntest_angles.py: could not find copyright notice\n4 errors, checked 5 files', note: 'In C++, the files are called angles.hpp, reproduce.cpp and test_angles.cpp.' },
    { where: 'box', say: 'The same tool can write the missing lines. Use your own name.', cmd: 'ament_copyright --add-missing "Your Name" apache2 .\nament_copyright .', out: '+ CONTRIBUTING.md\n* angles.py\n* reproduce.py\n* test_angles.py\nNo problems found, checked 5 files', note: 'Similar tools check the style: ament_flake8 for Python, ament_uncrustify and ament_cpplint for C++. Every ROS 2 package runs them as tests.' },
    { where: 'mac', say: 'Now make the most frequent mistake on purpose: two commits without a signature. Then ask your script.', cmd: 'cd ~/contrib/my_angles\ngit add LICENSE CONTRIBUTING.md\ngit commit -m "Add the Apache 2.0 licence"\ngit commit -a -m "Name the licence in every file"\nbash ../before_pr.sh', out: '== add-licence, compared with upstream/main\n5f2a1c9 Name the licence in every file\n1d8e7b3 Add the Apache 2.0 licence\n …\nPROBLEM: 5f2a1c9 Name the licence in every file: not signed off by its author\nPROBLEM: 1d8e7b3 Add the Apache 2.0 licence: not signed off by its author' },
    { where: 'mac', say: 'Repair it: this signs all commits of your branch, one after the other.', cmd: 'git rebase --signoff upstream/main\nbash ../before_pr.sh | tail -n 1', out: 'Successfully rebased and updated refs/heads/add-licence.\nReady. Now read every line of the change once more.', note: 'The commits get new numbers. If you had already pushed them, you would now need git push --force-with-lease. On your own branch, that is allowed.' },
    { where: 'edit', say: `The rules for a few big projects. They were correct in December 2026, and can change. So always read CONTRIBUTING.md.<br>
      <strong>ROS 2</strong>: branch from <strong>rolling</strong>, the version for the next distribution. Sign every commit.<br>
      <strong>Gazebo</strong>: branch from <strong>main</strong>. Sign every commit.<br>
      <strong>Nav2</strong>: branch from <strong>main</strong>. Sign every commit.<br>
      Your repair begins in the newest version. After that, it can be carried over to Jazzy. This is called a <strong>backport</strong>, and the maintainers usually do it with a robot program. You can ask for it in one sentence.` },
    { where: 'edit', say: `The rules for AI, for all projects of the OSRF, such as ROS and Gazebo:<br>
      <strong>Allowed:</strong> an AI may help you with code and documentation.<br>
      <strong>Your duty:</strong> you say so, in the commit (Generated-by) and in the pull request. You have run it yourself. And you understand every part of it, and can explain it.<br>
      <strong>Not allowed:</strong> letting an AI write the text of an issue or a pull request, or your answers to a reviewer. You write them yourself. For translating, you may use help.<br>
      Whoever does not keep to this can be turned away without a discussion. The full text is linked at the end.` },
  ],
  errors: [
    { msg: 'DCO: action required', cause: 'At least one commit has no signature, or the address in it is not that of the author.', fix: 'git rebase --signoff upstream/main\ngit push --force-with-lease', where: 'mac', then: 'For ROS 2, it is upstream/rolling. If the address is wrong, look at git config user.email first.' },
    { msg: "error: cannot rebase: You have unstaged changes.", cause: 'You have changed something that is not in a commit yet. Git does not want to lose it.', fix: 'git status\ngit commit -a -s -m "WHAT IT DOES"', where: 'mac', then: 'Then run the rebase again.' },
    { msg: "fatal: ambiguous argument 'upstream/main..HEAD': unknown revision", cause: 'The project calls its branch something else, or you have never fetched the news.', fix: 'git fetch upstream\ngit branch -r\nbash ../before_pr.sh upstream/rolling', where: 'mac', then: 'In the list, you want to see upstream/ and the name of the branch.' },
  ],
  exercise: {
    task: 'Small pull requests get accepted, and big ones lie around. Teach the script to complain when a branch changes <strong>more than five files</strong>.',
    check: 'cd ~/contrib/my_angles\ngit switch -c too-big upstream/main\ntouch a b c d e f\ngit add a b c d e f\ngit commit -s -m "Add six files"\nbash ../before_pr.sh | grep PROBLEM\ngit switch add-licence\ngit branch -D too-big', where: 'mac', expect: 'PROBLEM: This changes 6 files. Can you split it?',
    hints: ['git diff --name-only prints one line for each changed file.', 'wc -l counts lines.', 'files=$(git diff --name-only "$base...HEAD" | wc -l | tr -d " ") puts the number into a variable. [ "$files" -le 5 ] asks whether it is at most five.'],
    solution: [{ path: '~/contrib/before_pr.sh', lang: 'bash', code: PRE.replace('\nfor commit in', '\nfiles=$(git diff --name-only "$base...HEAD" | wc -l | tr -d " ")\n[ "$files" -le 5 ] || problem "This changes $files files. Can you split it?"\n\nfor commit in') }],
  },
  quiz: [
    { q: 'An AI has written half of your repair. May you send it to ROS 2?', a: [['No, never.', 'It is allowed, under certain conditions.'], ['Yes, if you say so, have tested it, and can explain every line.', 'Yes. And you write the text of the pull request yourself.', 1], ['Yes, and nobody needs to know.', 'Hiding it breaks the rules, and can get you banned if you do it again.']] },
    { q: 'Your pull request has three commits. You have signed only the last one. What happens?', a: [['The check stays red.', 'Yes. Every commit needs its own signature. git rebase --signoff does it for all of them.', 1], ['It is fine. The last one counts for all.', 'The check looks at each one.'], ['The first two are left out.', 'Git never leaves out anything silently.']] },
    { q: 'You use Jazzy, and have repaired a mistake in ROS 2. Which branch is your pull request for?', a: [['jazzy, because that is what you use.', 'Then the mistake would come back with the next distribution.'], ['rolling. From there, it can be carried over to jazzy.', 'Yes. This is the backport.', 1], ['Any. The maintainers sort it out.', 'They would have to ask you to do it again.']] },
  ],
  sources: [['Developer guide (ROS 2 docs)', 'https://docs.ros.org/en/rolling/The-ROS2-Project/Contributing/Developer-Guide.html'], ['OSRF policy on generative AI (current text)', 'https://github.com/openrobotics/osra-policies-and-procedures'], ['Developer Certificate of Origin', 'https://developercertificate.org/'], ['Contributing to Gazebo', 'https://gazebosim.org/docs/latest/contributing/'], ['Contributing to Nav2', 'https://github.com/ros-navigation/navigation2/blob/main/CONTRIBUTING.md'], ['What the licences allow (choosealicense.com)', 'https://choosealicense.com/licenses/']],
  cheat: { title: 'Project rules', rows: [['git commit -s -m "WHAT IT DOES"', 'With your signature', 'mac'], ['git rebase --signoff upstream/main', 'Sign all commits of the branch afterwards', 'mac'], ['ament_copyright .', 'Which files have no licence?'], ['bash ~/contrib/before_pr.sh upstream/rolling', 'Check your branch before the pull request', 'mac']] },
};

SCENES.signoff = Story({
  label: 'A pull request with several commits comes to three gates. The first one looks at the signature of every single commit.',
  size: { wide: [960, 400], narrow: [360, 580] }, codeLang: 'bash', codeTitle: 'In your Mac terminal',
  params: [{ id: 'n', label: 'Your pull request has', min: 1, max: 5, step: 1, value: 3, format: (v) => `${v} ${v == 1 ? 'commit' : 'commits'}` }],
  code: (p, broken) => ['git commit -m "Handle many turns"   # no -s', '', broken ? 'git commit --amend -s      # signs only the last one' : 'git rebase --signoff upstream/main', 'git push --force-with-lease'],
  build(p, broken, narrow) {
    const n = +p.n, w = narrow ? 58 : 104, gap = narrow ? 8 : 14, x0 = (narrow ? 180 : 480) - (n * w + (n - 1) * gap) / 2, cy = narrow ? 40 : 40, ch = narrow ? 62 : 78;
    const gates = [['Signatures', 'one for every commit'], ['Licence', 'in every new file'], ['Tests', 'on a fresh computer']], left = n - 1, ok = !broken || left === 0;
    const G = (i) => narrow ? [50, 164 + i * 78, 260, 62] : [90 + i * 270, 176, 240, 84];
    const items = {
      t: { t: 'txt', c: 'strong', x: narrow ? 180 : 480, y: narrow ? 26 : 26, text: 'Your pull request' },
      in: { t: 'line', o: 0.4, pts: narrow ? [[180, cy + ch], [180, 164]] : [[480, cy + ch], [480, 146], [210, 146], [210, 176]] },
      note: { t: 'txt', big: 1, x: narrow ? 180 : 480, y: narrow ? 456 : 316, text: '' }, n2: { t: 'txt', x: narrow ? 180 : 480, y: narrow ? 484 : 346, text: '' } };
    for (let i = 0; i < n; i++) items['c' + i] = { t: 'box', x: x0 + i * (w + gap), y: cy, w, h: ch, title: narrow ? `${i + 1}` : `commit ${i + 1}`, sub: narrow ? 'no' : 'not signed', c: '' };
    gates.forEach(([title, sub], i) => { const g = G(i); items['g' + i] = { t: 'box', x: g[0], y: g[1], w: g[2], h: g[3], title, sub, c: 'dim' }; if (i) items['l' + i] = { t: 'line', o: 0.3, pts: narrow ? [[180, g[1] - 16], [180, g[1]]] : [[g[0] - 30, 218], [g[0], 218]] }; });
    const all = [...Array(n).keys()], yes = narrow ? 'yes' : 'signed', sign = broken ? [[0.6, 'c' + (n - 1), { c: 'nd', sub: yes }]] : all.map((i) => [0.6 + i * 0.5, 'c' + i, { c: 'nd', sub: yes }]);
    return { items, live: 2, breakAt: 1, steps: [
      { len: 5.5, hot: [0], text: `Your pull request has ${n} ${n === 1 ? 'commit' : 'commits'}, and none is signed. The first gate looks at each one, and stays shut.`, do: [[0.4, 'in', { o: 1 }], ...all.map((i) => [1 + i * 0.4, 'c' + i, { c: 'bad' }]), [1.4 + n * 0.4, 'g0', { c: 'bad', sub: 'action required' }]] },
      { len: 4 + (broken ? 0 : n * 0.5), hot: [2], text: broken ? 'You change the last commit, and sign it. That is the first thing you find when you search for it.' : 'git rebase --signoff goes through your branch, and signs one commit after the other.', do: sign },
      { len: 6.5, hot: [3], text: ok ? (broken ? 'With a single commit, this is enough. Move the slider to 2 or more, and it no longer is.' : 'Every commit is signed. The gate opens, and now the other checks can do their work. After them, a human looks at it.') : `The gate looks at every commit. ${left} ${left === 1 ? 'is' : 'are'} still not signed, so nothing has changed.`, do: ok ? [[0.4, 'g0', { c: 'nd', sub: 'all signed' }], [1, 'l1', { o: 1 }], [1.3, 'g1', { c: 'nd', sub: 'passed' }], [1.9, 'l2', { o: 1 }], [2.2, 'g2', { c: 'nd', sub: 'passed' }], [2.8, 'note', { text: 'Ready for the review', c: 'strong' }], ...(broken ? [[2.8, 'n2', { text: 'only because it is a single commit' }]] : [])] : [[0.4, 'g0', { c: 'bad', sub: `${left} without a signature` }], [1, 'note', { text: 'Still a red cross', c: 'bad' }], [1.2, 'n2', { text: 'nobody looks at your code yet' }]] }] };
  },
});
}

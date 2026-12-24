{
const FIND = `"""Lists open beginner issues that nobody seems to be working on."""
import json
import sys
import urllib.parse
import urllib.request

owners = sys.argv[1:] or ['ros2', 'ament']
search = ' '.join([
    'is:issue', 'is:open', 'no:assignee', '-linked:pr', 'archived:false',
    'label:"good first issue"', *(f'user:{owner}' for owner in owners)])
url = 'https://api.github.com/search/issues?' + urllib.parse.urlencode(
    {'q': search, 'sort': 'updated', 'per_page': 10})

with urllib.request.urlopen(url, timeout=20) as answer:
    found = json.load(answer)

print(f"{found['total_count']} issues, the last active ones first:\\n")
for issue in found['items']:
    print(issue['title'])
    print(f"  opened {issue['created_at'][:10]}, "
          f"last activity {issue['updated_at'][:10]}, "
          f"{issue['comments']} comments")
    print(f"  {issue['html_url']}\\n")
`;
LESSONS[44] = {
  goal: 'By the end, you will have chosen three open issues that fit you and that nobody is working on. Then you do the journey for real, step by step, with a list to tick off. The change, and every word that you post, comes from you.',
  minutes: 60,
  needs: 'You need Lessons 41 to 43. The real contribution takes several days, because you wait for answers.',
  words: ['issue', 'fork', 'pull request', 'review', 'upstream', 'maintainer'],
  scene: 'pick', whenTitle: 'Take an issue when',
  sceneNote: 'The slider sets how many questions you ask before you choose. The numbers are from the 25th of December 2026, for the ROS 2 core.',
  problem: `<p>You open the list with the label “good first issue”, and take the first one. You work on it for two evenings. Then you see the comment from last week: “I am on it, the pull request comes tomorrow.” <strong>Your work was good, and nobody needs it any more.</strong></p>`,
  analogy: `<p>Think of a notice board in a club: “Shelf needs painting”. Before you buy paint, you ask three things. Has somebody put their name on it? Does the shelf still exist? And do I know how to paint a shelf?</p>
    <p>If all is well, you write your name next to it, so that nobody else buys paint too. <strong>That is the comment that you leave under an issue.</strong></p>`,
  breaks: 'On a notice board, you see at once that a note is five years old. In a list of issues, an old one looks like a new one. So look at the date, and read the comments down to the last one.',
  use: ['Nobody is assigned, there is no pull request, and the last comment does not say “I am on it”.', 'You understand the problem, or could understand it within an hour.', 'You know how you would check whether it is solved.'],
  avoid: ['There is a long discussion without a result. There, people do not yet agree on what they want.', 'You have never used that part. Begin with something that you know from this course.', 'You would have to change more than a few files.'],
  mistake: 'Beginners write “Can I work on this?” under ten issues, and then do none of them. All ten are now blocked for others. <strong>Take one, and say what you are going to do.</strong> If you do not have time after all, say so. Nobody will be angry with you.',
  tree: [
    [0, 'contrib/', '', 'From Lesson 40.'],
    [1, 'find_issues.py', 'new', 'Lists issues that nobody seems to be working on.'],
    [1, 'before_pr.sh', '', 'From Lesson 43. You need it before you send anything.'],
    [1, 'the project that you choose/', 'new', 'Your copy of the real project.'],
  ],
  patternNote: 'Three short texts are all you need. Write them in your own words. These are only the parts that belong in them. Do not let an AI write them: the projects of the OSRF do not allow it.',
  skeleton: { lang: 'text', label: 'What belongs in your texts', code: `Under the issue:   WHAT YOU SEE YOURSELF, ON WHICH VERSION
                   WHAT YOU WANT TO CHANGE, IN ONE SENTENCE
                   A QUESTION: DOES THAT FIT?

Pull request:      WHAT CHANGES, AND WHY
                   Fixes #NUMBER
                   HOW YOU HAVE TESTED IT
                   WHETHER AN AI HAS HELPED, AND WHICH ONE

To a reviewer:     WHAT YOU HAVE CHANGED, AND IN WHICH COMMIT
                   OR WHY YOU SEE IT DIFFERENTLY
` },
  codeNote: 'GitHub has a search that programs can use. The script asks it for issues that are open, are meant for beginners, and have neither a person nor a pull request. You do not need to sign in for it.',
  lineNote: 'The minus sign before linked:pr means “without”. You can also type the same words into the search field at github.com.',
  files: [{ path: '~/contrib/find_issues.py', lang: 'py', role: 'Finds free issues', code: FIND, notes: [
    ['"""Lists open', 'Says what the program is for.', 'It works, but nobody knows what it does.'], ['import json', 'Brings in a reader for the answer.', 'NameError: json is not defined.'], ['import sys', 'Brings in access to the words after the command.', 'NameError: sys is not defined.'], ['import urllib.parse', 'Brings in a helper that packs text into an address.', 'The line that begins with url fails.'], ['import urllib.request', 'Brings in access to the web.', 'The line that begins with with fails.'],
    ['owners = ', 'Whose projects? If you say nothing, those of ros2 and ament. ament is the build system of ROS 2.', 'The program does not know where to search.'], ["search = ' '", 'Puts the conditions together, with a space between them.', 'There is nothing to search for.'], ["'is:issue'", 'Only issues, still open, with nobody assigned, without a pull request, and not from a project that has been shut down.', 'You also get things that are already done.'], ["'label:", 'Only what the maintainers have marked for beginners, and only from these owners.', 'You get thousands of difficult ones.'], ["url = 'https", 'The address of the search.', 'There is nobody to ask.'], ["{'q': search", 'The question, the last active ones first, and at most ten.', 'You get an error, because the question is missing.'],
    ['with urllib', 'Asks, and waits for 20 seconds at most.', 'There is no answer.'], ['found = ', 'Turns the answer into a Python dictionary.', 'There is nothing to print.'], ['print(f"{found', 'How many are there altogether?', 'You do not know whether there are more than ten.'], ['for issue in', 'Goes through them one by one.', 'You only see the number.'], ["print(issue['title'])", 'What is it about?', 'You have to open every one.'], ['print(f"  opened', 'Since when has it existed?', 'You cannot tell an old one from a new one.'], ['f"last activity', 'When did something last happen there?', 'You cannot see whether anybody still cares.'], ['f"{issue[\'comments', 'How much has been said about it?', 'You are surprised by a long discussion.'], ['print(f"  {issue', 'The address, to click on.', 'You have to search for it by hand.'],
  ] }],
  run: [
    { where: 'mac', say: 'Make the file, paste in the code above, and save. Then step into the container.', cmd: 'cd ~/contrib\ntouch find_issues.py\nopen -e find_issues.py\ndocker start robot-contrib\ndocker exec -it robot-contrib bash' },
    { where: 'box', say: 'Look for free issues in ROS 2. You will see others, because the list changes every day.', cmd: 'cd /contrib\npython3 find_issues.py', out: '11 issues, the last active ones first:\n\nProvide color consistency of plots\n  opened 2019-12-30, last activity 2026-12-24, 3 comments\n  https://github.com/ros2/buildfarm_perf_tests/issues/8\n\nMissing Qt5 components in the dependency export of rviz_visual_testing_framework\n  opened 2026-12-17, last activity 2026-12-23, 3 comments\n  …' },
    { where: 'box', say: 'Look in other projects as well: Gazebo, Nav2, and the arms of MoveIt.', cmd: 'python3 find_issues.py gazebosim\npython3 find_issues.py ros-navigation moveit' },
    { where: 'edit', say: `<strong>Choose three.</strong> Open each one, and read it down to the last comment. Then tick off for each:<br>
      ☐ Nobody has written “I am on it” in the last few weeks.<br>
      ☐ No pull request is mentioned on the page.<br>
      ☐ I can say in one sentence what is wrong.<br>
      ☐ I see the mistake on my computer too, or I can see it in the text.<br>
      ☐ I know how I would check whether it is solved.<br>
      The one with the most ticks is yours. The other two are your reserve. If none fits, there is always the documentation: which sentence confused you in this course?` },
    { where: 'edit', say: `<strong>Say that you are doing it.</strong> Write two or three sentences of your own under the issue: what you see, and what you want to change. For something small, such as a typing mistake, you may begin at once. For everything else, wait a few days for an answer, because perhaps the maintainers would like it done in another way.` },
    { where: 'mac', say: 'Fork and clone. Put in your project instead of ros2/ros2_documentation, which is the example here.', cmd: 'cd ~/contrib\ngh repo fork ros2/ros2_documentation --clone\ncd ros2_documentation\ngit remote -v\ngit switch -c WHAT-IT-DOES upstream/rolling', note: 'With --clone, gh calls the original upstream all by itself. For Gazebo and Nav2, it is upstream/main.' },
    { where: 'edit', say: `<strong>Now it is your turn.</strong> Find the place as in Lesson 42. Change as little as possible. If it is code, write a test that fails first.` },
    { where: 'box', say: 'Test it. For the documentation, it goes like this. The first two lines are only needed once.', cmd: 'apt-get update && apt-get install -y python3-venv\npython3 -m venv /opt/docs && /opt/docs/bin/pip install -r /contrib/ros2_documentation/requirements.txt -c /contrib/ros2_documentation/constraints.txt\nsource /opt/docs/bin/activate\ncd /contrib/ros2_documentation\nmake test\nmake lint\nmake spellcheck', note: 'For code, it is colcon build and colcon test, as in Lesson 31. Rolling may be too new for your Jazzy container. Then a container with the image ros:rolling helps, or you let the CI of the project test it.' },
    { where: 'mac', say: 'The last look before anybody sees it. Read every line of git diff aloud. Would you accept it?', cmd: 'cd ~/contrib/ros2_documentation\ngit diff\ngit add FILES\ngit commit -s -m "WHAT IT DOES"\nbash ../before_pr.sh upstream/rolling' },
    { where: 'mac', say: 'And off it goes. The second command opens the form in your browser. You write the text yourself, and only when you press the green button does everybody see it.', cmd: 'git push -u origin WHAT-IT-DOES\ngh pr create --web --base rolling' },
    { where: 'edit', say: `<strong>The review.</strong> It can take days or weeks until somebody has time. After two weeks, you may ask politely, once. When there are comments:<br>
      Thank them. Somebody has given you their time.<br>
      “Please rename this” → do it, push a new commit to the same branch, and say in which commit.<br>
      “Why did you do it like this?” → that is a real question, and no reproach. Explain your reason.<br>
      You see it differently → say why, with an example. The maintainers have the last word.<br>
      You do not understand it → ask. Everybody was new once.<br>
      It is not accepted → that happens to everybody. Ask what would have to be different.` },
  ],
  errors: [
    { msg: 'urllib.error.HTTPError: HTTP Error 403: rate limit exceeded', cause: 'Without signing in, GitHub only allows a few searches per minute.', fix: 'sleep 60\npython3 /contrib/find_issues.py', then: 'If you run it only now and then, you never see this.' },
    { msg: 'urllib.error.HTTPError: HTTP Error 422: Unprocessable Entity', cause: 'GitHub does not know one of the owners, usually because of a typing mistake.', fix: 'python3 /contrib/find_issues.py gazebosim', then: 'The name is the part right after github.com/ in the address of a project.' },
    { msg: 'This branch has conflicts that must be resolved', cause: 'While you were waiting, somebody else changed the same lines.', fix: 'git fetch upstream\ngit rebase upstream/rolling\ngit push --force-with-lease', where: 'mac', then: 'If the rebase stops, open the files that it names, as in Lesson 4. Then git add, and git rebase --continue.' },
  ],
  exercise: {
    task: 'Long discussions are nothing for a first time. Let the program leave out issues with <strong>10 or more comments</strong>. GitHub can do that for you, with the condition <code>comments:&lt;10</code>.',
    check: "python3 /contrib/find_issues.py | grep -c -E ' [0-9]{2,} comments'", expect: '0', checkNote: 'It counts the issues with two or more digits before the word comments. There must be none left:',
    hints: ['You do not need an if. The conditions are all in one list.', 'The new one is a text like the others, in quotation marks, and with a comma after it.', "Put 'comments:<10' behind 'archived:false'."],
    solution: [{ path: '~/contrib/find_issues.py', lang: 'py', code: FIND.replace("'archived:false',", "'archived:false',\n    'comments:<10',") }],
  },
  quiz: [
    { q: 'An issue fits you. The last comment is from three days ago: “I would like to try this.” What do you do?', a: [['Be faster.', 'Then two people have done the same work, and one of them is disappointed.'], ['Take another one from your list, and look again in a few weeks.', 'Yes. That is why you chose three.', 1], ['Write that you had the idea first.', 'It does not matter who had it first. It matters that it gets done.']] },
    { q: 'A reviewer writes: “Why did you not use the existing function?” You did not know it. What do you answer?', a: [['Nothing. You close the pull request, because it was wrong.', 'It is not wrong. It can be made better with a small change.'], ['“I did not know it, thank you. I am using it now, see commit a1b2c3d.”', 'Yes. This is exactly how most people learn a project.', 1], ['You let an AI write a detailed explanation.', 'That is against the rules of the OSRF, and the reviewer wants to talk to you.']] },
    { q: 'Nobody has answered your pull request for five days. What now?', a: [['Write to all the maintainers.', 'Most of them do this on the side. Five days is not much.'], ['Wait, and ask politely, once, after about two weeks.', 'Yes. Meanwhile, you can take your next small thing.', 1], ['Open it again, so that it is at the top.', 'Then there are two, and nobody knows which one counts.']] },
  ],
  sources: [['Contributing to ROS, with lists of issues (ROS 2 docs)', 'https://docs.ros.org/en/rolling/The-ROS2-Project/Contributing.html'], ['Making a pull request (ROS 2 docs)', 'https://docs.ros.org/en/rolling/The-ROS2-Project/Contributing/Making-a-PR.html'], ['Creating or updating documentation (ROS 2 docs)', 'https://docs.ros.org/en/rolling/The-ROS2-Project/Contributing/Documentation/Creating-or-updating-documentation.html'], ['Searching for issues (GitHub docs)', 'https://docs.github.com/en/search-github/searching-on-github/searching-issues-and-pull-requests'], ['The ROS images, rolling included (Docker Hub)', 'https://hub.docker.com/_/ros']],
  cheat: { title: 'A real contribution', rows: [['python3 /contrib/find_issues.py OWNER', 'Issues that nobody seems to be working on'], ['gh repo fork OWNER/PROJECT --clone', 'Your own copy', 'mac'], ['gh pr create --web --base rolling', 'Open the pull request in the browser', 'mac'], ['git rebase upstream/rolling', 'Bring your branch up to date', 'mac']] },
};

const Q = [['open, for beginners', 29], ['nobody is assigned', 21], ['no pull request yet', 11], ['fewer than 10 comments', 7]];
SCENES.pick = Story({
  label: 'Twenty-nine issues, drawn as circles. Each question takes some of them away, until only the ones are left on which your work is worth it.',
  size: { wide: [960, 420], narrow: [360, 600] }, codeLang: 'text', codeTitle: 'What you ask GitHub',
  params: [{ id: 'k', label: 'You ask', min: 0, max: 3, step: 1, value: 3, format: (v) => v == 0 ? 'nothing' : v == 1 ? '1 question' : `${v} questions` }],
  code: (p, broken) => ['is:issue is:open label:"good first issue"', ...['no:assignee', '-linked:pr', 'comments:<10'].map((c, i) => i < p.k ? c : ''), '', broken ? '# take the first one, and begin' : '# read it, write a comment, then begin'],
  build(p, broken, narrow) {
    const k = +p.k, left = Q[k][1], r = narrow ? 11 : 15, per = narrow ? 8 : 10, dx = narrow ? 38 : 44, dy = narrow ? 34 : 46, x0 = narrow ? 47 : 60, y0 = narrow ? 30 : 60;
    const order = (i) => (i * 11) % 29, taken = left - 7, risk = Math.round(taken / left * 100), mine = [...Array(29).keys()].find((i) => order(i) < left && order(i) >= (taken ? 7 : 0));
    const px = narrow ? 180 : 740, items = {
      g: { t: 'fn', n: 29, me: 0, draw(put, s) {
        for (let i = 0; i < 29; i++) { const gone = Math.max(0, Math.min(1, order(i) + 1 - s.n)), me = i === mine ? s.me : 0; put('d' + i, 'circle', { cx: x0 + (i % per) * dx, cy: y0 + Math.floor(i / per) * dy, r, class: 'thing ' + (me > 0.5 ? (broken && taken ? 'bad' : 'nd') : ''), opacity: (1 - 0.82 * gone).toFixed(2) }); }
        Rover.text(put, 'n', narrow ? 180 : 258, narrow ? 178 : 232, `${Math.round(s.n)} left`, narrow, 't');
      } },
      note: { t: 'txt', big: 1, x: narrow ? 180 : px, y: narrow ? 520 : 330, text: '' }, n2: { t: 'txt', x: narrow ? 180 : px, y: narrow ? 548 : 360, text: '' },
      me: { t: 'box', x: narrow ? 50 : 118, y: narrow ? 420 : 280, w: narrow ? 260 : 280, h: narrow ? 62 : 80, title: 'You', sub: 'have not chosen yet', c: 'dim' } };
    Q.slice(1).forEach(([title], i) => { items['q' + i] = { t: 'box', x: narrow ? 30 : 560, y: narrow ? 200 + i * 70 : 40 + i * 84, w: narrow ? 300 : 360, h: narrow ? 58 : 68, title, sub: i < k ? 'you ask this' : 'you do not ask this', c: i < k ? '' : 'dim' }; });
    return { items, live: 1, breakAt: 1, steps: [
      { len: 4, hot: [0], text: 'There are 29 open issues for beginners in the core of ROS 2. Each circle is one of them.', do: [] },
      { len: 3 + k * 1.6, hot: [1, 2, 3].slice(0, k), text: k === 0 ? 'You ask nothing. All of them look the same, and you cannot see which ones are free.' : `Each question takes some away: the ones that somebody is working on${k > 2 ? ', and the ones with long discussions' : ''}. ${left} are left.`, do: Q.slice(1, k + 1).flatMap(([, n], i) => [[0.4 + i * 1.6, 'q' + i, { c: 'on' }], [0.6 + i * 1.6, 'g', { n }, 1], [1.6 + i * 1.6, 'q' + i, { c: 'nd', sub: `${n} are left` }]]) },
      { len: 7, hot: [5], text: broken ? (taken ? 'You take one and begin at once. You have not read the comments. Somebody else has had it for weeks.' : 'You take one and begin at once. It is free, but nobody knows that you are on it. Tomorrow, somebody else may begin as well.') : 'You choose one, read it to the end, and write under it what you are going to do. Now everybody knows.', do: [[0.4, 'g', { me: 1 }, 0.4], [0.8, 'me', broken ? { c: taken ? 'bad' : 'on', sub: 'two evenings of work' } : { c: 'nd', sub: 'say what you will do' }], [2, 'note', broken ? { text: taken ? 'Done twice' : 'Lucky, so far', c: 'bad' } : { text: 'Your work will be needed', c: 'strong' }], [2.2, 'n2', { text: taken ? `${taken} of these ${left} are taken or stuck` : 'one comment prevents double work' }]] }] };
  },
});
}

{
const FILE = '~/robot_ws/.github/workflows/release.yml', yml = `name: Release

on:
  push:
    tags: ['v*']

permissions:
  contents: read
  packages: write

jobs:
  image:
    runs-on: ubuntu-24.04-arm
    timeout-minutes: 30
    steps:
      - uses: actions/checkout@v7
      - name: Choose the full name of the image
        run: echo "IMAGE=ghcr.io/\${GITHUB_REPOSITORY_OWNER,,}/robot-app:$GITHUB_REF_NAME" >> "$GITHUB_ENV"
      - name: Build
        run: docker build --label "org.opencontainers.image.source=https://github.com/$GITHUB_REPOSITORY" -t "$IMAGE" .
      - name: Sign in to the registry
        run: echo "$TOKEN" | docker login ghcr.io -u "$GITHUB_ACTOR" --password-stdin
        env:
          TOKEN: \${{ secrets.GITHUB_TOKEN }}
      - name: Push
        run: docker push "$IMAGE"
`, check = `name: Check

on:
  push:
    branches: [main]
  pull_request:

permissions:
  contents: read

jobs:
  check:
    runs-on: ubuntu-24.04
    container: ros:jazzy
    timeout-minutes: 20
    steps:
      - uses: actions/checkout@v7
      - name: Install what the package needs
        run: |
          apt-get update
          rosdep update
          rosdep install --from-paths src/robot_safety --ignore-src -y
      - name: Build and test
        run: bash tools/check.sh robot_safety
`;
const REG = 'localhost:5001/robot-app';
LESSONS[35] = {
  goal: 'By the end, every version of your robot software will have a number, lie ready in a registry, and be built by GitHub, without a password in your code.',
  minutes: 60,
  needs: 'You need Lessons 32 and 34.',
  words: ['release', 'tag', 'registry', 'secret', 'CD', 'image'],
  scene: 'releases', whenTitle: 'Make a release when',
  sceneNote: 'The slider chooses the version that the robot asks for.',
  problem: `<p>Three robots drive in three buildings. One of them behaves strangely since yesterday. What is running on it? “The newest one,” says your friend. But the newest one on Monday was another one than today. And <strong>nobody has the old one any more</strong>.</p>
    <p>To build the image on GitHub, somebody also needs a password for the place where images are stored. Your friend has already written it into the file.</p>`,
  analogy: `<p>Think of a printed book. Each edition has a number, and lies in the library. If somebody asks for the second edition, they always get the same book, even when the fifth one has come out. If the printer finds a mistake, they do not creep into the library at night and change the pages. They print a new edition.</p>
    <p>A <strong>registry</strong> is this library, but for images. A <strong>tag</strong> is the sticker with the number of the edition. A <strong>secret</strong> is the key of the library. It hangs in a locked box, and never on the book.</p>`,
  breaks: 'Nobody can swap the text of a book in the library. A tag, however, is only a sticker. You can take it off, and stick it on another image. It is up to you and your team not to do that with a number that is already in use.',
  use: ['A robot that you do not have in front of you should get this version.', 'You want to be able to go back to it.', 'Others use your package, and need to know what has changed.'],
  avoid: ['You are in the middle of trying things out. A commit is enough.', 'The checks have not passed. A number does not make a version better.'],
  mistake: 'Many beginners give each image the tag <code>latest</code>, because that is the default. It sounds like “the newest one”, but it is only a name like any other. With <code>latest</code>, <strong>you do not know what is running</strong>, and there is no way back.',
  tree: [
    [0, 'robot_ws/', '', 'Your workspace, and your repository.'],
    [1, '.github/workflows/', '', 'The folder that GitHub looks into.'],
    [2, 'check.yml', '', 'Checks every push, since Lesson 34.'],
    [2, 'release.yml', 'new', 'Builds an image, but only when you give a number.'],
    [1, 'Dockerfile', '', 'The recipe from Lesson 32.'],
  ],
  patternNote: 'A version number has three parts, and each one makes a promise. This is called semantic versioning.',
  skeleton: { lang: 'text', label: 'v1.4.2', code: `v MAJOR . MINOR . PATCH

MAJOR goes up:  something that used to work has changed.
                Whoever uses it has to adapt.
MINOR goes up:  there is something new. The old things still work.
PATCH goes up:  a mistake has been repaired. Nothing else.
` },
  codeNote: 'This workflow uses the registry of GitHub, called ghcr.io. The image is arm64, for a Raspberry Pi or a similar computer. If your robot has a PC inside, write ubuntu-24.04 instead of ubuntu-24.04-arm.',
  files: [{ path: FILE, lang: 'yaml', role: 'Builds and stores a version', code: yml, notes: [
    ['name: Release', 'The name that you see on GitHub.', 'GitHub shows the path of the file instead.'], ['on:', 'When should it run?', 'GitHub does not accept the file.'], ['push:', 'After a push.', 'It never runs.'], ["tags: ['v*']", 'But only if you push a tag that begins with v.', 'Every push would become a release.'],
    ['permissions:', 'What may this workflow do?', 'It may not store an image.'], ['contents: read', 'Read the code.', 'In a private repository, it cannot get the code.'], ['packages: write', 'Store images in the registry.', 'denied, in the very last step.'],
    ['jobs:', 'The list of jobs begins.', 'GitHub does not accept the file.'], ['image:', 'The only job. You choose the name.', 'GitHub does not accept the file.'], ['runs-on:', 'A fresh computer with an ARM processor, like the one on many robots.', 'GitHub does not accept the file.'], ['timeout-minutes', 'After half an hour, it gives up.', 'If it hangs, it uses up your free minutes.'], ['steps:', 'What to do, one after the other.', 'GitHub does not accept the file.'],
    ['- uses:', 'Gets your code, exactly as it was when you set the tag.', 'There is nothing to build.'], ['- name:', 'A heading for the step.', 'GitHub shows the command instead.'],
    ['run: echo "IMAGE=', 'Puts the name together: registry, owner, image, number. The two commas turn capital letters into small ones, because image names may not have any. GITHUB_ENV keeps the result for the next steps.', 'The next steps do not know the name.'],
    ['run: docker build', 'The same command as on your Mac. The label tells GitHub to which repository the image belongs.', 'There is no image to store.'],
    ['run: echo "$TOKEN"', 'Signs in. The key goes in through the pipe, and not as a word in the command. That way, it does not show up in lists of running programs.', 'denied, because nobody knows who you are.'],
    ['env:', 'Variables for this step only.', 'TOKEN is empty.'], ['TOKEN: ${{', 'Takes the key from the locked box. GitHub makes this one by itself for each run, and it stops working afterwards. In the log, you only see ***.', 'TOKEN is empty, and signing in fails.'],
    ['run: docker push', 'Brings the image into the registry.', 'The image disappears together with the computer that has built it.'],
  ] }],
  run: [
    { where: 'mac', say: 'First, practise at home. This starts a small registry on your own Mac. It only listens to your Mac, and not to the network.', cmd: 'docker run -d --name practice-registry -p 127.0.0.1:5001:5000 registry:3' },
    { where: 'mac', say: 'Give your image from Lesson 32 its first number, and store it.', cmd: `docker build -t robot-app ~/robot_ws\ndocker tag robot-app ${REG}:v1.0.0\ndocker push ${REG}:v1.0.0`, out: 'The push refers to repository [localhost:5001/robot-app]\n…\nv1.0.0: digest: sha256:… size: …', note: 'The full name says where the image lives: registry / name : number. The digest is a fingerprint. Unlike the tag, it can never belong to another image.' },
    { where: 'edit', say: 'Now improve something. In your safety node, change the default of stop_distance from <code>0.3</code> to <code>0.35</code>, so that the robot stops a little earlier. Save.' },
    { where: 'mac', say: 'Nothing else has changed, so the last number goes up. Build, and store.', cmd: `docker build -t ${REG}:v1.0.1 ~/robot_ws\ndocker push ${REG}:v1.0.1` },
    { where: 'mac', say: 'What is in the registry? Both of them. The first one is still there, untouched.', cmd: 'curl -s http://localhost:5001/v2/robot-app/tags/list', out: '{"name":"robot-app","tags":["v1.0.0","v1.0.1"]}', note: 'The order may be another one.' },
    { where: 'mac', say: 'Now for real. Create the workflow, paste in the code, and save.', cmd: 'cd ~/robot_ws\ntouch .github/workflows/release.yml' },
    { where: 'mac', say: 'Save everything in Git, and push. The checks from Lesson 34 run now.', cmd: 'git add .github Dockerfile .dockerignore docker compose.yaml src\ngit status\ngit commit -m "Stop a little earlier, and build releases"\ngit push\ngh run watch' },
    { where: 'mac', say: 'The checks are green? Then give this commit its number, and push the number. GitHub sees it, and builds the image.', cmd: 'git tag -a v1.0.1 -m "Stop a little earlier"\ngit push origin v1.0.1\ngh run watch', note: 'We did not run this step on GitHub itself, because that would have needed an account. We checked the file with the tool actionlint, and tried building, tagging and pushing with the practice registry. Leave that one running. You need it in the next lesson.' },
  ],
  errors: [
    { msg: 'denied: permission_denied: write_package', cause: 'The workflow may not write into the registry. Either the line packages: write is missing, or an image with this name already belongs to another repository.', fix: 'permissions:\n  contents: read\n  packages: write', lang: 'yaml', label: 'In release.yml', then: 'If the image belongs to another repository, open its page on GitHub, and under Package settings, add your repository under Manage Actions access.' },
    { msg: 'You have committed a password', cause: 'It can happen to anybody. Deleting the line does not help, because Git keeps every old version. And if the repository is public, automatic programs find a key within minutes.', fix: 'git log --all --oneline -- .env', where: 'mac', then: '<strong>First make the key useless</strong>, on the page of the service where you got it, and make a new one. Only then think about cleaning up. The command above shows whether a file called .env has ever been in Git. Put new keys into the locked box with gh secret set NAME. It asks for the value, so that it does not stay in the history of your terminal.' },
    { msg: "fatal: tag 'v1.0.1' already exists", cause: 'This number has already been given away.', fix: 'git tag -l "v*"\ngit show v1.0.1 --stat', where: 'mac', then: 'Take the next number. Never move one that others may already have. Otherwise there are two different versions with the same name.' },
  ],
  exercise: {
    task: 'At the moment, you can also give a number to a commit whose checks are red. Change both workflows, so that a release first runs the checks from <code>check.yml</code>, and only builds the image if they have passed. Do not copy any steps.',
    check: 'cd ~/robot_ws\ngrep -n "workflow_call\\|uses: ./\\|needs:" .github/workflows/*.yml', where: 'mac', expect: '.github/workflows/check.yml:7:  workflow_call:\n.github/workflows/release.yml:13:    uses: ./.github/workflows/check.yml\n.github/workflows/release.yml:15:    needs: check',
    hints: ['A workflow can be called by another one, if workflow_call: stands under on:.', 'In release.yml, you need a second job. It has no steps, but only one line: uses: ./.github/workflows/check.yml', 'needs: check in the job image means: wait for the job check, and only start if it has passed.'],
    solution: ROS.both((l) => [{ path: '~/robot_ws/.github/workflows/check.yml', lang: 'yaml', code: ROS.safety(check)[l].replace('  pull_request:\n', '  pull_request:\n  workflow_call:\n') }, { path: FILE, lang: 'yaml', code: yml.replace('jobs:\n  image:\n', 'jobs:\n  check:\n    uses: ./.github/workflows/check.yml\n  image:\n    needs: check\n') }]),
  },
  quiz: [
    { q: 'You rename the topic /cmd_vel_wanted. Everybody who uses it has to change their code. Which number comes after v1.4.2?', a: [['v1.4.3', 'That promises that only a mistake has been repaired.'], ['v1.5.0', 'That promises that all the old things still work.'], ['v2.0.0', 'Yes. The first number says: careful, you have to adapt.', 1]] },
    { q: 'Where does the key for the registry belong?', a: [['In the secrets of the repository, or in a key that GitHub makes itself.', 'Yes. The file only contains its name, and not the key.', 1], ['In the workflow file, because the repository is private.', 'Everybody who gets the repository, now or later, gets the key too.'], ['In the image, as a variable.', 'Everybody who has the image can read it.']] },
    { q: 'What does the tag latest tell you?', a: [['That this is the newest image.', 'Only if somebody has remembered to move it.'], ['Nothing certain. It is a name that is used when you do not give one.', 'Yes. For a robot, always write the number.', 1], ['That all checks have passed.', 'A tag knows nothing about checks.']] },
  ],
  sources: [['Semantic versioning', 'https://semver.org/'], ['The registry of GitHub (GitHub docs)', 'https://docs.github.com/en/packages/working-with-a-github-packages-registry/working-with-the-container-registry'], ['Secrets in GitHub Actions (GitHub docs)', 'https://docs.github.com/en/actions/concepts/security/secrets'], ['Removing sensitive data (GitHub docs)', 'https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository'], ['Secrets while building an image (Docker docs)', 'https://docs.docker.com/build/building/secrets/']],
  cheat: { title: 'Releases', rows: [['git tag -a v1.0.1 -m "WHAT IS NEW"', 'Give this commit a number', 'mac'], ['git push origin v1.0.1', 'Send the number to GitHub', 'mac'], ['docker push REGISTRY/NAME:TAG', 'Store an image', 'mac'], ['gh secret set NAME', 'Put a key into the locked box', 'mac']] },
};

const VERS = ['v1.0.0', 'v1.0.1', 'v1.1.0'];
SCENES.releases = Story({
  label: 'Three versions go into a registry. With numbers, the robot gets exactly the one it asks for. With the name latest, each one replaces the one before.',
  size: { wide: [960, 400], narrow: [360, 570] }, codeLang: 'bash', codeTitle: 'What you type',
  params: [{ id: 'v', label: 'The robot asks for', min: 1, max: 3, step: 1, value: 2, format: (v) => VERS[v - 1] }],
  code: (p, broken) => [...VERS.map((v) => `docker push ghcr.io/you/robot-app:${broken ? 'latest   # this is ' + v : v}`), '', `docker pull ghcr.io/you/robot-app:${broken ? 'latest' : VERS[p.v - 1]}   # on the robot`],
  build(p, broken, narrow) {
    const box = (r, more) => ({ t: 'box', x: r[0], y: r[1], w: r[2], h: r[3], ...more }), want = VERS[p.v - 1], got = broken ? VERS[2] : want;
    const Y = narrow ? [40, 280, 56] : [160, 160, 84], reg = narrow ? [20, 136, 320, 220] : [330, 30, 300, 340];
    const slot = (i) => narrow ? [40, 178 + i * 56, 280, 46] : [354, 88 + i * 90, 252, 72], mid = (i) => [slot(i)[0] + slot(i)[2] / 2, slot(i)[1] + slot(i)[3] / 2];
    const items = {
      you: box(narrow ? [80, 10, 200, 58] : [20, 160, 180, 84], { title: 'You build', sub: '', c: 'nd' }), reg: box(reg, { title: 'The registry', sub: '', c: '', under: 1, top: 1 }), r: box(narrow ? [40, 414, 280, 64] : [752, 156, 190, 92], { title: 'The robot', sub: 'waits for a version', c: 'dim' }),
      a: { t: 'line', pts: narrow ? [[180, 68], [180, 136]] : [[200, 202], [330, 202]] }, b: { t: 'line', o: 0.3, pts: narrow ? [[180, 356], [180, 414]] : [[630, 202], [752, 202]] },
      note: { t: 'txt', big: 1, x: narrow ? 180 : 847, y: narrow ? 520 : 294, text: '' }, n2: { t: 'txt', x: narrow ? 180 : 847, y: narrow ? 545 : 320, text: '' } };
    const slots = broken ? ['latest'] : VERS; slots.forEach((s, i) => { items['s' + i] = box(slot(i), { title: s, sub: 'empty', c: 'dim' }); });
    const do1 = VERS.flatMap((v, i) => { const t = 0.3 + i * 1.9, k = broken ? 0 : i; items['p' + i] = { t: 'tok', c: 'file', o: 0, text: v, w: narrow ? 58 : 72, x: narrow ? 180 : 246, y: narrow ? 90 : 202 }; const end = narrow ? { y: 112 } : { x: 284 };
      return [[t, 'you', { sub: v }], [t + 0.1, 'p' + i, { o: 1 }, 0.2], [t + 0.4, 'p' + i, end, 0.7], [t + 1.1, 'p' + i, { o: 0 }, 0.2], [t + 1.2, 's' + k, { c: broken && i ? 'bad' : 'nd', sub: broken && i ? `now ${v}, ${VERS[i - 1]} is lost` : broken ? `contains ${v}` : 'stays for ever' }]]; });
    items.q = { t: 'tok', o: 0, text: got, w: narrow ? 58 : 72, c: broken && got !== want ? 'alarm' : 'file', x: narrow ? 180 : 672, y: narrow ? 372 : 202 };
    return { items, live: 1, breakAt: 0, steps: [
      { len: 6.6, hot: [0, 1, 2], text: broken ? 'You build three versions, and give all of them the same name: latest. Each one takes the place of the one before.' : 'You build three versions, one after the other. Each one gets its own number, and its own place.', do: do1 },
      { len: 5.5, hot: [4], text: broken ? `The robot needs ${want}. But it can only ask for latest, and gets what happens to be there.` : `The robot asks for ${want}. The others do not matter to it.`, do: [[0.4, 'r', { c: 'on', sub: broken ? `needs ${want}` : `asks for ${want}` }], ...(broken ? [] : [[0.8, 's' + (p.v - 1), { c: 'on' }]]), [1.2, 'b', { o: 1 }], [1.4, 'q', { o: 1 }, 0.2], [1.7, 'q', narrow ? { y: 396 } : { x: 708 }, 0.8], [2.7, 'q', { o: 0 }, 0.2], [2.9, 'r', { c: got === want ? 'nd' : 'bad', sub: `runs ${got}` }]] },
      { len: 6, hot: broken ? [0, 1, 2] : [], text: broken ? (got === want ? 'This time, it happens to be the right one. Move the slider: for every older version, there is no way back.' : `It runs ${got}, and not ${want}. The old one is gone, and nobody can tell from the name what is running.`) : 'Everybody knows what is running. And if the new one is bad, the old one is still there, unchanged.', do: [[0.4, 'note', got === want ? { text: broken ? 'Right, by luck' : 'Exactly this one', c: broken ? 'bad' : 'strong' } : { text: 'The wrong one', c: 'bad' }]] }] };
  },
});
}

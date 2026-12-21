// Chapter 5 · Problems with replication lag and its solutions (pp. 155–161)
const tl = (lanes, items, extra = {}) => ({ w: 38, span: [0, 10], lanes, items, ...extra });

export default {
  id: 'c5-lag',
  chapter: 5,
  order: 4,
  title: 'Problems With Replication Lag',
  summary: 'Asynchronous followers make reads cheap to scale. A lagging follower can still show a user stale, rewound, or causally impossible data. Each anomaly has a named guarantee that rules it out.',
  minutes: 14,
  level: 'intermediate',
  pages: '155–161',
  covers: ['Reading your own writes', 'Monotonic reads', 'Consistent prefix reads', 'Solutions for replication lag'],
  legend: ['write', 'read', 'repl'],
  metrics: [
    { id: 'lag', label: 'Replication lag', icon: 'Timer', unit: 's' },
    { id: 'guarantee', label: 'Guarantee needed', icon: 'Shield' },
  ],
  goals: [
    { text: 'Read scaling with async followers → eventual consistency', step: 1 },
    { text: 'Read-your-writes (read-after-write) consistency', step: 2 },
    { text: 'Monotonic reads: never see time go backwards', step: 4 },
    { text: 'Consistent prefix reads: causality across partitions', step: 5 },
    { text: 'Which guarantees to ask the database for', step: 6 },
  ],
  steps: [
    {
      short: 'Read scaling',
      tag: 'setup',
      title: 'Read scaling: many followers, one catch',
      body: [
        'Two people refresh the same discussion at noon. One sees the newest comment; the other sees yesterday’s thread. How can both queries have succeeded?',
        'Adding followers spreads read traffic. If the leader waited for all of them on every write, one outage could block every save. With asynchronous followers, a save can succeed before those copies show it.',
        '<span class="term">Replication lag</span> is the delay until a change becomes visible on a follower. A busy replica might have received the whole log but still be minutes behind in applying it.',
        '<span class="term">Eventual consistency</span> means that if writes stop and replication can make progress, the copies converge. It promises no deadline. A typical delay of milliseconds is not a bound.',
      ],
      metrics: { lag: null, guarantee: null },
      scene: {
        nodes: {
          leader: { kind: 'db', x: 2, y: 6, label: 'Leader', icon: 'Crown' },
          f1: { kind: 'db', x: 20, y: 1, label: 'Follower', sub: 'lag: fraction of a second' },
          f2: { kind: 'db', x: 20, y: 11, label: 'Follower', sub: 'lag: minutes', tags: [{ text: 'stale', tone: 'amber' }] },
        },
        links: { a: { from: 'leader', to: 'f1' }, b: { from: 'leader', to: 'f2' } },
        flows: [{ link: 'a', kind: 'repl', rate: 1.2 }, { link: 'b', kind: 'repl', rate: 0.3 }],
      },
    },
    {
      short: 'Lost comment?',
      tag: 'problem',
      title: 'Anomaly 1: reading your own writes',
      body: [
        'User 1234 posts a comment, gets “ok” and reloads. Follower 2 answers before the insert arrives. The empty result looks like a failed save, so the author may post a duplicate.',
        '<span class="term">Read-your-writes</span> (read-after-write consistency) requires later reads by the author to reflect that write or a newer state. It does not promise that other readers see the comment immediately, or that nobody can delete it later.',
      ],
      metrics: { lag: null, guarantee: 'read-your-writes' },
      bad: ['guarantee'],
      scene: {
        timeline: tl(
          [{ id: 'u', label: 'User 1234', kind: 'user' }, { id: 'l', label: 'Leader', kind: 'db' }, { id: 'f1', label: 'Follower 1', kind: 'db' }, { id: 'f2', label: 'Follower 2', kind: 'db' }],
          [
            { msg: 'insert comment', lane: 'u', to: 'l', t: 0.3, t2: 2 },
            { msg: 'ok', lane: 'l', to: 'u', t: 2.4, t2: 3.8, tone: 'green' },
            { msg: '', lane: 'l', to: 'f1', t: 2.4, t2: 4 },
            { msg: '', lane: 'l', to: 'f2', t: 2.4, t2: 13.4, tone: 'gray' },
            { msg: 'select comments', lane: 'u', to: 'f2', t: 6.4, t2: 8.6 },
            { msg: 'no results!', lane: 'f2', to: 'u', t: 9, t2: 11.2, tone: 'red' },
          ],
          { span: [0, 14], w: 46 },
        ),
      },
    },
    {
      short: 'Fixes',
      tag: 'solution',
      title: 'Techniques for read-after-write consistency',
      body: [
        'If only owners edit their profiles, serve each owner’s view from the current leader. Everyone else can read a follower. This saves little if everyone edits everything.',
        'Instead, return the commit position in the leader’s log, say <b>82</b>. For the next read, use a replica that has <b>applied through 82</b> on that same log. If none is ready, wait or use the leader. Receiving 82 is not enough.',
        'Reading from the leader for one minute helps, but what if the follower is still behind at second 61? A lag threshold alone also misses very recent edits. A position tests the actual dependency.',
        'For a laptop save followed by a phone read, share the required position in up-to-date account state or route both devices to the leader. A cookie on the laptop cannot guide the phone.',
      ],
      metrics: { lag: null, guarantee: 'read-your-writes' },
      good: ['guarantee'],
      scene: {
        nodes: {
          u: { kind: 'user', x: 0, y: 6, label: 'User', sub: 'saved at position 82' },
          f: { kind: 'db', x: 20, y: 6, label: 'Chosen follower', sub: 'applied through 85' },
        },
        links: { c: { from: 'u', to: 'f', label: 'require ≥ 82' } },
        flows: [{ link: 'c', kind: 'read', rate: 1 }],
      },
    },
    {
      short: 'Time rewind',
      tag: 'problem',
      title: 'Anomaly 2: monotonic reads — time appears to go backwards',
      body: [
        'Now watch user 2345, who wrote nothing. Follower 1 shows the comment. On refresh, follower 2 has not applied it yet. Nothing was deleted, but the comment disappears.',
        '<span class="term">Monotonic reads</span> let the first read be stale but prevent the next read from going further back. Tracking only this reader’s own writes would miss the problem.',
        'Pin the reader to one replica that advances in log order. If it fails, remember the last position the reader saw and wait for a replacement to reach at least that point. Simply hashing the user to another server can move them backwards.',
      ],
      metrics: { lag: null, guarantee: 'monotonic reads' },
      scene: {
        timeline: tl(
          [{ id: 'u1', label: 'User 1234', kind: 'user' }, { id: 'l', label: 'Leader', kind: 'db' }, { id: 'f1', label: 'Follower 1', kind: 'db' }, { id: 'f2', label: 'Follower 2', kind: 'db' }, { id: 'u2', label: 'User 2345', kind: 'user' }],
          [
            { msg: 'insert comment', lane: 'u1', to: 'l', t: 0.2, t2: 1.8 },
            { msg: '', lane: 'l', to: 'f1', t: 2.1, t2: 3.1 },
            { msg: '', lane: 'l', to: 'f2', t: 2.1, t2: 14.8, tone: 'gray' },
            { msg: 'select', lane: 'u2', to: 'f1', t: 4.4, t2: 5.9 },
            { msg: '1 result', lane: 'f1', to: 'u2', t: 6.2, t2: 7.7, tone: 'green' },
            { msg: 'select again', lane: 'u2', to: 'f2', t: 10.2, t2: 11.7 },
            { msg: 'no results!', lane: 'f2', to: 'u2', t: 12, t2: 13.5, tone: 'red' },
            { mark: 'comment seen, then gone', t: 13.7, tone: 'red' },
          ],
          { span: [0, 16], w: 52 },
        ),
      },
    },
    {
      short: 'Causality',
      tag: 'problem',
      title: 'Anomaly 3: consistent prefix reads — answers before questions',
      body: [
        'An engineer posts “Roll back?” on partition A. A teammate reads it and replies “Yes” on partition B. An observer sees only “Yes” because B’s follower is ahead of A’s. Neither follower has gone backwards.',
        'The reply depends on the question. <span class="term">Consistent prefix reads</span> allow an older view, but not one with a gap in that history. Seeing neither message, just the question, or both is fine. Only the reply is not.',
        'Keep a thread in one ordered partition and read it from one snapshot. Across partitions, use a coordinated snapshot that respects dependencies, or withhold the reply until its parent is visible. Sorting by time cannot recover a missing message.',
      ],
      metrics: { lag: null, guarantee: 'consistent prefix' },
      scene: {
        timeline: tl(
          [{ id: 'p1', label: 'Partition A', kind: 'db' }, { id: 'p2', label: 'Partition B', kind: 'db' }, { id: 'o', label: 'Observer', kind: 'user' }],
          [
            { msg: '“Roll back?”', lane: 'p1', to: 'o', t: 0.4, t2: 7.4, tone: 'amber' },
            { msg: '“Yes”', lane: 'p2', to: 'o', t: 2, t2: 4.4, tone: 'green' },
            { note: 'answer arrives first', lane: 'o', t: 4.6 },
            { mark: 'causality violated', t: 4.6, tone: 'red' },
          ],
        ),
      },
    },
    {
      short: 'Why transactions',
      tag: 'solution',
      title: 'What if a follower falls an hour behind?',
      body: [
        'An hourly readership report may tolerate that delay. A comment form that invites duplicate submissions probably cannot. Choose the guarantee per operation, then decide whether to wait, reroute or report that a fresh view is unavailable.',
        'Prefer a database guarantee over repeating routing rules in every client. But check its scope: a transaction can read a consistent snapshot that still predates a save in a previous transaction. Ask specifically for read-your-writes across those requests.',
      ],
      metrics: { lag: 3600, guarantee: 'depends on the read' },
      good: ['guarantee'],
      scene: {
        nodes: {
          app: { kind: 'app', x: 2, y: 6, label: 'Application', sub: 'simple code', tags: [{ text: 'no replica juggling', tone: 'green' }] },
          db: { kind: 'db', x: 20, y: 6, label: 'Database', sub: 'checks session position' },
        },
        links: { a: { from: 'app', to: 'db', label: 'just read/write' } },
        flows: [{ link: 'a', kind: 'req', rate: 1 }],
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: three anomalies, three guarantees',
      body: [
        'When a comment goes missing, ask three questions: Did this reader post it? Did they already see it? Is a reply visible without its parent? The answers identify the guarantee you need.',
        'These problems can occur on asynchronous followers of a relational database too. Check the read path, not just the database label.',
      ],
      compare: {
        head: ['Anomaly', 'What the user sees', 'Guarantee that prevents it'],
        rows: [
          ['Missing own write', '“I just posted, but my comment is missing”', 'Read-after-write (read-your-writes)'],
          ['Time rewind', '“The comment appeared, then disappeared”', 'Monotonic reads'],
          ['Answer before question', '“How did they answer before I asked?”', 'Consistent prefix reads'],
        ],
      },
      quiz: {
        q: 'You see someone else’s comment. A refresh hits a slower follower and the comment disappears. Nobody deleted it. Which guarantee failed?',
        options: ['Monotonic reads', 'Read-after-write consistency', 'Consistent prefix reads'],
        answer: 0,
        explain: 'The user made two reads in sequence from different followers with different lag, so the second read showed an earlier state than the first — exactly what monotonic reads rules out.',
      },
      metrics: { lag: null, guarantee: 'pick what your app needs' },
      scene: {
        nodes: {
          u: { kind: 'user', x: 2, y: 6, label: 'User' },
          f1: { kind: 'db', x: 20, y: 1, label: 'Follower', sub: 'little lag' },
          f2: { kind: 'db', x: 20, y: 11, label: 'Follower', sub: 'greater lag' },
        },
        links: { a: { from: 'u', to: 'f1', dash: true }, b: { from: 'u', to: 'f2', dash: true } },
      },
    },
  ],
};

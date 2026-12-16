// Chapter 5 · Problems with replication lag and its solutions (pp. 155–161)
const tl = (lanes, items, extra = {}) => ({ w: 38, span: [0, 10], lanes, items, ...extra });

export default {
  id: 'c5-lag',
  chapter: 5,
  order: 4,
  title: 'Problems With Replication Lag',
  summary: 'Asynchronous followers make reads cheap to scale — but three specific anomalies confuse users, and each has a named consistency guarantee that prevents it.',
  minutes: 14,
  level: 'intermediate',
  pages: '155–161',
  covers: ['Reading your own writes', 'Monotonic reads', 'Consistent prefix reads', 'Solutions for replication lag'],
  legend: ['write', 'read', 'repl'],
  metrics: [
    { id: 'lag', label: 'Replication lag', icon: 'Timer', unit: 's' },
    { id: 'guarantee', label: 'Guarantee in force', icon: 'Shield' },
  ],
  goals: [
    { text: 'Read scaling with async followers → eventual consistency', step: 1 },
    { text: 'Read-your-writes (read-after-write) consistency', step: 2 },
    { text: 'Monotonic reads: never see time go backwards', step: 4 },
    { text: 'Consistent prefix reads: causality across partitions', step: 5 },
    { text: 'Why transactions exist to hide these problems', step: 6 },
  ],
  steps: [
    {
      short: 'Read scaling',
      tag: 'setup',
      title: 'Read scaling: many followers, one catch',
      body: [
        'Besides fault tolerance, replication gives scalability and latency wins: for read-heavy workloads, add followers and spread reads across them. This <span class="term">read-scaling architecture</span> only really works with <b>asynchronous</b> replication — synchronously replicating to many followers would make any one node’s failure block all writes.',
        'The cost: an application reading from a lagging follower may see <b>outdated information</b>. Run the same query on the leader and a follower at the same moment and you may get different answers. This is <span class="term">eventual consistency</span> — eventually, if writes stop, followers catch up.',
      ],
      metrics: { lag: 40, guarantee: null },
      scene: {
        nodes: {
          leader: { kind: 'db', x: 2, y: 6, label: 'Leader', icon: 'Crown' },
          f1: { kind: 'db', x: 20, y: 1, label: 'Follower', sub: 'lag ≈ 0' },
          f2: { kind: 'db', x: 20, y: 11, label: 'Follower', sub: 'lag ≈ 40s', tags: [{ text: 'stale', tone: 'amber' }] },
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
        'A user submits a comment, then immediately views the page. The write went to the leader; the view might be served by a follower that hasn’t caught up yet — so the comment appears to have been <b>lost</b>, even though it wasn’t.',
        'The fix is a guarantee called <span class="term">read-after-write consistency</span> (read-your-writes): if the user reloads, they always see their own updates. It makes no promise about <i>other</i> users’ updates.',
      ],
      metrics: { lag: null, guarantee: null },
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
        'A few options, from simplest to most general: (1) read anything the user <i>might</i> have modified from the leader — e.g. always read your own profile from the leader; (2) read from the leader for a short window after any write (say, one minute), or monitor follower lag and skip any follower too far behind; (3) have the client remember the <b>timestamp or log position of its last write</b>, and require the serving replica to be at least that far along, waiting or rerouting otherwise.',
        'Cross-device read-your-writes is harder still: the metadata about "what did I last write" must be centralized, since one device doesn’t know what another did, and different devices may route to different datacenters entirely.',
      ],
      metrics: { lag: null, guarantee: 'read-your-writes' },
      good: ['guarantee'],
      scene: {
        nodes: {
          u: { kind: 'user', x: 0, y: 6, label: 'User', sub: 'last write: LSN 42' },
          f: { kind: 'db', x: 20, y: 6, label: 'Chosen follower', sub: 'must be ≥ LSN 42' },
        },
        links: { c: { from: 'u', to: 'f', label: 'read w/ LSN 42' } },
        flows: [{ link: 'c', kind: 'read', rate: 1 }],
      },
    },
    {
      short: 'Time rewind',
      tag: 'problem',
      title: 'Anomaly 2: monotonic reads — time appears to go backwards',
      body: [
        'User 2345 queries twice — first routed to a fresh follower, then (say, on a page refresh) to a laggy one. The first query shows a comment that the second query no longer shows: <b>the second read observes an earlier point in time than the first</b>.',
        '<span class="term">Monotonic reads</span> is a guarantee between eventual consistency and strong consistency: a single user, reading repeatedly, never sees older data after newer data. A simple fix: always route one user’s reads to the <b>same</b> replica (e.g. chosen by a hash of their user ID), while different users may use different replicas.',
      ],
      metrics: { lag: null, guarantee: 'monotonic reads' },
      bad: ['guarantee'],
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
            { mark: 'comment seen, then "gone"', t: 13.7, tone: 'red' },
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
        'The book’s illustration: Mr Poons asks a question and Mrs Cake answers it — a causal relationship. If an observer listens through followers, and Mrs Cake’s partition replicates faster than Mr Poons’, the observer can hear <b>the answer before the question</b>.',
        'This is especially a problem in <b>partitioned (sharded)</b> databases (Chapter 6), where different partitions replicate independently with no global write ordering. <span class="term">Consistent prefix reads</span> guarantees that if a sequence of writes happens in a certain order, anyone reading them sees that same order. One fix: route causally related writes to the <b>same partition</b>; in general, preventing this needs a distributed transaction with something like snapshot isolation (Chapter 7).',
      ],
      metrics: { lag: null, guarantee: 'consistent prefix' },
      bad: ['guarantee'],
      scene: {
        timeline: tl(
          [{ id: 'p1', label: 'Partition: Poons', kind: 'db' }, { id: 'p2', label: 'Partition: Cake', kind: 'db' }, { id: 'o', label: 'Observer', kind: 'user' }],
          [
            { msg: '"How far ahead…?"', lane: 'p1', to: 'o', t: 0.4, t2: 7.4, tone: 'amber' },
            { msg: '"About ten seconds"', lane: 'p2', to: 'o', t: 2, t2: 4.4, tone: 'green' },
            { note: 'answer arrives first', lane: 'o', t: 4.6 },
            { mark: 'causality violated', t: 4.6, tone: 'red' },
          ],
        ),
      },
    },
    {
      short: 'Why transactions',
      tag: 'solution',
      title: 'Solution: let transactions hide this, not app code',
      body: [
        'Each fix above adds complexity to application code and is easy to get wrong. The better path: a database that provides a strong guarantee like read-after-write itself, so the application doesn’t juggle "which replica, which timestamp".',
        'This is precisely what <span class="term">transactions</span> are for. Many distributed systems dropped transactions, calling them too expensive and treating eventual consistency as inevitable — but that is <b>not necessarily true</b>, as Chapter 7 will show.',
      ],
      metrics: { lag: null, guarantee: 'the database’s job, not the app’s' },
      good: ['guarantee'],
      scene: {
        nodes: {
          app: { kind: 'app', x: 2, y: 6, label: 'Application', sub: 'simple code', tags: [{ text: 'no replica juggling', tone: 'green' }] },
          db: { kind: 'db', x: 20, y: 6, label: 'Database', sub: 'guarantees consistency' },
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
        'Replication lag is unavoidable with async replication, but its visible symptoms are preventable one at a time with the right guarantee.',
      ],
      compare: {
        head: ['Anomaly', 'What the user sees', 'Guarantee that prevents it'],
        rows: [
          ['Lost own write', '“My comment vanished”', 'Read-after-write (read-your-writes)'],
          ['Time rewind', '“The comment appeared, then disappeared”', 'Monotonic reads'],
          ['Answer before question', '“How did they answer before I asked?”', 'Consistent prefix reads'],
        ],
      },
      quiz: {
        q: 'Which guarantee is violated when a user refreshes a page and briefly sees a comment disappear again?',
        options: ['Monotonic reads', 'Read-after-write consistency', 'Consistent prefix reads'],
        answer: 0,
        explain: 'The user made two reads in sequence from different followers with different lag, so the second read showed an earlier state than the first — exactly what monotonic reads rules out.',
      },
      metrics: { lag: null, guarantee: 'pick what your app needs' },
      scene: {
        nodes: {
          u: { kind: 'user', x: 2, y: 6, label: 'User' },
          f1: { kind: 'db', x: 20, y: 1, label: 'Follower', sub: 'fast' },
          f2: { kind: 'db', x: 20, y: 11, label: 'Follower', sub: 'slow' },
        },
        links: { a: { from: 'u', to: 'f1', dash: true }, b: { from: 'u', to: 'f2', dash: true } },
      },
    },
  ],
};

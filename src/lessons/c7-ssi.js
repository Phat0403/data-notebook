// Chapter 7 · Serializable snapshot isolation (SSI) (pp. 252–258, Figures 7-10, 7-11)
export default {
  id: 'c7-ssi',
  chapter: 7,
  order: 8,
  title: 'Serializable Snapshot Isolation (SSI)',
  summary: 'Optimistic concurrency control: run on a snapshot, track dependencies and abort potentially unsafe transactions.',
  minutes: 15,
  level: 'advanced',
  pages: '252–264',
  covers: ['Serializable snapshot isolation (SSI)'],
  legend: ['write', 'read'],
  metrics: [
    { id: 'blocking', label: 'Read blocks write?', icon: 'Lock' },
    { id: 'result', label: 'Outcome', icon: 'CircleCheck' },
  ],
  goals: [
    { text: 'Pessimistic (2PL, serial) vs. optimistic (SSI) concurrency control', step: 1 },
    { text: 'The core idea: a transaction may act on an outdated premise', step: 3 },
    { text: 'Detecting stale MVCC reads (Figure 7-10)', step: 4 },
    { text: 'Detecting writes that affect prior reads (Figure 7-11)', step: 5 },
    { text: 'Performance: tracking precision, retries and distributed conflict detection', step: 6 },
  ],
  steps: [
    {
      short: 'Pess. vs opt.',
      tag: 'setup',
      title: 'Pessimistic vs. optimistic concurrency control',
      body: [
        'Two doctors count the same two on-call rows. Can both read without making either update wait? With locking 2PL, shared read locks prevent the updates until the other reader finishes. That is <span class="term">pessimistic</span> concurrency control.',
        '<span class="term">Serializable snapshot isolation (SSI)</span> is <span class="term">optimistic</span>. Ordinary reads use snapshots. The database tracks which writes those reads missed and can abort a transaction if the dependencies threaten serializability. Writers of the same row can still block each other.',
        'PostgreSQL has used SSI for serializable transactions since version 9.1. The guarantee is a serial order for committed transactions, not a promise that every safe transaction will commit.',
      ],
      metrics: { blocking: 'no (optimistic)', result: '—' },
      scene: {
        groups: {
          compare: { x: 0, y: 1, cw: 17, ch: 2.6, dir: 'col', gap: 0.4, label: 'Two philosophies', cells: [
            { t: 'Pessimistic (2PL): block first, ask later', tone: 'violet' },
            { t: 'Optimistic (SSI): proceed, check at commit', tone: 'teal', mark: 'hit' },
          ] },
        },
      },
    },
    {
      short: 'Tradeoffs',
      tag: 'tradeoff',
      title: 'When does optimism pay off?',
      body: [
        'Optimistic concurrency control is an old idea, and its merits have been debated for decades. It performs <b>badly under high contention</b>: many transactions touching the same objects means many aborts, and retries can push an already-saturated system further over the edge.',
        'With spare capacity and few conflicts, avoiding waits can pay off. Measure completed requests and retries together: a high attempt rate can hide falling throughput.',
        'Plain snapshot isolation can accept both doctors’ changes to different rows. SSI also checks dependencies between a <b>read</b> in one transaction and a <b>write</b> in another.',
      ],
      metrics: { blocking: 'no', result: 'depends on contention' },
      scene: {
        nodes: {
          low: { kind: 'app', x: 0, y: 6, label: 'Low contention', tags: [{ text: 'few retries', tone: 'green' }] },
          high: { kind: 'app', x: 18, y: 6, label: 'High contention', tags: [{ text: 'many aborts', tone: 'red' }] },
        },
      },
    },
    {
      short: 'Outdated premise',
      tag: 'insight',
      title: 'The core idea: acting on an outdated premise',
      body: [
        'Write skew always has the same shape: a transaction reads some data (a <span class="term">premise</span>, e.g. “2 doctors are on call”), decides what to do, then writes based on that premise. Under snapshot isolation the premise can become false by commit time, because other transactions changed the underlying data meanwhile.',
        'If A reads a version that B replaces, A must come before B in any equivalent serial order for this example. One such dependency is fine. If B also needs to come before A, the requirements form a cycle: no serial order works.',
      ],
      metrics: { blocking: 'no', result: 'checked at commit' },
      scene: {
        groups: {
          cases: { x: 0, y: 1, cw: 20, ch: 2.6, dir: 'col', gap: 0.4, label: 'Two things SSI watches for', cells: [
            { t: '1. Stale MVCC read (earlier write not visible)', tone: 'amber' },
            { t: '2. Write affecting a prior read (write comes after)', tone: 'red' },
          ] },
        },
      },
    },
    {
      short: 'Stale reads',
      tag: 'case',
      title: 'Figure 7-10: detecting stale MVCC reads',
      body: [
        '42 counts two doctors and marks Alice off call. Before 42 commits, 43 counts the shift. Its snapshot correctly ignores the uncommitted update and returns two. To explain that read, 43 must come before 42.',
        'Now 42 commits and 43 tries to take Bob off call. But 42 counted Bob, so 42 must also come before 43. Both cannot commit. In this trace 43 aborts, retries the count and finds only Bob.',
        'If 43 only read, we could place it before 42, even though it finished later. A stale read alone is not a reason to abort. This argument is specific to these two transactions, not a blanket exemption for read-only work.',
      ],
      metrics: { blocking: 'no', result: 'txn 43 aborts' },
      bad: ['result'],
      scene: {
        timeline: {
          w: 44, span: [0, 10],
          lanes: [{ id: 't42', label: 'Txn 42', kind: 'app', tone: 'blue' }, { id: 'tbl', label: 'doctors table', kind: 'table' }, { id: 't43', label: 'Txn 43', kind: 'app', tone: 'orange' }],
          items: [
            { msg: 'count', lane: 't42', to: 'tbl', t: 0.2, t2: 0.8 },
            { msg: '2', lane: 'tbl', to: 't42', t: 1.1, t2: 1.7 },
            { msg: 'Alice off', lane: 't42', to: 'tbl', t: 2.1, t2: 2.8 },
            { msg: 'count', lane: 't43', to: 'tbl', t: 3.2, t2: 3.8 },
            { msg: 'sees 2', lane: 'tbl', to: 't43', t: 4.4, t2: 5.1, tone: 'amber' },
            { op: 'commit', lane: 't42', t: 5.8, tone: 'blue' },
            { msg: 'Bob off', lane: 't43', to: 'tbl', t: 6.6, t2: 7.3 },
            { msg: 'commit', lane: 't43', to: 'tbl', t: 7.8, t2: 8.4 },
            { op: 'abort', lane: 'tbl', t: 9.1, tone: 'red' },
            { op: 'retry', lane: 't43', t: 9.6, tone: 'amber' },
          ],
        },
      },
    },
    {
      short: 'Affected reads',
      tag: 'case',
      title: 'Figure 7-11: detecting writes that affect prior reads',
      body: [
        'This time both transactions read shift 1234 before either writes. The engine can record the index range they searched. Unlike a shared range lock in 2PL, that record does not hold up an insert.',
        'When a transaction writes, it checks the index for other transactions that recently read the affected data, and flags them: not a lock that blocks, but a <span class="term">tripwire</span> that marks the reader’s premise as possibly outdated.',
        'Each doctor’s update conflicts with the other transaction’s earlier count. In this trace 42 commits, so 43 must abort. Another implementation might choose a victim earlier. The guarantee is that both cannot commit, not that the first to try always wins.',
      ],
      metrics: { blocking: 'no (tripwire, not lock)', result: 'txn 43 aborts' },
      bad: ['result'],
      scene: {
        timeline: {
          w: 50, span: [0, 13.5],
          lanes: [{ id: 't42', label: 'Txn 42', kind: 'app', tone: 'blue' }, { id: 'idx', label: 'shift_id index', kind: 'index' }, { id: 't43', label: 'Txn 43', kind: 'app', tone: 'orange' }],
          items: [
            { msg: 'read 1234', lane: 't42', to: 'idx', t: 0.2, t2: 0.9 },
            { msg: 'read 1234', lane: 't43', to: 'idx', t: 1.4, t2: 2.1 },
            { msg: 'Alice off', lane: 't42', to: 'idx', t: 2.8, t2: 3.5 },
            { op: 'flag 43', lane: 'idx', t: 4.4, tone: 'amber' },
            { msg: 'Bob off', lane: 't43', to: 'idx', t: 5.4, t2: 6.1 },
            { op: 'flag 42', lane: 'idx', t: 7.2, tone: 'amber' },
            { op: 'commit ok', lane: 't42', t: 8.4, tone: 'green' },
            { msg: 'commit', lane: 't43', to: 'idx', t: 9.4, t2: 10.2 },
            { op: 'abort 43', lane: 'idx', t: 11.4, tone: 'red' },
          ],
        },
      },
    },
    {
      short: 'Performance',
      tag: 'tradeoff',
      title: 'Performance of SSI',
      body: [
        'Tracking granularity is a trade-off: fine-grained tracking aborts precisely but costs more bookkeeping; coarse tracking is cheaper but aborts some transactions unnecessarily. PostgreSQL also uses theory about <i>when</i> an overwritten read is still provably safe to reduce needless aborts.',
        'Compared with locking 2PL, a long report need not hold shared row locks that stall writers. Snapshot reads can still cost memory and version storage, and a retry adds latency.',
        'Conflict detection can run across machines, as in the related optimistic design the book describes for FoundationDB. Keep read-write transactions short: longer overlap gives more opportunities for conflict.',
      ],
      metrics: { blocking: 'no', result: 'distributes across machines' },
      good: ['blocking', 'result'],
      scene: {
        nodes: {
          m1: { kind: 'db', x: 0, y: 2, label: 'Machine 1', sub: 'partition A' },
          m2: { kind: 'db', x: 14, y: 2, label: 'Machine 2', sub: 'partition B' },
          m3: { kind: 'db', x: 28, y: 2, label: 'Machine 3', sub: 'partition C' },
          cd: { kind: 'worker', x: 14, y: 12, label: 'Conflict detection', sub: 'distributed (FoundationDB)' },
        },
        links: { a: { from: 'm1', to: 'cd' }, b: { from: 'm2', to: 'cd' }, c: { from: 'm3', to: 'cd' } },
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: three paths to serializability',
      body: ['SSI combines snapshot isolation’s low blocking with full serializability — a strong default where contention is manageable.'],
      metrics: { blocking: 'no', result: 'serializable, optimistic' },
      good: ['blocking', 'result'],
      compare: {
        head: ['Technique', 'Style', 'Scales to multi-core/node?', 'Weakness'],
        rows: [
          ['Actual serial execution', 'Pessimistic (extreme)', 'Only via clean partitioning', 'Single-core cap, cross-partition cost'],
          ['Two-phase locking', 'Pessimistic', 'Yes, but blocking', 'Unstable latency, deadlocks under contention'],
          ['Serializable snapshot isolation', 'Optimistic', 'Yes (e.g. FoundationDB)', 'Aborts rise sharply under high contention'],
        ],
      },
      quiz: {
        q: 'In the two-doctor trace, why not abort 43 as soon as it sees the old version of Alice’s row?',
        options: [
          'Aborting immediately is technically impossible',
        'If 43 only reads, the result still fits a serial order with 43 before 42',
          'The database always prefers 2PL-style locking as a fallback',
          'Committing immediately is faster than checking',
        ],
        answer: 1,
        explain: 'Seeing Alice on call puts 43 before 42. Only when 43 takes Bob off call does the earlier count by 42 require the opposite order. The cycle is the problem, not the age of one value.',
      },
      scene: {
        groups: {
          paths: { x: 0, y: 1, cw: 16, ch: 2.6, dir: 'col', gap: 0.4, label: 'Three paths to serializability', cells: [
            { t: 'Serial execution — pessimistic', tone: 'blue' },
            { t: 'Two-phase locking — pessimistic', tone: 'violet' },
            { t: 'SSI — optimistic, low blocking', tone: 'teal', mark: 'hit' },
          ] },
        },
      },
    },
  ],
};

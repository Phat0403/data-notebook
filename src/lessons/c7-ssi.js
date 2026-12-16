// Chapter 7 · Serializable snapshot isolation (SSI) (pp. 252–258, Figures 7-10, 7-11)
export default {
  id: 'c7-ssi',
  chapter: 7,
  order: 8,
  title: 'Serializable Snapshot Isolation (SSI)',
  summary: 'Optimistic concurrency control: run on a snapshot, detect conflicts at commit time, abort only when needed.',
  minutes: 15,
  level: 'advanced',
  pages: '252–264',
  covers: ['Serializable snapshot isolation (SSI)'],
  legend: ['write', 'read'],
  metrics: [
    { id: 'blocking', label: 'Blocks readers/writers?', icon: 'Lock' },
    { id: 'result', label: 'Outcome', icon: 'CircleCheck' },
  ],
  goals: [
    { text: 'Pessimistic (2PL, serial) vs. optimistic (SSI) concurrency control', step: 1 },
    { text: 'The core idea: a transaction may act on an outdated premise', step: 2 },
    { text: 'Detecting stale MVCC reads (Figure 7-10)', step: 3 },
    { text: 'Detecting writes that affect prior reads (Figure 7-11)', step: 5 },
    { text: 'Performance: no blocking, tunable precision, scales across machines (FoundationDB)', step: 6 },
  ],
  steps: [
    {
      short: 'Pess. vs opt.',
      tag: 'setup',
      title: 'Pessimistic vs. optimistic concurrency control',
      body: [
        '2PL is <span class="term">pessimistic</span>: if anything might go wrong (another transaction holds a lock), wait until it’s safe — like mutual exclusion in multithreaded code. Serial execution is pessimistic to the extreme: each transaction effectively holds an exclusive lock on the whole database, compensated for by keeping each transaction very fast.',
        '<span class="term">Serializable snapshot isolation (SSI)</span> is <span class="term">optimistic</span> instead: transactions proceed without blocking, hoping nothing conflicts. At commit time, the database checks whether isolation was actually violated; if so, it aborts the transaction for retry. Only transactions that turned out to run serializably are allowed to commit.',
        'SSI is young — first described in 2008 — but already powers PostgreSQL’s serializable level (since 9.1) and a similar algorithm in FoundationDB.',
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
        'With spare capacity and low contention, though, optimistic techniques typically beat pessimistic ones. Contention drops further with <b>commutative atomic operations</b> — e.g. concurrent counter increments can all apply without conflict, as long as nothing in the same transaction reads the counter.',
        'SSI builds on snapshot isolation: every read happens against a consistent snapshot, just like plain snapshot isolation. On top of that, it adds an algorithm for detecting serialization conflicts among writes and deciding which transactions must abort.',
      ],
      metrics: { blocking: 'no', result: 'depends on contention' },
      scene: {
        nodes: {
          low: { kind: 'app', x: 0, y: 6, label: 'Low contention', tags: [{ text: 'SSI wins', tone: 'green' }] },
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
        'The database doesn’t know how the app will use a query result, so to be safe it must assume <i>any</i> change to that result could invalidate the pending write — and abort the transaction if it detects this happened. There are two cases to catch: (1) a <b>stale MVCC read</b> — an uncommitted write occurred <i>before</i> the read, but became visible later; (2) a <b>write that affects a prior read</b> — the write happens <i>after</i> the read.',
      ],
      metrics: { blocking: 'no', result: 'checked at commit' },
      scene: {
        groups: {
          cases: { x: 0, y: 1, cw: 20, ch: 2.6, dir: 'col', gap: 0.4, label: 'Two things SSI watches for', cells: [
            { t: '1. Stale MVCC read (write came before, visible after)', tone: 'amber' },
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
        'Transaction 43 reads Alice’s <code>on_call</code> status; transaction 42 (which flips Alice off-call) is still uncommitted, so MVCC visibility rules correctly show 43 the old value: 2 doctors on call.',
        'By the time 43 wants to <b>commit</b>, 42 has already committed — the write that 43 ignored has now taken effect, so 43’s premise is stale. The database tracks every time a transaction ignores another’s write due to MVCC visibility, and at commit time checks whether any of those ignored writes have since committed; if so, it aborts.',
        'Why wait until commit instead of aborting the moment the stale read is spotted? A read-only transaction with the same stale read would need no abort at all — there’s no write to conflict. The database can’t know in advance whether 43 will turn out to be read-only, so SSI must support long-running consistent-snapshot reads just like ordinary snapshot isolation, without needless aborts.',
      ],
      metrics: { blocking: 'no', result: 'txn 43 aborts' },
      bad: ['result'],
      scene: {
        timeline: {
          w: 44, span: [0, 10],
          lanes: [{ id: 't42', label: 'Txn 42', kind: 'app', tone: 'blue' }, { id: 'tbl', label: 'doctors table', kind: 'table' }, { id: 't43', label: 'Txn 43', kind: 'app', tone: 'orange' }],
          items: [
            { msg: 'count on_call', lane: 't42', to: 'tbl', t: 0.1, t2: 0.8 },
            { msg: 'count on_call', lane: 't43', to: 'tbl', t: 0.1, t2: 0.8 },
            { msg: '2 (both see)', lane: 'tbl', to: 't43', t: 1.5, t2: 2.3, tone: 'green' },
            { msg: 'Alice off_call', lane: 't42', to: 'tbl', t: 3, t2: 3.8 },
            { op: 'commit 42', lane: 't42', t: 4.4, tone: 'blue' },
            { msg: 'Bob off_call', lane: 't43', to: 'tbl', t: 5.2, t2: 6 },
            { msg: 'commit 43 →', lane: 't43', to: 'tbl', t: 6.8, t2: 7.6 },
            { op: 'ABORT (stale premise)', lane: 'tbl', t: 8.4, tone: 'red' },
            { op: 'retry 43', lane: 't43', t: 9.4, tone: 'amber' },
          ],
        },
      },
    },
    {
      short: 'Affected reads',
      tag: 'case',
      title: 'Figure 7-11: detecting writes that affect prior reads',
      body: [
        'The second case: both transaction 42 and 43 search for on-call doctors in shift 1234. If a <code>shift_id</code> index exists, the database records that both transactions read that index entry — similar bookkeeping to index-range locks, but <b>without blocking</b> anyone.',
        'When a transaction writes, it checks the index for other transactions that recently read the affected data, and flags them: not a lock that blocks, but a <span class="term">tripwire</span> that marks the reader’s premise as possibly outdated.',
        'Transaction 42 commits first and succeeds, since 43’s conflicting write had not yet committed. When 43 then tries to commit, 42’s conflicting write has already landed — so 43 must abort and retry.',
      ],
      metrics: { blocking: 'no (tripwire, not lock)', result: 'txn 43 aborts' },
      bad: ['result'],
      scene: {
        timeline: {
          w: 50, span: [0, 13.5],
          lanes: [{ id: 't42', label: 'Txn 42', kind: 'app', tone: 'blue' }, { id: 'idx', label: 'shift_id index', kind: 'index' }, { id: 't43', label: 'Txn 43', kind: 'app', tone: 'orange' }],
          items: [
            { msg: 'read shift 1234', lane: 't42', to: 'idx', t: 0.1, t2: 0.8 },
            { msg: 'read shift 1234', lane: 't43', to: 'idx', t: 0.1, t2: 0.8 },
            { msg: 'write Alice off', lane: 't42', to: 'idx', t: 2.2, t2: 3.1 },
            { note: 'tripwire: notifies 43', lane: 'idx', t: 3.9 },
            { msg: 'write Bob off', lane: 't43', to: 'idx', t: 5.8, t2: 6.7 },
            { note: 'tripwire: notifies 42', lane: 'idx', t: 8.2 },
            { op: 'commit 42 (ok)', lane: 't42', t: 9, tone: 'green' },
            { msg: 'commit 43 →', lane: 't43', to: 'idx', t: 10, t2: 10.8 },
            { op: 'ABORT (42 already landed)', lane: 'idx', t: 11.6, tone: 'red' },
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
        'The big win over 2PL: <b>no blocking</b> on locks held by other transactions — like snapshot isolation, readers never block writers and vice versa, giving far more predictable, lower latency, especially appealing for read-heavy workloads.',
        'Unlike serial execution, SSI is not capped to one core: FoundationDB spreads conflict detection across machines, so transactions can span multiple partitions while still being serializable. The abort rate drives overall throughput, so SSI wants <b>short read-write transactions</b> (long read-only ones are fine); it tends to tolerate slow transactions better than 2PL or serial execution do.',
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
        q: 'In SSI, why does the database wait until commit time to abort a transaction that read a since-committed write, rather than aborting immediately?',
        options: [
          'Aborting immediately is technically impossible',
          'The transaction might turn out to be read-only, in which case no abort is needed at all',
          'The database always prefers 2PL-style locking as a fallback',
          'Committing immediately is faster than checking',
        ],
        answer: 1,
        explain: 'If the transaction never writes, there is no serialization conflict to worry about. SSI must support long, consistent read-only transactions without unnecessary aborts, so it defers the check to commit time, when it knows whether a write actually happened.',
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

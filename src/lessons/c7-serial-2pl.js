// Chapter 7 · Serializability: Actual serial execution & Two-phase locking (pp. 242–252, Figure 7-9)
export default {
  id: 'c7-serial-2pl',
  chapter: 7,
  order: 7,
  title: 'Serializability: Serial Execution and 2PL',
  summary: 'The first two ways to get true serializability: run transactions one at a time, or protect reads and writes with locks.',
  minutes: 16,
  level: 'advanced',
  pages: '242–252',
  covers: ['Actual serial execution', 'Two-phase locking (2PL)'],
  legend: ['write', 'read'],
  metrics: [
    { id: 'tput', label: 'Throughput', icon: 'Gauge' },
    { id: 'anomalies', label: 'Race conditions', icon: 'TriangleAlert' },
  ],
  goals: [
    { text: 'Why go back to serializability, and the three approaches databases use', step: 1 },
    { text: 'Actual serial execution: one thread, in-memory data, short OLTP transactions', step: 2 },
    { text: 'Stored procedures replace interactive multi-statement transactions (Figure 7-9)', step: 3 },
    { text: 'Partitioning to scale serial execution, and its cross-partition cost', step: 5 },
    { text: 'Two-phase locking: shared/exclusive locks, and why readers now block writers', step: 6 },
    { text: 'Predicate locks and their practical approximation, index-range locks', step: 9 },
  ],
  steps: [
    {
      short: 'Back to basics',
      tag: 'setup',
      title: 'Why come back to serializability?',
      body: [
        'Can two doctors request leave at the same time without leaving a shift uncovered? Yes, if the database makes the outcome equivalent to processing one request first. The other must then see only one doctor and stay.',
        '<span class="term">Serializable</span> isolation guarantees the result is as if transactions ran one at a time, no matter how they actually overlap. Three techniques get you there: <b>actual serial execution</b>, <b>two-phase locking (2PL)</b>, and <b>serializable snapshot isolation (SSI)</b> — the next lesson.',
      ],
      metrics: { tput: '?', anomalies: 0 },
      good: ['anomalies'],
      scene: {
        groups: {
          approaches: { x: 0, y: 1, cw: 15, ch: 2.6, dir: 'col', gap: 0.4, label: 'Three roads to serializability', cells: [
            { t: '1. Actual serial execution', tone: 'blue' },
            { t: '2. Two-phase locking (2PL)', tone: 'violet' },
            { t: '3. Serializable snapshot isolation', tone: 'teal' },
          ] },
        },
      },
    },
    {
      short: 'Serial execution',
      tag: 'solution',
      title: 'Actual serial execution: remove concurrency entirely',
      body: [
        'The simplest fix: run one transaction at a time, serially, on a single thread. No conflicts need detecting because none can occur — the isolation is serializable by definition.',
        'The design works well when the active data fits in memory and each online transaction is short. A long report would hold up the entire queue, so these systems can run reports separately on snapshots.',
        'A single-threaded system can even beat a concurrent one, since it skips locking overhead entirely — but its throughput is capped at one CPU core.',
      ],
      metrics: { tput: '1 core', anomalies: 0 },
      good: ['anomalies'],
      scene: {
        nodes: {
          q: { kind: 'queue', x: 0, y: 6, label: 'Transaction queue' },
          core: { kind: 'cpu', x: 13, y: 6, label: 'Single thread', sub: 'in-memory data' },
          db: { kind: 'db', x: 26, y: 6, label: 'Dataset (RAM)' },
        },
        links: { a: { from: 'q', to: 'core' }, b: { from: 'core', to: 'db' } },
        flows: [{ link: 'a', kind: 'write', rate: 1.5 }, { link: 'b', kind: 'write' }],
      },
    },
    {
      short: 'Stored procs',
      tag: 'technique',
      title: 'Figure 7-9: stored procedures replace interactive transactions',
      body: [
        'A traveler might spend minutes choosing a flight. Holding a database transaction open across those screens can tie up resources. Instead, recheck availability and reserve the seat in a short transaction at checkout.',
        'Transactions have still been run <b>interactively</b>: query, read result, maybe query again, back and forth over the network. If you made a single-threaded database process transactions one at a time this way, it would sit idle waiting on network round-trips.',
        'Submit the whole transaction as a <span class="term">stored procedure</span>: the database runs its logic without calling the client between steps. This removes network waits between statements, not the cost of logging or replication.',
      ],
      metrics: { tput: 'one call', anomalies: 0 },
      good: ['anomalies'],
      scene: {
        nodes: {
          app: { kind: 'app', x: 0, y: 2, label: 'Application' },
          qp1: { kind: 'worker', x: 13, y: 2, label: 'Query processor', sub: 'interactive: many hops' },
          app2: { kind: 'app', x: 0, y: 12, label: 'Application' },
          qp2: { kind: 'worker', x: 13, y: 12, label: 'Query processor', sub: 'one stored proc call' },
        },
        links: { a: { from: 'app', to: 'qp1' }, b: { from: 'app2', to: 'qp2' } },
        flows: [
          { link: 'a', kind: 'req', bounce: true, rate: 1.6 },
          { link: 'b', kind: 'req', bounce: true, rate: 0.5 },
        ],
        notes: [{ x: 26, y: 2, w: 10, text: 'Each round trip wastes a serial thread’s time.', tone: 'red' }, { x: 26, y: 12, w: 10, text: 'One call, no client round trips between steps.', tone: 'green' }],
      },
    },
    {
      short: 'Pros/cons',
      tag: 'tradeoff',
      title: 'Stored procedures: a bad reputation, mostly fixable',
      body: [
        'Historically, each vendor’s stored-procedure language (Oracle PL/SQL, SQL Server T-SQL, PostgreSQL PL/pgSQL) felt dated, with thin library ecosystems. Code running inside the database is also harder to test, version and monitor than application code.',
        'Using a familiar language such as Java or Lua helps with tooling. Replication introduces another requirement: in the VoltDB design described here, replicas replay the <b>same procedure</b>. Pass in a shared timestamp rather than reading each machine’s clock, or the replicas may disagree.',
      ],
      metrics: { tput: 'good on 1 core', anomalies: 0 },
      good: ['anomalies'],
      scene: {
        nodes: {
          leader: { kind: 'db', x: 0, y: 6, label: 'Leader', sub: 'runs stored proc' },
          r1: { kind: 'db', x: 14, y: 1, label: 'Replica A', sub: 'runs same proc' },
          r2: { kind: 'db', x: 14, y: 11, label: 'Replica B', sub: 'runs same proc' },
        },
        links: { a: { from: 'leader', to: 'r1' }, b: { from: 'leader', to: 'r2' } },
        flows: [{ link: 'a', kind: 'repl' }, { link: 'b', kind: 'repl' }],
      },
    },
    {
      short: 'Partitioning',
      tag: 'tradeoff',
      title: 'Scaling with partitions — and the cross-partition cliff',
      body: [
        'Give each partition a serial worker. If requests stay local and load is balanced, adding workers can increase throughput. A hot partition still has only one worker.',
        'A cross-partition transaction needs a consistent order across all participating workers. The book cites about <b>1,000 cross-partition writes per second</b> for VoltDB at the time. That is an example of coordination cost, not a universal limit.',
        'Whether your transactions can stay single-partition depends on your data: simple key-value access partitions easily, but secondary indexes usually force cross-partition coordination.',
      ],
      callout: { kind: 'warn', text: 'Summary of serial execution’s constraints: favor short transactions, a hot dataset that fits in memory, and few cross-partition writes.' },
      metrics: { tput: '~1,000/s cross-partition', anomalies: 0 },
      good: ['anomalies'],
      scene: {
        zones: [{ x: 0, y: -1, w: 36, h: 18, label: 'Partitioned database', tone: 'blue' }],
        nodes: {
          p1: { kind: 'db', x: 4, y: 3, label: 'Partition 1', sub: '1 core' },
          p2: { kind: 'db', x: 18, y: 3, label: 'Partition 2', sub: '1 core' },
          p3: { kind: 'db', x: 32, y: 3, label: 'Partition 3', sub: '1 core' },
          cross: { kind: 'queue', x: 18, y: 13, label: 'Cross-partition txn', sub: '~1,000/s ceiling', tone: 'red' },
        },
        links: { a: { from: 'cross', to: 'p1', dash: true }, b: { from: 'cross', to: 'p2', dash: true }, c: { from: 'cross', to: 'p3', dash: true } },
      },
    },
    {
      short: '2PL basics',
      tag: 'solution',
      title: 'Two-phase locking (2PL)',
      body: [
        'For about 30 years, <span class="term">two-phase locking</span> was the only mainstream way to get serializability. It is not the same thing as two-phase <i>commit</i> (2PC) — unrelated concept, confusingly similar name.',
        'A writer takes an exclusive lock, and that lock blocks readers as well as other writers. If A has read the object, B waits to write it. If A has written it, B waits even to read it.',
        'With ordinary snapshot reads, a writer can proceed while a reader sees an older version. With 2PL, the shared locks on both doctors prevent either transaction from quietly changing a row the other counted.',
        'Row locks alone miss a booking inserted into an empty range. Serializable 2PL must protect the search too, for example with predicate, range or table locks.',
      ],
      metrics: { tput: 'lower (blocking)', anomalies: 0 },
      good: ['anomalies'],
      bad: ['tput'],
      scene: {
        groups: {
          lockrules: { x: 0, y: 1, cw: 20, ch: 2.6, dir: 'col', gap: 0.4, label: '2PL blocking rules', cells: [
            { t: 'A read, B wants write → B waits', tone: 'amber' },
            { t: 'A wrote, B wants read → B waits', tone: 'red', mark: 'hit' },
          ] },
        },
      },
    },
    {
      short: 'Lock modes',
      tag: 'technique',
      title: 'Shared and exclusive locks, and the two phases',
      body: [
        'Every object has a lock with two modes. To <b>read</b>, acquire shared mode (many transactions may share it, unless someone holds exclusive). To <b>write</b>, acquire exclusive mode (nobody else, shared or exclusive, may hold it). A transaction that read then writes can <b>upgrade</b> shared → exclusive.',
        'The two phases are <b>acquiring</b> locks and <b>releasing</b> them. Once release starts, no new locks may be acquired. The variant shown here holds all locks until commit or abort.',
        'If A and B both read a row, neither can upgrade until the other releases its shared lock. This circular wait is a <span class="term">deadlock</span>. Aborting one transaction lets the other finish. Retry the aborted transaction from the beginning.',
      ],
      metrics: { tput: 'lower (blocking)', anomalies: 0 },
      good: ['anomalies'],
      bad: ['tput'],
      scene: {
        timeline: {
          w: 44, span: [0, 10], lanes: [{ id: 'a', label: 'Txn A', kind: 'app', tone: 'blue' }, { id: 'obj', label: 'Object lock', kind: 'lock' }, { id: 'b', label: 'Txn B', kind: 'app', tone: 'orange' }],
          items: [
            { op: 'read, shared', lane: 'a', t: 0.5 },
            { op: 'shared', lane: 'obj', t: 1.6, tone: 'blue' },
            { msg: 'wants write', lane: 'b', to: 'obj', t: 2.6, t2: 3.3, tone: 'amber' },
            { op: 'upgrade, write', lane: 'a', t: 4.4 },
            { op: 'exclusive', lane: 'obj', t: 5.6, tone: 'blue' },
            { op: 'commit, release', lane: 'a', t: 7.0, tone: 'green' },
            { op: 'released', lane: 'obj', t: 8.0, tone: 'green' },
            { op: 'B takes lock', lane: 'b', t: 9.0, tone: 'orange' },
          ],
        },
      },
    },
    {
      short: 'Performance',
      tag: 'tradeoff',
      title: 'Why 2PL hasn’t been universal since the 1970s',
      body: [
        'Lock waits can cost more than tracking the locks. A slow transaction that holds a popular row can delay an entire queue of requests even when most of the database is idle.',
        'This gives 2PL unstable latency, especially at high percentiles, under contention: one slow or lock-hungry transaction can stall the whole system. Deadlocks are also far more frequent under 2PL serializable than under read committed, and a deadlocked transaction must redo all its work on retry.',
      ],
      metrics: { tput: 'unstable under contention', anomalies: 0 },
      good: ['anomalies'],
      bad: ['tput'],
      scene: {
        nodes: {
          slow: { kind: 'app', x: 0, y: 6, label: 'One slow txn', tags: [{ text: 'holds many locks', tone: 'red' }] },
          q: { kind: 'queue', x: 14, y: 6, label: 'Waiting transactions', tags: [{ text: 'queue grows', tone: 'amber' }] },
        },
        links: { a: { from: 'slow', to: 'q', dash: true } },
        notes: [{ x: 24, y: 6, w: 11, text: 'Latency tail gets very long under contention.', tone: 'red' }],
      },
    },
    {
      short: 'Predicate locks',
      tag: 'technique',
      title: 'Predicate locks: locking what matches a query',
      body: [
        'Ordinary locks attach to one existing row, so they can’t stop phantoms (recall the meeting-room example). A <span class="term">predicate lock</span> instead attaches to <b>every object matching a condition</b>, including ones that don’t exist yet.',
        'A transaction reading with a <code>WHERE</code> clause takes a shared predicate lock on that condition; a transaction inserting, updating or deleting checks whether the old or new value matches any existing predicate lock and waits if so. With predicate locks, 2PL blocks every form of phantom and write skew — true serializability.',
      ],
      metrics: { tput: 'low (predicate scan)', anomalies: 0 },
      good: ['anomalies'],
      bad: ['tput'],
      scene: {
        nodes: {
          q: { kind: 'app', x: 0, y: 6, label: 'SELECT WHERE room=123 ∧ noon–1pm', tags: [{ text: 'predicate lock', tone: 'violet' }] },
          ins: { kind: 'app', x: 20, y: 6, label: 'INSERT booking room=123, 12:30', tags: [{ text: 'matches predicate → waits', tone: 'red' }] },
        },
        links: { a: { from: 'q', to: 'ins', dash: true } },
      },
    },
    {
      short: 'Index-range',
      tag: 'solution',
      title: 'Index-range locks: the practical compromise',
      body: [
        'Predicate locks are expensive: checking every active lock against every write doesn’t scale. Most 2PL databases instead use <span class="term">index-range locking</span> (next-key locking): a safe over-approximation that locks a broader set of objects than strictly necessary.',
        'For example, protect the full index range for <code>room_id = 123</code>, including gaps for new keys. A booking at noon is protected, but even a booking for that room at 6 pm must wait. A narrower range can reduce needless waits.',
        'Lacking a useful index, the database can fall back to locking the whole table — correct, but bad for concurrency.',
      ],
      metrics: { tput: 'depends on range width', anomalies: 0 },
      good: ['anomalies', 'tput'],
      scene: {
        groups: {
          idx: { x: 0, y: 1, cw: 9, ch: 2.2, gap: 0.3, dir: 'col', label: 'room_id index', cells: [{ t: 'room 122', tone: 'gray' }, { t: 'room 123', tone: 'violet', mark: 'hit' }, { t: 'room 124', tone: 'gray' }] },
        },
        nodes: {
          reader: { kind: 'app', x: 15, y: 1, label: 'Reader locks room 123 entry' },
          writer: { kind: 'app', x: 15, y: 9, label: 'Writer touches room 123', tags: [{ text: 'blocked', tone: 'red' }] },
        },
        links: { a: { from: 'reader', to: 'idx.1' }, b: { from: 'writer', to: 'idx.1', dash: true } },
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: serial execution vs. 2PL',
      body: ['Both give true serializability but trade away something: raw throughput for serial execution, concurrency and latency stability for 2PL.'],
      metrics: { tput: 'see table', anomalies: 0 },
      good: ['anomalies'],
      compare: {
        head: ['Approach', 'How', 'Main limitation'],
        rows: [
          ['Actual serial execution', 'One thread, stored procedures, in-memory data', 'Capped at one core (or needs clean partitioning)'],
          ['Two-phase locking', 'Shared/exclusive locks held until commit', 'Unstable latency, frequent deadlocks under contention'],
          ['+ Predicate locks', 'Lock by query condition, not just existing rows', 'Checking locks against every write is slow'],
          ['+ Index-range locks', 'Approximate predicate locks via index entries', 'Locks a bit more than strictly necessary'],
        ],
      },
      quiz: {
        q: 'Why would a VoltDB-style serial-execution database use stored procedures instead of interactive multi-statement transactions?',
        options: [
          'Stored procedures are required by the SQL standard',
          'A single thread processing one transaction at a time cannot afford to sit idle waiting on network round-trips between statements',
          'Interactive transactions cannot read from memory',
          'Stored procedures are the only way to get a write lock',
        ],
        answer: 1,
        explain: 'With only one thread handling all transactions, every network round-trip of an interactive transaction would stall the whole system. Submitting the full transaction as a stored procedure lets it run start-to-finish without further client round trips.',
      },
      scene: {
        groups: {
          approaches: { x: 0, y: 1, cw: 16, ch: 2.6, dir: 'col', gap: 0.4, label: 'Two roads to serializability', cells: [
            { t: 'Serial execution: one queue per partition', tone: 'blue' },
            { t: '2PL: any core, but readers & writers block', tone: 'violet' },
          ] },
        },
      },
    },
  ],
};

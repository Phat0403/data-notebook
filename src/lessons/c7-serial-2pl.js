// Chapter 7 · Serializability: Actual serial execution & Two-phase locking (pp. 242–252, Figure 7-9)
export default {
  id: 'c7-serial-2pl',
  chapter: 7,
  order: 7,
  title: 'Serializability: Serial Execution and 2PL',
  summary: 'The first two ways to get true serializability: run transactions one at a time, or lock everything, carefully.',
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
    { text: 'Predicate locks and their practical approximation, index-range locks', step: 8 },
  ],
  steps: [
    {
      short: 'Back to basics',
      tag: 'setup',
      title: 'Why come back to serializability?',
      body: [
        'Weak isolation levels are a mess: hard to understand, inconsistently implemented (“repeatable read” means different things to different vendors), and your application code gives no obvious signal about which races can actually occur. Automated tools for spotting these bugs barely exist.',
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
        'Two changes made this feasible around 2007 (VoltDB/H-Store, Redis, Datomic): RAM is now cheap enough to keep the active dataset <b>in memory</b>, so transactions run fast without disk waits; and OLTP transactions are usually <b>short, touching few rows</b> — long analytic queries can instead run read-only on a snapshot, outside the serial loop.',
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
        'Early database designers hoped a whole user flow — like booking a flight across several screens — could be one transaction. But humans are slow, and a database can’t efficiently hold huge numbers of mostly-idle waiting transactions. So on the web, a transaction now fits within one HTTP request.',
        'Transactions have still been run <b>interactively</b>: query, read result, maybe query again, back and forth over the network. If you made a single-threaded database process transactions one at a time this way, it would sit idle waiting on network round-trips.',
        'Serial-execution systems instead require the whole transaction to be submitted upfront as a <span class="term">stored procedure</span>, with all data in memory — so it runs start to finish with no I/O or network waits in between.',
      ],
      metrics: { tput: 'fast (no waiting)', anomalies: 0 },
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
        notes: [{ x: 26, y: 2, w: 10, text: 'Each round trip wastes a serial thread’s time.', tone: 'red' }, { x: 26, y: 12, w: 10, text: 'One call, no waiting in between.', tone: 'green' }],
      },
    },
    {
      short: 'Pros/cons',
      tag: 'tradeoff',
      title: 'Stored procedures: a bad reputation, mostly fixable',
      body: [
        'Historically, each vendor’s stored-procedure language (Oracle PL/SQL, SQL Server T-SQL, PostgreSQL PL/pgSQL) felt dated, with thin library ecosystems. Code running inside the database is also harder to test, version and monitor than application code.',
        'Modern systems fix this by using general-purpose languages: VoltDB uses Java/Groovy, Datomic uses Java/Clojure, Redis uses Lua. VoltDB also replicates by re-running the <b>same deterministic stored procedure</b> on every replica, instead of shipping the writes — so procedures must avoid non-deterministic inputs like the wall-clock time, except via special deterministic APIs.',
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
        'Single-threaded execution caps throughput at one core. VoltDB scales by <span class="term">partitioning</span> the data: if a transaction only touches one partition, that partition gets its own thread, and throughput scales linearly with CPU cores.',
        'Transactions spanning multiple partitions need lock-step coordination across all of them to stay serializable — and that coordination is expensive. VoltDB reports around <b>1,000 cross-partition writes per second</b>, orders of magnitude below single-partition throughput, and this ceiling does not rise by adding machines.',
        'Whether your transactions can stay single-partition depends on your data: simple key-value access partitions easily, but secondary indexes usually force cross-partition coordination.',
      ],
      callout: { kind: 'warn', text: 'Summary of serial execution’s constraints: transactions must be small and fast, the active dataset must fit in memory, write throughput must suit one core (or partition cleanly), and cross-partition transactions have a hard ceiling.' },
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
        'Ordinary write locks already let several transactions read an object while nobody is writing it. 2PL makes this much stricter: as soon as any transaction wants to <b>write</b>, it needs exclusive access, and that exclusivity now blocks <b>readers</b> too. If A has read an object, B must wait to write it until A finishes; if A has written an object, B must wait to even read it. Readers block writers, and writers block readers — exactly the opposite of snapshot isolation’s mantra.',
        'The payoff: 2PL gives true serializability, protecting against lost updates, write skew and phantoms alike.',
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
        'The name “two-phase” comes from the lock lifecycle: phase one (growing) acquires locks while the transaction runs; phase two (shrinking) releases them all at commit or abort — never before.',
        'With so many locks held simultaneously, A waiting on B while B waits on A — <span class="term">deadlock</span> — happens routinely. The database detects it and aborts one side, which must retry.',
      ],
      metrics: { tput: 'lower (blocking)', anomalies: 0 },
      good: ['anomalies'],
      bad: ['tput'],
      scene: {
        timeline: {
          w: 44, span: [0, 10], lanes: [{ id: 'a', label: 'Txn A', kind: 'app', tone: 'blue' }, { id: 'obj', label: 'Object lock', kind: 'lock' }, { id: 'b', label: 'Txn B', kind: 'app', tone: 'orange' }],
          items: [
            { bar: 'A holds shared → exclusive', lane: 'a', t: 0.2, t2: 6.4, tone: 'blue' },
            { op: 'read (shared)', lane: 'a', t: 0.8 }, { op: 'upgrade to exclusive', lane: 'a', t: 3 }, { op: 'write', lane: 'a', t: 5 },
            { msg: 'request lock', lane: 'b', to: 'obj', t: 2.4, t2: 3.2, lost: true, tone: 'amber' },
            { note: 'B waits…', lane: 'b', t: 3.7 },
            { op: 'commit (release)', lane: 'a', t: 6.8, tone: 'green' },
            { op: 'B acquires lock', lane: 'b', t: 7.8, tone: 'orange' },
          ],
        },
      },
    },
    {
      short: 'Performance',
      tag: 'tradeoff',
      title: 'Why 2PL hasn’t been universal since the 1970s',
      body: [
        'The cost is reduced concurrency, not just lock bookkeeping: any two transactions that might race in any way force one to wait for the other. Traditional relational databases don’t cap how long a transaction may run (they were built for interactive human use), so a wait can stretch arbitrarily — and a queue can form behind one popular object, delaying many unrelated transactions.',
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
        'Example: locking “room 123, any time” or “all rooms, noon–1pm” both safely cover the original predicate — any conflicting write will touch one of those ranges. Practically, the database attaches a shared lock to the relevant index entry or index range (e.g. on a <code>room_id</code> index, or a time-range index). A conflicting insert/update/delete touches the same index region and is forced to wait.',
        'Lacking a useful index, the database falls back to locking the whole table — correct, but bad for concurrency.',
      ],
      metrics: { tput: 'much better than predicate locks', anomalies: 0 },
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
        q: 'Why must a VoltDB-style serial-execution database use stored procedures instead of interactive multi-statement transactions?',
        options: [
          'Stored procedures are required by the SQL standard',
          'A single thread processing one transaction at a time cannot afford to sit idle waiting on network round-trips between statements',
          'Interactive transactions cannot read from memory',
          'Stored procedures are the only way to get a write lock',
        ],
        answer: 1,
        explain: 'With only one thread handling all transactions, every network round-trip of an interactive transaction would stall the whole system. Submitting the full transaction as a stored procedure lets it run start-to-finish without I/O waits.',
      },
      scene: {
        groups: {
          approaches: { x: 0, y: 1, cw: 16, ch: 2.6, dir: 'col', gap: 0.4, label: 'Two roads to serializability', cells: [
            { t: 'Serial execution: 1 core, no blocking', tone: 'blue' },
            { t: '2PL: any core, but readers & writers block', tone: 'violet' },
          ] },
        },
      },
    },
  ],
};

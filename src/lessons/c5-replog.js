// Chapter 5 · Implementation of replication logs (pp. 152–154)
export default {
  id: 'c5-replog',
  chapter: 5,
  order: 3,
  title: 'How Replication Logs Are Implemented',
  summary: 'Four ways to describe "what changed" to a follower — each with a different coupling to the storage engine and a different upgrade story.',
  minutes: 12,
  level: 'intermediate',
  pages: '152–154',
  covers: ['Implementation of replication logs'],
  legend: ['repl', 'write'],
  metrics: [
    { id: 'deterministic', label: 'Deterministic on replay?', icon: 'Check' },
    { id: 'coupling', label: 'Coupled to storage engine?', icon: 'Lock' },
    { id: 'zerodown', label: 'Zero-downtime upgrade?', icon: 'RefreshCw' },
  ],
  goals: [
    { text: 'Statement-based replication and its non-determinism traps', step: 1 },
    { text: 'Write-ahead log (WAL) shipping', step: 3 },
    { text: 'Logical (row-based) log replication', step: 4 },
    { text: 'Trigger-based replication at the application layer', step: 5 },
  ],
  steps: [
    {
      short: 'Statements',
      tag: 'technique',
      title: 'Statement-based: forward the SQL itself',
      body: [
        'Simplest approach: the leader logs every write statement (insert/update/delete) and sends that statement log to followers, which parse and execute it as if a client had sent it.',
        'It breaks down in several ways: <code>NOW()</code> or <code>RAND()</code> can produce a different value on each replica; statements with auto-increment columns or a <code>WHERE</code> clause that depends on existing data must run in <b>exactly the same order</b> everywhere; and triggers or stored procedures can have non-deterministic side effects.',
      ],
      metrics: { deterministic: 'no', coupling: null, zerodown: null },
      scene: {
        nodes: {
          leader: { kind: 'db', x: 0, y: 6, label: 'Leader', icon: 'Crown' },
          f1: { kind: 'db', x: 26, y: 1, label: 'Follower 1' },
          f2: { kind: 'db', x: 26, y: 11, label: 'Follower 2' },
        },
        groups: { stmt: { x: 7, y: 5, label: 'Statement log', cells: [{ t: "UPDATE ... SET t = NOW()", tone: 'red' }] } },
        links: { a: { from: 'stmt.0', to: 'f1' }, b: { from: 'stmt.0', to: 'f2' } },
        flows: [{ link: 'a', kind: 'repl', rate: 0.8 }, { link: 'b', kind: 'repl', rate: 0.8 }],
        notes: [{ x: 0, y: 16, w: 24, text: 'f1 and f2 each call NOW() themselves → different timestamps stored.', tone: 'red' }],
      },
    },
    {
      short: 'Workarounds',
      tag: 'tradeoff',
      title: 'Workarounds exist, but the edge cases pile up',
      body: [
        'The leader can replace a non-deterministic call with the fixed value it computed, so every follower gets the same result. But because there are so many edge cases, other replication methods are now generally preferred.',
        'Statement-based replication was MySQL’s default before 5.1; MySQL now switches to row-based replication whenever a statement is non-deterministic. VoltDB still uses statement-based replication, but requires transactions to be deterministic to make it safe.',
      ],
      metrics: { deterministic: 'patched, but fragile (MySQL <5.1)', coupling: null, zerodown: null },
      scene: {
        nodes: {
          leader: { kind: 'db', x: 2, y: 6, label: 'Leader', icon: 'Crown' },
          f: { kind: 'db', x: 24, y: 6, label: 'Follower' },
        },
        groups: { stmt: { x: 8, y: 5, label: 'Statement log (fixed)', cells: [{ t: 'UPDATE ... SET t = 2016-01-02T10:00Z', tone: 'green' }] } },
        links: { a: { from: 'stmt.0', to: 'f' } },
        flows: [{ link: 'a', kind: 'repl', rate: 1 }],
      },
    },
    {
      short: 'WAL shipping',
      tag: 'technique',
      title: 'WAL shipping: ship the storage engine’s own append-only log',
      body: [
        'Storage engines append every write to a log: in a log-structured (LSM) engine the log <i>is</i> the storage; in a B-tree engine, a write-ahead log (WAL) protects against crashes. The leader can ship that exact log to followers, which replay it to build identical on-disk structures. PostgreSQL and Oracle use this.',
        'The disadvantage: a WAL describes <b>which bytes changed in which disk block</b> — a very low-level format tightly coupled to the storage engine. If the storage format changes between versions, leader and followers usually <b>cannot run different software versions</b>, so upgrades need downtime.',
      ],
      metrics: { deterministic: 'yes (exact bytes)', coupling: 'tight (byte-level)', zerodown: 'no' },
      bad: ['coupling', 'zerodown'],
      scene: {
        nodes: {
          leader: { kind: 'db', x: 0, y: 6, label: 'Leader v10', icon: 'Crown' },
          f: { kind: 'db', x: 26, y: 6, label: 'Follower v10', tags: [{ text: 'must match version', tone: 'red' }] },
        },
        groups: { wal: { x: 8, y: 5, label: 'WAL', cells: ['block 402: +12B', 'block 403: +4B'] } },
        links: { a: { from: 'wal.1', to: 'f' } },
        flows: [{ link: 'a', kind: 'repl', rate: 1 }],
      },
    },
    {
      short: 'Logical log',
      tag: 'solution',
      title: 'Logical (row-based) log: decouple replication from storage',
      body: [
        'A <span class="term">logical log</span> uses a different format for replication than for the storage engine — a sequence of records at the granularity of a <b>row</b>: new column values for an insert, enough to identify the row for a delete, and the changed columns for an update. A multi-row transaction emits several such records plus a commit marker. MySQL’s row-based binlog works this way.',
        'Because it is decoupled from storage internals, it stays backwards-compatible — leader and followers can run <b>different database versions or even different storage engines</b>, enabling zero-downtime upgrades (upgrade followers first, then fail over).',
        'A logical log is also easier for external systems to parse — this is the basis of <span class="term">change data capture</span>, used to feed data warehouses or build custom indexes (Chapter 11).',
      ],
      metrics: { deterministic: 'yes (row values)', coupling: 'loose (row-level)', zerodown: 'yes' },
      good: ['zerodown'],
      scene: {
        nodes: {
          leader: { kind: 'db', x: 0, y: 6, label: 'Leader v11', icon: 'Crown' },
          f: { kind: 'db', x: 26, y: 1, label: 'Follower v10' },
          ext: { kind: 'index', x: 26, y: 12, label: 'Data warehouse', sub: 'change data capture' },
        },
        groups: { log: { x: 7, y: 5, label: 'Logical log (row-level)', cells: [{ t: 'INSERT users: id=9, name="Ana"', tone: 'green' }] } },
        links: { a: { from: 'log.0', to: 'f' }, b: { from: 'log.0', to: 'ext' } },
        flows: [{ link: 'a', kind: 'repl', rate: 1 }, { link: 'b', kind: 'event', rate: 0.8 }],
      },
    },
    {
      short: 'Triggers',
      tag: 'case',
      title: 'Trigger-based replication: push it up to the application layer',
      body: [
        'Sometimes you need more flexibility than the database engine gives you: replicating only a subset of data, replicating between different kinds of database, or needing custom conflict-resolution logic.',
        'A <span class="term">trigger</span> lets you register application code that runs automatically on a write. The trigger logs the change to a separate table, which an external process reads and applies — Databus for Oracle and Bucardo for Postgres work this way. Oracle GoldenGate reads the database log directly instead.',
        'Trigger-based replication has more overhead than built-in replication, and is more bug-prone — but it is sometimes the only way to get the flexibility you need.',
      ],
      metrics: { deterministic: 'depends on trigger code', coupling: 'application-level', zerodown: 'depends' },
      scene: {
        nodes: {
          leader: { kind: 'db', x: 0, y: 6, label: 'Leader' },
          trig: { kind: 'worker', x: 15, y: 6, label: 'Trigger', sub: 'app code' },
          other: { kind: 'db', x: 30, y: 6, label: 'Other system', tone: 'teal', sub: 'different engine' },
        },
        groups: { ch: { x: 15, y: 12, label: 'Change table', cells: ['row 1', { t: 'row 2', mark: 'new' }] } },
        links: { w: { from: 'leader', to: 'trig', label: 'write fires trigger' }, l: { from: 'trig', to: 'ch.1' }, p: { from: 'ch.1', to: 'other' } },
        flows: [{ link: 'w', kind: 'write', rate: 0.8 }, { link: 'p', kind: 'repl', rate: 0.6 }],
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: four ways to describe "what changed"',
      body: [
        'Each implementation trades coupling to the storage engine against flexibility and upgradeability. Logical logs are the most common modern choice precisely because they decouple those concerns.',
      ],
      compare: {
        head: ['Method', 'What is logged', 'Tightly coupled to engine?', 'Example'],
        rows: [
          ['Statement-based', 'The SQL statement', 'No, but non-deterministic', 'Old MySQL, VoltDB'],
          ['WAL shipping', 'Bytes changed per disk block', 'Yes', 'PostgreSQL, Oracle'],
          ['Logical (row-based)', 'Row-level before/after values', 'No', 'MySQL row-based binlog'],
          ['Trigger-based', 'Application-defined change table', 'No (app layer)', 'Bucardo, Databus'],
        ],
      },
      quiz: {
        q: 'Why does WAL shipping usually prevent zero-downtime database upgrades?',
        options: ['The WAL describes low-level byte changes to disk blocks, tightly coupled to one storage-engine version, so leader and follower can’t mix versions', 'WAL shipping is always synchronous', 'WAL files are too large to copy over a network'],
        answer: 0,
        explain: 'Because the WAL format is the storage engine’s internal representation, a leader and follower running different versions (with a changed format) usually can’t interoperate — unlike a decoupled logical log.',
      },
      metrics: { coupling: 'varies by method', zerodown: 'best with logical logs' },
      scene: {
        nodes: {
          leader: { kind: 'db', x: 2, y: 6, label: 'Leader' },
          f: { kind: 'db', x: 24, y: 6, label: 'Followers' },
        },
        groups: { kinds: { x: 2, y: 12, label: 'Log formats', dir: 'row', cells: ['statement', 'WAL', 'logical', 'trigger'] } },
        links: { a: { from: 'leader', to: 'f' } },
        flows: [{ link: 'a', kind: 'repl', rate: 1 }],
      },
    },
  ],
};

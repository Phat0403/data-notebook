// Chapter 5 · Implementation of replication logs (pp. 152–155)
export default {
  id: 'c5-replog',
  chapter: 5,
  order: 3,
  title: 'How Replication Logs Are Implemented',
  summary: 'Four ways to describe "what changed" to a follower — each with a different coupling to the storage engine and a different upgrade story.',
  minutes: 12,
  level: 'intermediate',
  pages: '152–155',
  covers: ['Implementation of replication logs'],
  legend: ['repl', 'write'],
  metrics: [
    { id: 'deterministic', label: 'Deterministic on replay?', icon: 'Check' },
    { id: 'records', label: 'Log records in example', icon: 'Hash' },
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
        'The leader runs <code>UPDATE jobs SET t = NOW()</code> at 09:00. A follower replays it at 09:02. If each evaluates its own clock, which timestamp will a report show?',
        '<span class="term">Statement-based replication</span> sends the SQL to execute again. One short statement can update a million rows. The catch: identical instructions need not produce identical results.',
        'Even without a clock, changing the order of two inserts can swap their generated IDs. A trigger might also produce different side effects. Safe replay needs the same inputs and an order that preserves dependencies.',
      ],
      metrics: { deterministic: 'depends on SQL', coupling: null, zerodown: null },
      scene: {
        nodes: {
          leader: { kind: 'db', x: 0, y: 6, label: 'Leader', icon: 'Crown' },
          f1: { kind: 'db', x: 26, y: 1, label: 'Follower 1' },
          f2: { kind: 'db', x: 26, y: 11, label: 'Follower 2' },
        },
        groups: { stmt: { x: 7, y: 5, label: 'Statement log', cells: [{ t: "UPDATE ... SET t = NOW()", tone: 'red' }] } },
        links: { a: { from: 'stmt.0', to: 'f1' }, b: { from: 'stmt.0', to: 'f2' } },
        flows: [{ link: 'a', kind: 'repl', rate: 0.8 }, { link: 'b', kind: 'repl', rate: 0.8 }],
        notes: [{ x: 0, y: 16, w: 24, text: 'Each follower calls NOW() itself, so the stored timestamps differ.', tone: 'red' }],
      },
    },
    {
      short: 'Workarounds',
      tag: 'tradeoff',
      title: 'Workarounds exist, but the edge cases pile up',
      body: [
        'Log the timestamp the leader chose, 09:00, instead of telling the follower to consult its own clock. Now the replay time no longer changes the result.',
        'That fixes this function, not every possible side effect. Another option is to send the changed rows for unsafe statements, as in MySQL’s mixed logging mode. The price is a potentially much larger log.',
      ],
      metrics: { deterministic: 'fixed timestamp', coupling: null, zerodown: null },
      scene: {
        nodes: {
          leader: { kind: 'db', x: 2, y: 6, label: 'Leader', icon: 'Crown' },
          f: { kind: 'db', x: 24, y: 6, label: 'Follower' },
        },
        groups: { stmt: { x: 8, y: 5, label: 'Statement log (fixed)', cells: [{ t: 'UPDATE ... SET t = (leader’s value)', tone: 'green' }] } },
        links: { a: { from: 'stmt.0', to: 'f' } },
        flows: [{ link: 'a', kind: 'repl', rate: 1 }],
      },
    },
    {
      short: 'WAL shipping',
      tag: 'technique',
      title: 'WAL shipping: ship the storage engine’s own append-only log',
      body: [
        'A storage engine can log how to redo a page change before overwriting the page. This <span class="term">write-ahead log</span> (WAL) lets it recover after a crash. Why not send the recovery records to a follower too?',
        'Physical replication replays those records against matching data structures. The follower need not rerun the SQL or evaluate the clock. PostgreSQL and Oracle support this approach.',
        'The follower must understand the leader’s log and page formats. If a new release changes them incompatibly, you cannot upgrade a follower first and then switch traffic to it using this stream.',
      ],
      metrics: { deterministic: 'yes (redo records)', coupling: 'tight (physical)', zerodown: 'if formats match' },
      bad: ['coupling', 'zerodown'],
      scene: {
        nodes: {
          leader: { kind: 'db', x: 0, y: 6, label: 'Leader v10', icon: 'Crown' },
          f: { kind: 'db', x: 26, y: 6, label: 'Follower v10', tags: [{ text: 'needs compatible format', tone: 'red' }] },
        },
        groups: { wal: { x: 8, y: 5, label: 'WAL', cells: ['bytes in one disk block', 'bytes in the next block'] } },
        links: { a: { from: 'wal.1', to: 'f' } },
        flows: [{ link: 'a', kind: 'repl', rate: 1 }],
      },
    },
    {
      short: 'Logical log',
      tag: 'solution',
      title: 'Logical (row-based) log: decouple replication from storage',
      body: [
        'A <span class="term">logical log</span> uses a different format from the storage engine. For a relational database it is a sequence of <b>row</b> records. An insert logs the new values of all columns.',
        'A delete identifies the row, often by primary key. An update also gives the new column values. Here one transaction inserts two users. One record per row plus one commit marker makes <b>3 log records</b>. A warehouse should publish both rows together after the marker.',
        'A newer follower may understand the same row changes even with a different disk layout. Check schema and protocol compatibility, upgrade followers first, then switch to a caught-up follower after stopping writes on the old leader.',
        'External programs can parse a logical log more easily than a WAL. Sending the database’s changes to a data warehouse, or building custom indexes and caches, is <span class="term">change data capture</span>. Chapter 11 returns to it.',
      ],
      metrics: { deterministic: 'yes (row values)', records: 3, coupling: 'loose (row-level)', zerodown: 'possible' },
      good: ['zerodown'],
      scene: {
        nodes: {
          leader: { kind: 'db', x: 0, y: 6, label: 'Leader v10', icon: 'Crown' },
          f: { kind: 'db', x: 26, y: 1, label: 'Follower v11' },
          ext: { kind: 'index', x: 26, y: 12, label: 'Data warehouse', sub: 'change data capture' },
        },
        groups: { log: { x: 8, y: 3, label: 'One transaction', dir: 'col', cw: 10, cells: ['INSERT 9: Ana', 'INSERT 10: Lin', { t: 'COMMIT', tone: 'green' }] } },
        links: { a: { from: 'log.2', to: 'f' }, b: { from: 'log.2', to: 'ext' } },
        flows: [{ link: 'a', kind: 'repl', rate: 1 }, { link: 'b', kind: 'event', rate: 0.8 }],
      },
    },
    {
      short: 'Triggers',
      tag: 'case',
      title: 'Trigger-based replication: push it up to the application layer',
      body: [
        'The methods above are inside the database. Sometimes you need more than they offer: replicate only a subset of the data, replicate from one kind of database to another, or run custom conflict-resolution logic.',
        'Some tools, such as Oracle GoldenGate, do that by reading the database log. Another approach uses a <span class="term">trigger</span>: application code the database runs automatically on a write. The trigger logs the change into a separate table.',
        'An external process reads that table, applies any application logic, and copies the change to another system. Databus for Oracle and Bucardo for Postgres work this way.',
        'Trigger-based replication has greater overhead than the built-in methods, and it is more prone to bugs and limitations. It is still useful when you need that flexibility.',
      ],
      metrics: { deterministic: 'depends on the trigger', coupling: 'application-level', zerodown: 'depends' },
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
        'A statement tells a replica what to execute. A physical log tells the engine what to redo. A logical log tells a consumer which rows changed. A trigger lets application code choose what to record.',
        'For a rolling upgrade, check whether the new follower can replay the old leader’s stream. A logical log makes that easier, not automatic.',
      ],
      compare: {
        head: ['Method', 'What is logged', 'Tightly coupled to engine?', 'Example'],
        rows: [
          ['Statement-based', 'The SQL statement', 'No, but often non-deterministic', 'MySQL before 5.1, VoltDB'],
          ['WAL shipping', 'Bytes changed per disk block', 'Yes', 'PostgreSQL, Oracle'],
          ['Logical (row-based)', 'Row identity and new column values', 'No', 'MySQL row-based binlog'],
          ['Trigger-based', 'Application-defined change table', 'No (app layer)', 'Bucardo, Databus'],
        ],
      },
      quiz: {
        q: 'Why might WAL shipping block a rolling upgrade to a new major version?',
        options: ['The new engine may not understand the old physical log or page layout', 'WAL shipping is always synchronous', 'WAL files are too large to copy over a network'],
        answer: 0,
        explain: 'Because the WAL format is the storage engine’s internal representation, a leader and follower running different versions (with a changed format) usually can’t interoperate — unlike a decoupled logical log.',
      },
      metrics: { coupling: 'varies by method', zerodown: 'possible with a logical log' },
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

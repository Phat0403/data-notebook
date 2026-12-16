// Chapter 7 · Transactions: what they are, and the meaning of ACID (pp. 213–219, Figure 7-1)
const U1 = { id: 'u1', label: 'User 1', kind: 'user', tone: 'blue' };
const DB = { id: 'db', label: 'Database', kind: 'db' };
const U2 = { id: 'u2', label: 'User 2', kind: 'user', tone: 'orange' };

export default {
  id: 'c7-acid',
  chapter: 7,
  order: 1,
  title: 'Transactions and the Meaning of ACID',
  summary: 'Why transactions exist, and what atomicity, consistency, isolation and durability really promise.',
  minutes: 14,
  level: 'intermediate',
  pages: '213–219',
  covers: ['The meaning of ACID'],
  legend: ['write', 'read', 'fail'],
  metrics: [
    { id: 'counter', label: 'Shared counter', icon: 'Hash' },
    { id: 'durable', label: 'Durable copies', icon: 'Database' },
  ],
  goals: [
    { text: 'What a transaction is: many reads and writes as one unit that commits or aborts', step: 2 },
    { text: 'Why ACID (and BASE) are fuzzy terms in practice', step: 4 },
    { text: 'Atomicity really means abortability', step: 5 },
    { text: 'Consistency belongs to the application; isolation means serializability (in theory)', step: 6 },
    { text: 'Durability, and why no single technique is perfect', step: 8 },
  ],
  steps: [
    {
      short: 'Things go wrong',
      tag: 'problem',
      title: 'In the harsh reality of data systems, many things can go wrong',
      body: [
        'The database or its hardware can fail mid-write. The application can crash halfway through a series of operations. The network can cut the app off from the database. Several clients can write at once and overwrite each other, read half-updated data, or hit surprising race conditions.',
        'A reliable system has to handle all of these faults. Building that fault tolerance by hand takes a lot of careful thinking and testing.',
      ],
      metrics: { counter: 42, durable: 0 },
      bad: ['durable'],
      scene: {
        nodes: {
          app: { kind: 'app', x: 0, y: 6, label: 'Application', tags: [{ text: 'crash', tone: 'red' }] },
          net: { kind: 'network', x: 11, y: 6, label: 'Network', state: 'down' },
          db: { kind: 'db', x: 22, y: 6, label: 'Database', tags: [{ text: 'power loss', tone: 'red' }] },
          c2: { kind: 'client', x: 22, y: 15, label: 'Other client', tags: [{ text: 'concurrent write', tone: 'amber' }] },
        },
        links: { a: { from: 'app', to: 'net' }, b: { from: 'net', to: 'db', broken: true }, c: { from: 'c2', to: 'db' } },
        flows: [{ link: 'a', kind: 'write' }, { link: 'c', kind: 'write', rate: 1.3 }],
        notes: [{ x: 30, y: 2, w: 10, text: 'Partial failures: some writes landed, others did not.', tone: 'red' }],
      },
    },
    {
      short: 'Transaction',
      tag: 'solution',
      title: 'A transaction groups reads and writes into one logical unit',
      body: [
        'For decades the tool of choice has been the <span class="term">transaction</span>. Conceptually, all its reads and writes run as one operation: it either succeeds entirely (<span class="term">commit</span>) or fails entirely (<span class="term">abort</span>, rollback).',
        'If it fails, the app can simply retry, without worrying about <b>partial failure</b>. Transactions are not a law of nature. They were designed to simplify the programming model: the database provides <span class="term">safety guarantees</span>, so the app can ignore certain errors and concurrency issues.',
      ],
      callout: { kind: 'book', text: 'Not every app needs transactions. Weakening or dropping them can buy higher performance or availability, and some safety properties can be had without them.' },
      scene: {
        timeline: {
          w: 38, span: [0, 10], lanes: [{ id: 'a', label: 'Txn A', kind: 'app', tone: 'green' }, { id: 'b', label: 'Txn B', kind: 'app', tone: 'red' }],
          items: [
            { bar: 'commit: all writes kept', lane: 'a', t: 0.5, t2: 6, tone: 'green' },
            { op: 'write x', lane: 'a', t: 1.8 }, { op: 'write y', lane: 'a', t: 4 },
            { op: 'COMMIT', lane: 'a', t: 7.5, tone: 'green' },
            { bar: 'abort: all writes discarded', lane: 'b', t: 1, t2: 6.5, tone: 'red' },
            { op: 'write x', lane: 'b', t: 2.3 }, { op: 'error', lane: 'b', t: 4.6, tone: 'red' },
            { op: 'ROLLBACK', lane: 'b', t: 8.3, tone: 'red' },
          ],
        },
      },
    },
    {
      short: 'Slippery concept',
      tag: 'insight',
      title: 'The slippery concept of a transaction',
      body: [
        'Most relational databases still follow the style IBM <b>System R</b> introduced in 1975, the first SQL database. Transaction support in MySQL, PostgreSQL, Oracle and SQL Server is uncannily similar to it.',
        'In the late 2000s, NoSQL databases brought new data models, replication and partitioning. Transactions were the main casualty: many dropped them, or redefined the word to mean much weaker guarantees.',
        'One camp claimed transactions cannot scale; vendors claimed they are essential for “serious applications”. The book calls both <b>pure hyperbole</b>. Like any design choice, transactions have advantages and limitations.',
      ],
      scene: {
        nodes: {
          sr: { kind: 'db', x: 0, y: 6, label: 'System R', sub: '1975', tone: 'gray' },
          rel: { kind: 'db', x: 12, y: 1, label: 'MySQL · Postgres', sub: 'Oracle · SQL Server', tags: [{ text: 'ACID transactions', tone: 'green' }] },
          nosql: { kind: 'db', x: 12, y: 12, label: 'NoSQL (late 2000s)', sub: 'replication + partitioning', tone: 'teal', tags: [{ text: 'weak or no txns', tone: 'amber' }] },
        },
        links: { a: { from: 'sr', to: 'rel' }, b: { from: 'sr', to: 'nosql', dash: true } },
        notes: [
          { x: 24, y: 2, w: 13, text: '“Transactions don’t scale.” Hyperbole.', tone: 'amber' },
          { x: 24, y: 10, w: 13, text: '“Serious apps need ACID.” Also hyperbole.', tone: 'amber' },
        ],
      },
    },
    {
      short: 'ACID & BASE',
      tag: 'setup',
      title: 'ACID: a well-known acronym with fuzzy meaning',
      body: [
        '<span class="term">ACID</span> (Atomicity, Consistency, Isolation, Durability) was coined in <b>1983 by Theo Härder and Andreas Reuter</b> to give fault-tolerance mechanisms precise names.',
        'In practice, one database’s ACID is not another’s, especially around isolation. “ACID compliant” has become mostly a marketing term.',
        'Systems that don’t meet it are sometimes called <span class="term">BASE</span> (Basically Available, Soft state, Eventual consistency). That is even vaguer. The only sensible definition is “not ACID”.',
      ],
      scene: {
        groups: {
          acid: { x: 0, y: 2, cw: 8, ch: 3, gap: 0.5, label: 'ACID (1983)', cells: [{ t: 'Atomicity', tone: 'violet' }, { t: 'Consistency', tone: 'gray' }, { t: 'Isolation', tone: 'blue' }, { t: 'Durability', tone: 'green' }] },
          base: { x: 0, y: 10, cw: 11, ch: 3, gap: 0.5, label: 'BASE', note: 'in practice it just means “not ACID”', cells: [{ t: 'Basically Available', tone: 'amber' }, { t: 'Soft state', tone: 'amber' }, { t: 'Eventual consistency', tone: 'amber' }] },
        },
      },
    },
    {
      short: 'Atomicity',
      tag: 'technique',
      title: 'Atomicity means abortability',
      body: [
        'In multithreaded code, “atomic” means no other thread can see a half-finished result. In ACID, atomicity is <b>not about concurrency</b>; that is the job of isolation.',
        'ACID <span class="term">atomicity</span> covers a fault partway through several writes: a crash, a network cut, a full disk, a violated constraint. The transaction is aborted and the database <b>undoes every write it made</b>.',
        'Without this, the app can’t tell which changes took effect, and retrying risks applying them twice. With it, an aborted transaction changed nothing, so retrying is safe. The book suggests <span class="term">abortability</span> would have been a better name.',
      ],
      scene: {
        timeline: {
          w: 44, span: [0, 12], lanes: [{ id: 'app', label: 'Application', kind: 'app' }, { id: 'db', label: 'Database', kind: 'db' }],
          items: [
            { msg: 'write 1', lane: 'app', to: 'db', t: 0.5, t2: 1.5 },
            { msg: 'write 2', lane: 'app', to: 'db', t: 2.5, t2: 3.5 },
            { msg: 'write 3', lane: 'app', to: 'db', t: 4.5, t2: 5.7, lost: true, tone: 'red' },
            { op: 'disk full', lane: 'db', t: 5.2, tone: 'red' },
            { op: 'undo 1 + 2', lane: 'db', t: 7.2, tone: 'violet' },
            { msg: 'aborted', lane: 'db', to: 'app', t: 8.4, t2: 9.6 },
            { note: 'safe to retry', lane: 'app', t: 11 },
          ],
        },
      },
    },
    {
      short: 'Consistency',
      tag: 'insight',
      title: 'Consistency is a property of the application',
      body: [
        '“Consistency” is badly overloaded. It can mean replica consistency (eventual consistency, Chapter 5), linearizability (the C in CAP, Chapter 9), or, in ACID, the database being in a “good state”.',
        'ACID <span class="term">consistency</span> means <span class="term">invariants</span> stay true, e.g. credits and debits always balance. That depends on the app defining correct transactions. The database can check only some kinds (foreign keys, uniqueness); otherwise it just stores what you write.',
        'Atomicity, isolation and durability are database properties. Consistency relies on them but belongs to the app, so the C doesn’t really belong in ACID.',
      ],
      callout: { kind: 'book', text: 'Joe Hellerstein has remarked that the C was “tossed in to make the acronym work” in Härder and Reuter’s paper.' },
      scene: {
        groups: {
          ledger: { x: 0, y: 3, cw: 8, ch: 2.4, gap: 0.3, dir: 'col', label: 'Ledger invariant', cells: [{ t: 'credit +100', tone: 'green' }, { t: 'debit −100', tone: 'red' }, { t: 'credit +40', tone: 'green' }, { t: 'debit −40', tone: 'red' }] },
          mean: { x: 13, y: 3, cw: 15, ch: 2.4, gap: 0.3, dir: 'col', label: 'Three meanings of “consistency”', cells: [{ t: 'Replica (eventual) · ch. 5', tone: 'gray' }, { t: 'Linearizable (CAP) · ch. 9', tone: 'gray' }, { t: 'ACID: app invariants hold', tone: 'violet', mark: 'hit' }] },
        },
        notes: [{ x: 0, y: 14, w: 10, text: 'Σ credits = Σ debits', tone: 'green' }, { x: 13, y: 14, w: 15, text: 'The DB enforces A, I, D. The app is responsible for C.', tone: 'violet' }],
      },
    },
    {
      short: 'Isolation',
      tag: 'problem',
      title: 'Isolation: concurrent transactions must not step on each other',
      body: [
        'In Figure 7-1, two clients each read a counter, add 1 and write it back. It should go from 42 to 44, but it ends at <b>43</b>: a race condition.',
        'ACID <span class="term">isolation</span> means concurrent transactions are isolated from each other. Textbooks formalise it as <span class="term">serializability</span>: the result is as if the transactions ran one after another.',
        'In practice serializable isolation is rarely used because of its performance cost. Oracle 11g’s “serializable” is actually <b>snapshot isolation</b>, a weaker guarantee.',
      ],
      metrics: { counter: 43 },
      bad: ['counter'],
      scene: {
        timeline: {
          w: 38, span: [0, 10], lanes: [U1, DB, U2],
          items: [
            { msg: 'get counter', lane: 'u1', to: 'db', t: 0.4, t2: 1.2 },
            { msg: '42', lane: 'db', to: 'u1', t: 1.4, t2: 2.2 },
            { msg: 'get counter', lane: 'u2', to: 'db', t: 1.2, t2: 2 },
            { msg: '42', lane: 'db', to: 'u2', t: 2.2, t2: 3 },
            { op: '42+1=43', lane: 'u1', t: 3.6 },
            { op: '42+1=43', lane: 'u2', t: 4.4 },
            { msg: 'set 43', lane: 'u1', to: 'db', t: 5, t2: 5.8 },
            { msg: 'set 43', lane: 'u2', to: 'db', t: 6.6, t2: 7.4 },
            { op: '43 (lost +1)', lane: 'db', t: 8.8, tone: 'red' },
          ],
        },
      },
    },
    {
      short: 'Durability',
      tag: 'technique',
      title: 'Durability: committed data is not forgotten',
      body: [
        '<span class="term">Durability</span> promises that once a transaction commits, its data survives hardware faults and crashes.',
        'On one node, that means the data has reached non-volatile storage (disk or SSD), usually with a <span class="term">write-ahead log</span> for recovery. In a replicated database it may mean the data has been copied to some number of nodes. Either way, the database must <b>wait for these writes before reporting commit</b>.',
        'Perfect durability does not exist: if every disk and every backup is destroyed at once, nothing can save you.',
      ],
      metrics: { durable: 3 },
      good: ['durable'],
      scene: {
        nodes: {
          app: { kind: 'app', x: 0, y: 7, label: 'Application' },
          db: { kind: 'db', x: 11, y: 7, label: 'Leader' },
          wal: { kind: 'log', x: 22, y: 1, label: 'Write-ahead log', sub: 'fsync to disk' },
          r1: { kind: 'db', x: 22, y: 8, label: 'Replica 1' },
          r2: { kind: 'db', x: 22, y: 15, label: 'Replica 2' },
        },
        links: { a: { from: 'app', to: 'db' }, w: { from: 'db', to: 'wal' }, b: { from: 'db', to: 'r1' }, c: { from: 'db', to: 'r2' } },
        flows: [{ link: 'a', kind: 'write', bounce: true, backKind: 'res' }, { link: 'w', kind: 'write' }, { link: 'b', kind: 'repl' }, { link: 'c', kind: 'repl' }],
        notes: [{ x: 30, y: 7, w: 9, text: 'Report “committed” only after these finish.', tone: 'green' }],
      },
    },
    {
      short: 'Nothing perfect',
      tag: 'tradeoff',
      title: 'Disk or replication? Nothing is perfect',
      body: [
        'Durability used to mean archive tape, then disk, and lately replication. Each has failure modes: a dead machine’s disk is intact but unreachable; a correlated fault (power outage, a bug crashing every node) can wipe in-memory replicas; async replication can lose recent writes on failover.',
        'Storage misbehaves too: SSDs can violate guarantees on power loss (even <code>fsync</code>), firmware has bugs, engine–filesystem interactions corrupt files, data can rot unnoticed, and an unpowered SSD can lose data within weeks.',
        'There are no absolute guarantees, only risk reduction. Use disk, remote replication and backups <b>together</b>.',
      ],
      scene: {
        nodes: {
          disk: { kind: 'disk', x: 0, y: 4, label: 'Write to disk', tags: [{ text: 'machine dies = unreachable', tone: 'amber' }] },
          repl: { kind: 'db', x: 14, y: 4, label: 'Replicate', tags: [{ text: 'correlated faults', tone: 'amber' }] },
          bak: { kind: 'file', icon: 'Archive', x: 28, y: 4, label: 'Backups', tags: [{ text: 'may be corrupt too', tone: 'amber' }] },
        },
        notes: [
          { x: 0, y: 10, w: 12, text: 'SSDs and fsync can lie on power loss; firmware bugs.', tone: 'red' },
          { x: 14, y: 10, w: 12, text: 'Async replication loses recent writes on failover.', tone: 'red' },
          { x: 28, y: 10, w: 11, text: 'Silent corruption spreads to replicas and recent backups.', tone: 'red' },
        ],
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: what each letter promises',
      body: ['A transaction lets the app treat many operations as one, ignoring partial failure and some concurrency. ACID describes the guarantees, but loosely.'],
      metrics: { counter: 44 },
      good: ['counter', 'durable'],
      compare: {
        head: ['Letter', 'Really means', 'Whose property'],
        rows: [
          ['Atomicity', 'Abort on fault, discard all writes (abortability)', 'Database'],
          ['Consistency', 'Application invariants stay true', 'Application'],
          ['Isolation', 'Concurrent txns don’t interfere (ideally serializable)', 'Database'],
          ['Durability', 'Committed data survives crashes (disk, replicas)', 'Database'],
          ['BASE', 'Essentially “not ACID”', '—'],
        ],
      },
      quiz: {
        q: 'A transaction fails halfway because the disk is full. Which ACID property lets the app retry safely?',
        options: ['Atomicity: the partial writes are discarded', 'Consistency: invariants are re-checked', 'Isolation: other clients see nothing', 'Durability: the first writes are kept'],
        answer: 0,
        explain: 'ACID atomicity is about faults during a multi-write transaction. The database undoes everything, so a retry can’t apply changes twice.',
      },
      scene: {
        groups: {
          acid: { x: 0, y: 3, cw: 8, ch: 3, gap: 0.5, label: 'ACID', cells: [{ t: 'Abortable', tone: 'violet' }, { t: 'App invariants', tone: 'gray' }, { t: 'Serializable', tone: 'blue' }, { t: 'Not forgotten', tone: 'green' }] },
        },
      },
    },
  ],
};

// Chapter 7 · Snapshot isolation and repeatable read (pp. 228–233, Figures 7-6, 7-7)
export default {
  id: 'c7-snapshot',
  chapter: 7,
  order: 4,
  title: 'Snapshot Isolation and Repeatable Read',
  summary: 'Read skew, MVCC, visibility rules, and why the same isolation level has three different names.',
  minutes: 14,
  level: 'intermediate',
  pages: '228–233',
  covers: ['Snapshot isolation and repeatable read'],
  legend: ['write', 'read'],
  metrics: [
    { id: 'acc1', label: 'Account 1', icon: 'CreditCard', unit: '$' },
    { id: 'acc2', label: 'Account 2', icon: 'CreditCard', unit: '$' },
    { id: 'total', label: 'Alice sees total', icon: 'Sigma', unit: '$' },
  ],
  goals: [
    { text: 'Read skew: Alice’s bank-balance example (Figure 7-6)', step: 2 },
    { text: 'When read skew matters: backups and analytic/integrity queries', step: 3 },
    { text: 'Snapshot isolation / MVCC: reading a consistent point-in-time view', step: 4 },
    { text: 'How PostgreSQL implements it: created_by / deleted_by transaction IDs (Figure 7-7)', step: 5 },
    { text: 'Visibility rules, indexes under MVCC, and the “repeatable read” naming confusion', step: 7 },
  ],
  steps: [
    {
      short: 'Read skew',
      tag: 'problem',
      title: 'Read committed is not enough: read skew',
      body: [
        'Alice has $1,000 split across two $500 accounts. A transaction transfers $100 from account 2 to account 1. If Alice checks her balances at just the wrong moment, under read committed she might see account 1 <b>before</b> the $100 arrives ($500) and account 2 <b>after</b> it left ($400) — total $900, with $100 seemingly vanished.',
        'This is <span class="term">read skew</span> (a non-repeatable read): reading account 1 again later would show $600, a different value than before. It is considered acceptable under read committed, because every value Alice saw really was committed at the time she read it.',
      ],
      metrics: { acc1: 500, acc2: 400, total: 900 },
      bad: ['total'],
      scene: {
        timeline: {
          w: 44, span: [0, 10],
          lanes: [{ id: 'alice', label: 'Alice', kind: 'user' }, { id: 'acc1', label: 'Account 1', kind: 'table' }, { id: 'acc2', label: 'Account 2', kind: 'table' }, { id: 'xfer', label: 'Transfer txn', kind: 'app', tone: 'violet' }],
          items: [
            { msg: 'select balance', lane: 'alice', to: 'acc2', t: 0.1, t2: 0.9 },
            { msg: '$500 (old)', lane: 'acc2', to: 'alice', t: 1.6, t2: 2.4, tone: 'green' },
            { msg: '+100', lane: 'xfer', to: 'acc1', t: 3.1, t2: 3.8 },
            { msg: '-100', lane: 'xfer', to: 'acc2', t: 4.1, t2: 4.8 },
            { op: 'commit', lane: 'xfer', t: 5.4, tone: 'violet' },
            { msg: 'select balance', lane: 'alice', to: 'acc1', t: 6.2, t2: 7 },
            { msg: '$500 (new!)', lane: 'acc1', to: 'alice', t: 7.7, t2: 8.5, tone: 'red' },
          ],
        },
        notes: [{ x: 0, y: 14, w: 36, text: 'Alice saw account 1 before +100 landed, and account 2 after -100 left. $100 looks gone.', tone: 'red' }],
      },
    },
    {
      short: 'Why it matters',
      tag: 'insight',
      title: 'Backups and analytics cannot shrug this off',
      body: [
        'For Alice, reloading the page later fixes itself — the $100 reappears. But some processes read over long spans of time and can’t tolerate the inconsistency:',
        '<b>Backups</b> of a large database can take hours; writes continue meanwhile, so the backup mixes old and new data. Restoring from it makes the inconsistency <b>permanent</b>.',
        '<b>Analytic queries and integrity checks</b> that scan large parts of the database get nonsensical results if they observe different parts at different points in time.',
      ],
      scene: {
        nodes: {
          bk: { kind: 'file', icon: 'Archive', x: 0, y: 2, label: 'Backup job', sub: 'hours to run' },
          an: { kind: 'app', icon: 'ChartColumn', x: 14, y: 2, label: 'Analytics query', sub: 'full-table scan' },
          db: { kind: 'db', x: 28, y: 7, label: 'Database', tags: [{ text: 'writes keep happening', tone: 'amber' }] },
        },
        links: { a: { from: 'bk', to: 'db' }, b: { from: 'an', to: 'db' } },
        flows: [{ link: 'a', kind: 'read', rate: 0.6 }, { link: 'b', kind: 'read', rate: 0.6 }],
      },
    },
    {
      short: 'Snapshot isolation',
      tag: 'solution',
      title: 'Snapshot isolation (MVCC)',
      body: [
        '<span class="term">Snapshot isolation</span>, also called <span class="term">multiversion concurrency control (MVCC)</span>, is the usual fix: each transaction reads from a <b>consistent snapshot</b> — everything committed at the moment the transaction started. Later changes by other transactions stay invisible to it.',
        'This is ideal for long-running, read-only work like backups and analytics: the data looks frozen at one instant, which is far easier to reason about.',
        'Like read committed, writes still use locks to prevent dirty writes — but <b>reads need no locks at all</b>. The core principle: readers never block writers, writers never block readers.',
      ],
      metrics: { acc1: 500, acc2: 500, total: 1000 },
      good: ['total'],
      scene: {
        nodes: {
          snap: { kind: 'doc', x: 0, y: 6, label: 'Snapshot @ t0', sub: '$500 / $500' },
          db: { kind: 'db', x: 14, y: 6, label: 'Live database', tags: [{ text: 'being written to', tone: 'amber' }] },
          reader: { kind: 'app', x: 28, y: 6, label: 'Backup / analytics', tags: [{ text: 'sees snapshot only', tone: 'green' }] },
        },
        links: { a: { from: 'db', to: 'snap', dash: true }, b: { from: 'reader', to: 'snap' } },
        flows: [{ link: 'b', kind: 'read' }],
      },
    },
    {
      short: 'PostgreSQL impl',
      tag: 'technique',
      title: 'Implementing it: transaction IDs on every row',
      body: [
        'PostgreSQL’s approach (others are similar): every transaction gets a unique, ever-increasing <span class="term">transaction ID</span>. Every row carries a <code>created_by</code> field (the ID that inserted it) and a <code>deleted_by</code> field (the ID that deleted it, or empty).',
        'A delete just sets <code>deleted_by</code> — the row stays until garbage collection later reclaims it. An <b>update</b> becomes a delete-plus-insert: Figure 7-7 shows transaction 13 deducting $100 from account 2, leaving <i>two</i> rows — an old $500 row marked deleted by 13, and a new $400 row created by 13.',
      ],
      metrics: { acc1: '—', acc2: '—', total: '—' },
      scene: {
        groups: {
          acc2: { x: 0, y: 1, cw: 20, ch: 2.4, dir: 'col', gap: 0.35, label: 'Account 2 rows (after txn 13)', cells: [
            { t: 'created_by=5 deleted_by=13 · $500', tone: 'red', mark: 'dead' },
            { t: 'created_by=13 deleted_by=— · $400', tone: 'green', mark: 'new' },
          ] },
        },
      },
    },
    {
      short: 'Visibility rules',
      tag: 'technique',
      title: 'Visibility rules for a consistent snapshot',
      body: [
        'At the start of a transaction, the database notes every other in-progress (uncommitted) transaction. A row version is visible to a reader only if: its creator had already committed when the reader started, AND it is not deleted — or its deleter had not yet committed at that time.',
        'So writes from transactions still in progress, writes from aborted transactions, and writes from transactions that started later are all <b>ignored</b>, no matter when they eventually commit.',
      ],
      metrics: { acc1: 500, acc2: 500, total: 1000 },
      good: ['total'],
      scene: {
        timeline: {
          w: 46, span: [0, 10],
          lanes: [{ id: 't12', label: 'Txn 12 (reader)', kind: 'app', tone: 'blue' }, { id: 'db', label: 'accounts (id=2)', kind: 'table' }, { id: 't13', label: 'Txn 13 (writer)', kind: 'app', tone: 'violet' }],
          items: [
            { msg: 'select balance', lane: 't12', to: 'db', t: 0.1, t2: 0.9 },
            { msg: 'balance -100', lane: 't13', to: 'db', t: 1.7, t2: 2.5 },
            { msg: '$500 (ignores txn 13)', lane: 'db', to: 't12', t: 3.4, t2: 4.6, tone: 'green' },
            { op: 'commit 13', lane: 't13', t: 5.6, tone: 'violet' },
            { op: 'commit 12', lane: 't12', t: 6.4, tone: 'blue' },
          ],
        },
        notes: [{ x: 0, y: 14, w: 36, text: 'Rule 3: writes from a transaction with a later ID (txn 13 started after 12) stay invisible to 12, even after it commits.', tone: 'violet' }],
      },
    },
    {
      short: 'Indexes & MVCC',
      tag: 'technique',
      title: 'Indexes and B-trees under MVCC',
      body: [
        'One approach: an index points to <i>all</i> versions of an object, and a query filters out versions not visible to the current transaction; garbage collection later drops old versions and their index entries. PostgreSQL optimizes this when different versions of a row fit on the same disk page.',
        'CouchDB, Datomic and LMDB instead use <b>append-only / copy-on-write B-trees</b>: a write creates new copies of the modified page and every ancestor page up to the root, leaving untouched pages immutable. Each write creates a new tree root, which <i>is</i> a consistent snapshot — no transaction-ID filtering is needed, though compaction and garbage collection still run in the background.',
      ],
      metrics: { acc1: '—', acc2: '—', total: '—' },
      scene: {
        nodes: {
          r1: { kind: 'table', x: 0, y: 1, label: 'Root v1', tone: 'gray' },
          a1: { kind: 'table', x: -8, y: 9, label: 'Page A', tone: 'gray' },
          b1: { kind: 'table', x: 8, y: 9, label: 'Page B', tone: 'gray' },
          r2: { kind: 'table', x: 20, y: 1, label: 'Root v2', tone: 'violet', tags: [{ text: 'new', tone: 'violet' }] },
          b2: { kind: 'table', x: 28, y: 9, label: 'Page B′', tone: 'violet', tags: [{ text: 'copied', tone: 'violet' }] },
        },
        links: {
          ra: { from: 'r1', to: 'a1' }, rb: { from: 'r1', to: 'b1' },
          r2a: { from: 'r2', to: 'a1', dash: true }, r2b: { from: 'r2', to: 'b2' },
        },
        notes: [{ x: 0, y: 15, w: 36, text: 'Unaffected page A is shared between both roots; only the changed page is copied.', tone: 'violet' }],
      },
    },
    {
      short: 'Naming confusion',
      tag: 'insight',
      title: 'Repeatable read and naming confusion',
      body: [
        'Oracle calls this isolation level <b>serializable</b>. PostgreSQL and MySQL call it <b>repeatable read</b>. The SQL standard predates snapshot isolation and only defines “repeatable read” based on System R’s 1975 isolation levels, which looks superficially similar but is not the same thing.',
        'Despite several databases claiming to implement “repeatable read”, the guarantees they actually give differ significantly between them — and <b>IBM DB2</b> uses “repeatable read” to mean full serializability. As the book puts it: nobody really knows what repeatable read means.',
      ],
      callout: { kind: 'warn', text: 'Same isolation level, three different database vendors, three different names — plus a name (“repeatable read”) the standard reuses for something else.' },
      metrics: { acc1: '—', acc2: '—', total: '—' },
      scene: {
        groups: {
          names: { x: 0, y: 1, cw: 18, ch: 2.6, dir: 'col', gap: 0.4, label: 'Same mechanism, different names', cells: [
            { t: 'Oracle → “serializable”', tone: 'red' },
            { t: 'PostgreSQL / MySQL → “repeatable read”', tone: 'amber' },
            { t: 'IBM DB2 → “repeatable read” = true serializability', tone: 'violet' },
          ] },
        },
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: snapshot isolation',
      body: ['Snapshot isolation fixes read skew by giving every transaction a consistent point-in-time view via multiversioning — but its name varies wildly across databases.'],
      metrics: { acc1: 500, acc2: 500, total: 1000 },
      good: ['total'],
      compare: {
        head: ['Isolation level', 'Fixes', 'Vendor name(s)'],
        rows: [
          ['Read committed', 'Dirty reads, dirty writes', 'Read committed'],
          ['Snapshot isolation', '+ read skew (consistent snapshot)', 'Oracle: serializable · Postgres/MySQL: repeatable read'],
        ],
      },
      quiz: {
        q: 'Why can PostgreSQL’s snapshot-isolation reader safely ignore an update whose writer committed just after the reader started?',
        options: [
          'Because the writer used the wrong lock',
          'Because the visibility rule ignores writes from transactions that started later than the reader',
          'Because garbage collection already deleted the new row',
          'Because PostgreSQL does not support concurrent writers',
        ],
        answer: 1,
        explain: 'Visibility rule 3: writes from transactions with a later transaction ID than the reader’s are ignored, no matter when they commit — that is what keeps the reader’s snapshot consistent.',
      },
      scene: {
        nodes: {
          snap: { kind: 'doc', x: 0, y: 6, label: 'Consistent snapshot', sub: '$500 / $500' },
          mvcc: { kind: 'db', x: 14, y: 6, label: 'MVCC storage', sub: 'created_by / deleted_by' },
        },
        links: { a: { from: 'mvcc', to: 'snap' } },
        notes: [{ x: 24, y: 6, w: 11, text: 'Readers never block writers, writers never block readers.', tone: 'green' }],
      },
    },
  ],
};

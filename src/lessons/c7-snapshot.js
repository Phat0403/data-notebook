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
    { text: 'Read skew: Alice’s bank-balance example (Figure 7-6)', step: 1 },
    { text: 'When read skew matters: backups and analytic/integrity queries', step: 2 },
    { text: 'Snapshot isolation / MVCC: reading a consistent point-in-time view', step: 3 },
    { text: 'How PostgreSQL implements it: created_by / deleted_by transaction IDs (Figure 7-7)', step: 4 },
    { text: 'Visibility rules, indexes under MVCC, and the “repeatable read” naming confusion', step: 5 },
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
          lanes: [{ id: 'xfer', label: 'Transfer', kind: 'app', tone: 'violet' }, { id: 'acc1', label: 'Account 1', kind: 'table' }, { id: 'alice', label: 'Alice', kind: 'user' }, { id: 'acc2', label: 'Account 2', kind: 'table' }],
          items: [
            { msg: 'read account 1', lane: 'alice', to: 'acc1', t: 0.2, t2: 1.0 },
            { msg: '$500', lane: 'acc1', to: 'alice', t: 1.8, t2: 2.5 },
            { msg: '+100', lane: 'xfer', to: 'acc1', t: 3.2, t2: 3.9 },
            { op: 'now $600', lane: 'acc1', t: 4.8, tone: 'violet' },
            { op: 'debit account 2', lane: 'xfer', t: 5.8 },
            { op: 'now $400', lane: 'acc2', t: 6.6, tone: 'red' },
            { op: 'commit', lane: 'xfer', t: 7.4, tone: 'violet' },
            { msg: 'read account 2', lane: 'alice', to: 'acc2', t: 8.0, t2: 8.6 },
            { msg: '$400', lane: 'acc2', to: 'alice', t: 9.0, t2: 9.6, tone: 'red' },
          ],
        },
      },
    },
    {
      short: 'Why it matters',
      tag: 'insight',
      title: 'Backups and analytics cannot shrug this off',
      body: [
        'Alice can refresh the page. What if the two reads are part of a backup?',
        'A <b>backup</b> that reads tables in separate statements without a shared snapshot or recovery log can preserve the $900 total. Restoring it cannot recover the missing $100 by refreshing.',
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
        '<span class="term">Snapshot isolation</span> gives the transaction one consistent view of other transactions’ commits, plus its own changes. Alice reads $500 twice, once from each account, even if the transfer commits between queries.',
        '<span class="term">Multiversion concurrency control (MVCC)</span> is a way to implement that promise. It keeps old versions for readers. The same engine can also implement read committed by choosing a new snapshot for each statement instead of keeping one for the transaction.',
        'Ordinary snapshot reads need not wait for row writers. Two writers of the same row may still wait or abort. Writers of <i>different</i> rows can both commit and break a shared rule: write skew.',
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
        'In this simplified PostgreSQL model, transaction IDs increase over time. A version records the ID of the writer that inserted it (<code>created_by</code>) and, if applicable, the writer that removed it (<code>deleted_by</code>). IDs alone do not tell you commit order.',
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
        'For changes by <b>other</b> transactions, ask two questions at snapshot time: had the creator committed? Had the deleter committed? Only “yes, no” makes the version visible.',
        'Transaction 12 ignores both changes by 13: the deletion of $500 and the insertion of $400. A writer already running when 12 took its snapshot is also excluded, even if its ID is smaller. Long snapshots delay cleanup of versions they still need.',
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
        'One approach: an index points to <i>all</i> versions of an object, and a query filters out versions not visible to the current transaction; garbage collection later drops old versions and their index entries. PostgreSQL can reuse an index entry for some same-page updates that leave indexed columns unchanged.',
        'CouchDB, Datomic, and LMDB use an append-only B-tree. A write copies the changed page and each ancestor up to the root, and leaves every other page as it was. The new root is the snapshot.',
        'Later writes cannot change that tree, so a reader does not filter by transaction ID. Compaction still runs in the background.',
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
        notes: [{ x: 0, y: 15, w: 36, text: 'Unaffected page A is shared between both roots; the changed page and its ancestors are copied.', tone: 'violet' }],
      },
    },
    {
      short: 'Naming confusion',
      tag: 'insight',
      title: 'Repeatable read and naming confusion',
      body: [
        'Oracle calls this isolation level <b>serializable</b>. PostgreSQL and MySQL call it <b>repeatable read</b>. The SQL standard predates snapshot isolation and only defines “repeatable read” based on System R’s 1975 isolation levels, which looks superficially similar but is not the same thing.',
        'IBM DB2 uses “repeatable read” for serializable isolation. When porting code, check what happens to a second read, a conflicting row update and an insert into an empty search range. A matching level name is not enough.',
      ],
      callout: { kind: 'warn', text: 'Oracle calls snapshot isolation serializable. PostgreSQL and MySQL call it repeatable read. IBM DB2 uses repeatable read for serializability.' },
      metrics: { acc1: '—', acc2: '—', total: '—' },
      scene: {
        groups: {
          names: { x: 0, y: 1, cw: 18, ch: 2.6, dir: 'col', gap: 0.4, label: 'What each label means', cells: [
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
      body: [
        'Snapshot isolation prevents read skew. Ordinary MVCC reads can use old versions without blocking a writer. That does not prevent write skew.',
        'Oracle calls this level serializable. PostgreSQL and MySQL call it repeatable read.',
      ],
      metrics: { acc1: 500, acc2: 500, total: 1000 },
      good: ['total'],
      compare: {
        head: ['Isolation level', 'Fixes', 'Vendor name(s)'],
        rows: [
          ['Read committed', 'Dirty reads and dirty writes. Not read skew, lost updates, or write skew', 'Read committed'],
          ['Snapshot isolation', 'Read skew. Not write skew. Check same-row conflict handling', 'Oracle: serializable. Postgres and MySQL: repeatable read'],
        ],
      },
      quiz: {
        q: 'Why can PostgreSQL’s snapshot-isolation reader safely ignore an update whose writer committed just after the reader took its snapshot?',
        options: [
          'Because the writer used the wrong lock',
        'Because the writer had not committed when the reader took its snapshot',
          'Because garbage collection already deleted the new row',
          'Because PostgreSQL does not support concurrent writers',
        ],
        answer: 1,
        explain: 'The writer might have started earlier and still been running, or started later. Either way its commit missed the snapshot. Comparing transaction IDs alone would miss the first case.',
      },
      scene: {
        nodes: {
          snap: { kind: 'doc', x: 0, y: 6, label: 'Consistent snapshot', sub: '$500 / $500' },
          mvcc: { kind: 'db', x: 14, y: 6, label: 'MVCC storage', sub: 'created_by / deleted_by' },
        },
        links: { a: { from: 'mvcc', to: 'snap' } },
        notes: [{ x: 24, y: 6, w: 11, text: 'Snapshot reads can use older versions while writes proceed.', tone: 'green' }],
      },
    },
  ],
};

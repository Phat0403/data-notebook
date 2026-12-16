// Chapter 7 · Weak isolation levels: Read committed (pp. 224–228, Figures 7-4, 7-5)
export default {
  id: 'c7-read-committed',
  chapter: 7,
  order: 3,
  title: 'Read Committed',
  summary: 'The most basic isolation level: no dirty reads, no dirty writes — and how databases implement it.',
  minutes: 12,
  level: 'intermediate',
  pages: '224–228',
  covers: ['Read committed'],
  legend: ['write', 'read'],
  metrics: [
    { id: 'x', label: 'Value of x', icon: 'Hash' },
    { id: 'dirty', label: 'Dirty?', icon: 'TriangleAlert' },
  ],
  goals: [
    { text: 'Weak isolation trades safety for performance; concurrency bugs are rare and hard to test for', step: 1 },
    { text: 'Read committed: no dirty reads', step: 3 },
    { text: 'Read committed: no dirty writes, and the used-car example', step: 5 },
    { text: 'What read committed does NOT fix (lost updates)', step: 6 },
    { text: 'How databases implement it: row locks for writes, old/new value pairs for reads', step: 7 },
  ],
  steps: [
    {
      short: 'Why weak?',
      tag: 'setup',
      title: 'Weak isolation levels exist for a reason',
      body: [
        'If two transactions touch disjoint data, they can run in parallel safely. Races only appear when one transaction reads data another is concurrently modifying, or when two try to modify the same data at once.',
        '<span class="term">Serializable</span> isolation hides concurrency entirely, but it carries a performance cost many databases are unwilling to pay. So most systems default to <b>weaker isolation levels</b> that stop some race conditions but not all — and concurrency bugs are notoriously hard to find by testing, since they need unlucky timing.',
      ],
      callout: { kind: 'warn', text: 'These are not academic bugs: weak isolation has caused real financial losses, triggered audits, and corrupted customer data — even in databases usually called “ACID”.' },
      metrics: { x: '—', dirty: '—' },
      scene: {
        nodes: {
          t1: { kind: 'app', x: 0, y: 2, label: 'Txn A' }, t2: { kind: 'app', x: 0, y: 12, label: 'Txn B' },
          db: { kind: 'db', x: 14, y: 7, label: 'Database' },
        },
        links: { a: { from: 't1', to: 'db' }, b: { from: 't2', to: 'db' } },
        flows: [{ link: 'a', kind: 'write' }, { link: 'b', kind: 'write' }],
        notes: [{ x: 24, y: 7, w: 10, text: 'Race only matters if they touch the same data.', tone: 'violet' }],
      },
    },
    {
      short: 'Two guarantees',
      tag: 'solution',
      title: 'Read committed makes two promises',
      body: [
        '<span class="term">Read committed</span> is the most basic isolation level. It guarantees: (1) you only ever <b>read committed data</b> — no dirty reads; (2) you only ever <b>overwrite committed data</b> — no dirty writes.',
        'A weaker level, <span class="term">read uncommitted</span>, prevents dirty writes but allows dirty reads.',
      ],
      metrics: { x: '—', dirty: 'no' },
      good: ['dirty'],
      scene: {
        groups: {
          levels: { x: 0, y: 2, cw: 14, ch: 2.6, dir: 'col', gap: 0.4, label: 'Isolation levels (weakest → strongest, so far)', cells: [{ t: 'Read uncommitted', tone: 'gray' }, { t: 'Read committed', tone: 'blue', mark: 'hit' }] },
        },
      },
    },
    {
      short: 'No dirty reads',
      tag: 'problem',
      title: 'No dirty reads (Figure 7-4)',
      body: [
        'If a transaction has written data but not yet committed or aborted, can another transaction see it? If yes, that is a <span class="term">dirty read</span>.',
        'Under read committed, a write only becomes visible to others <b>once its transaction commits</b> — and then all its writes appear at once.',
        'Why this matters: a dirty read of a multi-object update can show some changes but not others (as in the unread-counter example). And if the writing transaction later <b>aborts</b>, a dirty reader would have seen data that was never really committed — reasoning about the consequences becomes mind-bending.',
      ],
      metrics: { x: 2, dirty: 'prevented' },
      good: ['dirty'],
      scene: {
        timeline: {
          w: 38, span: [0, 10], lanes: [{ id: 'u1', label: 'User 1', kind: 'app', tone: 'blue' }, { id: 'db', label: 'Database (x)', kind: 'db' }, { id: 'u2', label: 'User 2', kind: 'app', tone: 'orange' }],
          items: [
            { msg: 'set x = 3', lane: 'u1', to: 'db', t: 0.4, t2: 1.2 },
            { msg: 'get x', lane: 'u2', to: 'db', t: 1.6, t2: 2.4 },
            { msg: '2 (old)', lane: 'db', to: 'u2', t: 2.6, t2: 3.4, tone: 'green' },
            { msg: 'commit', lane: 'u1', to: 'db', t: 4, t2: 4.8 },
            { op: 'x now 3', lane: 'db', t: 5.4, tone: 'violet' },
            { msg: 'get x', lane: 'u2', to: 'db', t: 6.2, t2: 7 },
            { msg: '3 (new)', lane: 'db', to: 'u2', t: 7.2, t2: 8, tone: 'green' },
          ],
        },
      },
    },
    {
      short: 'Dirty write',
      tag: 'problem',
      title: 'What is a dirty write?',
      body: [
        'If two transactions concurrently update the same object, we expect the later write to simply overwrite the earlier one. But if the earlier write belongs to a transaction that has <b>not committed yet</b>, the later write overwrites an uncommitted value — a <span class="term">dirty write</span>.',
        'Read committed prevents this, usually by making the second writer <b>wait</b> until the first write’s transaction commits or aborts.',
      ],
      metrics: { x: '—', dirty: 'possible' },
      bad: ['dirty'],
      scene: {
        nodes: {
          a: { kind: 'app', x: 0, y: 2, label: 'Txn A', tone: 'blue' },
          b: { kind: 'app', x: 0, y: 12, label: 'Txn B', tone: 'orange' },
          obj: { kind: 'table', x: 14, y: 7, label: 'Object', tags: [{ text: 'written by A (uncommitted)', tone: 'amber' }] },
        },
        links: { a1: { from: 'a', to: 'obj' }, b1: { from: 'b', to: 'obj', dash: true } },
        flows: [{ link: 'a1', kind: 'write' }],
        notes: [{ x: 24, y: 7, w: 10, text: 'B must wait for A to commit/abort first.', tone: 'violet' }],
      },
    },
    {
      short: 'Used-car sale',
      tag: 'case',
      title: 'Figure 7-5: the used-car sale mishap',
      body: [
        'Alice and Bob both try to buy the same car. Buying needs two writes: the <b>listing</b> (who is the buyer) and the <b>invoice</b> (who gets billed).',
        'Without dirty-write prevention, Bob could win the race on the listings write while Alice wins on the invoices write — the car goes to Bob, but the invoice is sent to Alice. Read committed prevents this mix-up by forcing each row’s updates to serialize per writer.',
      ],
      metrics: { x: '—', dirty: 'prevented' },
      good: ['dirty'],
      scene: {
        timeline: {
          w: 38, span: [0, 10], lanes: [{ id: 'alice', label: 'Alice', kind: 'app', tone: 'violet' }, { id: 'listings', label: 'listings', kind: 'table' }, { id: 'invoices', label: 'invoices', kind: 'table' }, { id: 'bob', label: 'Bob', kind: 'app', tone: 'teal' }],
          items: [
            { msg: 'buyer=Alice', lane: 'alice', to: 'listings', t: 0.3, t2: 1 },
            { msg: 'recipient=Alice', lane: 'alice', to: 'invoices', t: 1.2, t2: 1.9 },
            { msg: 'buyer=Bob', lane: 'bob', to: 'listings', t: 2.4, t2: 3.1 },
            { msg: 'recipient=Bob', lane: 'bob', to: 'invoices', t: 3.3, t2: 4 },
            { op: 'commit Alice', lane: 'alice', t: 4.6, tone: 'violet' },
            { op: 'buyer = Bob (wins lock)', lane: 'listings', t: 5.4, tone: 'teal' },
            { op: 'recipient = Bob', lane: 'invoices', t: 6.2, tone: 'teal' },
            { op: 'commit Bob', lane: 'bob', t: 7, tone: 'teal' },
          ],
        },
        notes: [{ x: 0, y: 14, w: 36, text: 'Read committed serializes the writes to each row — Bob ends up buyer AND recipient on both tables, no mix-up.', tone: 'green' }],
      },
    },
    {
      short: 'What it misses',
      tag: 'insight',
      title: 'What read committed does NOT fix',
      body: [
        'Read committed does not protect against the counter race from Figure 7-1 (Lesson 1): the second write happens <i>after</i> the first transaction committed, so it is not a dirty write — it is a <span class="term">lost update</span>, a different problem entirely, covered later in this chapter.',
      ],
      metrics: { x: 43, dirty: 'no (but still wrong)' },
      bad: ['x'],
      scene: {
        nodes: {
          u1: { kind: 'app', x: 0, y: 2, label: 'User 1' }, u2: { kind: 'app', x: 0, y: 12, label: 'User 2' },
          counter: { kind: 'table', x: 14, y: 7, label: 'counter = 43', tags: [{ text: 'should be 44', tone: 'red' }] },
        },
        links: { a: { from: 'u1', to: 'counter' }, b: { from: 'u2', to: 'counter' } },
        flows: [{ link: 'a', kind: 'write' }, { link: 'b', kind: 'write' }],
      },
    },
    {
      short: 'Implementation',
      tag: 'technique',
      title: 'How databases implement read committed',
      body: [
        'Dirty writes are prevented with <b>row-level locks</b>: a transaction must acquire a lock on an object before writing it, and hold the lock until commit or abort. If another transaction wants the same object, it waits.',
        'For dirty reads, briefly taking the <i>same</i> lock on read would work, but it makes one slow write transaction block many unrelated reads — bad for response times and operability.',
        'So most databases instead remember <b>both the old committed value and the new, not-yet-committed value</b>. Readers simply get the old value until the write commits, then switch over. A few databases (notably IBM DB2 and SQL Server with <code>read_committed_snapshot=off</code>) still use read locks instead.',
      ],
      metrics: { x: '—', dirty: 'no' },
      good: ['dirty'],
      scene: {
        groups: {
          obj: { x: 0, y: 2, cw: 11, ch: 2.6, dir: 'col', gap: 0.4, label: 'Object (while Txn A writes)', cells: [{ t: 'old committed value', tone: 'green', mark: 'hit' }, { t: 'new value (uncommitted)', tone: 'amber' }] },
        },
        nodes: {
          reader: { kind: 'app', x: 18, y: 4, label: 'Other readers', tags: [{ text: 'see old value', tone: 'green' }] },
        },
        links: { r: { from: 'reader', to: 'obj.0' } },
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: read committed',
      body: ['Read committed is the default in Oracle 11g, PostgreSQL, SQL Server 2012 and many others. It is a solid baseline — but it leaves other anomalies unprotected.'],
      metrics: { x: 44, dirty: 'no' },
      good: ['x', 'dirty'],
      compare: {
        head: ['Guarantee', 'Prevents', 'Typical mechanism'],
        rows: [
          ['No dirty reads', 'Seeing uncommitted writes', 'Old/new value pair per object'],
          ['No dirty writes', 'Overwriting uncommitted writes', 'Row-level write lock'],
          ['Not covered', 'Lost updates, read skew, write skew', 'Needs snapshot isolation or serializable'],
        ],
      },
      quiz: {
        q: 'Why don’t most databases use a read lock to prevent dirty reads?',
        options: [
          'Read locks are not supported by SQL',
          'One slow writer would then block every reader of that object, hurting response times',
          'Read locks cannot be released automatically',
          'It would allow dirty writes instead',
        ],
        answer: 1,
        explain: 'Requiring readers to acquire the write lock (even briefly) means a long-running write transaction can stall many unrelated read-only transactions — so most databases keep an old/new value pair instead.',
      },
      scene: {
        groups: {
          guarantees: { x: 0, y: 1, cw: 15, ch: 2.6, dir: 'col', gap: 0.4, label: 'Read committed guarantees', cells: [
            { t: 'No dirty reads', tone: 'green', mark: 'hit' },
            { t: 'No dirty writes', tone: 'green', mark: 'hit' },
            { t: 'Lost updates? not covered', tone: 'red' },
          ] },
        },
      },
    },
  ],
};

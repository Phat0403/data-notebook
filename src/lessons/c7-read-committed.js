// Chapter 7 · Weak isolation levels: Read committed (pp. 224–228, Figures 7-4, 7-5)
export default {
  id: 'c7-read-committed',
  chapter: 7,
  order: 3,
  title: 'Read Committed',
  summary: 'A common default: no dirty reads, no dirty writes — and how databases implement it.',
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
        'A checkout changes a price from $2 to $3 and pauses before commit. Can a customer see $3? Can a second clerk overwrite it? Those are separate questions about <b>reads</b> and <b>writes</b>.',
        '<span class="term">Serializable</span> isolation requires an outcome consistent with some serial order. Weaker levels can reduce waiting or retries by ruling out only certain races. A passing test may simply miss the dangerous timing.',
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
        notes: [{ x: 24, y: 7, w: 10, text: 'Check shared rows and search conditions.', tone: 'violet' }],
      },
    },
    {
      short: 'Two guarantees',
      tag: 'solution',
      title: 'Read committed makes two promises',
      body: [
        'Under <span class="term">read committed</span>, another transaction cannot read your uncommitted changes (a dirty read) or overwrite them (a dirty write). You can still read your own earlier writes.',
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
        'In this versioned implementation, User 2 gets 2 while User 1 is still working. A new query after commit gets 3. Both reads are clean, even though the value changed.',
        'If User 1 aborted, a customer who saw $3 before commit might already have paid the wrong price. Rolling back the database would not undo that decision.',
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
            { msg: 'commit', lane: 'u1', to: 'db', t: 3.8, t2: 4.5 },
            { op: 'x = 3', lane: 'db', t: 5.6, tone: 'violet' },
            { msg: 'get x', lane: 'u2', to: 'db', t: 6.4, t2: 7.1 },
            { msg: '3', lane: 'db', to: 'u2', t: 7.6, t2: 8.3, tone: 'green' },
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
        'Bob overwrites Alice’s uncommitted listing. Alice then overwrites Bob’s uncommitted invoice. With write locks Bob must wait at the listing, so the two rows cannot end up with different winners. That alone does not stop a later sale from overwriting a completed one.',
      ],
      metrics: { x: '—', dirty: 'mixed' },
      bad: ['dirty'],
      scene: {
        timeline: {
          w: 38, span: [0, 10], lanes: [{ id: 'alice', label: 'Alice', kind: 'app', tone: 'violet' }, { id: 'listings', label: 'listings', kind: 'table' }, { id: 'invoices', label: 'invoices', kind: 'table' }, { id: 'bob', label: 'Bob', kind: 'app', tone: 'teal' }],
          items: [
            { op: 'listing: Alice', lane: 'alice', t: 0.6 },
            { op: 'listing: Bob', lane: 'bob', t: 2.0, tone: 'teal' },
            { op: 'invoice: Bob', lane: 'bob', t: 4.0, tone: 'teal' },
            { op: 'invoice: Alice', lane: 'alice', t: 5.6, tone: 'violet' },
            { op: 'commit', lane: 'bob', t: 7.0, tone: 'teal' },
            { op: 'commit', lane: 'alice', t: 8.2, tone: 'violet' },
            { op: 'buyer = Bob', lane: 'listings', t: 9.0, tone: 'teal' },
            { op: 'bill = Alice', lane: 'invoices', t: 9.6, tone: 'violet' },
          ],
        },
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
        'A common defense against dirty writes uses <b>row-level locks</b>: a transaction must acquire a lock on an object before writing it, and hold the lock until commit or abort. If another transaction wants the same object, it waits.',
        'For dirty reads, briefly taking the <i>same</i> lock on read would work, but it makes one slow write transaction block many unrelated reads — bad for response times and operability.',
        'A versioned engine can instead return the <b>previous committed value</b> while the writer works. With a fresh snapshot per statement, the next query can see a new commit. Waiting and reading an older version both meet the guarantee.',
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
      body: ['Read committed rules out dirty reads and dirty writes. It does not guarantee that two statements share a snapshot or that an earlier read is still valid when you write.'],
      metrics: { x: 44, dirty: 'no' },
      good: ['x', 'dirty'],
      compare: {
        head: ['Guarantee', 'Prevents', 'Typical mechanism'],
        rows: [
          ['No dirty reads', 'Seeing uncommitted writes', 'Old committed value, until the writer commits'],
          ['No dirty writes', 'Overwriting uncommitted writes', 'Row-level write lock, held until commit or abort'],
          ['Lost updates', 'Not stopped. A later committed write can still clobber', 'Atomic op, explicit lock, or a database that detects it'],
          ['Read skew', 'Not stopped. Two committed values from different times', 'Snapshot isolation'],
          ['Write skew', 'Not stopped. Each transaction writes a different row', 'Serializable, or protect the specific rule explicitly'],
        ],
      },
      quiz: {
        q: 'Why might an engine keep old versions instead of making readers acquire a lock that conflicts with a writer?',
        options: [
          'Read locks are not supported by SQL',
          'One slow writer would then block every reader of that object, hurting response times',
          'Read locks cannot be released automatically',
          'It would allow dirty writes instead',
        ],
        answer: 1,
        explain: 'A shared read lock conflicts with the writer’s exclusive lock. A versioned reader can use an older committed value instead of waiting for the writer.',
      },
      scene: {
        groups: {
          guarantees: { x: 0, y: 1, cw: 15, ch: 2.6, dir: 'col', gap: 0.4, label: 'Read committed guarantees', cells: [
            { t: 'Stops dirty reads', tone: 'green', mark: 'hit' },
            { t: 'Stops dirty writes', tone: 'green', mark: 'hit' },
            { t: 'Lost update: still open', tone: 'red' },
            { t: 'Read skew: still open', tone: 'amber' },
            { t: 'Write skew: still open', tone: 'red' },
          ] },
        },
      },
    },
  ],
};

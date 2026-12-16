// Use case · Seat booking without double-booking
const db = (o = {}) => ({ kind: 'db', x: 14, y: 6, label: 'Database', ...o });

export default {
  id: 'u-booking',
  chapter: 'U',
  order: 2,
  title: 'Booking Seats Without Double-Booking',
  summary: 'Two fans click the last seat at the same moment. Find the anomaly, then pick the cheapest guarantee that prevents it.',
  minutes: 13,
  level: 'advanced',
  pages: '',
  builds: [7, 8, 9],
  legend: ['write', 'read', 'fail'],
  metrics: [
    { id: 'iso', label: 'Isolation', icon: 'Lock' },
    { id: 'sold', label: 'Bookings for 14C', icon: 'Ticket' },
  ],
  goals: [
    { text: 'Recognise check-then-write as write skew (Ch 7)', step: 2 },
    { text: 'Fix it with a uniqueness constraint or a lock (Ch 7)', step: 4 },
    { text: 'Choose serializable isolation and know its cost (Ch 7)', step: 5 },
    { text: 'Holds with expiry need fencing tokens (Ch 8)', step: 7 },
    { text: 'Uniqueness across partitions needs consensus (Ch 9)', step: 8 },
  ],
  steps: [
    {
      short: 'The flow',
      tag: 'case',
      title: 'Check the seat, then book it',
      body: [
        'The booking endpoint runs: <code>SELECT … WHERE seat = 14C AND show = 7</code>; if no booking exists, <code>INSERT</code> one. Both statements sit in one transaction.',
        'Default isolation in many databases is read committed or snapshot isolation. Is that enough?',
      ],
      metrics: { iso: 'snapshot', sold: 0 },
      scene: {
        nodes: {
          a: { kind: 'user', x: 0, y: 1, label: 'Fan A' }, b: { kind: 'user', x: 0, y: 11, label: 'Fan B' },
          db: db(),
        },
        groups: { seats: { x: 23, y: 4, label: 'show 7, row 14', cells: ['A', 'B', { t: 'C', tone: 'green', mark: 'new', sub: 'last seat' }, 'D'].map((c) => (typeof c === 'string' ? { t: c, tone: 'gray', mark: 'dead' } : c)) } },
        links: { la: { from: 'a', to: 'db' }, lb: { from: 'b', to: 'db' } },
        flows: [{ link: 'la', kind: 'read', bounce: true, backKind: 'res' }, { link: 'lb', kind: 'read', bounce: true, backKind: 'res' }],
      },
    },
    {
      short: 'Write skew',
      tag: 'problem',
      title: 'Both see “free”, both insert',
      body: [
        'Under snapshot isolation each transaction reads its own consistent snapshot: both see no booking for 14C. Each inserts a <b>different row</b>, so there is no write–write conflict to detect.',
        'Both commit. The seat is sold twice. This is <span class="term">write skew</span> with a phantom — the same shape as Chapter 7’s doctors-on-call example.',
      ],
      metrics: { iso: 'snapshot', sold: 2 },
      bad: ['sold'],
      scene: {
        timeline: {
          w: 36, span: [0, 10],
          lanes: [{ id: 'a', label: 'Txn A', kind: 'user' }, { id: 'db', label: 'Database', kind: 'db' }, { id: 'b', label: 'Txn B', kind: 'user' }],
          items: [
            { msg: 'SELECT 14C', lane: 'a', to: 'db', t: 0.5, t2: 1.5, tone: 'blue' },
            { msg: 'SELECT 14C', lane: 'b', to: 'db', t: 0.8, t2: 1.8, tone: 'blue' },
            { msg: 'none', lane: 'db', to: 'a', t: 2, t2: 3, tone: 'green' },
            { msg: 'none', lane: 'db', to: 'b', t: 2.2, t2: 3.2, tone: 'green' },
            { msg: 'INSERT A', lane: 'a', to: 'db', t: 4, t2: 5, tone: 'orange' },
            { msg: 'INSERT B', lane: 'b', to: 'db', t: 4.3, t2: 5.3, tone: 'orange' },
            { op: 'two bookings for 14C', lane: 'db', t: 7.5, tone: 'red' },
          ],
        },
      },
    },
    {
      short: 'Why missed',
      tag: 'insight',
      title: 'Why snapshot isolation misses it',
      body: [
        'Snapshot isolation prevents dirty reads, read skew and (with detection) lost updates on the <b>same row</b>. Here the conflict is on a row that <b>did not exist yet</b> — a phantom.',
        'The premise of the write (“the seat is free”) became false before commit, and nothing checked it again.',
      ],
      metrics: { iso: 'snapshot', sold: 2 },
      bad: ['sold'],
      scene: {
        nodes: {
          prem: { kind: 'file', icon: 'Eye', x: 0, y: 5, label: 'Premise read', sub: '“14C has no booking”' },
          wa: { kind: 'file', icon: 'Pencil', tone: 'orange', x: 14, y: 1, label: 'Insert row A' },
          wb: { kind: 'file', icon: 'Pencil', tone: 'orange', x: 14, y: 10, label: 'Insert row B' },
        },
        links: { a: { from: 'prem', to: 'wa' }, b: { from: 'prem', to: 'wb' } },
        notes: [{ x: 22, y: 4, w: 11, text: 'Different rows → no write–write conflict → no abort.', tone: 'red' }],
      },
    },
    {
      short: 'Constraint',
      tag: 'solution',
      title: 'Cheapest fix: a uniqueness constraint',
      body: [
        'Add <code>UNIQUE(show_id, seat)</code>. Now the second insert violates the constraint and its transaction aborts; the app tells Fan B the seat is gone.',
        'Alternatively, <b>materialize the conflict</b>: pre-create one row per seat and <code>SELECT … FOR UPDATE</code> it, so both transactions contend for the same row lock.',
      ],
      changes: ['+ UNIQUE(show_id, seat)', '~ Second insert aborts'],
      metrics: { iso: 'snapshot + constraint', sold: 1 },
      good: ['sold'],
      scene: {
        timeline: {
          w: 36, span: [0, 10],
          lanes: [{ id: 'a', label: 'Txn A', kind: 'user' }, { id: 'db', label: 'Database', kind: 'db' }, { id: 'b', label: 'Txn B', kind: 'user' }],
          items: [
            { msg: 'INSERT A', lane: 'a', to: 'db', t: 1, t2: 2, tone: 'orange' },
            { msg: 'INSERT B', lane: 'b', to: 'db', t: 1.3, t2: 2.3, tone: 'orange' },
            { op: 'A commits', lane: 'a', t: 4, tone: 'green' },
            { msg: 'unique violation', lane: 'db', to: 'b', t: 4.5, t2: 5.8, tone: 'red' },
            { op: 'B aborts → retry another seat', lane: 'b', t: 7.5, tone: 'red' },
          ],
        },
      },
    },
    {
      short: 'Serializable',
      tag: 'tradeoff',
      title: 'General fix: serializable isolation',
      body: [
        'Rules like “at most 2 seats per customer” cannot be a simple constraint. Use <span class="term">serializable</span> isolation and let the database prevent all such anomalies:',
        '<b>2PL</b> with predicate or index-range locks blocks B until A commits — safe, but slower under contention. <b>SSI</b> lets both run and aborts one at commit when it detects a stale premise — great when conflicts are rare. <b>Serial execution</b> (stored procedures on one thread per partition) works if each transaction is tiny.',
      ],
      metrics: { iso: 'serializable', sold: 1 },
      good: ['sold'],
      compare: {
        head: ['Method', 'Under contention'],
        rows: [['2PL', 'Blocks, waits, deadlocks'], ['SSI', 'Aborts & retries'], ['Serial', 'Queue on one core']],
      },
      scene: {
        nodes: {
          l: { kind: 'lock', x: 0, y: 4, label: '2PL', sub: 'pessimistic' },
          s: { kind: 'server', icon: 'Eye', tone: 'teal', x: 12, y: 4, label: 'SSI', sub: 'optimistic' },
          q: { kind: 'cpu', x: 24, y: 4, label: 'Serial', sub: 'one thread' },
        },
      },
    },
    {
      short: 'Holds',
      tag: 'case',
      title: 'New feature: hold a seat for 10 minutes',
      body: [
        'Checkout takes time, so the product team wants to <b>hold</b> a seat while the fan pays. A lock service grants a lease on 14C that expires after 10 minutes.',
        'Sounds simple — but Chapter 8 warns: a process can pause (GC, VM migration) for longer than its lease without knowing.',
      ],
      metrics: { iso: 'serializable', sold: 0 },
      scene: {
        nodes: {
          a: { kind: 'worker', x: 0, y: 1, label: 'Checkout A' },
          b: { kind: 'worker', x: 0, y: 11, label: 'Checkout B' },
          lock: { kind: 'coord', x: 13, y: 6, label: 'Lock service', sub: 'lease: 10 min' },
          db: db({ x: 26, y: 6 }),
        },
        links: { la: { from: 'a', to: 'lock', label: 'hold 14C' }, w: { from: 'a', to: 'db', curve: -0.2, dash: true } },
        flows: [{ link: 'la', kind: 'req', bounce: true }],
      },
    },
    {
      short: 'Fencing',
      tag: 'solution',
      title: 'A paused holder must be fenced',
      body: [
        'Checkout A gets the lease (token 33), then pauses. The lease expires; B gets it (token 34) and books the seat. A wakes up, still believes it holds the seat, and writes.',
        'Fix: every write carries the lease’s <span class="term">fencing token</span>, and the database rejects any token lower than one it has already seen. A’s write with 33 is refused.',
      ],
      changes: ['+ Monotonic fencing token per lease', '+ Storage rejects old tokens'],
      metrics: { iso: 'serializable', sold: 1 },
      good: ['sold'],
      scene: {
        timeline: {
          w: 38, span: [0, 12],
          lanes: [{ id: 'a', label: 'Checkout A', kind: 'worker' }, { id: 'l', label: 'Lock service', kind: 'coord' }, { id: 'db', label: 'Database', kind: 'db' }, { id: 'b', label: 'Checkout B', kind: 'worker' }],
          items: [
            { msg: 'lease, token 33', lane: 'l', to: 'a', t: 0.3, t2: 1.3, tone: 'blue' },
            { bar: 'GC pause', lane: 'a', t: 1.5, t2: 8, tone: 'red' },
            { mark: 'lease expires', t: 4 },
            { msg: 'lease, token 34', lane: 'l', to: 'b', t: 4.3, t2: 5.3, tone: 'green' },
            { msg: 'book, 34', lane: 'b', to: 'db', t: 5.8, t2: 7, tone: 'green' },
            { msg: 'book, 33', lane: 'a', to: 'db', t: 8.5, t2: 9.8, tone: 'red' },
            { op: 'reject: 33 < 34', lane: 'db', t: 11, tone: 'red' },
          ],
        },
      },
    },
    {
      short: 'Scale out',
      tag: 'tradeoff',
      title: 'Sharded across regions? Now it is consensus',
      body: [
        'A single database enforces uniqueness easily. If bookings for one show can be accepted by several leaders (multi-leader or leaderless replication), two regions can both accept 14C and only discover the conflict later.',
        'A uniqueness constraint needs a <b>linearizable</b> decision: route each show to one leader (partition by show id) or use a consensus-based store. That is Chapter 9’s point — uniqueness is equivalent to consensus, and it costs availability during a network partition (CAP).',
      ],
      metrics: { iso: 'linearizable per show', sold: 1 },
      scene: {
        zones: [{ x: -2, y: -2, w: 14, h: 18, label: 'EU', tone: 'blue' }, { x: 22, y: -2, w: 14, h: 18, label: 'US', tone: 'teal' }],
        nodes: {
          eu: { kind: 'db', x: 5, y: 7, label: 'Leader for shows 1–500' },
          us: { kind: 'db', x: 29, y: 7, label: 'Leader for shows 501–999' },
          fa: { kind: 'user', x: 5, y: 0, label: 'Fan in Paris' },
          fb: { kind: 'user', x: 29, y: 0, label: 'Fan in NYC' },
        },
        links: { a: { from: 'fa', to: 'eu' }, b: { from: 'fb', to: 'eu', curve: -0.15, label: 'show 7 → EU' } },
        flows: [{ link: 'a', kind: 'write', rate: 0.6 }, { link: 'b', kind: 'slow', rate: 0.4 }],
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: match the guarantee to the invariant',
      body: ['Name the invariant (“one booking per seat”), then pick the cheapest mechanism that enforces it.'],
      compare: {
        head: ['Invariant', 'Mechanism', 'From'],
        rows: [
          ['One booking per seat', 'Unique constraint / FOR UPDATE on seat row', 'Ch 7'],
          ['Complex rule (≤ 2 per fan)', 'Serializable: 2PL, SSI or serial', 'Ch 7'],
          ['Time-limited hold', 'Lease + fencing token', 'Ch 8'],
          ['Uniqueness across leaders', 'Single leader per key / consensus', 'Ch 9'],
        ],
      },
      quiz: {
        q: 'Under snapshot isolation, two transactions both check that 14C is free and each inserts its own booking row. Why does neither abort?',
        options: ['They wrote different rows, so there is no write–write conflict to detect', 'Snapshot isolation allows dirty writes', 'The database crashed'],
        answer: 0,
        explain: 'This is write skew via a phantom: each transaction’s premise was invalidated by a row that didn’t exist when it read. Only serializable isolation, a constraint or a materialized lock row catches it.',
      },
      metrics: { sold: 1 },
      good: ['sold'],
      scene: {
        nodes: {
          c: { kind: 'table', icon: 'Key', x: 0, y: 4, label: 'Unique constraint' },
          s: { kind: 'lock', x: 11, y: 4, label: 'Serializable' },
          f: { kind: 'coord', x: 22, y: 4, label: 'Fencing token' },
          k: { kind: 'coord', icon: 'Vote', x: 33, y: 4, label: 'Consensus' },
        },
      },
    },
  ],
};

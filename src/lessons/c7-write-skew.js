// Chapter 7 · Preventing write skew and phantoms (pp. 237–242)
export default {
  id: 'c7-write-skew',
  chapter: 7,
  order: 6,
  title: 'Write Skew and Phantoms',
  summary: 'A subtler race than lost updates: two transactions read the same data and each writes a different object.',
  minutes: 14,
  level: 'advanced',
  pages: '237–242',
  covers: ['Preventing write skew and phantoms'],
  legend: ['write', 'read'],
  metrics: [
    { id: 'oncall', label: 'Doctors on call', icon: 'UserCog' },
  ],
  goals: [
    { text: 'Write skew: two doctors both go off-call (Figure 7-8)', step: 1 },
    { text: 'Why write skew is a generalization of lost update, and why typical fixes don’t help', step: 2 },
    { text: 'More examples: meeting rooms, usernames, double-spending', step: 3 },
    { text: 'Phantoms: a write changes the result of another transaction’s search query', step: 5 },
    { text: 'Materializing conflicts as a last-resort fix', step: 6 },
  ],
  steps: [
    {
      short: 'Doctors on call',
      tag: 'problem',
      title: 'Figure 7-8: two doctors, one rule, zero doctors left',
      body: [
        'A hospital rule: at least one doctor must stay on call per shift. Alice and Bob are both on call and both feel unwell, so both check “are ≥2 of us on call?”, each see <b>2</b>, and each goes off-call.',
        'Both run under snapshot isolation, both see the pre-change count of 2, both commit — and now <b>zero</b> doctors are on call. The requirement is violated even though each transaction looked correct in isolation.',
      ],
      metrics: { oncall: 0 },
      bad: ['oncall'],
      scene: {
        timeline: {
          w: 50, span: [0, 10],
          lanes: [{ id: 'alice', label: 'Alice', kind: 'user', tone: 'blue' }, { id: 'tbl', label: 'doctors table', kind: 'table' }, { id: 'bob', label: 'Bob', kind: 'user', tone: 'orange' }],
          items: [
            { msg: 'count on_call', lane: 'alice', to: 'tbl', t: 0.1, t2: 0.8 },
            { msg: '2', lane: 'tbl', to: 'alice', t: 1.7, t2: 2.4, tone: 'green' },
            { msg: 'count on_call', lane: 'bob', to: 'tbl', t: 0.1, t2: 0.8 },
            { msg: '2', lane: 'tbl', to: 'bob', t: 1.7, t2: 2.4, tone: 'green' },
            { msg: 'Alice off_call', lane: 'alice', to: 'tbl', t: 3.4, t2: 4.1 },
            { msg: 'Bob off_call', lane: 'bob', to: 'tbl', t: 3.4, t2: 4.1 },
            { op: 'commit both', lane: 'tbl', t: 5, tone: 'violet' },
            { op: '0 doctors on call!', lane: 'tbl', t: 8, tone: 'red' },
          ],
        },
      },
    },
    {
      short: 'Write skew',
      tag: 'insight',
      title: 'Why this isn’t a dirty write or a lost update',
      body: [
        'This is called <span class="term">write skew</span>: it is <i>not</i> a dirty write (each writes a different row — Alice’s own record vs. Bob’s own record) and <i>not</i> a lost update (no write clobbers another). Run sequentially, the second doctor would have been blocked; only the concurrency makes it a bug.',
        'Think of write skew as a generalization of lost update: both transactions read the same objects, then each updates <i>some</i> of them (possibly different objects per transaction). When they update the <i>same</i> object, you get the familiar dirty write / lost update instead.',
        'Unfortunately the usual fixes are weaker here: atomic single-object ops don’t help (multiple objects are involved), and the automatic lost-update detection in PostgreSQL repeatable read, Oracle serializable or SQL Server snapshot isolation does <b>not</b> catch write skew. Multi-object constraints could help, but most databases don’t support them directly. The best fallback short of true serializability is to <code>SELECT … FOR UPDATE</code> the rows the decision depends on.',
      ],
      metrics: { oncall: 0 },
      bad: ['oncall'],
      scene: {
        groups: {
          compare: { x: 0, y: 1, cw: 14, ch: 2.6, dir: 'col', gap: 0.4, label: 'Same object vs. different objects', cells: [
            { t: 'Same object → dirty write / lost update', tone: 'amber' },
            { t: 'Different objects → write skew', tone: 'red', mark: 'hit' },
          ] },
        },
      },
    },
    {
      short: 'More examples',
      tag: 'case',
      title: 'Write skew shows up everywhere once you look',
      body: [
        '<b>Meeting rooms:</b> check for overlapping bookings, then insert a new one if none found — two concurrent bookers can both pass the check and double-book the room.',
        '<b>Multiplayer games:</b> a per-figure lock (Example 7-1) stops two players moving the <i>same</i> figure, but not two different figures onto the same board square.',
        '<b>Claiming a username:</b> two signups check the name is free, then both create the account — luckily a <b>unique constraint</b> solves this one cleanly.',
        '<b>Double-spending:</b> insert a tentative spend, sum all items, check the total stays non-negative — two concurrent spends can each pass the check and together drive the balance negative.',
      ],
      metrics: { oncall: '—' },
      scene: {
        groups: {
          examples: { x: 0, y: 1, cw: 15, ch: 2.6, dir: 'col', gap: 0.4, label: 'Pattern: check, then write', cells: [
            { t: 'Room booking: check overlap → insert', tone: 'violet' },
            { t: 'Game move: check rules → update position', tone: 'violet' },
            { t: 'Username: check free → create', tone: 'green', mark: 'hit' },
            { t: 'Spending: check balance ≥ 0 → insert spend', tone: 'red' },
          ] },
        },
        notes: [{ x: 17, y: 4, w: 10, text: 'Unique constraint fixes usernames; the rest need serializable isolation or a lock.', tone: 'green' }],
      },
    },
    {
      short: 'The pattern',
      tag: 'insight',
      title: 'The recurring shape of these bugs',
      body: [
        'All of these follow the same steps: (1) a <code>SELECT</code> checks whether some condition holds by matching rows; (2) the app decides whether to proceed based on the result; (3) if yes, it writes and commits; (4) re-running the same <code>SELECT</code> now would return a <b>different</b> result, because step 3’s write changed the matching rows.',
        'In the doctors example, the modified row (Alice’s) was one of the rows the <code>SELECT</code> returned, so locking those rows with <code>FOR UPDATE</code> works. The other examples are different: they check for the <i>absence</i> of matching rows, and the write <i>adds</i> one. With zero matching rows, there is nothing for <code>FOR UPDATE</code> to lock.',
      ],
      metrics: { oncall: '—' },
      scene: {
        groups: {
          steps: { x: 0, y: 1, cw: 20, ch: 2.6, dir: 'col', gap: 0.35, label: 'The four-step pattern', cells: [
            { t: '1. SELECT checks a condition', tone: 'gray' },
            { t: '2. App decides to proceed', tone: 'gray' },
            { t: '3. Write + commit', tone: 'amber' },
            { t: '4. Same SELECT now returns something else', tone: 'red', mark: 'hit' },
          ] },
        },
      },
    },
    {
      short: 'Phantoms',
      tag: 'problem',
      title: 'Phantoms: locking what doesn’t exist yet',
      body: [
        'When one transaction’s write changes the result of another transaction’s search query, that effect is called a <span class="term">phantom</span>. Snapshot isolation avoids phantoms for read-only queries — but in read-write transactions like the ones above, phantoms are exactly what produces write skew.',
        'The crux: you cannot lock a row that doesn’t exist yet. A booking for noon–1pm that hasn’t been inserted is invisible to <code>SELECT … FOR UPDATE</code> until it’s too late.',
      ],
      metrics: { oncall: '—' },
      scene: {
        nodes: {
          q: { kind: 'app', x: 0, y: 6, label: 'SELECT bookings WHERE room=123 ∧ noon–1pm' },
          empty: { kind: 'table', x: 18, y: 6, label: '0 matching rows', tags: [{ text: 'nothing to lock', tone: 'red' }] },
        },
        links: { a: { from: 'q', to: 'empty' } },
        flows: [{ link: 'a', kind: 'read' }],
      },
    },
    {
      short: 'Materializing',
      tag: 'technique',
      title: 'Materializing conflicts',
      body: [
        'If the problem is "no row exists to lock," you can artificially create one. For room bookings: pre-generate a row for every (room, 15-minute slot) combination for the next six months. A booking transaction then locks the relevant rows with <code>FOR UPDATE</code> <i>before</i> checking for overlaps and inserting — turning the phantom into an ordinary lock conflict.',
        'This technique, <span class="term">materializing conflicts</span>, is hard to get right and lets concurrency-control plumbing leak into the data model. The book treats it as a last resort, preferring serializable isolation wherever possible.',
      ],
      metrics: { oncall: '—' },
      scene: {
        groups: {
          slots: { x: 0, y: 1, cw: 3, ch: 1.8, gap: 0.25, label: 'Pre-created lock rows: room 123 × 15-min slots', cells: [
            '11:45', { t: '12:00', tone: 'amber', mark: 'hit' }, { t: '12:15', tone: 'amber', mark: 'hit' }, { t: '12:30', tone: 'amber', mark: 'hit' }, { t: '12:45', tone: 'amber', mark: 'hit' }, '13:00',
          ].map((c) => (typeof c === 'string' ? { t: c, tone: 'gray' } : c)) },
        },
        notes: [{ x: 0, y: 7, w: 24, text: 'Lock these rows first, then check overlaps and insert the real booking.', tone: 'violet' }],
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: write skew and phantoms',
      body: ['Write skew is subtler than lost updates: different transactions update different objects after reading the same data. Only serializable isolation reliably prevents it in general.'],
      metrics: { oncall: 2 },
      good: ['oncall'],
      compare: {
        head: ['Anomaly', 'Objects touched', 'Typical mitigation'],
        rows: [
          ['Dirty write / lost update', 'Same object', 'Lock, atomic op, or auto-detect'],
          ['Write skew', 'Different objects, shared precondition', 'FOR UPDATE on the read rows, or serializable isolation'],
          ['Phantom-driven write skew', 'A row that doesn’t exist yet', 'Materialize conflicts, or serializable isolation'],
        ],
      },
      quiz: {
        q: 'Why can’t SELECT … FOR UPDATE prevent the meeting-room double-booking on its own?',
        options: [
          'FOR UPDATE only works on primary keys',
          'The initial query finds zero matching rows, so there is nothing to attach a lock to',
          'FOR UPDATE is not supported for SELECT COUNT queries',
          'The booking table has no indexes',
        ],
        answer: 1,
        explain: 'The check looks for overlapping bookings and finds none — a phantom. With no matching rows, FOR UPDATE has nothing to lock, so a concurrent transaction can insert a conflicting booking.',
      },
      scene: {
        nodes: {
          alice: { kind: 'user', x: 0, y: 2, label: 'Alice', tone: 'violet' },
          bob: { kind: 'user', x: 0, y: 12, label: 'Bob', tone: 'teal' },
          oncall: { kind: 'table', x: 14, y: 7, label: '2 doctors on call', tags: [{ text: 'shared precondition', tone: 'amber' }] },
        },
        links: { a: { from: 'alice', to: 'oncall' }, b: { from: 'bob', to: 'oncall' } },
        notes: [{ x: 24, y: 7, w: 11, text: 'Both read the same fact, then each writes a different row.', tone: 'red' }],
      },
    },
  ],
};

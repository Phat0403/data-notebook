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
        'A hospital needs at least one doctor on call. Alice and Bob are the only two on duty. Each asks to leave. Each transaction counts two doctors, so each decides it is safe to leave.',
        'Both run under snapshot isolation, both see the pre-change count of 2, both commit — and now <b>zero</b> doctors are on call. The requirement is violated even though each transaction looked correct in isolation.',
      ],
      metrics: { oncall: 0 },
      bad: ['oncall'],
      scene: {
        timeline: {
          w: 50, span: [0, 10],
          lanes: [{ id: 'alice', label: 'Alice', kind: 'user', tone: 'blue' }, { id: 'tbl', label: 'doctors table', kind: 'table' }, { id: 'bob', label: 'Bob', kind: 'user', tone: 'orange' }],
          items: [
            { msg: 'count on_call', lane: 'alice', to: 'tbl', t: 0.2, t2: 0.9 },
            { msg: '2', lane: 'tbl', to: 'alice', t: 1.3, t2: 2.0, tone: 'green' },
            { msg: 'count on_call', lane: 'bob', to: 'tbl', t: 2.4, t2: 3.1 },
            { msg: '2', lane: 'tbl', to: 'bob', t: 3.5, t2: 4.2, tone: 'green' },
            { msg: 'Alice off', lane: 'alice', to: 'tbl', t: 4.8, t2: 5.5 },
            { op: 'commit', lane: 'alice', t: 6.2, tone: 'blue' },
            { msg: 'Bob off', lane: 'bob', to: 'tbl', t: 6.8, t2: 7.5 },
            { op: 'commit', lane: 'bob', t: 8.2, tone: 'orange' },
            { op: '0 on call', lane: 'tbl', t: 9.2, tone: 'red' },
          ],
        },
      },
    },
    {
      short: 'Write skew',
      tag: 'insight',
      title: 'Why this isn’t a dirty write or a lost update',
      body: [
        'This is <span class="term">write skew</span>. Alice and Bob both read both rows, but Alice writes only her own row and Bob writes only his. Neither overwrites the other’s work. Both updates survive.',
        'Try either serial order. If Alice leaves first, Bob must count one doctor and stay. Reverse the order and Alice must stay. No serial order explains zero doctors.',
        'A same-row conflict check cannot catch this. Either use serializable transactions or lock <b>all</b> on-call rows for the shift with <code>SELECT … FOR UPDATE</code> before counting them. Count the locked rows in the app, then decide and write in that transaction. Retry if it aborts.',
      ],
      metrics: { oncall: 0 },
      bad: ['oncall'],
      scene: {
        groups: {
          compare: { x: 0, y: 1, cw: 14, ch: 2.6, dir: 'col', gap: 0.4, label: 'Same object vs. different objects', cells: [
            { t: 'Same row: possible overwrite', tone: 'amber' },
            { t: 'Shared rule: possible write skew', tone: 'red', mark: 'hit' },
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
            { t: 'Spending: insert → check balance ≥ 0', tone: 'red' },
          ] },
        },
        notes: [{ x: 17, y: 4, w: 10, text: 'For usernames, let a unique constraint arbitrate concurrent claims.', tone: 'green' }],
      },
    },
    {
      short: 'The pattern',
      tag: 'insight',
      title: 'The recurring shape of these bugs',
      body: [
        'A <code>SELECT</code> checks a condition by matching rows, and the application decides from that result. If it proceeds, it writes and commits. The same <code>SELECT</code> would now match a different set of rows, because that write changed the result.',
        'For doctors, we can lock every row that counted toward the decision. For bookings, the decision depends on an <i>empty</i> result. Even a nonempty ledger can have the same problem: locking existing entries does not lock the next spend.',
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
        'A <span class="term">phantom</span> is a change in which rows satisfy a search condition. A snapshot hides concurrent inserts even if you repeat the query. It does not reserve the empty time slot: both bookers can still act on the same empty result.',
        'A lock on returned rows alone cannot protect a gap. A serializable engine can instead protect the search condition itself or track writes that would have changed its result.',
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
        'Create a row per room and 15-minute slot in advance. At read committed with per-statement snapshots, lock all covered slots in time order with <code>FOR UPDATE</code>. Then check overlaps in a <b>new statement</b> and insert if free. Hold the locks through commit.',
        'This is <span class="term">materializing conflicts</span>. Every booking path must lock the same slots. With a fixed transaction snapshot, waiting on an unchanged lock row does not refresh the view. Instead, update shared slot rows to force a write conflict with retry, or use serializable isolation.',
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
        q: 'Why can’t SELECT … FOR UPDATE prevent the meeting-room double-booking if it locks only rows returned by the overlap query?',
        options: [
          'FOR UPDATE only works on primary keys',
          'The initial query finds zero matching rows, so there is nothing to attach a lock to',
          'FOR UPDATE is not supported for SELECT COUNT queries',
          'The booking table has no indexes',
        ],
        answer: 1,
        explain: 'The check looks for overlapping bookings and finds none. A concurrent insert would change that result. With no matching rows, FOR UPDATE has nothing to lock, so a concurrent transaction can insert a conflicting booking.',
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

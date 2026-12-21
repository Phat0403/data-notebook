// Chapter 8 · Relying on Synchronized Clocks (pp. 282–286)
export default {
  id: 'c8-relying-clocks',
  chapter: 8,
  order: 5,
  title: 'Relying on Synchronized Clocks',
  summary: 'Ordering writes by timestamp can drop the later write. Spanner waits out the clock’s uncertainty first.',
  minutes: 12,
  level: 'advanced',
  pages: '282–286',
  covers: ['Relying on synchronized clocks'],
  legend: ['write', 'repl', 'event'],
  metrics: [
    { id: 'skew', label: 'Clock skew', icon: 'Clock', unit: 'ms' },
    { id: 'outcome', label: 'Write order', icon: 'ListChecks' },
  ],
  goals: [
    { text: 'Last-write-wins orders by timestamp, and can drop a write with no error', step: 2 },
    { text: 'Three ways LWW breaks: silent loss, no causality, tied timestamps', step: 3 },
    { text: 'A clock reading is a confidence range, not a point', step: 4 },
    { text: 'TrueTime returns [earliest, latest], not one number', step: 5 },
    { text: 'Why Spanner delays acknowledgment of a commit', step: 6 },
  ],
  steps: [
    {
      short: 'Who wrote last?',
      tag: 'setup',
      title: 'Can an increment disappear after both writes succeed?',
      body: [
        'A counter changes from 1 to 2. Two replicas send those values to a third node. Should it keep the message that arrived last, the largest timestamp, or the update that depended on the other one?',
        'In this example each origin stamps its write with local wall time. <span class="term">Last write wins (LWW)</span> keeps the greatest timestamp, regardless of arrival order. That rule is a choice, not a requirement of replication.',
      ],
      metrics: { skew: '< 3 ms', outcome: 'by timestamp' },
      scene: {
        nodes: {
          ca: { kind: 'client', x: 0, y: 2, label: 'Client A' },
          cb: { kind: 'client', x: 0, y: 13, label: 'Client B' },
          n1: { kind: 'db', x: 16, y: 2, label: 'Node 1', sub: 'x=1, ts 42.004' },
          n3: { kind: 'db', x: 16, y: 13, label: 'Node 3', sub: 'x=2, ts 42.003' },
          n2: { kind: 'db', x: 32, y: 7, label: 'Node 2', sub: 'merges by timestamp' },
        },
        links: { a: { from: 'ca', to: 'n1' }, b: { from: 'cb', to: 'n3' }, c: { from: 'n1', to: 'n2' }, d: { from: 'n3', to: 'n2' } },
        flows: [{ link: 'c', kind: 'repl' }, { link: 'd', kind: 'repl' }],
      },
    },
    {
      short: 'Figure 8-3',
      tag: 'problem',
      title: 'LWW can pick the wrong winner',
      body: [
        'Client A writes <code>x = 1</code> on node 1, timestamp <b>42.004</b>. That write replicates to node 3. Client B then does <code>x += 1</code> on node 3, so <code>x = 2</code>. Node 3’s clock reads <b>42.003</b>. The skew is under 3 ms, better than you usually get.',
        'Node 2 sees both writes. <b>42.004 > 42.003</b>, so it keeps <code>x = 1</code> and <b>drops <code>x = 2</code></b>. B’s increment happened later. It vanishes with no error.',
        'Tight NTP does not make time-of-day clocks safe for ordering. A packet sent at <b>100 ms</b> on the sender’s clock can arrive when the other clock reads <b>99 ms</b>. It looks as if the packet arrived before it was sent.',
      ],
      callout: { kind: 'warn', text: 'The later write lost. The clocks disagreed by a few milliseconds.' },
      metrics: { skew: '< 3 ms', outcome: 'x=1 kept, x=2 lost' },
      bad: ['outcome'],
      scene: {
        timeline: {
          w: 36, span: [0, 10], axis: 'actual event order →',
          lanes: [{ id: 'n1', label: 'Node 1', kind: 'db' }, { id: 'n3', label: 'Node 3', kind: 'db' }, { id: 'n2', label: 'Node 2', kind: 'db' }],
          items: [
            { op: 'x=1, ts=42.004', lane: 'n1', t: 1, tone: 'blue' },
            { msg: 'replicate x=1', lane: 'n1', to: 'n3', t: 1.5, t2: 3 },
            { op: 'x=2, ts=42.003', lane: 'n3', t: 4, tone: 'green' },
            { msg: 'x=1 (ts 42.004)', lane: 'n1', to: 'n2', t: 6, t2: 8 },
            { msg: 'x=2 (ts 42.003)', lane: 'n3', to: 'n2', t: 6, t2: 8 },
            { note: 'n2 keeps ts 42.004 → wrongly drops x=2', lane: 'n2', t: 8.3 },
          ],
        },
      },
    },
    {
      short: 'Three cracks',
      tag: 'insight',
      title: 'LWW has three fundamental problems',
      body: [
        '<b>Silent data loss.</b> A node with a slow clock cannot overwrite a value from a fast clock until the skew has passed. Writes disappear, and the application gets no error.',
        '<b>Missing dependencies.</b> B read A’s value, so A caused B in the sense that B depended on A. Wall timestamps alone cannot distinguish that from independent writes. Version vectors track these dependencies explicitly.',
        '<b>Ties.</b> Two writes can share a millisecond. A consistent tie-breaker lets replicas agree on a winner, but cannot tell them which write depended on the other.',
      ],
      metrics: { skew: 'any > 0', outcome: 'unreliable' },
      bad: ['outcome'],
      scene: {
        groups: {
          probs: {
            x: 0, y: 0, dir: 'col', cw: 32, ch: 3, label: 'LWW failure modes',
            cells: [
              { t: '1. Lagging clock can’t overwrite → silent drops' },
              { t: '2. No causality: sequential looks like concurrent' },
              { t: '3. Tied timestamps → no evidence of order' },
            ],
            tone: 'red',
          },
        },
      },
    },
    {
      short: 'A range, not a point',
      tag: 'insight',
      title: 'Resolution is not accuracy',
      body: [
        'A reading of 10.400000000 s has nine fractional digits. That tells you the format, not how close it is to real time. Account for uncertainty in the reference, the network path, and drift since the last sync.',
        'Suppose you estimate a 95% chance that the time is between 10.3 and 10.5 s. That is useful for diagnosis, but it is not a guarantee: the true time could still fall outside the range.',
      ],
      metrics: { skew: 'tens of ms (internet)', outcome: 'range, not a point' },
      scene: {
        timeline: {
          w: 30, span: [0, 10], axis: 'confidence interval →',
          lanes: [{ id: 'c', label: 'Clock says', kind: 'clock' }],
          items: [
            { bar: '95% confident: actual time is in here', lane: 'c', t: 3, t2: 7, tone: 'amber' },
            { note: '"10.400 s" looks precise but isn’t', lane: 'c', t: 0.2 },
          ],
        },
      },
    },
    {
      short: 'TrueTime',
      tag: 'technique',
      title: 'Spanner’s TrueTime exposes the uncertainty',
      body: [
        'Spanner needs a stronger contract than a statistical estimate. Under its clock assumptions, <span class="term">TrueTime</span> returns <b>[earliest, latest]</b> containing the actual time of the reading.',
        'The longer a clock runs without a trusted reference, the more drift the interval must allow. GPS and atomic clocks help keep the range narrow. The book reports about <b>7 ms</b> for the deployment it describes, not a fixed delay for every commit.',
      ],
      metrics: { skew: '~7 ms (Spanner)', outcome: '[earliest, latest]' },
      good: ['skew'],
      scene: {
        nodes: {
          gps: { kind: 'cloud', x: 0, y: 2, icon: 'Globe', label: 'GPS / atomic clock', sub: 'per datacenter' },
          tt: { kind: 'clock', x: 16, y: 2, label: 'TrueTime API', sub: '[earliest, latest]' },
        },
        links: { a: { from: 'gps', to: 'tt' } },
        groups: {
          interval: { x: 0, y: 12, label: 'TrueTime.now()', cells: [{ t: 'earliest' }, { t: 'uncertain', tone: 'amber' }, { t: 'latest' }], cw: 6 },
        },
      },
    },
    {
      short: 'Global snapshots',
      tag: 'solution',
      title: 'Using intervals for consistent snapshot order',
      body: [
        'For a snapshot ordered by commit timestamps, if B reads A’s write then B must sort after A. A shared counter could order transactions, but coordinating every increment across datacenters can become a bottleneck.',
        'Suppose A’s time is in [1, 4] and B’s in [6, 9]. Since 4 &lt; 6, B is strictly later. If the ranges touch or overlap, the bounds alone cannot establish strict order. A dependency may still establish it.',
        'For a read-write transaction, Spanner chooses a commit timestamp at least as large as the current upper bound. Before reporting success, it waits until the lower bound of a fresh reading is <b>strictly past that timestamp</b>. This is <span class="term">commit wait</span>. A wider uncertainty range can make the wait longer.',
      ],
      callout: { kind: 'tip', text: 'Commit timestamp 4? A lower bound of 4 is not enough. At 6 the clock check passes. Test the bound, not a fixed sleep.' },
      metrics: { skew: '~7 ms', outcome: 'compare bounds' },
      good: ['outcome'],
      scene: {
        timeline: {
          w: 32, span: [0, 10], axis: 'global time →',
          lanes: [{ id: 'a', label: 'At selection', kind: 'clock' }, { id: 'b', label: 'At recheck', kind: 'clock' }],
          items: [
            { bar: '[1, 4] · choose 4', lane: 'a', t: 1, t2: 4, tone: 'blue' },
            { mark: 'commit timestamp', t: 4 },
            { bar: '[6, 9] · 6 > 4', lane: 'b', t: 6, t2: 9, tone: 'green' },
            { note: 'clock check passes', lane: 'b', t: 6 },
          ],
        },
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: synchronized clocks are risky, usable with care',
      body: ['Raw timestamps can reverse dependencies. Spanner uses bounded uncertainty and waits until the commit timestamp is safely in the past before reporting success.'],
      compare: {
        head: ['Approach', 'What it assumes', 'Failure mode'],
        rows: [
          ['Wall-clock LWW', 'Timestamps order causally', 'Silent data loss, no causality, tie collisions'],
          ['TrueTime / Spanner', 'Valid time bounds, GPS/atomic sync', 'Works, but costs a deliberate wait + hardware'],
          ['Logical clocks (preview)', 'No need to measure real time', 'Event order does not measure elapsed time'],
        ],
      },
      quiz: {
        q: 'Why does Spanner perform a clock check before acknowledging a read-write commit?',
        options: ['To let the garbage collector run', 'So that the chosen commit timestamp is in the past when the client receives success', 'Because the database requires exactly one commit per second'],
        answer: 1,
        explain: 'Once the lower bound exceeds the commit timestamp, real time must also exceed it, provided the bounds hold. A transaction starting after acknowledgment can then choose a later timestamp. There is no universal sleep duration.',
      },
      metrics: { skew: '~7 ms', outcome: 'certain order' },
      scene: {
        nodes: {
          lww: { kind: 'app', x: 0, y: 3, icon: 'CircleX', tone: 'red', label: 'LWW', sub: 'can lose data' },
          tt: { kind: 'app', x: 18, y: 3, icon: 'CircleCheck', tone: 'green', label: 'TrueTime wait', sub: 'certain order' },
        },
      },
    },
  ],
};

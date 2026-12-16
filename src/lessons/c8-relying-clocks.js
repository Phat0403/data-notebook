// Chapter 8 · Relying on Synchronized Clocks (pp. 282–286)
export default {
  id: 'c8-relying-clocks',
  chapter: 8,
  order: 5,
  title: 'Relying on Synchronized Clocks',
  summary: 'Timestamp-ordering looks tempting but is dangerous; Spanner makes it work by waiting out the clock’s own uncertainty.',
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
    { text: 'Last-write-wins (LWW) uses timestamps to order writes — and can silently drop data', step: 2 },
    { text: 'Three concrete ways LWW breaks', step: 3 },
    { text: 'A clock reading is really a confidence interval, not a point', step: 4 },
    { text: 'TrueTime: Spanner exposes [earliest, latest] instead of a single value', step: 5 },
    { text: 'Spanner waits out the interval to keep global snapshot order correct', step: 6 },
  ],
  steps: [
    {
      short: 'Who wrote last?',
      tag: 'setup',
      title: 'Ordering writes across nodes is tempting with clocks',
      body: [
        'If two clients write to a distributed database, who got there first? Multi-leader replication tags each write with the time-of-day clock of the node where it originated, then uses <span class="term">last write wins (LWW)</span>: keep the write with the latest timestamp, discard the rest.',
        'This is used in Cassandra and Riak, among others. It sounds reasonable — until clock skew gets involved.',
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
        'Client A writes <code>x = 1</code> on node 1 (timestamp <b>42.004</b>); that write replicates to node 3. Client B then increments <code>x += 1</code> on node 3, giving <code>x = 2</code> — but node 3’s clock reads <b>42.003</b>, slightly behind node 1’s, even though skew is under 3 ms (better sync than you’ll usually get in practice).',
        'When node 2 receives both writes, it compares timestamps: <b>42.004 > 42.003</b>, so it keeps <code>x = 1</code> and <b>drops <code>x = 2</code></b> — even though B’s increment happened unambiguously later. Client B’s update vanishes with no error.',
      ],
      callout: { kind: 'warn', text: 'The write that happened later lost to the write with the earlier clock reading — because the clocks disagreed by just a few milliseconds.' },
      metrics: { skew: '< 3 ms', outcome: 'x=1 kept, x=2 lost' },
      bad: ['outcome'],
      scene: {
        timeline: {
          w: 36, span: [0, 10], axis: 'wall-clock time →',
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
        '1) <b>Silent data loss:</b> a node with a lagging clock can’t overwrite values written by a node with a fast clock until the skew between them has elapsed — causing arbitrary dropped writes with no error.',
        '2) <b>No causality:</b> LWW can’t tell writes that happened in quick sequence (B’s increment truly came after A’s write) from writes that were genuinely concurrent. Version vectors are needed to track causality properly.',
        '3) <b>Identical timestamps:</b> millisecond-resolution clocks can let two nodes generate the same timestamp independently; an extra random tiebreaker is needed, but that can itself violate causality.',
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
              { t: '3. Same millisecond → tiebreaker needed, breaks causality' },
            ],
            tone: 'red',
          },
        },
      },
    },
    {
      short: 'A range, not a point',
      tag: 'insight',
      title: 'A clock reading is a confidence interval',
      body: [
        'Even nanosecond-resolution readings aren’t accurate to that precision: quartz drift alone can be several ms even syncing with a local NTP server every minute. Over the public internet, best accuracy is tens of ms, spiking past 100 ms under congestion.',
        'So a clock reading is better thought of as a <b>range</b>: e.g. "95% confident the time is between 10.3 and 10.5 seconds past the minute". Most APIs (like <code>clock_gettime()</code>) don’t expose this — you just get a number, with no idea whether its real error is 5 ms or 5 years.',
      ],
      metrics: { skew: 'tens of ms (internet)', outcome: 'range, not a point' },
      scene: {
        timeline: {
          w: 30, span: [0, 10], axis: 'confidence interval →',
          lanes: [{ id: 'c', label: 'Clock says', kind: 'clock' }],
          items: [
            { bar: '95% confident: actual time is in here', lane: 'c', t: 3, t2: 7, tone: 'amber' },
            { note: '"10.503 s" looks precise but isn’t', lane: 'c', t: 0.2 },
          ],
        },
      },
    },
    {
      short: 'TrueTime',
      tag: 'technique',
      title: 'Spanner’s TrueTime exposes the uncertainty',
      body: [
        'Google’s <span class="term">TrueTime API</span>, used in Spanner, is an exception: asking it for the time returns <b>[earliest, latest]</b> — the earliest and latest possible timestamp the clock is confident the true time falls within.',
        'Interval width depends on how long it has been since the local quartz last synced with an accurate source. Spanner deploys a GPS receiver or atomic clock in every datacenter, keeping clocks synchronized to within about <b>7 ms</b>.',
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
        '<span class="term">Snapshot isolation</span> needs a monotonically increasing transaction ID so a snapshot can tell which writes are "later" than it. On one node a counter suffices; across many nodes and datacenters, a globally ordered counter needs coordination that becomes a bottleneck.',
        'Spanner’s insight: if two confidence intervals A=[A<sub>earliest</sub>, A<sub>latest</sub>] and B=[B<sub>earliest</sub>, B<sub>latest</sub>] <b>don’t overlap</b> (A<sub>latest</sub> < B<sub>earliest</sub>), then B definitely happened after A — no doubt possible. Only overlapping intervals leave the order unsure.',
        'Spanner therefore <b>deliberately waits out the length of the confidence interval</b> before committing a read-write transaction, guaranteeing any later-reading transaction’s interval won’t overlap. Keeping that wait short requires keeping clock uncertainty small — hence the GPS/atomic clocks. This technique is active research, and not yet common outside Google.',
      ],
      callout: { kind: 'book', text: 'Non-overlapping confidence intervals give certain ordering; overlapping intervals mean "we don’t know" — Spanner’s whole trick is turning that uncertainty into a deliberate wait.' },
      metrics: { skew: '~7 ms', outcome: 'causally ordered' },
      good: ['outcome'],
      scene: {
        timeline: {
          w: 32, span: [0, 10], axis: 'global time →',
          lanes: [{ id: 'a', label: 'Txn A interval', kind: 'clock' }, { id: 'b', label: 'Txn B interval', kind: 'clock' }],
          items: [
            { bar: 'A: [earliest…latest]', lane: 'a', t: 1, t2: 4, tone: 'blue' },
            { bar: 'wait out interval', lane: 'a', t: 4, t2: 5, tone: 'amber' },
            { bar: 'B: [earliest…latest]', lane: 'b', t: 5.5, t2: 8.5, tone: 'green' },
            { note: 'no overlap → B definitely after A', lane: 'b', t: 5.5 },
          ],
        },
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: synchronized clocks are risky, usable with care',
      body: ['LWW silently loses data because it trusts raw timestamps; TrueTime works because it treats a clock reading as an uncertain interval and waits it out.'],
      compare: {
        head: ['Approach', 'What it assumes', 'Failure mode'],
        rows: [
          ['LWW (Cassandra, Riak)', 'Timestamps order causally', 'Silent data loss, no causality, tie collisions'],
          ['TrueTime / Spanner', 'Known confidence interval, GPS/atomic sync', 'Works, but costs a deliberate wait + hardware'],
          ['Logical clocks (preview)', 'No need to measure real time', 'Covered under ordering in Ch. 9'],
        ],
      },
      quiz: {
        q: 'Why does Spanner wait out the length of its TrueTime confidence interval before committing a transaction?',
        options: ['To let the garbage collector run', 'So that any later transaction’s own confidence interval is guaranteed not to overlap with this one, making causal order certain', 'Because the database requires exactly one commit per second'],
        answer: 1,
        explain: 'Two non-overlapping confidence intervals guarantee the order between them. Waiting out the interval before committing ensures a later-reading transaction starts after this one’s interval ends.',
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

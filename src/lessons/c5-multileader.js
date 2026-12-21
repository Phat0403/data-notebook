// Chapter 5 · Multi-leader replication: use cases, write conflicts, topologies (pp. 161–171)
const tl = (lanes, items, extra = {}) => ({ w: 38, span: [0, 10], lanes, items, ...extra });

export default {
  id: 'c5-multileader',
  chapter: 5,
  order: 5,
  title: 'Multi-Leader Replication and Write Conflicts',
  summary: 'Local writes can continue across a network split. Decide which changes can merge and which must go through one authority.',
  minutes: 16,
  level: 'intermediate',
  pages: '161–171',
  covers: ['Use cases for multi-leader replication', 'Handling write conflicts', 'Multi-leader replication topologies'],
  legend: ['write', 'repl', 'event'],
  metrics: [
    { id: 'leaders', label: 'Leaders accepting writes', icon: 'Crown' },
    { id: 'conflicts', label: 'Conflicts need resolving?', icon: 'TriangleAlert' },
  ],
  goals: [
    { text: 'Why allow more than one leader', step: 1 },
    { text: 'Three use cases: datacenters, offline clients, collaborative editing', step: 2 },
    { text: 'Write conflicts: detection and convergence', step: 4 },
    { text: 'Avoidance, custom resolution, automatic resolution', step: 5 },
    { text: 'Conflicts across records and replication topologies', step: 8 },
  ],
  steps: [
    {
      short: 'One leader?',
      tag: 'setup',
      title: 'The single-leader downside: everything funnels through one node',
      body: [
        'The link from Tokyo to London fails. Can a Tokyo editor still rename a page if London owns the only writable copy? A local read replica can show the page but cannot accept the edit.',
        'With <span class="term">multi-leader replication</span>, both sites can accept changes to the same page and forward them to each other. Each leader also follows the other’s changes.',
        'Now both editors can save during the outage. What should the title be when the link recovers?',
      ],
      metrics: { leaders: 1, conflicts: false },
      scene: {
        nodes: {
          u: { kind: 'user', x: 0, y: 6, label: 'Client' },
          l: { kind: 'db', x: 18, y: 6, label: 'The one leader', icon: 'Crown', state: 'down', tags: [{ text: 'unreachable', tone: 'red' }] },
        },
        links: { a: { from: 'u', to: 'l', broken: true, label: 'write blocked' } },
      },
    },
    {
      short: 'Datacenters',
      tag: 'case',
      title: 'Use case 1: one leader per datacenter',
      body: [
        'A remote client must reach the single leader even if all followers replicate asynchronously. That client’s round trip is separate from any wait for follower acknowledgements.',
        'Give each site a local leader and local followers. Send changes between leaders asynchronously. Local saves no longer wait on the long link, and surviving sites need not elect a new leader just because another site is down.',
        'The cost is independent decisions. Both sites might issue ID 501 or approve the same booking. A site lost before replication can also take recent writes with it. In a single datacenter, the latency savings rarely justify this complexity.',
      ],
      metrics: { leaders: 2, conflicts: null },
      scene: {
        zones: [{ x: -2, y: -2, w: 18, h: 14, label: 'Datacenter 1', tone: 'blue' }, { x: 20, y: -2, w: 18, h: 14, label: 'Datacenter 2', tone: 'teal' }],
        nodes: {
          l1: { kind: 'db', x: 4, y: 6, label: 'Leader', icon: 'Crown' },
          f1: { kind: 'db', x: 14, y: 11, label: 'Follower' },
          l2: { kind: 'db', x: 24, y: 6, label: 'Leader', icon: 'Crown' },
          f2: { kind: 'db', x: 34, y: 11, label: 'Follower' },
        },
        links: { x: { from: 'l1', to: 'l2', label: 'async', heads: 'both', curve: 0.2 }, a: { from: 'l1', to: 'f1' }, b: { from: 'l2', to: 'f2' } },
        flows: [{ link: 'x', kind: 'repl', rate: 0.5, both: true }, { link: 'a', kind: 'repl', rate: 0.8 }, { link: 'b', kind: 'repl', rate: 0.8 }],
      },
    },
    {
      short: 'Offline + edit',
      tag: 'case',
      title: 'Use case 2–3: offline clients and collaborative editing',
      body: [
        '<b>Offline calendar:</b> you move a meeting to 14:00 on a flight. Meanwhile a colleague cancels it. The phone acts as a local leader. It can show your edit immediately, but cannot know about the cancellation until it reconnects, perhaps hours later.',
        '<b>Collaborative editor:</b> two people type at the same cursor position. Locking the whole document forces one person to wait. Applying keystrokes locally keeps typing responsive but requires a rule for merging edits when they arrive.',
        'Both applications must decide how to reconcile independent changes. Interleaving typed text may be sensible; silently restoring a cancelled meeting may not be.',
      ],
      metrics: { leaders: 'many (one per device)', conflicts: null },
      scene: {
        nodes: {
          phone: { kind: 'phone', x: 0, y: 1, label: 'Phone', sub: 'local leader' },
          laptop: { kind: 'client', x: 0, y: 12, label: 'Laptop', sub: 'local leader' },
          doc: { kind: 'doc', x: 22, y: 6, label: 'Shared doc', sub: 'eventually synced' },
        },
        links: { a: { from: 'phone', to: 'doc', dash: true }, b: { from: 'laptop', to: 'doc', dash: true } },
        flows: [{ link: 'a', kind: 'event', rate: 0.4 }, { link: 'b', kind: 'event', rate: 0.4 }],
        notes: [{ x: 22, y: 12, w: 14, text: 'Sync lag: hours or days.' }],
      },
    },
    {
      short: 'Conflict!',
      tag: 'problem',
      title: 'Both editors got “saved” before either saw a conflict',
      body: [
        'Both editors start with title A. One saves B on leader 1; the other saves C on leader 2 without seeing B. Neither edit builds on the other, even if they happened minutes apart.',
        'Both leaders confirm locally. Only when the logs meet can they detect competing edits. By then the editors may have closed the page.',
        'One leader could check “replace only if the title is still A” and reject the second edit. A blind overwrite can still lose an edit, even on one leader. Coordinating that check across sites would sacrifice independent saves during a split.',
      ],
      metrics: { leaders: 2, conflicts: true },
      bad: ['conflicts'],
      scene: {
        timeline: tl(
          [{ id: 'u1', label: 'User 1', kind: 'user' }, { id: 'l1', label: 'Leader 1', kind: 'db' }, { id: 'l2', label: 'Leader 2', kind: 'db' }, { id: 'u2', label: 'User 2', kind: 'user' }],
          [
            { msg: 'title = B', lane: 'u1', to: 'l1', t: 0.3, t2: 1.4 },
            { msg: 'ok', lane: 'l1', to: 'u1', t: 1.6, t2: 2.4, tone: 'green' },
            { msg: 'title = C', lane: 'u2', to: 'l2', t: 0.4, t2: 1.5 },
            { msg: 'ok', lane: 'l2', to: 'u2', t: 1.7, t2: 2.5, tone: 'green' },
            { msg: 'title=B', lane: 'l1', to: 'l2', t: 2.6, t2: 3.8 },
            { msg: 'title=C', lane: 'l2', to: 'l1', t: 4.4, t2: 5.6 },
            { mark: 'conflict detected on both sides', t: 5.8, tone: 'red' },
          ],
        ),
      },
    },
    {
      short: 'Convergence',
      tag: 'solution',
      title: 'Converging to the same value everywhere',
      body: [
        '“Keep the last title received” leaves leader 1 with C and leader 2 with B. Both have processed every message, yet they disagree.',
        '<b>Convergence</b> means the same set of changes produces the same final state everywhere. Last write wins (LWW) picks the largest timestamp, with a shared tie-breaker such as a unique write ID. A fixed priority by origin also picks a winner. Both discard an edit.',
        'Alternatively, both leaders can keep the set {B, C} for review or merge it into “B/C” in sorted order. Agreement alone does not tell you which title the editors wanted.',
      ],
      metrics: { leaders: 2, conflicts: true },
      scene: {
        nodes: {
          l1: { kind: 'db', x: 0, y: 6, label: 'Leader 1', sub: 'sees B, then C' },
          l2: { kind: 'db', x: 24, y: 6, label: 'Leader 2', sub: 'sees C, then B' },
        },
        groups: { result: { x: 8, y: 12, label: 'Must converge to', cells: [{ t: 'same value on both', mark: 'hit', tone: 'green' }] } },
        links: { a: { from: 'l1', to: 'result.0' }, b: { from: 'l2', to: 'result.0' } },
      },
    },
    {
      short: 'Who resolves?',
      tag: 'technique',
      title: 'Where conflict-resolution code runs',
      body: [
        '<b>On write:</b> a background handler runs when a replicated change conflicts with local data. It can apply a rule quickly, but cannot wait for an editor to choose a title.',
        '<b>On read:</b> preserve competing versions. The application fetches them, asks an editor or merges automatically, then writes back the resolution with both versions as its basis.',
        'Check the unit of resolution. A system that merges one row at a time may split the effects of a transaction that changed several rows together.',
      ],
      callout: { kind: 'warn', text: 'Amazon’s cart: conflict handling preserved additions and dropped removals, so deleted items came back.' },
      metrics: { leaders: 2, conflicts: true },
      scene: {
        nodes: {
          onw: { kind: 'worker', x: 2, y: 2, label: 'On-write handler', sub: 'fast, no user prompt' },
          onr: { kind: 'app', x: 20, y: 2, label: 'On-read merge', sub: 'app or user decides' },
          cart: { kind: 'doc', x: 11, y: 12, label: 'Shopping cart', tags: [{ text: 'removed item reappears', tone: 'red' }] },
        },
        links: { a: { from: 'onw', to: 'cart' }, b: { from: 'onr', to: 'cart' } },
      },
    },
    {
      short: 'CRDTs',
      tag: 'solution',
      title: 'Avoidance and automatic resolution',
      body: [
        '<b>Avoid competing leaders:</b> route all edits for one record to its home site. Moving ownership safely means stopping writes at the old site and catching up the new one. A routing change alone can leave both accepting writes.',
        '<b>Merge by design:</b> a conflict-free replicated data type (CRDT) defines how to combine concurrent changes. For an increment-only counter, A and B each increment their own component. Merge by taking the larger count for each component, then sum them. Both increments survive, and replaying a message adds nothing twice.',
        'Other tools fit other data. A three-way merge compares both edits to a common ancestor. Operational transformation adjusts edits such as character positions to account for concurrent typing.',
      ],
      metrics: { leaders: 2, conflicts: 'avoided, or merged' },
      good: ['conflicts'],
      scene: {
        nodes: {
          a: { kind: 'doc', x: 0, y: 6, label: 'Replica A', sub: 'counter incremented' },
          b: { kind: 'doc', x: 20, y: 6, label: 'Replica B', sub: 'counter incremented' },
        },
        groups: { merged: { x: 6, y: 12, label: 'CRDT merge', cells: [{ t: 'both increments kept', tone: 'green' }] } },
        links: { x: { from: 'a', to: 'merged.0' }, y: { from: 'b', to: 'merged.0' } },
      },
    },
    {
      short: 'What is one?',
      tag: 'insight',
      title: 'What counts as a conflict is not always obvious',
      body: [
        'Some conflicts are obvious. In Figure 5-7, two writes set the same field of the same record to two different values at the same time. That is a conflict.',
        'Others are easy to miss. A meeting-room system must not have overlapping bookings for the same room. Two bookings for the same room at the same time are a conflict, even though no single field was written twice.',
        'Each leader can honestly see “free” and insert a different reservation ID. After replication both copies agree on two bookings. <b>Convergence did not enforce the rule.</b>',
        'If double-booking is unacceptable, send requests for each room to one authority that checks and reserves atomically. When that authority is unreachable, callers must wait or accept a tentative booking.',
      ],
      metrics: { leaders: 2, conflicts: 'subtle cases too' },
      scene: {
        nodes: {
          l1: { kind: 'db', x: 2, y: 6, label: 'Leader A', sub: 'books room, same slot' },
          l2: { kind: 'db', x: 22, y: 6, label: 'Leader B', sub: 'books room, same slot' },
        },
        notes: [{ x: 2, y: 12, w: 28, text: 'Both availability checks said free. The room is now double-booked.', tone: 'red' }],
      },
    },
    {
      short: 'Topologies',
      tag: 'technique',
      title: 'Topologies: who forwards writes to whom',
      body: [
        'A <span class="term">replication topology</span> is the set of paths along which writes travel. With two leaders, as in Figure 5-7, there is only one: each sends its writes to the other. With more leaders, several topologies are used (Figure 5-8).',
        'In a <b>circle</b>, each node forwards changes to the next. In a <b>star</b>, each leader sends its changes to the root, which forwards them to the others. In <b>all-to-all</b>, every leader sends its own writes directly to every other leader.',
        'In a circle or a star, a write may pass through several nodes before it reaches every replica, so nodes must forward changes they receive. To stop an infinite loop, each node has a unique identifier, and each write in the log is tagged with the identifiers of all the nodes it has passed through. A node ignores a change tagged with its own identifier.',
        'If one node fails, the circle or the star can stop replication between the others until that node is fixed. Reconfiguring around it is usually manual. A denser topology such as all-to-all tolerates the failure better, because a message can take another path.',
      ],
      metrics: { leaders: 'many', conflicts: 'topology affects ordering' },
      scene: {
        nodes: {
          c1: { kind: 'db', x: 1, y: 0, label: 'A' }, c2: { kind: 'db', x: 11, y: 7, label: 'B' }, c3: { kind: 'db', x: 1, y: 14, label: 'C' },
          s1: { kind: 'db', x: 17, y: 7, label: 'Root', icon: 'Crown' }, s2: { kind: 'db', x: 27, y: 0, label: 'D' }, s3: { kind: 'db', x: 27, y: 14, label: 'E' },
        },
        links: {
          ab: { from: 'c1', to: 'c2' }, bc: { from: 'c2', to: 'c3' }, ca: { from: 'c3', to: 'c1' },
          sd: { from: 's1', to: 's2', heads: 'both' }, se: { from: 's1', to: 's3', heads: 'both' },
        },
        notes: [{ x: -1, y: -4, w: 15, text: 'Circular' }, { x: 15, y: -4, w: 15, text: 'Star' }],
      },
    },
    {
      short: 'Overtaking',
      tag: 'tradeoff',
      title: 'All-to-all’s own problem: writes can overtake each other',
      body: [
        'Leader 1 inserts x = 1. Leader 3 receives the insert and increments x. Its link to leader 2 is fast, so the increment reaches leader 2 before the insert. What should leader 2 increment?',
        'These writes are <b>dependent</b>, not competing edits. Dropping the update leaves x = 1 instead of 2. Sorting by wall clocks is unsafe because the clocks can disagree.',
        'Carry the prerequisite with the update, for example in a version vector. Leader 2 can then buffer the update until it has applied the insert. Metadata detects the gap; waiting or fetching fills it.',
      ],
      metrics: { leaders: 3, conflicts: 'ordering, not just values' },
      bad: ['conflicts'],
      scene: {
        timeline: tl(
          [{ id: 'l1', label: 'Leader 1', kind: 'db' }, { id: 'l2', label: 'Leader 2', kind: 'db' }, { id: 'l3', label: 'Leader 3', kind: 'db' }],
          [
            { op: 'insert x=1', lane: 'l1', t: 0.4, tone: 'green' },
            { msg: 'insert x=1', lane: 'l1', to: 'l3', t: 1, t2: 2.6 },
            { msg: 'insert x=1', lane: 'l1', to: 'l2', t: 1, t2: 8.5, tone: 'gray' },
            { op: 'update x+=1', lane: 'l3', t: 3.3, tone: 'blue' },
            { msg: 'update x+=1', lane: 'l3', to: 'l2', t: 4, t2: 5.6 },
            { mark: 'leader 2 must wait for insert', t: 5.8, tone: 'red' },
          ],
        ),
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: multi-leader trades a single write path for conflicts',
      body: [
        'Ask whether two sites must accept independent edits to the <i>same</i> data. Leading different partitions at different sites is still single-leader replication per partition.',
        'When independent edits are necessary, separate competing versions from missing prerequisites. Merge or resolve competing titles; delay a dependent increment until its insert arrives.',
      ],
      compare: {
        head: ['', 'Single-leader', 'Multi-leader'],
        rows: [
          ['Writes if you cannot reach one node', 'No, if that node is the leader', 'Yes, on a leader you can reach'],
          ['Cross-datacenter write latency', 'The write waits for the remote leader', 'Local leader; other datacenters are async'],
          ['Competing edits', 'One write order; check for stale edits', 'Resolve independent histories'],
          ['Causal order for one key', 'One ordered log', 'Track and enforce dependencies'],
        ],
      },
      quiz: {
        q: 'Why can’t a database simply attach a wall-clock timestamp to every write to order events correctly across leaders (e.g. to fix the "update before insert" problem)?',
        options: ['Clocks on different machines cannot be trusted to be sufficiently synchronized to order events correctly', 'Timestamps take too much storage space', 'Only single-leader databases support timestamps'],
        answer: 0,
        explain: 'Clock skew between nodes means a naive timestamp comparison can misorder genuinely causally-related events; version vectors track causality explicitly instead of relying on clocks.',
      },
      metrics: { leaders: 'many', conflicts: 'inherent' },
      scene: {
        nodes: {
          l1: { kind: 'db', x: 2, y: 6, label: 'Leader', icon: 'Crown' },
          l2: { kind: 'db', x: 20, y: 6, label: 'Leader', icon: 'Crown' },
        },
        links: { a: { from: 'l1', to: 'l2', heads: 'both', curve: 0.2 } },
        flows: [{ link: 'a', kind: 'repl', rate: 0.6, both: true }],
      },
    },
  ],
};

// Chapter 5 · Multi-leader replication: use cases, write conflicts, topologies (pp. 161–171)
const tl = (lanes, items, extra = {}) => ({ w: 38, span: [0, 10], lanes, items, ...extra });

export default {
  id: 'c5-multileader',
  chapter: 5,
  order: 5,
  title: 'Multi-Leader Replication and Write Conflicts',
  summary: 'Letting more than one node accept writes solves the "writes must all go through one place" problem — at the cost of conflicts that someone has to resolve.',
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
    { text: 'What counts as a conflict, and replication topologies', step: 7 },
  ],
  steps: [
    {
      short: 'One leader?',
      tag: 'setup',
      title: 'The single-leader downside: everything funnels through one node',
      body: [
        'Single-leader replication has one big weakness: there is exactly one leader, and <b>every write</b> must reach it. Lose connectivity to it — even briefly — and you cannot write.',
        'A natural extension: let <b>more than one node</b> accept writes. Each such node, called a leader, replicates its writes to all the others — and also acts as a follower for the others. This is <span class="term">multi-leader replication</span> (master–master, active/active).',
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
        'With replicas across several datacenters, single-leader forces <i>every</i> write across the internet to wherever the leader lives. Multi-leader lets each datacenter have its own leader: writes are processed locally and replicated asynchronously to the others.',
        'Compared to single-leader: <b>performance</b> improves (inter-datacenter delay is hidden from users); <b>datacenter outage tolerance</b> improves (each datacenter keeps working independently, catching up later); <b>network-problem tolerance</b> improves (a flaky inter-datacenter link no longer blocks local writes). The price is conflict resolution. Tools: Tungsten Replicator (MySQL), BDR (PostgreSQL), GoldenGate (Oracle).',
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
        'Use case 2 — <b>clients with offline operation</b>: a calendar app must read and write while disconnected. Each device acts as its own leader with a local database; an asynchronous multi-leader sync reconciles devices when connectivity returns, sometimes after hours or days. CouchDB is built around this.',
        'Use case 3 — <b>collaborative editing</b> (Google Docs, Etherpad): each keystroke is applied instantly to the local replica and asynchronously propagated to others. Requiring a lock per edit reduces this to single-leader with transactions; making the unit of change tiny (a keystroke) for fast collaboration brings back every multi-leader challenge, conflict resolution included.',
      ],
      metrics: { leaders: 'many (one per device/user)', conflicts: null },
      scene: {
        nodes: {
          phone: { kind: 'phone', x: 0, y: 1, label: 'Phone', sub: 'local leader' },
          laptop: { kind: 'client', x: 0, y: 12, label: 'Laptop', sub: 'local leader' },
          doc: { kind: 'doc', x: 22, y: 6, label: 'Shared doc', sub: 'eventually synced' },
        },
        links: { a: { from: 'phone', to: 'doc', dash: true }, b: { from: 'laptop', to: 'doc', dash: true } },
        flows: [{ link: 'a', kind: 'event', rate: 0.4 }, { link: 'b', kind: 'event', rate: 0.4 }],
        notes: [{ x: 22, y: 12, w: 14, text: 'Sync lag: minutes to days.' }],
      },
    },
    {
      short: 'Conflict!',
      tag: 'problem',
      title: 'The big downside: concurrent writes conflict',
      body: [
        'Two users concurrently edit a wiki page’s title: user 1 changes it from <code>A</code> to <code>B</code> on leader 1; user 2 changes it from <code>A</code> to <code>C</code> on leader 2, at the same time. Each write succeeds locally. When the changes replicate to each other, a <b>conflict</b> is detected — something that cannot happen with a single leader.',
        'Detection is asynchronous: both writes already returned "ok" to their users before the conflict surfaces, so it is often too late to simply ask the user to resolve it on the spot. You <i>could</i> make detection synchronous — but then you have given up the whole point of multi-leader replication.',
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
        'If each leader just applied writes in the order it saw them, leader 1 could end at <code>C</code> while leader 2 ends at <code>B</code> — permanently inconsistent. Every replication scheme must <b>converge</b>: all replicas reach the same final value.',
        'Ways to achieve convergence: give each write a unique ID (timestamp, UUID, hash) and let the highest ID win — if the ID is a timestamp, this is <span class="term">last write wins</span> (LWW), popular but <b>prone to silently discarding writes</b>; let a higher-numbered replica’s writes always beat a lower-numbered one’s (also loses data); merge values together (e.g. alphabetically concatenate to get "B/C"); or record the conflict explicitly and resolve it later, possibly by asking the user.',
      ],
      metrics: { leaders: 2, conflicts: true },
      scene: {
        nodes: {
          l1: { kind: 'db', x: 0, y: 6, label: 'Leader 1', sub: 'sees: B then C' },
          l2: { kind: 'db', x: 24, y: 6, label: 'Leader 2', sub: 'sees: C then B' },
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
        'Most multi-leader tools let application code resolve conflicts, either <b>on write</b> — a conflict handler runs in the background the instant a conflict is detected in the replicated log (e.g. Bucardo runs a Perl snippet; it must run fast and cannot prompt a user) — or <b>on read</b> — all conflicting versions are stored, and returned together the next time the data is read, letting the application or the user pick (CouchDB works this way).',
        'Conflict resolution normally applies per <b>row or document</b>, not per transaction: a transaction that writes several rows has each write considered separately.',
        'Amazon’s shopping cart is a cautionary tale: its resolver once kept items <i>added</i> to a cart during a conflict but dropped items <i>removed</i> — so removed items sometimes mysteriously reappeared.',
      ],
      callout: { kind: 'warn', text: 'Amazon shopping-cart conflict handler: added items survived merges, removed items silently didn’t — they reappeared for customers.' },
      metrics: { leaders: 2, conflicts: true },
      scene: {
        nodes: {
          onw: { kind: 'worker', x: 2, y: 2, label: 'On-write handler', sub: 'fast, no user prompt' },
          onr: { kind: 'app', x: 20, y: 2, label: 'On-read merge', sub: 'app/user decides' },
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
        'The simplest strategy is <span class="term">conflict avoidance</span>: route all writes for a given record through the same leader (e.g. always route a user’s own data to their "home" datacenter). This is a widely recommended approach, but it breaks down the moment a record’s designated leader has to change — say, after a datacenter failure, or the user relocates.',
        'Active research areas aim to resolve conflicts automatically: <span class="term">CRDTs</span> (conflict-free replicated data types — sets, maps, lists, counters that merge sensibly; used in Riak 2.0), mergeable persistent data structures (git-like three-way merges), and <span class="term">operational transformation</span> — the algorithm behind Etherpad and Google Docs, designed for concurrently edited ordered lists like text characters.',
      ],
      metrics: { leaders: 2, conflicts: 'auto-resolved' },
      good: ['conflicts'],
      scene: {
        nodes: {
          a: { kind: 'doc', x: 0, y: 6, label: 'Replica A', sub: 'CRDT counter: +3' },
          b: { kind: 'doc', x: 20, y: 6, label: 'Replica B', sub: 'CRDT counter: +2' },
        },
        groups: { merged: { x: 6, y: 12, label: 'Merged', cells: [{ t: 'counter = 5 (no conflict)', tone: 'green' }] } },
        links: { x: { from: 'a', to: 'merged.0' }, y: { from: 'b', to: 'merged.0' } },
      },
    },
    {
      short: 'What is one?',
      tag: 'insight',
      title: 'What counts as a conflict is not always obvious',
      body: [
        'Two writes to the same field with different values is an unambiguous conflict. But subtler cases exist: a meeting-room booking system must prevent overlapping bookings for the same room. If two bookings for the same slot are created on two different leaders, that <b>is</b> a conflict, even though no single field was written twice — and checking availability before accepting a booking doesn’t prevent it, because the check itself can race across leaders.',
        'There is no ready-made answer here; it is something to think through when designing the replicated system.',
      ],
      metrics: { leaders: 2, conflicts: 'subtle cases too' },
      scene: {
        nodes: {
          l1: { kind: 'db', x: 2, y: 6, label: 'Leader A', sub: 'books room 5, 2–3pm' },
          l2: { kind: 'db', x: 22, y: 6, label: 'Leader B', sub: 'books room 5, 2–3pm' },
        },
        notes: [{ x: 2, y: 12, w: 28, text: 'Both checked availability first and both said "free" — yet the room is now double-booked.', tone: 'red' }],
      },
    },
    {
      short: 'Topologies',
      tag: 'technique',
      title: 'Topologies: who forwards writes to whom',
      body: [
        'With exactly two leaders there is only one path: each sends writes to the other. With more, several <span class="term">topologies</span> are possible: <b>circular</b> (each node passes writes to one neighbor, MySQL’s default), <b>star</b> (one root forwards to all others, generalizable to a tree), and <b>all-to-all</b> (every leader sends to every other leader).',
        'In circular and star topologies, writes may pass through several nodes, so each write is tagged with the identifiers of every node it has passed through, to stop infinite replication loops. A single failed node in these topologies can <b>cut off replication</b> between the others until it’s fixed; all-to-all tolerates failures better because messages have alternate paths.',
      ],
      metrics: { leaders: 'many', conflicts: 'topology affects ordering' },
      scene: {
        nodes: {
          c1: { kind: 'db', x: 1, y: 0, label: 'A' }, c2: { kind: 'db', x: 11, y: 7, label: 'B' }, c3: { kind: 'db', x: 1, y: 14, label: 'C' },
          s1: { kind: 'db', x: 17, y: 7, label: 'Root', icon: 'Crown' }, s2: { kind: 'db', x: 27, y: 0, label: 'D' }, s3: { kind: 'db', x: 27, y: 14, label: 'E' },
        },
        links: {
          ab: { from: 'c1', to: 'c2' }, bc: { from: 'c2', to: 'c3' }, ca: { from: 'c3', to: 'c1' },
          sd: { from: 's1', to: 's2' }, se: { from: 's1', to: 's3' },
        },
        notes: [{ x: -1, y: -4, w: 15, text: 'Circular' }, { x: 15, y: -4, w: 15, text: 'Star' }],
      },
    },
    {
      short: 'Overtaking',
      tag: 'tradeoff',
      title: 'All-to-all’s own problem: writes can overtake each other',
      body: [
        'All-to-all avoids the single-point-of-failure problem but introduces a new one: faster and slower network links mean replication messages can <b>arrive out of order</b>. Client A inserts a row on leader 1; client B updates that same row on leader 3. Leader 2 may receive the <i>update</i> before the <i>insert</i> — from its point of view, an update to a row that doesn’t exist yet.',
        'A plain timestamp cannot fix this, because clocks across nodes cannot be trusted to agree closely enough (Chapter 8). The right tool is <span class="term">version vectors</span>, covered at the end of this chapter — though many multi-leader systems implement this poorly or not at all (PostgreSQL BDR lacks causal ordering; Tungsten Replicator doesn’t even try to detect conflicts).',
      ],
      metrics: { leaders: 3, conflicts: 'ordering, not just values' },
      bad: ['conflicts'],
      scene: {
        timeline: tl(
          [{ id: 'l1', label: 'Leader 1', kind: 'db' }, { id: 'l2', label: 'Leader 2', kind: 'db' }, { id: 'l3', label: 'Leader 3', kind: 'db' }],
          [
            { op: 'insert x=1', lane: 'l1', t: 0.4, tone: 'green' },
            { op: 'update x+=1', lane: 'l3', t: 0.6, tone: 'blue' },
            { msg: 'update x+=1', lane: 'l3', to: 'l2', t: 1, t2: 2.4 },
            { msg: 'insert x=1', lane: 'l1', to: 'l2', t: 1, t2: 6.8, tone: 'gray' },
            { mark: 'update arrives before insert at leader 2', t: 2.6, tone: 'red' },
          ],
        ),
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: multi-leader trades availability for conflicts',
      body: [
        'Multi-leader replication removes the single point of failure for writes and fits datacenters, offline devices, and collaborative editing well — but the price is always conflict detection, resolution, and topology-dependent ordering problems.',
      ],
      compare: {
        head: ['', 'Single-leader', 'Multi-leader'],
        rows: [
          ['Writes possible if one node unreachable', 'No (if it’s the leader)', 'Yes, locally'],
          ['Cross-datacenter write latency', 'High (goes to remote leader)', 'Low (local leader)'],
          ['Conflicts', 'Impossible', 'Must detect + resolve'],
          ['Ordering across nodes', 'Total (one log)', 'Needs version vectors for causality'],
        ],
      },
      quiz: {
        q: 'Why can’t a database simply attach a wall-clock timestamp to every write to order events correctly across leaders (e.g. to fix the "update before insert" problem)?',
        options: ['Clocks on different machines cannot be trusted to be sufficiently synchronized to order events correctly', 'Timestamps take too much storage space', 'Only single-leader databases support timestamps'],
        answer: 0,
        explain: 'Clock skew between nodes means a naive timestamp comparison can misorder genuinely causally-related events; version vectors track causality explicitly instead of relying on clocks.',
      },
      metrics: { leaders: 'many', conflicts: 'inherent trade-off' },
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

// Chapter 8 · Knowledge, Truth and Lies: majority, leader+lock, fencing tokens, Byzantine faults (pp. 291–298)
export default {
  id: 'c8-truth',
  chapter: 8,
  order: 7,
  title: 'Knowledge, Truth and Lies',
  summary: 'No node can trust its own judgment alone — the majority decides, and fencing tokens stop a stale leader from doing damage.',
  minutes: 13,
  level: 'advanced',
  pages: '291–298',
  covers: ['The truth is defined by the majority', 'Byzantine faults'],
  legend: ['req', 'write', 'fail'],
  metrics: [
    { id: 'quorum', label: 'Votes needed', icon: 'Vote' },
    { id: 'token', label: 'Fencing token', icon: 'Key' },
  ],
  goals: [
    { text: 'Why a node can’t trust its own view of the world', step: 2 },
    { text: 'Majority / quorum decisions, including declaring nodes dead', step: 3 },
    { text: 'The leader-and-lock problem: believing vs. being', step: 4 },
    { text: 'Fencing tokens: making a stale leader harmless', step: 5 },
    { text: 'Byzantine faults and weak forms of lying', step: 7 },
  ],
  steps: [
    {
      short: 'No self-trust',
      tag: 'setup',
      title: 'A node cannot fully trust its own judgment',
      body: [
        'A node in the network can’t know anything for certain — only guess, based on the messages it receives or doesn’t receive. It can only learn another node’s state by exchanging messages with it; if a node stays silent, there’s no way to tell whether that’s a network problem or a node problem.',
        'In a distributed system, we instead state the assumptions we make about behavior — the <span class="term">system model</span> — and design so the system meets those assumptions, even though reliable behavior is hard to achieve in an unreliable model.',
      ],
      metrics: { quorum: '?', token: '?' },
      scene: {
        nodes: {
          n: { kind: 'server', x: 8, y: 5, size: 'lg', label: 'Any node', sub: '"what do I actually know?"' },
        },
      },
    },
    {
      short: 'Alive but doubted',
      tag: 'problem',
      title: 'A node can be wrongly declared dead',
      body: [
        'Imagine a node with an asymmetric fault: it receives all messages fine, but its outgoing replies are dropped. Other nodes, hearing nothing back, eventually declare it dead — even though it is working perfectly and screaming "I’m not dead!" into a network nobody can hear it over.',
        'Or imagine a node paused for a full minute by a stop-the-world GC: the others wait, retry, and declare it dead. When the pause ends, the node has no idea time passed — from its own view, barely a moment went by. <b>A node cannot trust its own judgment of the situation.</b>',
      ],
      callout: { kind: 'warn', text: 'From the paused node’s own point of view, it never stopped being the healthy node it always was — but the rest of the system has already moved on without it.' },
      metrics: { quorum: 'n/a', token: 'n/a' },
      bad: ['quorum'],
      scene: {
        nodes: {
          n: { kind: 'server', x: 6, y: 3, size: 'lg', label: 'Semi-disconnected node', sub: 'replies dropped', state: 'dim' },
          others: { kind: 'users', x: 24, y: 3, size: 'lg', label: 'Other nodes', sub: 'declare it dead' },
        },
        links: { in: { from: 'others', to: 'n' }, out: { from: 'n', to: 'others', broken: true } },
        flows: [{ link: 'in', kind: 'req' }, { link: 'out', kind: 'fail' }],
      },
    },
    {
      short: 'Majority rules',
      tag: 'solution',
      title: 'The truth is defined by the majority',
      body: [
        'A distributed system can’t rely on a single node, since any one node may fail and leave things stuck. Instead, many algorithms rely on a <span class="term">quorum</span>: decisions are made by a majority of nodes (e.g. 2 of 3, or 3 of 5) — including decisions about declaring a node dead.',
        'If a majority declares a node dead, it <b>must be considered dead</b>, even if it still feels perfectly alive — the individual node must abide by the majority and step down. With a fixed number of nodes, the system tolerates some failures (3 nodes tolerate 1 failure; 5 tolerate 2) while staying safe, because there can only ever be <b>one</b> majority at a time — never two conflicting ones.',
      ],
      metrics: { quorum: '2 of 3', token: 'n/a' },
      good: ['quorum'],
      scene: {
        nodes: {
          n1: { kind: 'server', x: 0, y: 2, label: 'Node 1', state: 'focus', tags: ['votes: alive'] },
          n2: { kind: 'server', x: 16, y: 2, label: 'Node 2', state: 'focus', tags: ['votes: dead'] },
          n3: { kind: 'server', x: 32, y: 2, label: 'Node 3', state: 'focus', tags: ['votes: dead'] },
        },
        notes: [{ x: 8, y: 11, w: 20, text: 'Majority (2 of 3) says dead → it is dead, system-wide.', tone: 'paper' }],
      },
    },
    {
      short: 'Leader and lock',
      tag: 'problem',
      title: 'Believing you’re the leader isn’t the same as being it',
      body: [
        'Systems often need exactly one of something: one leader per partition (avoiding split-brain), one holder of a lock on a resource, one owner of a username. Even if a node <b>believes</b> it is "the chosen one," that doesn’t mean the majority still agrees — it may have been demoted after a network blip or GC pause, with a new leader already elected.',
        'A real bug (fixed in <b>HBase</b>): a client holds a lease on a storage file; if it pauses too long, the lease expires and another client takes over and starts writing. When the first client resumes, it <b>still believes</b> its lease is valid, writes anyway — and the two writes corrupt the file.',
      ],
      callout: { kind: 'book', text: 'A node that keeps acting as "the chosen one" after the majority has moved on can cause real corruption if nothing checks its credentials.' },
      metrics: { quorum: 'moved on', token: 'none yet' },
      bad: ['token'],
      scene: {
        timeline: {
          w: 33, span: [0, 10], axis: 'time →',
          lanes: [{ id: 'c1', label: 'Client 1', kind: 'client' }, { id: 'c2', label: 'Client 2', kind: 'client' }, { id: 'store', label: 'Storage', kind: 'db' }],
          items: [
            { op: 'has lease', lane: 'c1', t: 0.5, tone: 'blue' },
            { mark: 'GC pause begins', t: 1.5 },
            { bar: 'paused (unaware lease will expire)', lane: 'c1', t: 1.5, t2: 6, tone: 'red' },
            { op: 'lease expires → new lease', lane: 'c2', t: 3, tone: 'green' },
            { msg: 'write data', lane: 'c2', to: 'store', t: 4, t2: 5 },
            { msg: 'write data (stale!)', lane: 'c1', to: 'store', t: 6, t2: 7.5 },
            { note: 'both writes land → file corrupted', lane: 'store', t: 7.7 },
          ],
        },
      },
    },
    {
      short: 'Fencing tokens',
      tag: 'solution',
      title: 'Fencing: make a stale leader harmless',
      body: [
        'The fix: every time the lock service grants a lease, it also returns a <span class="term">fencing token</span> — a number that strictly increases each time (e.g. ZooKeeper’s <code>zxid</code> or <code>cversion</code> work for this). Every write to the protected resource must include the client’s current token.',
        'If client 1 gets token <b>33</b> and then pauses, client 2 later gets token <b>34</b> and writes successfully with it. When client 1 resumes and writes with token 33, the storage service remembers it already <b>processed a higher token (34)</b> and <b>rejects</b> the stale write.',
        'Crucially, the <b>resource itself</b> must check tokens and reject ones that go backwards — it is not enough for clients to just trust their own lock status. It is good practice generally: don’t assume clients are always well-behaved, since they may be run by people with very different priorities than the service operator.',
      ],
      changes: ['+ Lock service issues a monotonically increasing token with each lease', '+ Storage rejects writes with an old token', '~ Safety now lives in the resource, not just the client'],
      metrics: { quorum: 'n/a', token: 34 },
      good: ['token'],
      scene: {
        timeline: {
          w: 36, span: [0, 10], axis: 'time →',
          lanes: [{ id: 'c1', label: 'Client 1', kind: 'client' }, { id: 'c2', label: 'Client 2', kind: 'client' }, { id: 'store', label: 'Storage', kind: 'db' }],

          items: [
            { op: 'lease, token=33', lane: 'c1', t: 0.5, tone: 'blue' },
            { bar: 'paused', lane: 'c1', t: 1.5, t2: 6, tone: 'red' },
            { op: 'lease, token=34', lane: 'c2', t: 3, tone: 'green' },
            { msg: 'write token=34', lane: 'c2', to: 'store', t: 4, t2: 5 },
            { op: 'accepted (34 > 0)', lane: 'store', t: 5.3, tone: 'green' },
            { msg: 'write token=33', lane: 'c1', to: 'store', t: 6.5, t2: 8 },
            { op: 'rejected: 33 < 34', lane: 'store', t: 8.5, tone: 'red' },
          ],
        },
      },
    },
    {
      short: 'Lying nodes',
      tag: 'problem',
      title: 'Byzantine faults: when nodes actively lie',
      body: [
        'Fencing tokens assume nodes are <b>unreliable but honest</b>: they may be slow or outdated, but if they respond, they tell the truth as best they know it. A <span class="term">Byzantine fault</span> is when a node sends <b>deliberately false</b> messages — e.g. claiming to have received a message it never got. Reaching agreement in that setting is the <span class="term">Byzantine Generals Problem</span>.',
        'Byzantine fault tolerance matters in specific settings: aerospace systems where radiation can corrupt memory and make a node respond unpredictably (a system failure could be catastrophic), or systems spanning multiple distrusting organizations, like a blockchain, where some participants may try to cheat.',
        'In a typical datacenter, though, all nodes are controlled by one organization and radiation-induced corruption is not a concern, so we normally <b>assume no Byzantine faults</b>. Byzantine fault tolerant protocols are complex, usually need a supermajority of over two-thirds correct nodes, and if you deploy the same buggy software everywhere, that fault tolerance can’t save you — you’d need independently-written redundant implementations.',
      ],
      metrics: { quorum: '>2/3 (BFT)', token: 'n/a' },
      scene: {
        nodes: {
          g1: { kind: 'server', x: 0, y: 1, label: 'Loyal', state: 'focus' },
          g2: { kind: 'server', x: 14, y: 1, label: 'Loyal', state: 'focus' },
          g3: { kind: 'server', x: 28, y: 1, label: 'Traitor', state: 'hot', badge: '!' },
        },
        links: { a: { from: 'g1', to: 'g3', dash: true }, b: { from: 'g2', to: 'g3', dash: true }, c: { from: 'g1', to: 'g2' } },
        flows: [{ link: 'a', kind: 'fail' }, { link: 'b', kind: 'fail' }],
        notes: [{ x: 0, y: 11, w: 32, text: 'Datacenters: usually safe to assume no lying nodes. Aerospace / multi-org systems: cannot.', tone: 'paper' }],
      },
    },
    {
      short: 'Weak lying',
      tag: 'tradeoff',
      title: 'Weak forms of lying still deserve a guard',
      body: [
        'Full Byzantine fault tolerance is rarely practical, but cheap, pragmatic defenses against <b>weak</b> forms of corrupted data are worthwhile: network packets occasionally get corrupted and evade TCP/UDP checksums, so an <b>application-level checksum</b> helps.',
        'A public-facing service should sanitize user input (range checks, size limits against memory-exhaustion attacks); an internal service behind a firewall can be a bit more relaxed. And NTP clients already do a mild form of this: they query <b>several servers</b>, estimate error, and exclude a misconfigured outlier as long as the majority agree.',
      ],
      metrics: { quorum: 'majority of NTP servers', token: 'n/a' },
      good: ['quorum'],
      scene: {
        nodes: {
          ntp1: { kind: 'server', x: 0, y: 0, size: 'sm', label: 'NTP A' },
          ntp2: { kind: 'server', x: 10, y: 0, size: 'sm', label: 'NTP B' },
          ntp3: { kind: 'server', x: 20, y: 0, size: 'sm', label: 'NTP C (wrong)', state: 'hot', badge: '!' },
          client: { kind: 'client', x: 10, y: 11, label: 'Client', sub: 'excludes outlier' },
        },
        links: { a: { from: 'ntp1', to: 'client' }, b: { from: 'ntp2', to: 'client' }, c: { from: 'ntp3', to: 'client', dash: true } },
        flows: [{ link: 'a', kind: 'ping' }, { link: 'b', kind: 'ping' }, { link: 'c', kind: 'fail' }],
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: majority decides, fencing makes it safe',
      body: ['No single node can be trusted alone; the majority decides, and resources must actively reject stale actors, not just trust self-reported status.'],
      compare: {
        head: ['Mechanism', 'Protects against', 'Limitation'],
        rows: [
          ['Majority / quorum', 'A single wrongly-trusted node', 'Needs a live majority of nodes'],
          ['Fencing token', 'A stale leader/lock-holder acting after demotion', 'Resource itself must check it'],
          ['Byzantine fault tolerance', 'Nodes that deliberately lie', 'Complex, needs >2/3 honest, costly'],
          ['Checksums / input sanitation', 'Weak/accidental corruption', 'Not a defense vs. a determined attacker'],
        ],
      },
      quiz: {
        q: 'Why isn’t it enough for a client to just trust that its own lease is still valid before writing to a shared resource?',
        options: ['Because leases never expire', 'Because the client may have paused long enough for the lease to expire and a new leader to be chosen, without the client knowing — so the resource itself must check a fencing token', 'Because only ZooKeeper can issue leases'],
        answer: 1,
        explain: 'A paused client can’t detect its own pause. If it resumes believing it still holds the lease, only a check at the resource (via a monotonically increasing fencing token) can reject its now-stale write.',
      },
      metrics: { quorum: 'majority', token: 'checked at resource' },
      scene: {
        nodes: {
          maj: { kind: 'app', icon: 'Vote', x: 0, y: 3, size: 'lg', label: 'Majority decides', tone: 'blue' },
          fence: { kind: 'lock', icon: 'Key', x: 18, y: 3, size: 'lg', label: 'Fencing token', tone: 'green' },
        },
        links: { a: { from: 'maj', to: 'fence', dash: true } },
      },
    },
  ],
};

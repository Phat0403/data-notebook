// Chapter 8 · Knowledge, Truth and Lies: majority, leader+lock, fencing tokens, Byzantine faults (pp. 291–298)
export default {
  id: 'c8-truth',
  chapter: 8,
  order: 7,
  title: 'Knowledge, Truth and Lies',
  summary: 'An election changes who may lead, not who can still send writes. Storage must enforce the handoff.',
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
    { text: 'A node only knows what messages tell it, and silence is ambiguous', step: 2 },
    { text: 'Why a quorum can replace a leader without proving a crash', step: 3 },
    { text: 'Believing you are the leader is not the same as being it', step: 4 },
    { text: 'When storage can reject an older fencing token', step: 5 },
    { text: 'Byzantine faults mean a node lies; datacenters usually assume they do not', step: 6 },
  ],
  steps: [
    {
      short: 'No self-trust',
      tag: 'setup',
      title: 'I still receive requests. Am I still the leader?',
      body: [
        'A node receives a heartbeat request and sends a reply. It knows it ran the handler. Does it know that peers received the reply, or that they still recognize it as leader?',
        'Those are different claims. To reason about them, state what messages can be lost, how nodes can fail, and which rules peers must follow. These assumptions form the <span class="term">system model</span>.',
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
        'One fault is one-way. The node receives every message, and every reply is dropped. The others hear nothing and declare it dead. It is working, and nobody can hear it say so.',
        'Or a stop-the-world GC pauses the node for a full minute. The others wait, retry, and declare it dead. When it resumes, it does not know a minute passed. <b>A node cannot trust its own judgment.</b>',
      ],
      callout: { kind: 'warn', text: 'From the paused node’s view, it never stopped being healthy. The rest of the system has already moved on.' },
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
      title: 'A majority can replace a leader without proving it crashed',
      body: [
        'Suppose nodes 2 and 3 stop hearing from node 1. In a fixed group of three, two votes form a <span class="term">quorum</span> for an election. They can elect a replacement even if node 1 is still running.',
        'Majorities can differ, but they <b>overlap</b>: {1, 2} and {2, 3} both need node 2. If each voter durably records at most one vote per election term, two candidates cannot both win that term. A later term can have another winner. The old leader may not know yet.',
      ],
      metrics: { quorum: '2 of 3', token: 'n/a' },
      good: ['quorum'],
      scene: {
        nodes: {
          n1: { kind: 'server', x: 0, y: 2, label: 'Node 1', state: 'focus', tags: ['old leader'] },
          n2: { kind: 'server', x: 16, y: 2, label: 'Node 2', state: 'focus', tags: ['votes for 2'] },
          n3: { kind: 'server', x: 32, y: 2, label: 'Node 3', state: 'focus', tags: ['votes for 2'] },
        },
        notes: [{ x: 8, y: 11, w: 20, text: 'Nodes 2 and 3 elect node 2. Node 1 may still be running.', tone: 'paper' }],
      },
    },
    {
      short: 'Leader and lock',
      tag: 'problem',
      title: 'Believing you’re the leader isn’t the same as being it',
      body: [
        'Some things must be unique: one leader per partition, one lock holder, one owner of a username. A node can <b>believe</b> it is the one. The majority may already have demoted it after a network cut or a GC pause, and elected someone else.',
        '<b>HBase</b> had this bug. A client holds a lease on a storage file. It pauses too long, the lease expires, and another client writes. The first client wakes up, <b>still thinks the lease is valid</b>, and writes too. The file is corrupted.',
      ],
      callout: { kind: 'book', text: 'If a node keeps acting as the chosen one after the majority moved on, and nothing checks it, the data can be corrupted.' },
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
      title: 'How storage rejects an older writer',
      body: [
        'Each new lease grant carries a strictly increasing <span class="term">fencing token</span>. Every write includes it. The lock service must never reuse a token, even after a restart. A ZooKeeper transaction ID for each distinct grant is one possible source.',
        'Client 1 pauses with token <b>33</b>. Its lease expires. Client 2 gets <b>34</b> and writes. Storage atomically applies the write and durably records 34 for that file. When client 1 resumes, storage rejects 33 because 33 &lt; 34.',
        '<b>Granting 34 is not the same as recording 34 at storage.</b> Until storage sees 34, it may still accept 33. To make a handoff effective before new work starts, first install 34 at the resource. A token orders holders; it does not deduplicate requests from the same holder.',
      ],
      changes: ['+ Lock service issues a monotonically increasing token with each lease', '+ Storage rejects tokens below its recorded maximum', '~ Safety now lives in the resource, not just the client'],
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
            { op: 'accepted token 34', lane: 'store', t: 5.3, tone: 'green' },
            { msg: 'write token=33', lane: 'c1', to: 'store', t: 6.5, t2: 8 },
            { op: 'rejected: 33 < 34', lane: 'store', t: 8.5, tone: 'red' },
          ],
        },
      },
    },
    {
      short: 'Lying nodes',
      tag: 'problem',
      title: 'Byzantine faults can be accidental or deliberate',
      body: [
        'The fencing example assumes a client cannot invent a grant. A <span class="term">Byzantine fault</span> allows arbitrary behavior: a node might forge a token or tell two peers contradictory stories. Reaching agreement despite such behavior is the Byzantine Generals Problem.',
        'This matters in aerospace, where radiation can corrupt memory and a bad response can crash a craft. It also matters when organizations do not trust each other, as in a blockchain, where someone may try to cheat.',
        'Many internal systems assume nodes follow the protocol or crash. A common Byzantine fault-tolerant design instead needs more than two thirds of its nodes to behave correctly: three good nodes out of four can tolerate one faulty node. Two out of three fall short.',
        'Four copies of the same program can all hit the same bug. Replication only helps while the failure stays within the assumed limit.',
      ],
      metrics: { quorum: '3 of 4 example', token: 'n/a' },
      scene: {
        nodes: {
          g1: { kind: 'server', x: 0.5, y: 1, label: 'Correct 1', state: 'focus' },
          g2: { kind: 'server', x: 10, y: 1, label: 'Correct 2', state: 'focus' },
          g3: { kind: 'server', x: 20, y: 1, label: 'Correct 3', state: 'focus' },
          g4: { kind: 'server', x: 30, y: 1, label: 'Faulty', state: 'hot', badge: '!' },
        },
        links: { a: { from: 'g4', to: 'g1', dash: true }, b: { from: 'g4', to: 'g2', dash: true }, c: { from: 'g4', to: 'g3', dash: true } },
        flows: [{ link: 'a', kind: 'fail' }, { link: 'b', kind: 'fail' }],
        notes: [{ x: 0, y: 11, w: 32, text: 'One faulty node out of four is within this example’s limit. Two are not.', tone: 'paper' }],
      },
    },
    {
      short: 'Basic defenses',
      tag: 'tradeoff',
      title: 'Catch accidental corruption without assuming hostile peers',
      body: [
        'An application-level checksum can detect accidental changes that slip past transport checks. It does not stop a dishonest sender from computing a fresh checksum for fabricated data.',
        'Check message sizes before allocating memory, even on internal services. An NTP client can also compare several servers and discard an outlier. That helps with one faulty source, not a shared error across all sources.',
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
      body: ['An election can replace a leader that is still running. Once storage records the replacement’s higher token, it must reject older tokens, even after a restart.'],
      compare: {
        head: ['Mechanism', 'Protects against', 'Limitation'],
        rows: [
          ['Majority / quorum', 'Two winners in one term', 'Requires durable one-vote rule'],
          ['Fencing token', 'Older writes after a newer fence', 'Resource must check atomically'],
          ['Byzantine fault tolerance', 'Arbitrary node faults', 'Fault threshold depends on protocol'],
          ['Checksums / input sanitation', 'Weak/accidental corruption', 'Not a defense vs. a determined attacker'],
        ],
      },
      quiz: {
        q: 'Why isn’t it enough for a client to just trust that its own lease is still valid before writing to a shared resource?',
        options: ['Because leases never expire', 'Because the client may have paused long enough for the lease to expire and a new leader to be chosen, without the client knowing — so the resource itself must check a fencing token', 'Because only ZooKeeper can issue leases'],
        answer: 1,
        explain: 'A pause can follow any client-side check. Once the resource has recorded a newer token, it can reject the older write even if the old client has not learned about the handoff.',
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

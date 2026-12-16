// Chapter 8 · Faults and partial failures; cloud vs supercomputing (pp. 265–269)
const pc = (o = {}) => ({ kind: 'cpu', x: 0, y: 6, size: 'lg', label: 'One computer', sub: 'deterministic', ...o });

export default {
  id: 'c8-faults',
  chapter: 8,
  order: 1,
  title: 'Faults and Partial Failures',
  summary: 'One computer either works or crashes; a distributed system can be half-broken, and you may not even know it.',
  minutes: 12,
  level: 'intermediate',
  pages: '265–269',
  covers: ['Faults and Partial Failures', 'Cloud computing and supercomputing'],
  legend: ['req', 'res', 'fail'],
  metrics: [
    { id: 'nodes', label: 'Nodes', icon: 'Server' },
    { id: 'broken', label: 'Broken parts', icon: 'Bug' },
    { id: 'service', label: 'Service', icon: 'Activity' },
  ],
  goals: [
    { text: 'Why one computer is designed to be all-or-nothing', step: 2 },
    { text: 'What a partial failure is, and why it is nondeterministic', step: 3 },
    { text: 'How supercomputers handle faults: checkpoint and restart everything', step: 5 },
    { text: 'Why internet services must tolerate faults instead', step: 6 },
    { text: 'Building a reliable system from unreliable parts, and where that stops', step: 8 },
  ],
  steps: [
    {
      short: 'Turn up pessimism',
      tag: 'setup',
      title: 'Assume that anything that can go wrong will go wrong',
      body: [
        'Earlier chapters looked at failover, replication lag and transaction isolation, but they were still too optimistic. This chapter turns pessimism to the maximum: <b>anything that can go wrong will go wrong</b>.',
        'It covers three kinds of trouble: <b>networks</b>, <b>clocks and timing</b>, and how a node can <b>know</b> anything at all. One exception: faults are assumed to be non-Byzantine (nodes do not lie). That comes up near the end.',
      ],
      callout: { kind: 'book', text: 'The chapter opens with a playful nod to Kyle Kingsbury’s 2013 essay on network partitions: however laggy the network gets, the data still has to go somewhere.' },
      metrics: { nodes: 2, broken: '?', service: '?' },
      scene: {
        nodes: {
          a: { kind: 'server', x: 0, y: 6, label: 'Node A' },
          net: { kind: 'network', x: 13, y: 6, label: 'Network', sub: 'unreliable' },
          b: { kind: 'server', x: 26, y: 2, label: 'Node B' },
          clk: { kind: 'clock', x: 26, y: 11, label: 'Clock', sub: 'drifts' },
        },
        links: { an: { from: 'a', to: 'net' }, nb: { from: 'net', to: 'b' }, nc: { from: 'net', to: 'clk', dash: true } },
        flows: [{ link: 'an', kind: 'req' }, { link: 'nb', kind: 'slow' }],
      },
    },
    {
      short: 'One computer',
      tag: 'setup',
      title: 'A single computer is fully working or fully broken',
      body: [
        'On one machine, when the hardware works, the same operation always gives the same result: the program is <span class="term">deterministic</span>. A flaky single-machine program is usually just badly written software.',
        'If the hardware does fail (memory corruption, a loose connector), you usually get a <b>total failure</b>: a kernel panic or a blue screen. That is a deliberate design choice. A crash is better than a wrong answer, because wrong results are hard and confusing to deal with.',
        'So a computer hides the fuzzy physics underneath and offers an <b>idealized system model</b> of mathematical perfection. That goal goes all the way back to the very first digital computer.',
      ],
      metrics: { nodes: 1, broken: 0, service: 'OK' },
      good: ['service'],
      scene: {
        nodes: {
          pc: pc(),
          ok: { kind: 'app', x: 14, y: 2, icon: 'CircleCheck', tone: 'green', label: 'Works', sub: 'same input → same output' },
          dead: { kind: 'app', x: 14, y: 11, icon: 'Skull', tone: 'red', label: 'Crashes', sub: 'kernel panic' },
        },
        links: { o: { from: 'pc', to: 'ok', tone: 'green' }, d: { from: 'pc', to: 'dead', tone: 'red', dash: true } },
        notes: [{ x: 26, y: 4, w: 11, text: 'Nothing in between: never a silently wrong answer.', tone: 'paper' }],
      },
    },
    {
      short: 'Partial failure',
      tag: 'problem',
      title: 'Distributed: some parts broken, others fine',
      body: [
        'Once software runs on several computers connected by a network, the idealized model is gone. We have to face the messy physical world.',
        'Some parts of the system can be broken in unpredictable ways while other parts work fine. This is a <span class="term">partial failure</span>. Partial failures are <span class="term">nondeterministic</span>: an operation involving several nodes and the network may sometimes work and sometimes fail. <b>You may not even know whether it succeeded.</b>',
      ],
      callout: { kind: 'book', text: 'Coda Hale’s list: long-lived network partitions inside one datacenter, PDU failures, switch failures, accidental power cycles of whole racks, whole-DC backbone and power failures, and a driver crashing his pickup truck into a DC’s HVAC system.' },
      metrics: { nodes: 4, broken: 2, service: '?' },
      bad: ['service'],
      scene: {
        nodes: {
          c: { kind: 'client', x: 0, y: 7, label: 'Client' },
          n1: { kind: 'server', x: 14, y: 1, label: 'Node 1', state: 'focus' },
          n2: { kind: 'server', x: 14, y: 8, label: 'Node 2', state: 'down', badge: '!' },
          n3: { kind: 'server', x: 14, y: 15, label: 'Node 3' },
          sw: { kind: 'network', x: 28, y: 8, label: 'Rack switch', state: 'down' },
        },
        links: {
          c1: { from: 'c', to: 'n1' }, c2: { from: 'c', to: 'n2', broken: true }, c3: { from: 'c', to: 'n3' },
          s3: { from: 'n3', to: 'sw', broken: true },
        },
        flows: [{ link: 'c1', kind: 'req', bounce: true }, { link: 'c2', kind: 'fail' }, { link: 'c3', kind: 'req' }],
      },
    },
    {
      short: 'The spectrum',
      tag: 'setup',
      title: 'Three ways to build large-scale computing',
      body: [
        'At one end is <span class="term">high-performance computing (HPC)</span>: supercomputers with thousands of CPUs for compute-heavy science such as weather forecasting or molecular dynamics.',
        'At the other end is <span class="term">cloud computing</span>. The term is not well defined, but it usually means multitenant datacenters, commodity machines on an IP network (often Ethernet), elastic on-demand resources and metered billing.',
        'Traditional enterprise datacenters sit somewhere between the two. Each philosophy handles faults very differently.',
      ],
      metrics: { nodes: '1000s', broken: null, service: null },
      scene: {
        nodes: {
          hpc: { kind: 'cpu', x: 0, y: 6, size: 'lg', label: 'Supercomputer', sub: 'HPC', tone: 'violet' },
          ent: { kind: 'server', x: 15, y: 6, size: 'lg', label: 'Enterprise DC', sub: 'in between', tone: 'gray' },
          cloud: { kind: 'cloud', x: 30, y: 6, size: 'lg', label: 'Cloud', sub: 'multitenant', tone: 'blue' },
        },
        links: { a: { from: 'hpc', to: 'ent', dash: true, heads: 'both' }, b: { from: 'ent', to: 'cloud', dash: true, heads: 'both' } },
      },
    },
    {
      short: 'Checkpoint+halt',
      tag: 'technique',
      title: 'Supercomputers turn partial failure into total failure',
      body: [
        'An HPC job checkpoints its state to durable storage from time to time. If one node fails, the usual fix is to <b>stop the whole cluster</b>, repair the node, and restart the computation from the last checkpoint.',
        'So a supercomputer behaves more like one big single-node computer than a distributed system: if any part fails, let everything crash, like a kernel panic.',
        'They use specialized, reliable hardware that talks through shared memory and <span class="term">RDMA</span>, often over multidimensional mesh or torus topologies. That gives very good performance and is reliable enough for HPC.',
      ],
      metrics: { nodes: '1000s', broken: 1, service: 'halted' },
      bad: ['service'],
      scene: {
        groups: {
          ck: { x: 0, y: 1, label: 'Job timeline', cells: [{ t: 'run', tone: 'green' }, { t: 'checkpoint', tone: 'blue' }, { t: 'run', tone: 'green' }, { t: 'node fails', tone: 'red', mark: 'hit' }, { t: 'stop all', tone: 'gray' }, { t: 'restart', tone: 'blue', mark: 'new' }], gap: 0.3 },
        },
        nodes: {
          n1: { kind: 'cpu', x: 4, y: 12, label: 'Node', state: 'dim' },
          n2: { kind: 'cpu', x: 15, y: 12, label: 'Node', state: 'down' },
          n3: { kind: 'cpu', x: 26, y: 12, label: 'Node', state: 'dim' },
        },
        notes: [{ x: 31, y: 9, w: 7, text: 'One fault → whole cluster stops.', tone: 'paper' }],
      },
    },
    {
      short: 'Internet services',
      tag: 'insight',
      title: 'Internet services cannot stop the world',
      body: [
        'This book is about internet services, which look very different. They are <b>online</b>: they must serve users with low latency at any time, so stopping the cluster for repairs is unacceptable. Offline batch jobs like weather simulations can be stopped and restarted cheaply.',
        'Nodes are <b>commodity machines</b>, cheaper for the same performance but with higher failure rates. Networks are IP/Ethernet arranged in <span class="term">Clos topologies</span> for high bisection bandwidth.',
        'With thousands of nodes, <b>something is always broken</b>. If the error-handling strategy were to give up, the system would never work.',
      ],
      metrics: { nodes: '1000s', broken: '≥1 always', service: 'OK' },
      good: ['service'],
      scene: {
        nodes: {
          u: { kind: 'users', x: 0, y: 7, label: 'Users', sub: '24/7' },
          lb: { kind: 'lb', x: 12, y: 7, label: 'Load balancer' },
          s1: { kind: 'server', x: 25, y: 1, label: 'Commodity 1' },
          s2: { kind: 'server', x: 25, y: 8, label: 'Commodity 2', state: 'down' },
          s3: { kind: 'server', x: 25, y: 15, label: 'Commodity 3' },
        },
        links: { a: { from: 'u', to: 'lb' }, b: { from: 'lb', to: 's1' }, c: { from: 'lb', to: 's2', broken: true }, d: { from: 'lb', to: 's3' } },
        flows: [{ link: 'a', kind: 'req', bounce: true }, { link: 'b', kind: 'req' }, { link: 'd', kind: 'req' }],
      },
    },
    {
      short: 'Why tolerate',
      tag: 'solution',
      title: 'Fault tolerance pays off in operations',
      body: [
        'If the system keeps working while nodes fail, you can do a <b>rolling upgrade</b>, restarting one node at a time while users keep being served. In the cloud, if a VM performs badly, kill it and request a new one.',
        'Geographically distributed deployments put data close to users, but then traffic goes over the internet, which is slow and unreliable compared to a local network.',
        'So we must <b>accept partial failure and build fault tolerance into the software</b>. This matters even for small systems: sooner or later some part breaks. Test unlikely faults deliberately too. <i>Suspicion, pessimism and paranoia pay off.</i>',
      ],
      changes: ['+ Rolling upgrade, one node at a time', '+ Replace slow VMs freely', '~ Fault handling is part of the design'],
      metrics: { nodes: 3, broken: 1, service: 'OK' },
      good: ['service'],
      scene: {
        nodes: {
          s1: { kind: 'server', x: 0, y: 6, label: 'v2', tone: 'green', tags: [{ text: 'upgraded', tone: 'green' }] },
          s2: { kind: 'server', x: 12, y: 6, label: 'v1 → v2', state: 'dim', tags: [{ text: 'restarting', tone: 'amber' }] },
          s3: { kind: 'server', x: 24, y: 6, label: 'v1' },
          vm: { kind: 'cloud', x: 34, y: 6, label: 'New VM', tone: 'blue' },
        },
        links: { r: { from: 's3', to: 'vm', dash: true, label: 'replace' } },
      },
    },
    {
      short: 'Weakest link?',
      tag: 'insight',
      title: 'A reliable system from unreliable components',
      body: [
        'You might think a system can only be as reliable as its weakest link. Not so: building a more reliable system on a less reliable base is an old idea in computing.',
        '<b>Error-correcting codes</b> send data accurately over a channel that sometimes flips bits. <b>TCP</b> runs on unreliable <b>IP</b>, which may drop, delay, duplicate or reorder packets; TCP retransmits, removes duplicates and puts packets back in order.',
        'There is always a limit. Error correction fails if interference swamps the signal, and TCP <b>cannot remove network delay</b>. Still, the higher layer handles the tricky low-level faults, so the remaining ones are easier to reason about.',
      ],
      callout: { kind: 'insight', text: 'This is the pattern for the rest of the book: hide some faults behind an abstraction, and be clear about which faults still get through.' },
      metrics: { nodes: null, broken: null, service: null },
      scene: {
        groups: {
          ip: { x: 0, y: 10, label: 'IP (unreliable)', cells: [{ t: '1' }, { t: '3' }, { t: '3', mark: 'dead', tone: 'red' }, { t: '2' }, { t: '5' }], tone: 'orange' },
          tcp: { x: 24, y: 10, label: 'TCP stream', cells: [{ t: '1' }, { t: '2' }, { t: '3' }, { t: '4', mark: 'new', tone: 'green' }, { t: '5' }], tone: 'green' },
        },
        nodes: { t: { kind: 'worker', x: 18, y: 4, label: 'TCP', sub: 'retransmit, dedupe, reorder' } },

        links: { a: { from: 'ip.2', to: 't' }, b: { from: 't', to: 'tcp.3' } },
        notes: [{ x: 9, y: 16, w: 22, text: 'Still visible: delay. A lost packet shows up as waiting.', tone: 'paper' }],
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: partial failure is the defining problem',
      body: ['A distributed system has to keep working while some of its parts are broken, and often without knowing which ones.'],
      compare: {
        head: ['', 'Single computer', 'Supercomputer (HPC)', 'Internet service'],
        rows: [
          ['On a fault', 'Crash entirely', 'Stop cluster, restart from checkpoint', 'Keep serving; tolerate it'],
          ['Hardware', 'One machine', 'Specialized, reliable', 'Commodity, fails more'],
          ['Network', 'None', 'Shared memory, RDMA, torus', 'IP/Ethernet, Clos; internet'],
          ['Availability need', 'n/a', 'Offline batch', 'Online, low latency, always'],
        ],
      },
      quiz: {
        q: 'What makes partial failures so hard to deal with?',
        options: ['They only happen in supercomputers', 'They are nondeterministic: the same operation may work or fail, and you may not know which happened', 'They always crash the whole system, which loses data'],
        answer: 1,
        explain: 'In a distributed system some parts fail while others work, unpredictably. An operation across nodes may succeed or fail, and you may not even learn the outcome.',
      },
      metrics: { nodes: '1000s', broken: '≥1', service: 'OK' },
      scene: {
        nodes: {
          a: { kind: 'cpu', x: 0, y: 5, size: 'lg', label: 'All or nothing', sub: 'one machine' },
          b: { kind: 'server', x: 15, y: 5, size: 'lg', label: 'Partial', sub: 'distributed', state: 'hot' },
          c: { kind: 'app', x: 30, y: 5, size: 'lg', icon: 'Shield', tone: 'green', label: 'Tolerate', sub: 'in software' },
        },
        links: { ab: { from: 'a', to: 'b' }, bc: { from: 'b', to: 'c' } },
      },
    },
  ],
};

// Chapter 8 · Faults and partial failures; cloud vs supercomputing (pp. 265–269)
const pc = (o = {}) => ({ kind: 'cpu', x: 0, y: 6, size: 'lg', label: 'One computer', sub: 'idealized model', ...o });

export default {
  id: 'c8-faults',
  chapter: 8,
  order: 1,
  title: 'Faults and Partial Failures',
  summary: 'A checkout can fail while the catalog still works. What can the caller safely retry?',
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
    { text: 'Why a clean crash is easier to handle than silent corruption', step: 2 },
    { text: 'What a partial failure is, and why the same call can work or fail', step: 3 },
    { text: 'How a supercomputer handles a fault: checkpoint, then stop and restart', step: 5 },
    { text: 'Why an internet service has to keep running through faults', step: 6 },
    { text: 'How a reliable system sits on unreliable parts, and where that stops', step: 8 },
  ],
  steps: [
    {
      short: 'Missing reply',
      tag: 'setup',
      title: 'The cart still works. Did checkout save the order?',
      body: [
        'Node A sends an order to B. The catalog still loads, but A gets no receipt. B might be down, or it might have saved the order just before the return link failed.',
        'A sees the same symptom in both cases. Retrying could create a second order. Start by separating what A <b>observed</b> from what it <b>assumes</b> about B.',
      ],
      callout: { kind: 'tip', text: 'Give each order a stable ID. If B records that ID and the order atomically, it can recognize a retry.' },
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
      title: 'Why prefer a clean crash to a wrong result?',
      body: [
        'Consider a function that adds up a fixed list of invoice amounts. Given the same inputs and state, a <span class="term">deterministic</span> calculation returns the same total.',
        'Hardware and operating systems try to preserve that model. If the machine detects an uncorrectable memory error, stopping can be safer than sending out a plausible but wrong invoice.',
        '“Correct result or crash” is a useful simplification, not a law. A single machine can also suffer silent corruption or lose just one device.',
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
        notes: [{ x: 26, y: 4, w: 11, text: 'Prefer a full crash to a wrong answer.', tone: 'paper' }],
      },
    },
    {
      short: 'Partial failure',
      tag: 'problem',
      title: 'Distributed: some parts broken, others fine',
      body: [
        'Software on several computers, linked by a network, does not get that clean model. Some parts can be broken while other parts work. That is a <span class="term">partial failure</span>.',
        'Partial failures are <span class="term">nondeterministic</span>. The same call across nodes and the network sometimes works and sometimes fails. <b>You may not even know whether it succeeded.</b>',
      ],
      callout: { kind: 'book', text: 'Several replicas can fail together. A rack that loses power takes every replica in it offline.' },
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
        '<span class="term">High-performance computing (HPC)</span> is one end. Supercomputers with thousands of CPUs run weather forecasts and molecular dynamics.',
        '<span class="term">Cloud computing</span> is the other end. The name is fuzzy. It usually means shared datacenters, commodity machines on IP (often Ethernet), capacity you turn on when you need it, and a bill for what you use.',
        'A traditional enterprise datacenter sits between those two. Each one handles faults differently.',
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
      title: 'One recovery strategy: restart the whole job',
      body: [
        'A weather simulation periodically saves a <b>checkpoint</b>: enough state to resume the calculation. If a node fails, the job can stop all its workers and restart them together from the last complete checkpoint.',
        'Restarting from one consistent state avoids mixing results from different simulation steps. More frequent checkpoints cost more I/O but reduce the work lost on a crash.',
        'These jobs often run on specialized hardware with fast communication such as <span class="term">remote direct memory access (RDMA)</span>, which lets one machine access memory on another.',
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
        notes: [{ x: 31, y: 9, w: 7, text: 'One fault → whole job stops.', tone: 'paper' }],
      },
    },
    {
      short: 'Internet services',
      tag: 'insight',
      title: 'Internet services cannot stop the world',
      body: [
        'Shoppers cannot wait for a cluster restart whenever a server fails. A load balancer can route requests to surviving servers if they have enough spare capacity and access to the required data.',
        'Many services use <b>commodity machines</b> connected by Ethernet. Lower hardware costs make it practical to run extra replicas, but the software must handle failures.',
        'Even if each machine rarely fails, a large fleet can have several repairs underway at once. Stopping everything for each repair would turn local faults into repeated outages.',
      ],
      metrics: { nodes: '1000s', broken: 1, service: 'OK' },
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
        'If the service keeps running while a node fails, you can do a <b>rolling upgrade</b>: restart one node at a time, and users stay served. In the cloud, kill a slow VM and request a new one.',
        'Putting data near users sends traffic over the internet. That path is slower and less reliable than a local network.',
        'Test the failure path: take a replica offline, watch latency on its peers, then check that the replica catches up before you restart the next one.',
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
        'A system is not limited to its weakest part. Building a more reliable layer on a less reliable base is an old idea.',
        '<b>Error-correcting codes</b> get data across a channel that flips some bits. <b>IP</b> may drop, delay, duplicate, or reorder packets. <b>TCP</b> retransmits, drops duplicates, and puts packets back in order.',
        'There is a limit. Error correction fails when interference swamps the signal. TCP <b>cannot remove delay</b>. The higher layer still helps: it handles the low-level faults, so the ones left are easier to reason about.',
      ],
      callout: { kind: 'insight', text: 'Hide some faults behind a cleaner interface. Say which faults still get through.' },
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
      body: ['A distributed system has to keep working while some parts are broken. Often you do not know which parts.'],
      compare: {
        head: ['', 'Single computer', 'Supercomputer (HPC)', 'Internet service'],
        rows: [
          ['On a fault', 'Ideally, fail cleanly', 'Stop job, restart from checkpoint', 'Keep serving; tolerate it'],
          ['Hardware', 'One machine', 'Specialized, reliable', 'Commodity, fails more'],
          ['Communication', 'Local memory', 'Often shared memory or RDMA', 'Usually IP over Ethernet'],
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
          a: { kind: 'cpu', x: 0, y: 5, size: 'lg', label: 'Fail cleanly', sub: 'idealized model' },
          b: { kind: 'server', x: 15, y: 5, size: 'lg', label: 'Partial', sub: 'distributed', state: 'hot' },
          c: { kind: 'app', x: 30, y: 5, size: 'lg', icon: 'Shield', tone: 'green', label: 'Tolerate', sub: 'in software' },
        },
        links: { ab: { from: 'a', to: 'b' }, bc: { from: 'b', to: 'c' } },
      },
    },
  ],
};

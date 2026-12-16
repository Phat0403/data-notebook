// Chapter 1 · Scalability: Approaches for coping with load (pp. 15–16)
export default {
  id: 'c1-coping',
  chapter: 1,
  order: 5,
  title: 'Scalability: Coping with Load (Up, Out, Elastic)',
  summary: 'Scale up, scale out, or both. There is no magic scaling sauce — architectures are built around your load parameters.',
  minutes: 9,
  level: 'beginner',
  pages: '15–16',
  covers: ['Approaches for coping with load'],
  legend: ['req'],
  metrics: [
    { id: 'machines', label: 'Machines', icon: 'Server' },
    { id: 'cost', label: 'Cost', icon: 'CreditCard' },
    { id: 'complexity', label: 'Complexity', icon: 'Puzzle' },
  ],
  goals: [
    { text: 'Expect to rethink the architecture at each order of magnitude', step: 1 },
    { text: 'Scaling up vs scaling out (shared-nothing)', step: 2 },
    { text: 'Elastic vs manually scaled systems', step: 4 },
    { text: 'Why stateful data systems are harder to distribute', step: 5 },
    { text: 'No one-size-fits-all scalable architecture', step: 6 },
  ],
  steps: [
    {
      short: '10× load',
      tag: 'problem',
      title: 'An architecture fits one level of load',
      body: [
        'How do we keep performance good when load parameters grow? An architecture that works at one level of load is <b>unlikely to cope with ten times that load</b>.',
        'On a fast-growing service, expect to rethink the architecture at every order-of-magnitude increase — perhaps more often.',
      ],
      metrics: { machines: 1, cost: '$', complexity: 'low' },
      bad: [],
      scene: {
        nodes: {
          u: { kind: 'users', x: 0, y: 5, label: '10× users', state: 'hot' },
          s: { kind: 'server', x: 12, y: 5, label: 'One server', load: 1, state: 'hot', tags: [{ text: '100% CPU', tone: 'red' }] },
        },
        links: { a: { from: 'u', to: 's' } },
        flows: [{ link: 'a', kind: 'req', rate: 3 }, { link: 'a', kind: 'fail', rate: 0.8 }],
      },
    },
    {
      short: 'Scale up',
      tag: 'technique',
      title: 'Scaling up (vertical)',
      body: [
        '<span class="term">Scaling up</span> — vertical scaling — means moving to a more powerful machine.',
        'A system that runs on one machine is often <b>simpler</b>. But high-end machines get very expensive, so very intensive workloads often can’t avoid scaling out.',
      ],
      metrics: { machines: 1, cost: '$$$$', complexity: 'low' },
      bad: ['cost'],
      scene: {
        nodes: {
          u: { kind: 'users', x: 0, y: 5, label: 'Users' },
          s: { kind: 'server', x: 12, y: 5, size: 'lg', label: 'Bigger machine', sub: 'more CPU, RAM, disk', load: 0.45 },
        },
        links: { a: { from: 'u', to: 's' } },
        flows: [{ link: 'a', kind: 'req', rate: 3, bounce: true }],
      },
    },
    {
      short: 'Scale out',
      tag: 'technique',
      title: 'Scaling out (horizontal)',
      body: [
        '<span class="term">Scaling out</span> — horizontal scaling — distributes load across multiple smaller machines. This is also called a <span class="term">shared-nothing architecture</span>.',
        'Good architectures are usually a <b>pragmatic mix</b>: several fairly powerful machines can be simpler and cheaper than a large number of small virtual machines.',
      ],
      metrics: { machines: 3, cost: '$$', complexity: 'medium' },
      scene: {
        nodes: {
          u: { kind: 'users', x: 0, y: 6, label: 'Users' },
          lb: { kind: 'lb', x: 9, y: 6, label: 'Load balancer' },
          s1: { kind: 'server', x: 19, y: 0, label: 'Node 1', load: 0.4 },
          s2: { kind: 'server', x: 19, y: 6, label: 'Node 2', load: 0.45 },
          s3: { kind: 'server', x: 19, y: 12, label: 'Node 3', load: 0.38 },
        },
        links: { a: { from: 'u', to: 'lb' }, b1: { from: 'lb', to: 's1' }, b2: { from: 'lb', to: 's2' }, b3: { from: 'lb', to: 's3' } },
        flows: [{ link: 'a', kind: 'req', rate: 3 }, { link: 'b1', kind: 'req' }, { link: 'b2', kind: 'req' }, { link: 'b3', kind: 'req' }],
      },
    },
    {
      short: 'Elastic',
      tag: 'tradeoff',
      title: 'Elastic or manual?',
      body: [
        'An <span class="term">elastic</span> system adds resources automatically when it detects more load. Otherwise a human analyses capacity and decides to add machines.',
        'Elasticity helps when load is highly <b>unpredictable</b>. Manually scaled systems are simpler and have fewer operational surprises.',
      ],
      metrics: { machines: '3 → 5', cost: '$$', complexity: 'higher' },
      scene: {
        nodes: {
          u: { kind: 'users', x: 0, y: 12, label: 'Traffic spike', state: 'hot' },
          lb: { kind: 'lb', x: 9, y: 12, label: 'Load balancer' },
          auto: { kind: 'ops', icon: 'Activity', tone: 'teal', x: 9, y: 18, label: 'Autoscaler' },
          s1: { kind: 'server', x: 19, y: 0, label: 'Node 1', load: 0.6 },
          s2: { kind: 'server', x: 19, y: 6, label: 'Node 2', load: 0.6 },
          s3: { kind: 'server', x: 19, y: 12, label: 'Node 3', load: 0.6 },
          s4: { kind: 'server', x: 19, y: 18, label: 'Node 4', tags: [{ text: 'new', tone: 'green' }], load: 0.3 },
          s5: { kind: 'server', x: 19, y: 24, label: 'Node 5', tags: [{ text: 'new', tone: 'green' }], load: 0.3 },
        },
        links: Object.fromEntries([['a', { from: 'u', to: 'lb' }], ...[1, 2, 3, 4, 5].map((i) => [`b${i}`, { from: 'lb', to: `s${i}` }]), ['m', { from: 'auto', to: 's5', dash: true }]]),
        flows: [{ link: 'a', kind: 'req', rate: 4 }, ...[1, 2, 3, 4, 5].map((i) => ({ link: `b${i}`, kind: 'req' }))],
      },
    },
    {
      short: 'State',
      tag: 'insight',
      title: 'Stateless is easy; stateful is hard',
      body: [
        'Spreading <b>stateless</b> services across machines is fairly straightforward. Taking a <b>stateful</b> data system from one node to a distributed setup adds a lot of complexity.',
        'So the common wisdom has been: keep your database on a single node (scale up) until cost or high-availability needs force you to distribute it.',
        'As tools for distributed systems improve, that may change — distributed data systems could become the default even for modest apps.',
      ],
      metrics: { machines: '3 + 1', cost: '$$', complexity: 'medium' },
      scene: {
        nodes: {
          lb: { kind: 'lb', x: 0, y: 6, label: 'Load balancer' },
          s1: { kind: 'server', x: 10, y: 0, label: 'App 1', sub: 'stateless' },
          s2: { kind: 'server', x: 10, y: 6, label: 'App 2', sub: 'stateless' },
          s3: { kind: 'server', x: 10, y: 12, label: 'App 3', sub: 'stateless' },
          db: { kind: 'db', x: 22, y: 6, size: 'lg', label: 'One big database', sub: 'scaled up', tags: [{ text: 'stateful', tone: 'violet' }] },
        },
        links: { b1: { from: 'lb', to: 's1' }, b2: { from: 'lb', to: 's2' }, b3: { from: 'lb', to: 's3' }, d1: { from: 's1', to: 'db' }, d2: { from: 's2', to: 'db' }, d3: { from: 's3', to: 'db' } },
        flows: [{ link: 'd1', kind: 'read', bounce: true, backKind: 'res' }, { link: 'd2', kind: 'write' }, { link: 'd3', kind: 'read', bounce: true, backKind: 'res' }],
      },
    },
    {
      short: 'No magic',
      tag: 'insight',
      title: 'There is no magic scaling sauce',
      body: [
        'Large-scale architectures are highly specific to the application. The problem might be read volume, write volume, data volume, data complexity, response-time needs, access patterns — usually a mix.',
        'A system for <b>100,000 requests/s of 1 kB</b> looks nothing like one for <b>3 requests/min of 2 GB</b> — even though both move the same amount of data.',
      ],
      metrics: { machines: '?', cost: '?', complexity: '?' },
      scene: {
        nodes: {
          a: { kind: 'server', x: 0, y: 4, label: 'System A', sub: '100,000 req/s × 1 kB' },
          b: { kind: 'server', x: 18, y: 4, label: 'System B', sub: '3 req/min × 2 GB' },
        },
        notes: [{ x: 3, y: 10, w: 16, text: 'Both ≈ 100 MB/s of throughput. Completely different designs.', tone: 'amber' }],
      },
    },
    {
      short: 'Assumptions',
      tag: 'tradeoff',
      title: 'Scale for the load you actually have',
      body: [
        'A scalable architecture is built on <b>assumptions</b> about which operations are common and which are rare — the load parameters. If those turn out wrong, scaling effort is wasted at best, counter-productive at worst.',
        'For an early-stage startup or unproven product, <b>iterating quickly on features</b> usually matters more than scaling to a hypothetical future load.',
        'Even so, scalable architectures are built from general-purpose building blocks arranged in familiar patterns — the subject of this book.',
      ],
      metrics: { machines: 1, cost: '$', complexity: 'low' },
      scene: {
        nodes: {
          s: { kind: 'user', icon: 'Sparkles', tone: 'violet', x: 0, y: 4, label: 'Startup' },
          f: { kind: 'app', x: 12, y: 4, label: 'Ship features', tags: [{ text: 'priority', tone: 'green' }] },
          x: { kind: 'server', x: 24, y: 4, label: '“Web scale” cluster', state: 'dim', tags: [{ text: 'premature', tone: 'gray' }] },
        },
        links: { a: { from: 's', to: 'f' }, b: { from: 's', to: 'x', dash: true, curve: 0.3 } },
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: coping with load',
      body: ['Mix scaling up and out pragmatically, add elasticity only if load is unpredictable, and design around your real load parameters.'],
      compare: {
        head: ['Approach', 'Good', 'Costs'],
        rows: [
          ['Scale up', 'Simple, one machine', 'High-end hardware gets very expensive'],
          ['Scale out', 'Cheaper machines, no ceiling', 'Distributed complexity, esp. for state'],
          ['Elastic', 'Handles unpredictable load', 'More operational surprises'],
        ],
      },
      quiz: {
        q: 'Two systems both move ~100 MB/s. One handles 100,000 requests/s of 1 kB; the other 3 requests/min of 2 GB. What follows?',
        options: ['They can share the same architecture', 'Their architectures will look very different', 'The 2 GB system needs no scaling'],
        answer: 1,
        explain: 'Same throughput, different load parameters. Architectures are built around which operations are common — there is no one-size-fits-all scalable architecture.',
      },
      metrics: { machines: '—', cost: '—', complexity: '—' },
      scene: {
        nodes: {
          up: { kind: 'server', x: 0, y: 4, size: 'lg', label: 'Scale up' },
          out: { kind: 'lb', x: 12, y: 4, size: 'lg', label: 'Scale out' },
          el: { kind: 'ops', icon: 'Activity', tone: 'teal', x: 24, y: 4, size: 'lg', label: 'Elastic' },
        },
      },
    },
  ],
};

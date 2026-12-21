// Chapter 1 · Scalability: Approaches for coping with load (pp. 15–16)
export default {
  id: 'c1-coping',
  chapter: 1,
  order: 5,
  title: 'Scalability: Coping with Load (Up, Out, Elastic)',
  summary: 'Mix scaling up and scaling out. There is no generic scalable architecture. Design around the load parameters you actually have.',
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
    { text: 'An architecture that fits one load often needs a rethink at ten times that load', step: 1 },
    { text: 'Scaling up is a bigger machine. Scaling out spreads load across machines', step: 2 },
    { text: 'Elastic systems add machines automatically. Manual scaling is simpler', step: 4 },
    { text: 'Stateless services are easier to spread than a database that holds state', step: 5 },
    { text: 'Same throughput can still need two different architectures', step: 6 },
  ],
  steps: [
    {
      short: '10× load',
      tag: 'problem',
      title: 'An architecture fits one level of load',
      body: [
        'How do you keep performance good when a load parameter grows? An architecture that is right for one level of load is unlikely to cope with <b>ten times</b> that load.',
        'On a fast-growing service, expect to rethink the architecture on every order-of-magnitude increase in load. You may have to do it more often than that.',
      ],
      metrics: { machines: 1, cost: 'low', complexity: 'low' },
      scene: {
        nodes: {
          u: { kind: 'users', x: 0, y: 5, label: '10× load', state: 'hot' },
          s: { kind: 'server', x: 12, y: 5, label: 'Same architecture', load: 1, state: 'hot', tags: [{ text: 'unlikely to cope', tone: 'red' }] },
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
        '<span class="term">Scaling up</span>, or vertical scaling, means moving to a more powerful machine.',
        'A system that runs on a single machine is often simpler. High-end machines can become very expensive, so very intensive workloads often cannot avoid scaling out.',
      ],
      metrics: { machines: 1, cost: 'high', complexity: 'low' },
      bad: ['cost'],
      scene: {
        nodes: {
          u: { kind: 'users', x: 0, y: 5, label: 'Users' },
          s: { kind: 'server', x: 12, y: 5, size: 'lg', label: 'More powerful machine', sub: 'more CPU, memory, disk', load: 0.45 },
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
        '<span class="term">Scaling out</span>, or horizontal scaling, distributes the load across multiple smaller machines. That is also called a <span class="term">shared-nothing</span> architecture.',
        'Good architectures are usually a pragmatic mixture. For example, several fairly powerful machines can still be simpler and cheaper than a large number of small virtual machines.',
      ],
      metrics: { machines: 3, cost: 'mixed', complexity: 'higher' },
      scene: {
        nodes: {
          u: { kind: 'users', x: 0, y: 6, label: 'Users' },
          lb: { kind: 'lb', x: 9, y: 6, label: 'Load balancer' },
          s1: { kind: 'server', x: 19, y: 0, label: 'Machine 1', load: 0.4 },
          s2: { kind: 'server', x: 19, y: 6, label: 'Machine 2', load: 0.45 },
          s3: { kind: 'server', x: 19, y: 12, label: 'Machine 3', load: 0.38 },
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
        'Some systems are <span class="term">elastic</span>: they automatically add computing resources when they detect a load increase. Other systems are scaled manually. A human analyses the capacity and decides to add more machines.',
        'An elastic system can be useful if the load is highly unpredictable. A manually scaled system is simpler, and it may have fewer operational surprises.',
      ],
      metrics: { machines: 5, cost: 'mixed', complexity: 'higher' },
      scene: {
        nodes: {
          u: { kind: 'users', x: 0, y: 6, label: 'Load increase', state: 'hot' },
          lb: { kind: 'lb', x: 9, y: 6, label: 'Load balancer' },
          auto: { kind: 'ops', icon: 'Activity', tone: 'teal', x: 9, y: 13, label: 'Detect and add' },
          s1: { kind: 'server', x: 20, y: 0, label: 'Machine 1', load: 0.55 },
          s2: { kind: 'server', x: 20, y: 5, label: 'Machine 2', load: 0.55 },
          s3: { kind: 'server', x: 20, y: 10, label: 'Machine 3', load: 0.55 },
          s4: { kind: 'server', x: 28, y: 3, label: 'Added', tags: [{ text: 'automatic', tone: 'green' }], load: 0.3 },
          s5: { kind: 'server', x: 28, y: 9, label: 'Added', tags: [{ text: 'automatic', tone: 'green' }], load: 0.3 },
        },
        links: {
          a: { from: 'u', to: 'lb' },
          b1: { from: 'lb', to: 's1' }, b2: { from: 'lb', to: 's2' }, b3: { from: 'lb', to: 's3' },
          b4: { from: 'lb', to: 's4' }, b5: { from: 'lb', to: 's5' },
          m: { from: 'auto', to: 's5', dash: true },
        },
        flows: [{ link: 'a', kind: 'req', rate: 3 }, { link: 'b1', kind: 'req' }, { link: 'b4', kind: 'req' }, { link: 'b5', kind: 'req' }],
      },
    },
    {
      short: 'State',
      tag: 'insight',
      title: 'Stateless is easier than stateful',
      body: [
        'A load balancer can send the next request to any <span class="term">stateless</span> app server. No server holds the only copy of a user’s session.',
        'A database is <span class="term">stateful</span>. Adding a node raises new questions: which data moves, who accepts writes and what happens during a failure?',
        'A bigger database server can delay that complexity. Cost or availability may justify distributing the data even before you run out of space.',
      ],
      metrics: { machines: 4, cost: 'mixed', complexity: 'higher' },
      scene: {
        nodes: {
          lb: { kind: 'lb', x: 0, y: 6, label: 'Load balancer' },
          s1: { kind: 'server', x: 10, y: 0, label: 'App 1', sub: 'stateless' },
          s2: { kind: 'server', x: 10, y: 6, label: 'App 2', sub: 'stateless' },
          s3: { kind: 'server', x: 10, y: 12, label: 'App 3', sub: 'stateless' },
          db: { kind: 'db', x: 22, y: 6, size: 'lg', label: 'Database', sub: 'one node, scaled up', tags: [{ text: 'stateful', tone: 'violet' }] },
        },
        links: { b1: { from: 'lb', to: 's1' }, b2: { from: 'lb', to: 's2' }, b3: { from: 'lb', to: 's3' }, d1: { from: 's1', to: 'db' }, d2: { from: 's2', to: 'db' }, d3: { from: 's3', to: 'db' } },
        flows: [{ link: 'd1', kind: 'read', bounce: true, backKind: 'res' }, { link: 'd2', kind: 'write' }, { link: 'd3', kind: 'read', bounce: true, backKind: 'res' }],
      },
    },
    {
      short: 'No magic',
      tag: 'insight',
      title: 'There is no one-size-fits-all architecture',
      body: [
        'System A handles <b>100,000 requests/s × 1 kB</b>. System B handles <b>3 requests/min × 2 GB</b>. With decimal units both average <b>100 MB/s</b>.',
        'A pays the overhead of parsing and scheduling 100,000 requests every second. B must handle a single object much larger than one second’s average traffic. Streaming each upload can keep memory use bounded.',
        'Throughput alone hides the bottleneck. Measure request rate, payload sizes and response-time requirements separately.',
      ],
      metrics: { machines: 2, cost: 'mixed', complexity: 'specific' },
      scene: {
        nodes: {
          a: { kind: 'server', x: 0, y: 4, label: 'System A', sub: '100,000 req/s × 1 kB' },
          b: { kind: 'server', x: 18, y: 4, label: 'System B', sub: '3 req/min × 2 GB' },
        },
        notes: [{ x: 2, y: 10, w: 22, text: 'Same data throughput. The architectures do not look alike.', tone: 'amber' }],
      },
    },
    {
      short: 'Assumptions',
      tag: 'tradeoff',
      title: 'Scale for the load you actually have',
      body: [
        'An architecture that scales well for one application is built around assumptions about which operations will be common and which will be rare. Those assumptions are the load parameters.',
        'If the assumptions are wrong, the engineering effort for scaling is at best wasted, and at worst counter-productive. In an early-stage startup, or an unproven product, it is usually more important to iterate quickly on product features than to scale for some hypothetical future load.',
        'Even so, scalable architectures are usually built from general-purpose building blocks, arranged in familiar patterns. This book is about those blocks and patterns.',
      ],
      metrics: { machines: 1, cost: 'low', complexity: 'low' },
      scene: {
        nodes: {
          s: { kind: 'user', icon: 'Sparkles', tone: 'violet', x: 0, y: 4, label: 'Early product' },
          f: { kind: 'app', x: 12, y: 4, label: 'Change the product', tags: [{ text: 'usually first', tone: 'green' }] },
          x: { kind: 'server', x: 24, y: 4, label: 'Hypothetical future load', state: 'dim', tags: [{ text: 'not yet', tone: 'gray' }] },
        },
        links: { a: { from: 's', to: 'f' }, b: { from: 's', to: 'x', dash: true, curve: 0.3 } },
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: coping with load',
      body: ['Keep performance good as load grows by adding capacity. Compare larger machines with more machines. Automation can help with unpredictable demand, but it adds operational complexity. Build for the load parameters you actually have.'],
      compare: {
        head: ['Approach', 'What you gain', 'What it costs'],
        rows: [
          ['Scale up', 'One machine is often simpler', 'High-end machines get very expensive'],
          ['Scale out', 'Load spreads across machines', 'Stateful data adds a lot of complexity'],
          ['Elastic', 'Useful when load is unpredictable', 'Manual scaling is simpler, and may surprise you less'],
        ],
      },
      quiz: {
        q: 'Two systems move the same amount of data. One handles 100,000 requests/s of 1 kB. The other handles 3 requests/min of 2 GB. What follows?',
        options: ['They can share the same architecture', 'The architectures will look very different', 'The 2 GB system needs no extra capacity'],
        answer: 1,
        explain: 'The book says these two systems have the same data throughput, and that they look very different. A scalable architecture is specific to the application. There is no one-size-fits-all design.',
      },
      metrics: { machines: 2, cost: 'mixed', complexity: 'specific' },
      scene: {
        nodes: {
          a: { kind: 'server', x: 0, y: 4, label: '100,000 × 1 kB', sub: 'per second' },
          b: { kind: 'server', x: 16, y: 4, label: '3 × 2 GB', sub: 'per minute' },
        },
        notes: [{ x: 2, y: 10, w: 20, text: 'Same throughput. Different load parameters.', tone: 'amber' }],
      },
    },
  ],
};

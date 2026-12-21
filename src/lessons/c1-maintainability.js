// Chapter 1 · Maintainability (pp. 16–21) + chapter summary
export default {
  id: 'c1-maintainability',
  chapter: 1,
  order: 6,
  title: 'Maintainability: Operable, Simple, Evolvable',
  summary: 'Most of the cost of software is ongoing maintenance. Design so operations and future engineers can work on it productively.',
  minutes: 11,
  level: 'beginner',
  pages: '16–21',
  covers: ['Operability', 'Simplicity', 'Evolvability'],
  legend: ['ping', 'event'],
  metrics: [
    { id: 'focus', label: 'Principle', icon: 'Wrench' },
  ],
  goals: [
    { text: 'Most of the cost is maintenance, not the first build', step: 1 },
    { text: 'Operability: what an operations team does, and how the system can help', step: 2 },
    { text: 'Simplicity: remove accidental complexity with an abstraction', step: 4 },
    { text: 'Evolvability: make change easy at the scale of a whole data system', step: 6 },
    { text: 'Reliability, scalability and maintainability, in one picture', step: 7 },
  ],
  steps: [
    {
      short: 'The real cost',
      tag: 'setup',
      title: 'The cost is in maintenance',
      body: [
        'The first release is only the start. Over its lifetime a service often costs more to run, debug, patch and change than it did to build.',
        'Ask three questions. Can the on-call engineer restore service (<span class="term">operability</span>)? Can a new teammate understand it (<span class="term">simplicity</span>)? Can the team adapt it to new requirements (<span class="term">evolvability</span>)?',
      ],
      metrics: { focus: '3 principles' },
      scene: {
        nodes: {
          o: { kind: 'ops', tone: 'teal', x: 0, y: 4, size: 'lg', label: 'Operability', sub: 'easy to run' },
          s: { kind: 'server', icon: 'Puzzle', tone: 'blue', x: 12, y: 4, size: 'lg', label: 'Simplicity', sub: 'easy to understand' },
          e: { kind: 'server', icon: 'GitBranch', tone: 'green', x: 24, y: 4, size: 'lg', label: 'Evolvability', sub: 'easy to change' },
        },
      },
    },
    {
      short: 'Operations',
      tag: 'technique',
      title: 'Operability: what operations teams do',
      body: [
        'A deployment slows checkout. The on-call engineer needs to spot the slowdown, restore service and find the cause. Capacity planning, security patches and safe configuration changes help prevent incidents.',
        'Automate routine work, but give people a way to verify the automation. Document recovery and migration procedures so the next engineer can use them without the original author.',
      ],
      metrics: { focus: 'Operability · 10 duties' },
      scene: {
        nodes: {
          ops: { kind: 'ops', x: 10, y: 7, size: 'lg', label: 'Ops team' },
          mon: { kind: 'chart', x: 0, y: 0, label: 'Health and restore' },
          rca: { kind: 'bug', x: 10, y: 0, label: 'Find the cause' },
          patch: { kind: 'server', icon: 'Shield', tone: 'green', x: 20, y: 0, label: 'Patch and secure' },
          cap: { kind: 'chart', icon: 'Gauge', x: 0, y: 14, label: 'Capacity planning' },
          dep: { kind: 'worker', x: 10, y: 14, label: 'Deploy and configure' },
          kn: { kind: 'file', icon: 'BookOpen', x: 20, y: 14, label: 'Keep the knowledge' },
        },
        links: Object.fromEntries(['mon', 'rca', 'patch', 'cap', 'dep', 'kn'].map((k) => [k, { from: 'ops', to: k, dash: true }])),
      },
    },
    {
      short: 'Help ops',
      tag: 'solution',
      title: 'How a data system helps operations',
      body: [
        'Before taking a node offline, can you see whether the rest have enough capacity? Monitoring should expose both user impact and the internal state that explains it.',
        'Make routine actions predictable. Provide safe defaults, standard automation hooks and a documented way to override them when automatic recovery makes things worse.',
        'Avoid depending on a specific machine. Operators should be able to replace one without taking down the service.',
      ],
      metrics: { focus: 'Operability · 7 helps' },
      scene: {
        nodes: {
          s1: { kind: 'server', x: 0, y: 4, label: 'Node 1' },
          s2: { kind: 'server', x: 9, y: 4, label: 'Node 2', state: 'dim', tags: [{ text: 'down for maintenance', tone: 'amber' }] },
          s3: { kind: 'server', x: 18, y: 4, label: 'Node 3' },
          mon: { kind: 'chart', x: 9, y: 12, label: 'Monitoring', sub: 'runtime behavior' },
        },
        links: { a: { from: 's1', to: 'mon', dash: true }, b: { from: 's3', to: 'mon', dash: true } },
        flows: [{ link: 'a', kind: 'ping', rate: 0.8 }, { link: 'b', kind: 'ping', rate: 0.8 }],
        notes: [{ x: 20, y: 11, w: 12, text: 'One node is down. The service keeps running.', tone: 'green' }],
      },
    },
    {
      short: 'Complexity',
      tag: 'problem',
      title: 'Simplicity: complexity slows everyone down',
      body: [
        'Suppose changing a price means updating five services, each with a different name for the same field. One missed dependency can leave customers seeing different prices.',
        'This is tight coupling: one change forces many others. Add special cases and hidden state, and even a small fix becomes risky. Engineers sometimes call the result a <span class="term">big ball of mud</span>.',
        'Simplify by making the dependencies explicit. A simple user interface alone cannot fix tangled internals.',
      ],
      metrics: { focus: 'Simplicity · symptoms' },
      scene: {
        nodes: {
          a: { kind: 'app', x: 0, y: 0, label: 'Module A' }, b: { kind: 'app', x: 12, y: 0, label: 'Module B' }, c: { kind: 'app', x: 24, y: 0, label: 'Module C' },
          d: { kind: 'app', x: 6, y: 10, label: 'Module D' }, e: { kind: 'app', x: 18, y: 10, label: 'Module E', state: 'hot', tags: [{ text: 'special case', tone: 'red' }] },
        },
        links: {
          ab: { from: 'a', to: 'b', heads: 'both' }, bc: { from: 'b', to: 'c', heads: 'both' }, ac: { from: 'a', to: 'c', curve: 0.25, heads: 'both' },
          ad: { from: 'a', to: 'd', heads: 'both' }, ae: { from: 'a', to: 'e', heads: 'both' }, be: { from: 'b', to: 'e', heads: 'both' },
          cd: { from: 'c', to: 'd', heads: 'both' }, de: { from: 'd', to: 'e', heads: 'both' }, bd: { from: 'b', to: 'd', heads: 'both' },
        },
      },
    },
    {
      short: 'Abstraction',
      tag: 'solution',
      title: 'Remove accidental complexity with abstraction',
      body: [
        'Tax rules belong to the problem. Duplicating the same rounding logic across services is <span class="term">accidental complexity</span>: the implementation created it.',
        'An <span class="term">abstraction</span> gives callers a simpler interface. Put rounding behind one tested function and every caller benefits from a fix.',
        'SQL does this on a larger scale. You ask for matching rows without writing code to traverse disk pages or manage buffer memory. Those mechanisms still run underneath.',
      ],
      callout: { kind: 'book', text: 'Finding good abstractions is hard. Distributed systems have many good algorithms, and it is much less clear how to package them so the complexity stays manageable.' },
      metrics: { focus: 'Simplicity · abstraction' },
      scene: {
        zones: [{ x: 12, y: -2, w: 22, h: 18, label: 'Hidden by the abstraction', tone: 'gray' }],
        nodes: {
          dev: { kind: 'user', x: 0, y: 6, label: 'Developer' },
          sql: { kind: 'table', icon: 'Code', x: 8, y: 6, size: 'lg', label: 'SQL', tags: [{ text: 'simple facade', tone: 'green' }] },
          btree: { kind: 'index', icon: 'ListTree', x: 18, y: 1, label: 'On-disk structures', state: 'dim' },
          conc: { kind: 'users', x: 29, y: 1, label: 'Concurrent clients', state: 'dim' },
          crash: { kind: 'disk', x: 18, y: 11, label: 'After a crash', state: 'dim' },
          mem: { kind: 'memory', x: 29, y: 11, label: 'In-memory structures', state: 'dim' },
        },
        links: { a: { from: 'dev', to: 'sql' } },
        flows: [{ link: 'a', kind: 'req', bounce: true }],
      },
    },
    {
      short: 'Change',
      tag: 'technique',
      title: 'Evolvability: making change easy',
      body: [
        'Imagine switching from merging tweets on read to building timelines on write. How many clients must change? If they all call the same timeline API, you can replace the implementation without rewriting each client.',
        'That is <span class="term">evolvability</span> at system scale. Refactoring and tests still help, but now the change spans services and stored data. Check that old and new paths return the same feed before switching traffic.',
      ],
      metrics: { focus: 'Evolvability' },
      scene: {
        nodes: {
          v1: { kind: 'db', x: 0, y: 5, label: 'Approach 1', sub: 'merge on read' },
          v2: { kind: 'worker', x: 16, y: 5, label: 'Approach 2', sub: 'fan-out on write' },
        },
        links: { m: { from: 'v1', to: 'v2', label: 'change the whole system', tone: 'green' } },
        flows: [{ link: 'm', kind: 'event', rate: 0.6 }],
      },
    },
    {
      short: 'Chapter map',
      tag: 'insight',
      title: 'Chapter 1 in one picture',
      body: [
        '“Return my feed” is a <b>functional requirement</b>. How fast it must load and how it behaves during a fault are <b>non-functional requirements</b>.',
        '<b>Reliability:</b> if a cache node fails, can readers still get the right posts?',
        '<b>Scalability:</b> if reads double, what happens to p99 and how much capacity restores it?',
        '<b>Maintainability:</b> can the next engineer diagnose a stale feed, change the fan-out strategy and roll it back safely?',
      ],
      metrics: { focus: '3 concerns' },
      scene: {
        nodes: {
          app: { kind: 'app', x: 12, y: 0, size: 'lg', label: 'Data system' },
          r: { kind: 'server', icon: 'Shield', tone: 'green', x: 0, y: 10, label: 'Reliability', sub: 'faults need not be failures' },
          s: { kind: 'server', icon: 'ChartColumn', tone: 'blue', x: 12, y: 10, label: 'Scalability', sub: 'load parameters, percentiles' },
          m: { kind: 'server', icon: 'Wrench', tone: 'orange', x: 24, y: 10, label: 'Maintainability', sub: 'operable, simple, evolvable' },
        },
        links: { a: { from: 'app', to: 'r' }, b: { from: 'app', to: 's' }, c: { from: 'app', to: 'm' } },
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: maintainability',
      body: ['Design for the engineers and operators who will keep the system running, and who will have to change it.'],
      compare: {
        head: ['Principle', 'Goal', 'What helps'],
        rows: [
          ['Operability', 'Operations can keep it running smoothly', 'Visibility, automation, no single-machine dependency, predictable behavior'],
          ['Simplicity', 'A new engineer can understand the system', 'An abstraction that removes accidental complexity'],
          ['Evolvability', 'Later changes are easier to make', 'Simple systems, and abstractions you can modify'],
        ],
      },
      quiz: {
        q: 'Which of these is accidental complexity?',
        options: ['A tax application has to handle many tax rules', 'Special-case code that works around a quirk in another module', 'A chat application has to deliver messages in real time'],
        answer: 1,
        explain: 'Accidental complexity is not inherent in the problem the users see. It comes from the implementation. Tax rules and real-time delivery are part of the problem. A special case that works around another module is not.',
      },
      metrics: { focus: '3 principles' },
      scene: {
        nodes: {
          o: { kind: 'ops', tone: 'teal', x: 0, y: 4, size: 'lg', label: 'Operability' },
          s: { kind: 'server', icon: 'Puzzle', tone: 'blue', x: 12, y: 4, size: 'lg', label: 'Simplicity' },
          e: { kind: 'server', icon: 'GitBranch', tone: 'green', x: 24, y: 4, size: 'lg', label: 'Evolvability' },
        },
      },
    },
  ],
};

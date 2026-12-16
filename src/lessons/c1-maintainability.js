// Chapter 1 · Maintainability (pp. 16–21) + chapter summary
export default {
  id: 'c1-maintainability',
  chapter: 1,
  order: 6,
  title: 'Maintainability: Operable, Simple, Evolvable',
  summary: 'Most of the cost of software comes after launch. Design so the people who run and change it can do so easily.',
  minutes: 11,
  level: 'beginner',
  pages: '16–21',
  covers: ['Operability', 'Simplicity', 'Evolvability'],
  legend: ['ping', 'event'],
  metrics: [
    { id: 'focus', label: 'Principle', icon: 'Wrench' },
  ],
  goals: [
    { text: 'Why maintenance is where the cost is', step: 1 },
    { text: 'Operability: what ops teams do and how systems help them', step: 2 },
    { text: 'Simplicity: accidental complexity and abstraction', step: 4 },
    { text: 'Evolvability: agility at the level of a whole data system', step: 6 },
    { text: 'The chapter in one picture', step: 7 },
  ],
  steps: [
    {
      short: 'The real cost',
      tag: 'setup',
      title: 'The cost is in maintenance',
      body: [
        'Most of the cost of software is not initial development but <b>ongoing maintenance</b>: fixing bugs, keeping systems running, investigating failures, adapting to new platforms and use cases, repaying technical debt, adding features.',
        'Nobody loves maintaining someone else’s legacy system. But we can design software to minimise that pain — and avoid creating legacy ourselves. Three principles:',
        '<span class="term">Operability</span> — easy for operations to keep it running. <span class="term">Simplicity</span> — easy for new engineers to understand. <span class="term">Evolvability</span> — easy to change for unanticipated needs (also called extensibility, modifiability or plasticity).',
      ],
      metrics: { focus: 'All 3 principles' },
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
        '“Good operations can often work around bad software, but good software cannot run reliably with bad operations.” Automation helps, but humans still set it up and check it works.',
        'A good ops team monitors health and restores service quickly; tracks down causes of failures and degraded performance; keeps software and platforms patched; watches how systems affect each other; plans capacity before problems hit; builds tools for deployment and configuration; performs complex maintenance like platform migrations; keeps security intact through config changes; defines predictable processes; and <b>preserves knowledge</b> as people come and go.',
      ],
      metrics: { focus: 'Operability · 10 ops duties' },
      scene: {
        nodes: {
          ops: { kind: 'ops', x: 10, y: 7, size: 'lg', label: 'Ops team' },
          mon: { kind: 'chart', x: 0, y: 0, label: 'Monitor health' },
          rca: { kind: 'bug', x: 10, y: 0, label: 'Find root causes' },
          patch: { kind: 'server', icon: 'Shield', tone: 'green', x: 20, y: 0, label: 'Patch & secure' },
          cap: { kind: 'chart', icon: 'Gauge', x: 0, y: 14, label: 'Capacity planning' },
          dep: { kind: 'worker', x: 10, y: 14, label: 'Deploy & configure' },
          kn: { kind: 'file', icon: 'BookOpen', x: 20, y: 14, label: 'Keep knowledge' },
        },
        links: Object.fromEntries(['mon', 'rca', 'patch', 'cap', 'dep', 'kn'].map((k) => [k, { from: 'ops', to: k, dash: true }])),
      },
    },
    {
      short: 'Help ops',
      tag: 'solution',
      title: 'How a data system makes ops easy',
      body: [
        'Good operability makes routine tasks easy, so the team can focus on high-value work. Data systems can:',
        'Give <b>visibility</b> into runtime behaviour and internals (good monitoring). Support <b>automation</b> and standard tools. Avoid dependence on <b>individual machines</b>, so one can be taken down while the whole keeps running. Offer good <b>documentation</b> and a clear operational model (“if I do X, Y happens”). Have good <b>defaults</b> but let admins override them. <b>Self-heal</b> where appropriate, but give admins manual control. Behave <b>predictably</b>, minimising surprises.',
      ],
      metrics: { focus: 'Operability · 7 ways to help' },
      scene: {
        nodes: {
          s1: { kind: 'server', x: 0, y: 4, label: 'Node 1' },
          s2: { kind: 'server', x: 9, y: 4, label: 'Node 2', state: 'dim', tags: [{ text: 'down for maintenance', tone: 'amber' }] },
          s3: { kind: 'server', x: 18, y: 4, label: 'Node 3' },
          mon: { kind: 'chart', x: 9, y: 13, label: 'Dashboard', sub: 'visible internals' },
        },
        links: { a: { from: 's1', to: 'mon', dash: true }, b: { from: 's3', to: 'mon', dash: true } },
        flows: [{ link: 'a', kind: 'ping', rate: 0.8 }, { link: 'b', kind: 'ping', rate: 0.8 }],
        notes: [{ x: 22, y: 11, w: 10, text: 'The service keeps running while a node is out.', tone: 'green' }],
      },
    },
    {
      short: 'Complexity',
      tag: 'problem',
      title: 'Simplicity: the big ball of mud',
      body: [
        'Small projects can be delightfully simple; large ones often become complex and hard to understand. A project mired in complexity is a <span class="term">big ball of mud</span>.',
        'Symptoms: an exploding state space, tight coupling, tangled dependencies, inconsistent naming, performance hacks, special cases working around problems elsewhere.',
        'Complexity overruns budgets and schedules, and makes bugs more likely: hidden assumptions and unexpected interactions are easier to miss.',
      ],
      metrics: { focus: 'Simplicity · 6 symptoms' },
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
        'Simpler does not mean fewer features. It can mean removing <span class="term">accidental complexity</span>: complexity not inherent in the problem the users see, arising only from the implementation (Moseley & Marks).',
        'One of the best tools is <span class="term">abstraction</span>: a clean façade over a lot of detail, reusable across many apps — so quality improvements benefit everyone.',
        'High-level languages hide machine code, registers and syscalls. <b>SQL</b> hides on-disk and in-memory structures, concurrent clients and post-crash inconsistencies.',
      ],
      callout: { kind: 'book', text: 'Good abstractions are hard to find — especially in distributed systems. This book keeps an eye out for them throughout.' },
      metrics: { focus: 'Simplicity · 2 abstractions' },
      scene: {
        zones: [{ x: 12, y: -2, w: 22, h: 18, label: 'Hidden by the abstraction', tone: 'gray' }],
        nodes: {
          dev: { kind: 'user', x: 0, y: 6, label: 'Developer' },
          sql: { kind: 'table', icon: 'Code', x: 8, y: 6, size: 'lg', label: 'SQL', tags: [{ text: 'clean façade', tone: 'green' }] },
          btree: { kind: 'index', icon: 'ListTree', x: 18, y: 1, label: 'On-disk structures', state: 'dim' },
          conc: { kind: 'users', x: 29, y: 1, label: 'Concurrent clients', state: 'dim' },
          crash: { kind: 'disk', x: 18, y: 11, label: 'Crash recovery', state: 'dim' },
          mem: { kind: 'memory', x: 29, y: 11, label: 'In-memory caches', state: 'dim' },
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
        'Requirements never stay still: new facts, new use cases, shifting priorities, feature requests, new platforms, new regulations, growth forcing architectural change.',
        'Agile practices and tools like test-driven development and refactoring help — but usually at the scale of a few source files. This book looks for agility at the level of a <b>whole data system</b>.',
        'Example: how would you “refactor” Twitter’s timelines from approach 1 (merge on read) to approach 2 (fan-out on write)? Simple systems with good abstractions are easier to change. We call agility at this level <span class="term">evolvability</span>.',
      ],
      metrics: { focus: 'Evolvability · 1 → 2 refactor' },
      scene: {
        nodes: {
          v1: { kind: 'db', x: 0, y: 5, label: 'Approach 1', sub: 'merge on read' },
          v2: { kind: 'worker', x: 16, y: 5, label: 'Approach 2', sub: 'fan-out on write' },
        },
        links: { m: { from: 'v1', to: 'v2', label: 'refactor a whole system?', tone: 'green' } },
        flows: [{ link: 'm', kind: 'event', rate: 0.6 }],
      },
    },
    {
      short: 'Chapter map',
      tag: 'insight',
      title: 'Chapter 1 in one picture',
      body: [
        'Apps have <b>functional</b> requirements (what they do) and <b>non-functional</b> ones (security, reliability, compliance, scalability, compatibility, maintainability).',
        '<b>Reliability</b>: work correctly when hardware, software or humans fault. <b>Scalability</b>: describe load and performance with numbers, then add capacity to keep performance good. <b>Maintainability</b>: good abstractions reduce complexity and ease change; good operability means visibility and control.',
        'No quick answers — but recurring patterns and techniques, which the next chapters explore.',
      ],
      metrics: { focus: 'Summary · 3 concerns' },
      scene: {
        nodes: {
          app: { kind: 'app', x: 12, y: 0, size: 'lg', label: 'Your data system' },
          r: { kind: 'server', icon: 'Shield', tone: 'green', x: 0, y: 10, label: 'Reliability', sub: 'faults ≠ failures' },
          s: { kind: 'server', icon: 'ChartColumn', tone: 'blue', x: 12, y: 10, label: 'Scalability', sub: 'load params · percentiles' },
          m: { kind: 'server', icon: 'Wrench', tone: 'orange', x: 24, y: 10, label: 'Maintainability', sub: 'operable · simple · evolvable' },
        },
        links: { a: { from: 'app', to: 'r' }, b: { from: 'app', to: 's' }, c: { from: 'app', to: 'm' } },
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: maintainability',
      body: ['Design for the people who will run and change the system for years.'],
      compare: {
        head: ['Principle', 'Goal', 'Main tool'],
        rows: [
          ['Operability', 'Ops can keep it running smoothly', 'Visibility, automation, sane defaults, predictability'],
          ['Simplicity', 'New engineers can understand it', 'Abstraction that removes accidental complexity'],
          ['Evolvability', 'Future changes are easy', 'Simple systems with good abstractions'],
        ],
      },
      quiz: {
        q: 'Which is accidental complexity?',
        options: ['A tax app having to handle many tax rules', 'Special-case code that works around a quirk in another module', 'A chat app needing real-time delivery'],
        answer: 1,
        explain: 'Accidental complexity is not inherent in the problem users see; it comes from the implementation. Tax rules and real-time chat are essential to the problem; workaround hacks are not.',
      },
      metrics: { focus: 'All 3 principles' },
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

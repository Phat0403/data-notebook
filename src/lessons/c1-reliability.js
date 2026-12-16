// Chapter 1 · Reliability (pp. 4–8)
const users = { kind: 'users', x: 0, y: 5, label: 'Users' };
const app = (o = {}) => ({ kind: 'server', x: 10, y: 5, label: 'App server', ...o });
const db = (o = {}) => ({ kind: 'db', x: 20, y: 5, label: 'Database', ...o });

export default {
  id: 'c1-reliability',
  chapter: 1,
  order: 2,
  title: 'Reliability: Faults vs Failures',
  summary: 'Things will go wrong — disks, code and people. A reliable system keeps working anyway.',
  minutes: 12,
  level: 'beginner',
  pages: '4–8',
  covers: ['Hardware faults', 'Software errors', 'Human errors', 'How important is reliability?'],
  legend: ['req', 'res', 'fail'],
  metrics: [
    { id: 'faults', label: 'Faults', icon: 'Bug' },
    { id: 'outcome', label: 'Users see', icon: 'Users' },
  ],
  goals: [
    { text: 'What “working correctly” means, and the difference between a fault and a failure', step: 1 },
    { text: 'Hardware faults: random, independent, handled with redundancy', step: 3 },
    { text: 'Software errors: systematic and correlated across nodes', step: 5 },
    { text: 'Human errors — the leading cause of outages — and how to design for them', step: 7 },
    { text: 'Why reliability matters even for “non-critical” apps', step: 9 },
  ],
  steps: [
    {
      short: 'Working correctly',
      tag: 'setup',
      title: 'What does “reliable” mean?',
      body: [
        'For software, we usually expect that the app does what the user expected, tolerates user mistakes, performs well enough under expected load and data volume, and prevents unauthorized access.',
        'Reliability then means, roughly: <b>continuing to work correctly, even when things go wrong</b>.',
        'The things that go wrong are <span class="term">faults</span>. Systems that anticipate faults and cope with them are <span class="term">fault-tolerant</span> or resilient.',
      ],
      metrics: { faults: 0, outcome: 'OK' },
      good: ['outcome'],
      scene: {
        nodes: { users, app: app(), db: db() },
        links: { a: { from: 'users', to: 'app' }, b: { from: 'app', to: 'db' } },
        flows: [{ link: 'a', kind: 'req', bounce: true }, { link: 'b', kind: 'req', bounce: true, rate: 0.8 }],
      },
    },
    {
      short: 'Fault ≠ failure',
      tag: 'insight',
      title: 'A fault is not a failure',
      body: [
        'A <span class="term">fault</span> is one component deviating from its spec. A <span class="term">failure</span> is when the system as a whole stops providing the service to the user.',
        'You cannot reduce the chance of faults to zero. So the goal is fault-tolerance mechanisms that <b>stop faults from turning into failures</b> — building reliable systems from unreliable parts.',
        'You can only tolerate <i>certain types</i> of fault. Surviving Earth being swallowed by a black hole would need hosting in space.',
      ],
      callout: { kind: 'insight', text: 'Counter-intuitively, it can help to trigger faults deliberately — e.g. Netflix’s Chaos Monkey randomly kills processes — so the fault-handling code is exercised constantly. Many critical bugs are in poor error handling.' },
      metrics: { faults: 1, outcome: 'OK' },
      good: ['outcome'],
      scene: {
        nodes: {
          users,
          a1: { kind: 'server', x: 10, y: 1, label: 'Server A' },
          a2: { kind: 'server', x: 10, y: 9, label: 'Server B', state: 'down', tags: [{ text: 'fault', tone: 'red' }] },
          db: db(),
        },
        links: {
          u1: { from: 'users', to: 'a1' }, u2: { from: 'users', to: 'a2', broken: true },
          d1: { from: 'a1', to: 'db' }, d2: { from: 'a2', to: 'db', dash: true },
        },
        flows: [{ link: 'u1', kind: 'req', bounce: true }, { link: 'd1', kind: 'req', bounce: true, rate: 0.8 }],
        notes: [{ x: 18, y: 10, w: 10, text: 'One part broke. The system still serves users: no failure.', tone: 'green' }],
      },
    },
    {
      short: 'Hardware',
      tag: 'problem',
      title: 'Hardware faults happen all the time',
      body: [
        'Disks crash, RAM goes bad, the power grid blacks out, someone unplugs the wrong cable. In a large data center this happens <b>constantly</b>.',
        'Hard disks have a <span class="term">mean time to failure (MTTF)</span> of about 10–50 years. With 10,000 disks, expect on average <b>one disk to die every day</b>.',
      ],
      callout: { kind: 'book', text: 'Hardware faults are usually random and independent: one disk failing says little about another (apart from weak correlations like rack temperature).' },
      metrics: { faults: '1 / day', outcome: 'At risk' },
      bad: ['faults'],
      scene: {
        groups: {
          disks: { x: 0, y: 2, cw: 1.6, ch: 1.6, gap: 0.3, label: '10,000 disks (a slice of them)', note: 'MTTF ≈ 10–50 years each → ~1 failure per day across the fleet',
            cells: [' ', ' ', ' ', ' ', ' ', ' ', ' ', { t: '✕', tone: 'red', mark: 'new' }, ' ', ' ', ' ', ' ', ' ', ' ', ' ', ' ', ' ', ' '].map((c) => (typeof c === 'string' ? { t: c, tone: 'gray' } : c)) },
        },
        nodes: {
          d1: { kind: 'disk', x: 4, y: 8, label: 'Disk' }, r: { kind: 'memory', x: 12, y: 8, label: 'RAM' },
          p: { kind: 'server', icon: 'Zap', tone: 'amber', x: 20, y: 8, label: 'Power' }, n: { kind: 'network', x: 28, y: 8, label: 'Network cable' },
        },
      },
    },
    {
      short: 'Redundancy',
      tag: 'technique',
      title: 'First answer: redundant hardware',
      body: [
        'The classic response is to add <span class="term">redundancy</span> to individual components: disks in <b>RAID</b>, servers with dual power supplies and hot-swappable CPUs, data centers with batteries and diesel generators.',
        'When one component dies, its twin takes over while the broken one is replaced. This cannot prevent every failure, but it can keep one machine running for years.',
      ],
      changes: ['+ RAID mirror', '+ Dual power supply', '+ Backup generator'],
      metrics: { faults: 1, outcome: 'OK' },
      good: ['outcome'],
      scene: {
        zones: [{ x: 4, y: -2, w: 20, h: 14, label: 'One machine', tone: 'blue' }],
        nodes: {
          users: { kind: 'users', x: -6, y: 5, label: 'Users' },
          d1: { kind: 'disk', x: 8, y: 2, label: 'Disk 1', state: 'down', tags: [{ text: 'dead', tone: 'red' }] },
          d2: { kind: 'disk', x: 8, y: 8, label: 'Disk 2', tags: [{ text: 'mirror takes over', tone: 'green' }] },
          p1: { kind: 'server', icon: 'Zap', tone: 'amber', x: 19, y: 2, label: 'PSU 1' },
          p2: { kind: 'server', icon: 'Zap', tone: 'amber', x: 19, y: 8, label: 'PSU 2' },
        },
        links: { u: { from: 'users', to: 'd2' } },
        flows: [{ link: 'u', kind: 'req', bounce: true }],
      },
    },
    {
      short: 'Lose machines',
      tag: 'solution',
      title: 'Then: tolerate losing whole machines',
      body: [
        'As data volumes grow, apps use more machines — and the rate of hardware faults grows with them. On cloud platforms like AWS, virtual machines can disappear without warning; the platform favours flexibility over single-machine reliability.',
        'So systems move to <b>software fault tolerance</b> that survives losing an entire machine.',
        'Bonus: such a system can be patched <b>one node at a time</b> (a rolling upgrade) with no planned downtime.',
      ],
      changes: ['~ Redundancy moves from hardware to software', '+ Rolling restarts, no downtime'],
      metrics: { faults: 1, outcome: 'OK' },
      good: ['outcome'],
      scene: {
        nodes: {
          users: { kind: 'users', x: 0, y: 6, label: 'Users' },
          lb: { kind: 'lb', x: 9, y: 6, label: 'Load balancer' },
          s1: { kind: 'server', x: 19, y: 0, label: 'Node 1' },
          s2: { kind: 'server', x: 19, y: 6, label: 'Node 2', state: 'down', tags: [{ text: 'VM vanished', tone: 'red' }] },
          s3: { kind: 'server', x: 19, y: 12, label: 'Node 3', tags: [{ text: 'patching…', tone: 'amber' }] },
        },
        links: {
          u: { from: 'users', to: 'lb' }, l1: { from: 'lb', to: 's1' }, l2: { from: 'lb', to: 's2', broken: true }, l3: { from: 'lb', to: 's3', dash: true },
        },
        flows: [{ link: 'u', kind: 'req', bounce: true, rate: 1.4 }, { link: 'l1', kind: 'req', bounce: true, rate: 1.4 }],
      },
    },
    {
      short: 'Software',
      tag: 'problem',
      title: 'Software errors are correlated',
      body: [
        'A <span class="term">systematic error</span> lives inside the system itself. Because every node runs the same code, these faults are <b>correlated across nodes</b> — and cause far more failures than random hardware faults.',
        'Examples: a bug that crashes <b>every</b> app server on one bad input (the leap second of 30 June 2012 hung many apps via a Linux kernel bug); a runaway process eating CPU, memory, disk or bandwidth; a dependency that slows down or returns garbage; <span class="term">cascading failures</span> where one fault triggers the next.',
      ],
      metrics: { faults: 3, outcome: 'Outage' },
      bad: ['faults', 'outcome'],
      scene: {
        nodes: {
          bad: { kind: 'bug', x: 0, y: 6, label: 'Bad input', sub: 'leap second' },
          s1: { kind: 'server', x: 11, y: 0, label: 'Node 1', state: 'down' },
          s2: { kind: 'server', x: 11, y: 6, label: 'Node 2', state: 'down' },
          s3: { kind: 'server', x: 11, y: 12, label: 'Node 3', state: 'down' },
          users: { kind: 'users', x: 22, y: 6, label: 'Users', state: 'hot', tags: [{ text: 'everything is down', tone: 'red' }] },
        },
        links: {
          b1: { from: 'bad', to: 's1', tone: 'red' }, b2: { from: 'bad', to: 's2', tone: 'red' }, b3: { from: 'bad', to: 's3', tone: 'red' },
          u1: { from: 'users', to: 's1', broken: true }, u2: { from: 'users', to: 's2', broken: true }, u3: { from: 'users', to: 's3', broken: true },
        },
        flows: [{ link: 'b1', kind: 'fail' }, { link: 'b2', kind: 'fail' }, { link: 'b3', kind: 'fail' }],
        notes: [{ x: 18, y: 12, w: 12, text: 'Same code everywhere → same bug everywhere, at the same moment.', tone: 'red' }],
      },
    },
    {
      short: 'Assumptions',
      tag: 'technique',
      title: 'No quick fix — only many small habits',
      body: [
        'These bugs often sleep for a long time until an unusual situation triggers them. The software was making an assumption about its environment that was usually true — until it wasn’t.',
        'What helps: think carefully about assumptions and interactions, test thoroughly, isolate processes, let processes crash and restart, and measure, monitor and analyse behaviour in production.',
        'If a system promises something (e.g. a queue’s messages in = messages out), it can <b>check itself while running</b> and raise an alert on any discrepancy.',
      ],
      metrics: { faults: 1, outcome: 'Contained' },
      good: ['outcome'],
      scene: {
        nodes: {
          q: { kind: 'queue', x: 10, y: 5, label: 'Message queue' },
          i: { kind: 'chart', x: 0, y: 5, label: 'In: 1,204' },
          o: { kind: 'chart', x: 20, y: 5, label: 'Out: 1,204', tags: [{ text: 'in = out ✓', tone: 'green' }] },
          mon: { kind: 'ops', x: 10, y: 13, label: 'Self-check', sub: 'alert on mismatch' },
        },
        links: { a: { from: 'i', to: 'q' }, b: { from: 'q', to: 'o' }, m: { from: 'q', to: 'mon', dash: true } },
        flows: [{ link: 'a', kind: 'event' }, { link: 'b', kind: 'event' }, { link: 'm', kind: 'ping', rate: 0.5 }],
      },
    },
    {
      short: 'Humans',
      tag: 'problem',
      title: 'Humans are the biggest risk',
      body: [
        'People design, build and operate systems — and people make mistakes. One study of large internet services found that <b>operator configuration errors were the leading cause of outages</b>; hardware played a role in only 10–25%.',
      ],
      metrics: { faults: 'config error', outcome: 'Outage' },
      bad: ['outcome'],
      scene: {
        groups: {
          causes: { x: 0, y: 0, dir: 'col', cw: 14, label: 'What caused the outage?',
            cells: [{ t: 'Operator configuration errors', tone: 'red', mark: 'new' }, { t: 'Hardware (servers, network) 10–25%', tone: 'gray' }, { t: 'Software & other', tone: 'gray' }] },
        },
        nodes: { ops: { kind: 'ops', x: 22, y: 2, label: 'Operator', tags: [{ text: 'typo in config', tone: 'red' }] } },
      },
    },
    {
      short: 'Design for it',
      tag: 'solution',
      title: 'Designing for human error',
      body: [
        'The best systems combine several approaches:',
        '<b>Minimise opportunities for error</b> with good abstractions, APIs and admin tools — but not so restrictive that people work around them. <b>Decouple</b> where people experiment from where they cause failures: real-data sandboxes. <b>Test</b> at every level, from unit to whole-system and manual.',
        '<b>Recover quickly</b>: fast config rollback, gradual rollouts, tools to recompute data. <b>Monitor</b> clearly — performance metrics and error rates (<span class="term">telemetry</span>). And invest in good management and training.',
      ],
      changes: ['+ Sandbox with real data', '+ Gradual rollout', '+ Fast rollback', '+ Telemetry'],
      metrics: { faults: 1, outcome: '5% of users, briefly' },
      scene: {
        nodes: {
          ops: { kind: 'ops', x: 0, y: 6, label: 'Engineer' },
          sand: { kind: 'server', icon: 'FlaskConical', tone: 'teal', x: 10, y: 0, label: 'Sandbox', sub: 'real data, no users' },
          canary: { kind: 'server', x: 10, y: 6, label: 'Canary 5%', state: 'hot', tags: [{ text: 'errors ↑ → roll back', tone: 'amber' }] },
          fleet: { kind: 'server', x: 10, y: 12, label: 'Fleet 95%', sub: 'untouched' },
          mon: { kind: 'chart', x: 20, y: 6, label: 'Monitoring' },
        },
        links: { a: { from: 'ops', to: 'sand' }, b: { from: 'ops', to: 'canary' }, m: { from: 'canary', to: 'mon' }, f: { from: 'ops', to: 'fleet', dash: true } },
        flows: [{ link: 'a', kind: 'req', rate: 0.6 }, { link: 'b', kind: 'req', rate: 0.6 }, { link: 'm', kind: 'fail', rate: 0.6 }],
      },
    },
    {
      short: 'Why it matters',
      tag: 'insight',
      title: 'How important is reliability?',
      body: [
        'Not just for nuclear plants and air traffic control. Bugs in business apps cost productivity (and legal risk if figures are wrong); e-commerce outages cost revenue and reputation.',
        'Even “non-critical” apps carry responsibility. Imagine a parent storing every photo of their children in your app — and the database gets corrupted.',
        'You may consciously trade reliability for lower cost — a prototype for an unproven market, a thin-margin service — but <b>know when you are cutting corners</b>.',
      ],
      metrics: { faults: '—', outcome: 'Trust' },
      scene: {
        nodes: {
          parent: { kind: 'user', x: 0, y: 5, label: 'A parent' },
          app: { kind: 'phone', icon: 'Image', tone: 'pink', x: 10, y: 5, label: 'Photo app' },
          db: { kind: 'db', x: 20, y: 5, label: 'Database', state: 'hot', tags: [{ text: 'corrupted?', tone: 'red' }] },
        },
        links: { a: { from: 'parent', to: 'app' }, b: { from: 'app', to: 'db' } },
        flows: [{ link: 'a', kind: 'write', rate: 0.7 }, { link: 'b', kind: 'write', rate: 0.7 }],
        notes: [{ x: 4, y: 11, w: 16, text: 'Would they know how to restore from a backup? Neither would most users.', tone: 'amber' }],
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: reliability',
      body: [
        'Reliability = working correctly even when faults happen. Design so faults don’t become failures.',
      ],
      compare: {
        head: ['Fault type', 'Nature', 'Main defences'],
        rows: [
          ['Hardware', 'Random, mostly independent', 'Redundant components → software that tolerates losing machines'],
          ['Software', 'Systematic, correlated across nodes', 'Question assumptions, test, isolate, crash-restart, monitor, self-check'],
          ['Human', 'Leading cause of outages', 'Good APIs, sandboxes, testing, fast rollback, gradual rollout, telemetry'],
        ],
      },
      quiz: {
        q: 'Why do software bugs usually cause more system failures than hardware faults?',
        options: ['Software is written less carefully than hardware is built', 'The same bug runs on every node, so it strikes many nodes at once', 'Hardware never fails in modern data centers'],
        answer: 1,
        explain: 'Hardware faults are mostly random and independent. A software fault is systematic: every node runs the same code, so one trigger (like the 2012 leap second) can take them all down together.',
      },
      metrics: { faults: '—', outcome: 'OK' },
      good: ['outcome'],
      scene: {
        nodes: {
          hw: { kind: 'disk', x: 0, y: 4, size: 'lg', label: 'Hardware', sub: 'random' },
          sw: { kind: 'bug', x: 12, y: 4, size: 'lg', label: 'Software', sub: 'correlated' },
          hu: { kind: 'ops', x: 24, y: 4, size: 'lg', label: 'Humans', sub: '#1 cause' },
        },
      },
    },
  ],
};

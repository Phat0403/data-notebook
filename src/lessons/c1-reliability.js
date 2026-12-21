// Chapter 1 · Reliability (pp. 4–8)
const users = { kind: 'users', x: 0, y: 5, label: 'Users' };
const app = (o = {}) => ({ kind: 'server', x: 10, y: 5, label: 'App server', ...o });
const db = (o = {}) => ({ kind: 'db', x: 20, y: 5, label: 'Database', ...o });

export default {
  id: 'c1-reliability',
  chapter: 1,
  order: 2,
  title: 'Reliability: Faults vs Failures',
  summary: 'Disks, software and people will go wrong. Reliability means the user still gets the correct service.',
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
    { text: 'What working correctly means, and how a fault differs from a failure', step: 1 },
    { text: 'Hardware faults are mostly random. Add redundant parts, then survive a lost machine', step: 3 },
    { text: 'Why the same bug can take several nodes down together', step: 6 },
    { text: 'How to limit the damage from a configuration mistake', step: 8 },
    { text: 'Why reliability still matters for an ordinary app, such as a photo library', step: 10 },
  ],
  steps: [
    {
      short: 'Working correctly',
      tag: 'setup',
      title: 'What does “reliable” mean?',
      body: [
        'Users expect the software to do the function they asked for. It should tolerate mistakes and unexpected use. Performance should be good enough for the expected load and data volume, and unauthorized access should be blocked.',
        'Taken together, that is working correctly. <b>Reliability</b> means continuing to work correctly, even when things go wrong.',
        'The things that go wrong are <span class="term">faults</span>. A system that anticipates faults and can cope with them is <span class="term">fault-tolerant</span>, or resilient.',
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
        'Server B crashes. That is a <span class="term">fault</span>: one component no longer works as specified. Server A still answers requests correctly and on time, so users see no <span class="term">failure</span>.',
        'If both servers stop answering, the service breaks its promise to users. That is a failure. Fault tolerance means deciding which faults to handle and testing those paths.',
        'Some damage cannot be undone. For example, restoring a database will not make leaked private data secret again. Prevention matters here.',
      ],
      callout: { kind: 'insight', text: 'Netflix’s Chaos Monkey stops processes at random. This tests whether the remaining servers can actually take over.' },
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
        notes: [{ x: 18, y: 10, w: 12, text: 'One component is off spec. Users still get the service.', tone: 'green' }],
      },
    },
    {
      short: 'Hardware',
      tag: 'problem',
      title: 'Hardware faults happen all the time',
      body: [
        'Disks crash. RAM becomes faulty. The power grid has a blackout, or someone unplugs the wrong network cable.',
        'In a large data center, with a lot of machines, this happens all the time. Hard disks are reported to have a <span class="term">mean time to failure (MTTF)</span> of about 10 to 50 years. On a storage cluster of 10,000 disks, expect on average <b>one disk to die per day</b>.',
      ],
      callout: { kind: 'book', text: 'Hardware faults are usually random and independent. One machine’s disk dying does not mean another disk will die. A shared cause, such as rack temperature, is only a weak correlation.' },
      metrics: { faults: '1 / day', outcome: 'At risk' },
      bad: ['faults'],
      scene: {
        groups: {
          disks: { x: 0, y: 2, cw: 1.6, ch: 1.6, gap: 0.3, label: '10,000 disks (a slice of them)', note: 'MTTF about 10–50 years → on average 1 disk dies per day',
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
        'The usual first response is <span class="term">redundancy</span> of the hardware components. Disks may be set up in <b>RAID</b>, servers may have dual power supplies and hot-swappable CPUs, and data centers may have batteries and diesel generators.',
        'When one component dies, the redundant one takes its place while the broken one is replaced. This does not completely prevent hardware faults from causing failures. It is well understood, and it can keep one machine running for years.',
      ],
      changes: ['+ RAID', '+ Dual power supply', '+ Batteries and diesel'],
      metrics: { faults: 1, outcome: 'OK' },
      good: ['outcome'],
      scene: {
        zones: [{ x: 4, y: -2, w: 20, h: 14, label: 'One machine', tone: 'blue' }],
        nodes: {
          users: { kind: 'users', x: -6, y: 5, label: 'Users' },
          d1: { kind: 'disk', x: 8, y: 2, label: 'Disk 1', state: 'down', tags: [{ text: 'dead', tone: 'red' }] },
          d2: { kind: 'disk', x: 8, y: 8, label: 'Disk 2', tags: [{ text: 'spare takes over', tone: 'green' }] },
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
        'Until recently, redundant components were enough for most applications, because losing a whole machine was fairly rare. If you could restore a backup onto a new machine quickly, the downtime was acceptable for most apps. Only a few applications, where high availability was essential, needed several machines.',
        'As data volumes and computing demands grow, applications use more machines, so hardware faults happen more often. On some cloud platforms, such as Amazon Web Services, a virtual machine can become unavailable with no warning. The platform prefers flexibility and elasticity over single-machine reliability.',
        'There is a move toward <b>software fault tolerance</b> that survives the loss of an entire machine. A single server needs planned downtime to reboot, for example to apply an operating-system security patch. A system that tolerates machine loss can be patched one node at a time, with no downtime of the whole system.',
      ],
      changes: ['~ From spare parts to surviving a lost machine', '+ Patch one node at a time'],
      metrics: { faults: 1, outcome: 'OK' },
      good: ['outcome'],
      scene: {
        nodes: {
          users: { kind: 'users', x: 0, y: 6, label: 'Users' },
          lb: { kind: 'lb', x: 9, y: 6, label: 'Load balancer' },
          s1: { kind: 'server', x: 19, y: 0, label: 'Node 1' },
          s2: { kind: 'server', x: 19, y: 6, label: 'Node 2', state: 'down', tags: [{ text: 'VM gone', tone: 'red' }] },
          s3: { kind: 'server', x: 19, y: 12, label: 'Node 3', tags: [{ text: 'patching', tone: 'amber' }] },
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
        'We usually treat hardware faults as random and independent. A <span class="term">systematic error</span> inside the software is different: the same bug is on every node, so the faults are <b>correlated</b>. They tend to cause many more system failures than uncorrelated hardware faults.',
        'A bad input can crash every instance of an application server. On 30 June 2012, a leap second made many applications hang at the same time, because of a bug in the Linux kernel.',
        'A runaway process can use up shared CPU, memory, disk or network. A service you depend on can slow down, stop answering, or return corrupted responses. In a <span class="term">cascading failure</span>, a small fault in one component triggers a fault in the next.',
      ],
      metrics: { faults: 3, outcome: 'Outage' },
      bad: ['faults', 'outcome'],
      scene: {
        nodes: {
          bad: { kind: 'bug', x: 0, y: 6, label: 'Bad input', sub: 'leap second' },
          s1: { kind: 'server', x: 11, y: 0, label: 'Node 1', state: 'down' },
          s2: { kind: 'server', x: 11, y: 6, label: 'Node 2', state: 'down' },
          s3: { kind: 'server', x: 11, y: 12, label: 'Node 3', state: 'down' },
          users: { kind: 'users', x: 22, y: 6, label: 'Users', state: 'hot', tags: [{ text: 'service failed', tone: 'red' }] },
        },
        links: {
          b1: { from: 'bad', to: 's1', tone: 'red' }, b2: { from: 'bad', to: 's2', tone: 'red' }, b3: { from: 'bad', to: 's3', tone: 'red' },
          u1: { from: 'users', to: 's1', broken: true }, u2: { from: 'users', to: 's2', broken: true }, u3: { from: 'users', to: 's3', broken: true },
        },
        flows: [{ link: 'b1', kind: 'fail' }, { link: 'b2', kind: 'fail' }, { link: 'b3', kind: 'fail' }],
        notes: [{ x: 18, y: 12, w: 14, text: 'Same code on every node, so the same bug hits them together.', tone: 'red' }],
      },
    },
    {
      short: 'Assumptions',
      tag: 'technique',
      title: 'No quick fix — only many small habits',
      body: [
        'A rare input can break an assumption that held for years. Test those assumptions, isolate processes and make sure a failed process can restart safely.',
        'Check a promise while the service runs. Suppose a queue starts empty, delivers each message once and never drops one. While it runs, <b>accepted = delivered + outstanding</b>. Only after it drains should the two totals match.',
      ],
      metrics: { faults: 1, outcome: 'Contained' },
      good: ['outcome'],
      scene: {
        nodes: {
          q: { kind: 'queue', x: 10, y: 5, label: 'Message queue' },
          i: { kind: 'chart', x: 0, y: 5, label: 'Messages in' },
          o: { kind: 'chart', x: 20, y: 5, label: 'Messages out', tags: [{ text: 'when drained: in = out', tone: 'green' }] },
          mon: { kind: 'ops', x: 10, y: 13, label: 'Self-check', sub: 'count outstanding too' },
        },
        links: { a: { from: 'i', to: 'q' }, b: { from: 'q', to: 'o' }, m: { from: 'q', to: 'mon', dash: true } },
        flows: [{ link: 'a', kind: 'event' }, { link: 'b', kind: 'event' }, { link: 'm', kind: 'ping', rate: 0.5 }],
      },
    },
    {
      short: 'Humans',
      tag: 'problem',
      title: 'How often does configuration cause outages?',
      body: [
        'Humans design and build these systems, and the operators who keep them running are human. Even with the best intentions, humans are unreliable.',
        'One study of large internet services found that <b>configuration errors by operators were the leading cause of outages</b>. Hardware faults, servers or network, played a role in only <b>10–25%</b> of outages.',
      ],
      metrics: { faults: 'config error', outcome: 'Outage' },
      bad: ['outcome'],
      scene: {
        groups: {
          causes: { x: 0, y: 0, dir: 'col', cw: 16, label: 'What the study found',
            cells: [{ t: 'Operator configuration errors — leading cause', tone: 'red', mark: 'new' }, { t: 'Hardware (servers or network) — 10–25%', tone: 'gray' }] },
        },
        nodes: { ops: { kind: 'ops', x: 22, y: 2, label: 'Operator', tags: [{ text: 'bad config', tone: 'red' }] } },
      },
    },
    {
      short: 'Design for it',
      tag: 'solution',
      title: 'Designing for human error',
      body: [
        '<b>Before rollout:</b> make safe actions easy. Validate configuration, test edge cases and let operators rehearse in an isolated environment with realistic data. Overly restrictive tools encourage workarounds.',
        '<b>During rollout:</b> start with a small group. Compare error rates and response times against the old version. These measurements are <span class="term">telemetry</span>.',
        '<b>After a bad change:</b> roll back quickly. If the old code wrote wrong results, fix the calculation and recompute the affected data. Practice recovery with the team.',
      ],
      changes: ['+ Sandbox with real data', '+ Gradual rollout', '+ Fast rollback', '+ Telemetry'],
      metrics: { faults: 1, outcome: 'small subset' },
      scene: {
        nodes: {
          ops: { kind: 'ops', x: 0, y: 6, label: 'Engineer' },
          sand: { kind: 'server', icon: 'FlaskConical', tone: 'teal', x: 10, y: 0, label: 'Sandbox', sub: 'real data, no users' },
          canary: { kind: 'server', x: 10, y: 6, label: 'Gradual rollout', state: 'hot', tags: [{ text: 'small subset of users', tone: 'amber' }] },
          fleet: { kind: 'server', x: 10, y: 12, label: 'Rest of the fleet', sub: 'not on this change yet' },
          mon: { kind: 'chart', x: 22, y: 6, label: 'Telemetry' },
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
        'Reliability is not only for nuclear power stations and air-traffic control. Bugs in business applications lose productivity, and wrong figures create legal risk. An e-commerce outage can cost a lot of revenue and reputation.',
        'Even a non-critical application carries a responsibility to its users. A parent may store every picture and video of their children in your photo application. How would they feel if that database was corrupted, and would they know how to restore it from a backup?',
        'You may choose to sacrifice reliability to cut development cost, for example a prototype for an unproven market, or to cut operational cost, for example a service with a very narrow profit margin. Be conscious of when you are cutting that corner.',
      ],
      metrics: { faults: 1, outcome: 'corrupted' },
      scene: {
        nodes: {
          parent: { kind: 'user', x: 0, y: 5, label: 'A parent' },
          app: { kind: 'phone', icon: 'Image', tone: 'pink', x: 10, y: 5, label: 'Photo app' },
          db: { kind: 'db', x: 20, y: 5, label: 'Database', state: 'hot', tags: [{ text: 'corrupted', tone: 'red' }] },
        },
        links: { a: { from: 'parent', to: 'app' }, b: { from: 'app', to: 'db' } },
        flows: [{ link: 'a', kind: 'write', rate: 0.7 }, { link: 'b', kind: 'write', rate: 0.7 }],
        notes: [{ x: 4, y: 11, w: 16, text: 'Would they know how to restore it from a backup?', tone: 'amber' }],
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: reliability',
      body: [
        'Reliability means working correctly even when a fault happens. Design so that fault does not become a failure the user sees.',
      ],
      compare: {
        head: ['Fault type', 'Nature', 'Main defences'],
        rows: [
          ['Hardware', 'Usually random and uncorrelated', 'Redundant components, then software that tolerates a lost machine'],
          ['Software', 'Systematic, correlated across nodes', 'Question assumptions, test, isolate, crash and restart, monitor, self-check'],
          ['Human', 'Config errors: leading cause of outages', 'Clear APIs, real-data sandboxes, tests, fast rollback, gradual rollout, telemetry'],
        ],
      },
      quiz: {
        q: 'Why do software bugs usually cause more system failures than hardware faults?',
        options: ['Software is written less carefully than hardware is built', 'The same bug runs on every node, so it strikes many nodes at once', 'Hardware never fails in modern data centers'],
        answer: 1,
        explain: 'Hardware faults are mostly random and independent. A software fault is systematic: every node runs the same code, so one trigger, such as the leap second on 30 June 2012, can take many nodes down together.',
      },
      metrics: { faults: 3, outcome: 'OK' },
      good: ['outcome'],
      scene: {
        nodes: {
          hw: { kind: 'disk', x: 0, y: 4, size: 'lg', label: 'Hardware', sub: 'random' },
          sw: { kind: 'bug', x: 12, y: 4, size: 'lg', label: 'Software', sub: 'correlated' },
          hu: { kind: 'ops', x: 24, y: 4, size: 'lg', label: 'Humans', sub: 'config errors' },
        },
      },
    },
  ],
};

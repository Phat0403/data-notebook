// Chapter 9 · Distributed transactions in practice (pp. 350–354)
const L = (id, label, kind = 'client', tone) => ({ id, label, kind, ...(tone ? { tone } : {}) });

export default {
  id: 'c9-distributed-tx-practice',
  chapter: 9,
  order: 8,
  title: 'Distributed Transactions in Practice',
  summary: 'XA commits unlike systems together. The coordinator is a database, and its failure holds locks.',
  minutes: 15,
  level: 'advanced',
  pages: '350–354',
  covers: ['Distributed transactions in practice'],
  legend: ['write', 'req', 'event'],
  metrics: [
    { id: 'kind', label: 'Transaction kind', icon: 'Split' },
    { id: 'risk', label: 'Operational risk', icon: 'TriangleAlert' },
  ],
  goals: [
    { text: 'Same-database transactions can be tuned. Transactions across unlike systems cannot.', step: 2 },
    { text: 'Ack a queue message only if the database write committed, or both abort.', step: 3 },
    { text: 'XA is a C API from 1991. The coordinator is usually a library in the app process.', step: 4 },
    { text: 'In-doubt transactions keep row locks. A 20-minute coordinator restart holds them for 20 minutes.', step: 5 },
    { text: 'The coordinator log is durable state. If it is not replicated, it is a single point of failure.', step: 7 },
  ],
  steps: [
    {
      short: 'Mixed reputation',
      tag: 'setup',
      title: 'A mixed reputation',
      body: [
        'Distributed transactions, especially 2PC, give a safety guarantee that is hard to get another way. They are also blamed for operational pain, slow commits, and promises they cannot keep. MySQL distributed transactions are reported <b>over 10× slower</b> than single-node ones, mostly from extra <code>fsync</code> calls and extra network round-trips.',
        'Many cloud services skip them for that reason. The design still has lessons worth keeping.',
      ],
      metrics: { kind: '?', risk: '~10× slower (MySQL)' },
      scene: {
        groups: {
          g: { x: 0, y: 2, dir: 'col', cw: 26, ch: 2.4, gap: 0.5, label: 'Reputation', cells: [
            { t: '+ Strong safety guarantee', tone: 'green' },
            { t: '− Operational problems, ~10× slower', tone: 'red' },
          ] },
        },
      },
    },
    {
      short: 'Two kinds',
      tag: 'technique',
      title: 'Database-internal vs. heterogeneous',
      body: [
        '<span class="term">Database-internal</span> transactions stay inside one database product: VoltDB, FoundationDB, or MySQL Cluster NDB. The protocol can be tuned for that software. They can work well.',
        '<span class="term">Heterogeneous</span> transactions cross unlike systems: two vendors\' databases, or a database and a message broker. They must still commit atomically. That case is harder.',
      ],
      metrics: { kind: 'Internal / Heterogeneous', risk: 'Varies' },
      scene: {
        nodes: {
          i1: { kind: 'db', x: 0, y: 2, label: 'DB node A' }, i2: { kind: 'db', x: 10, y: 2, label: 'DB node B' },
          h1: { kind: 'db', x: 24, y: 0, label: 'Database X' }, h2: { kind: 'queue', x: 24, y: 9, label: 'Message broker' },
        },
        links: { a: { from: 'i1', to: 'i2', label: 'same tech' }, b: { from: 'h1', to: 'h2', label: 'different tech', dash: true } },
      },
    },
    {
      short: 'Exactly-once',
      tag: 'case',
      title: 'Exactly-once message processing',
      body: [
        'A heterogeneous transaction can ack a queue message <b>only if</b> the database transaction that handled it committed. One transaction covers both, even when the products differ.',
        'If either side fails, both abort, and the broker redelivers later. The message is processed <b>exactly once</b>, retries included. Every affected system must use the same commit protocol. An email side effect with no 2PC can still be sent twice.',
      ],
      metrics: { kind: 'Heterogeneous', risk: 'Only as safe as the weakest participant' },
      scene: {
        nodes: {
          mq: { kind: 'queue', x: 0, y: 5, label: 'Message queue' },
          app: { kind: 'app', x: 14, y: 5, label: 'Processor' },
          db: { kind: 'db', x: 28, y: 5, label: 'Database' },
        },
        links: { a: { from: 'mq', to: 'app' }, b: { from: 'app', to: 'db' } },
        flows: [{ link: 'a', kind: 'event', bounce: true }, { link: 'b', kind: 'write', bounce: true }],
        notes: [{ x: 6, y: 10, w: 22, text: 'Ack message + commit DB write in one 2PC transaction.' }],
      },
    },
    {
      short: 'XA',
      tag: 'technique',
      title: 'XA: the standard for heterogeneous 2PC',
      body: [
        '<span class="term">X/Open XA</span> (1991) is a <b>C API</b> for a transaction coordinator, not a network protocol. PostgreSQL, MySQL, DB2, SQL Server, Oracle, ActiveMQ, and IBM MQ support it. In Java EE it shows up as JTA, through JDBC and JMS drivers.',
        'The driver asks XA whether this call is part of a distributed transaction. The coordinator is usually a <b>library in the application process</b>, not its own service. It tracks participants, collects prepare replies through callbacks, and logs the outcome on local disk.',
        'A trap in cloud deployments: the coordinator looks like ordinary application code, so teams keep treating the app server as stateless and let auto-scaling kill and replace instances freely. But its local commit log is durable system state. Destroy that disk before in-doubt transactions resolve, and those locks can never be released anywhere, by anyone.',
      ],
      metrics: { kind: 'Heterogeneous (XA)', risk: 'App server now stateful' },
      scene: {
        nodes: {
          app: { kind: 'app', x: 0, y: 5, label: 'App process', sub: 'XA coordinator lib' },
          db1: { kind: 'db', x: 18, y: 0, label: 'Database driver' },
          db2: { kind: 'queue', x: 18, y: 10, label: 'Broker driver' },
        },
        links: { a: { from: 'app', to: 'db1', label: 'XA callbacks' }, b: { from: 'app', to: 'db2', label: 'XA callbacks' } },
      },
    },
    {
      short: 'Locked out',
      tag: 'problem',
      title: 'Holding locks while in doubt',
      body: [
        'A transaction holds row locks until commit or abort. Serializable two-phase locking also takes shared locks on rows it reads. Under 2PC those locks stay for the whole in-doubt time.',
        'If the coordinator takes 20 minutes to restart, the locks are held for 20 minutes. If its log is lost, they stay until an administrator clears them.',
        'Other transactions cannot write those rows. Some databases block readers too. A large part of the app can stall until the in-doubt transaction is resolved.',
      ],
      metrics: { kind: 'Heterogeneous (XA)', risk: 'Locks held 20+ min' },
      bad: ['risk'],
      scene: {
        nodes: {
          row: { kind: 'table', x: 0, y: 4, label: 'Locked row', state: 'hot', tags: [{ text: 'in doubt', tone: 'red' }] },
          t1: { kind: 'app', x: 16, y: 0, label: 'Txn A', state: 'dim', tags: [{ text: 'blocked', tone: 'red' }] },
          t2: { kind: 'app', x: 16, y: 8, label: 'Txn B', state: 'dim', tags: [{ text: 'blocked', tone: 'red' }] },
        },
        links: { a: { from: 't1', to: 'row', broken: true }, b: { from: 't2', to: 'row', broken: true } },
      },
    },
    {
      short: 'Heuristics',
      tag: 'problem',
      title: 'Recovering from coordinator failure',
      body: [
        'A restarted coordinator should resolve every in-doubt transaction from its log. In practice, <span class="term">orphaned</span> ones remain, for example when that log is lost or corrupt. An administrator must inspect each participant and apply the same outcome everywhere, usually during an outage.',
        'Many XA systems offer <span class="term">heuristic decisions</span>: a participant commits or aborts alone, without the coordinator. "Heuristic" means <b>probably breaking atomicity</b>. It is an emergency hatch, not normal operation.',
      ],
      metrics: { kind: 'Heterogeneous (XA)', risk: 'Manual, high-stress recovery' },
      bad: ['risk'],
      scene: {
        nodes: {
          op: { kind: 'ops', x: 0, y: 5, label: 'Administrator', icon: 'UserCog' },
          co: { kind: 'app', x: 16, y: 5, label: 'Coordinator', state: 'down', tags: [{ text: 'log lost', tone: 'red' }] },
          d1: { kind: 'db', x: 32, y: 5, label: 'Participant', tags: [{ text: 'in doubt', tone: 'amber' }] },
        },
        links: { a: { from: 'op', to: 'd1', dash: true } },
      },
    },
    {
      short: 'Limitations',
      tag: 'tradeoff',
      title: 'The coordinator is a database too',
      body: [
        'A coordinator that is not replicated is a <b>single point of failure</b>. Many implementations are not highly available by default. Its log is as critical as the data it coordinates, so the app server is no longer stateless.',
        'XA is a lowest common denominator. It cannot detect deadlocks across different systems. It does not work with serializable snapshot isolation.',
        '2PC needs every participant to answer, so one broken part fails the transaction. Failures get amplified. A database-internal transaction can offer distributed snapshot isolation. It still needs every participant to respond.',
      ],
      metrics: { kind: 'Heterogeneous (XA)', risk: 'SPOF, amplifies failures' },
      bad: ['risk'],
      compare: {
        head: ['Limitation', 'Why it hurts'],
        rows: [['Coordinator is a SPOF', 'Its crash blocks the whole system'], ['App servers become stateful', 'Coordinator log is now critical durable state'], ['Lowest common denominator', 'No cross-system deadlock detection, no SSI'], ['All-or-nothing participation', 'One broken node fails the whole transaction']],
      },
      scene: {
        zones: [{ x: -1, y: -1, w: 32, h: 14, label: 'The coordinator is a database too', tone: 'red' }],
        nodes: {
          co: { kind: 'app', x: 2, y: 5, label: 'Coordinator', sub: 'single point of failure', state: 'hot', tone: 'red' },
          d1: { kind: 'db', x: 16, y: 0, label: 'Participant A' },
          d2: { kind: 'db', x: 16, y: 10, label: 'Participant B' },
          log: { kind: 'log', x: 28, y: 5, label: 'Coordinator log', sub: 'now critical state' },
        },
        links: { a: { from: 'co', to: 'd1' }, b: { from: 'co', to: 'd2' }, c: { from: 'co', to: 'log' } },
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: distributed transactions in practice',
      body: [
        'XA can commit changes across participating systems, such as a queue and a database. If the coordinator fails, prepared participants may hold locks until they learn the decision. Reconstructing a lost decision from participant records is different from guessing independently.',
      ],
      metrics: { kind: 'Heterogeneous (XA)', risk: 'High — operate with care' },
      compare: {
        head: ['Type', 'Can optimize freely?', 'Typical risk'],
        rows: [['Database-internal', 'Yes', 'Lower — one vendor\'s protocol'], ['Heterogeneous (XA)', 'No — lowest common denominator', 'Higher — coordinator SPOF, long lock-holds']],
      },
      quiz: {
        q: 'Why are "heuristic decisions" in XA described as probably breaking atomicity?',
        options: [
          'They let a participant commit or abort an in-doubt transaction on its own, without confirming what the coordinator or other participants actually decided',
          'They are a faster version of the normal 2-phase commit protocol',
          'They only apply to database-internal transactions',
          'They prevent locks from ever being held',
        ],
        answer: 0,
        explain: 'A heuristic decision is a unilateral guess made to escape a stuck in-doubt transaction — it may disagree with what other participants actually did, violating the all-or-nothing guarantee.',
      },
      scene: {
        nodes: {
          co: { kind: 'app', x: 0, y: 5, label: 'Coordinator', state: 'down' },
          d1: { kind: 'db', x: 16, y: 1, label: 'Participant 1', tags: [{ text: 'heuristic commit', tone: 'amber' }] },
          d2: { kind: 'db', x: 16, y: 9, label: 'Participant 2', tags: [{ text: 'heuristic abort ✗', tone: 'red' }] },
        },
      },
    },
  ],
};

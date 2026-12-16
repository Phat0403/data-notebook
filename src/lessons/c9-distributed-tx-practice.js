// Chapter 9 · Distributed transactions in practice (pp. 350–354)
const L = (id, label, kind = 'client', tone) => ({ id, label, kind, ...(tone ? { tone } : {}) });

export default {
  id: 'c9-distributed-tx-practice',
  chapter: 9,
  order: 8,
  title: 'Distributed Transactions in Practice',
  summary: 'XA transactions solve a real problem, but the coordinator becomes a database you must operate as carefully as any other.',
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
    { text: 'Database-internal vs heterogeneous distributed transactions', step: 2 },
    { text: 'Exactly-once message processing via a shared commit protocol', step: 3 },
    { text: 'XA: a C API, not a network protocol, coordinator as library', step: 4 },
    { text: 'Holding locks while in doubt can stall large parts of an app', step: 5 },
    { text: 'The coordinator is itself a database — and often a single point of failure', step: 7 },
  ],
  steps: [
    {
      short: 'Mixed reputation',
      tag: 'setup',
      title: 'A mixed reputation',
      body: [
        'Distributed transactions, especially via 2PC, are prized for a safety guarantee hard to get any other way — and blamed for operational pain, killed performance, and overpromising. Distributed transactions in MySQL have been reported over <b>10× slower</b> than single-node ones, largely from the extra disk <code>fsync</code> calls 2PC needs for crash recovery, plus extra network round-trips.',
        'Many "cloud" services deliberately skip distributed transactions for exactly this reason. Still, there are real lessons to learn from them before dismissing them outright.',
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
        '<span class="term">Database-internal</span> distributed transactions (VoltDB, FoundationDB, MySQL Cluster\'s NDB) run entirely among nodes of the <b>same</b> database software, so the whole protocol can be optimized freely — these can work quite well.',
        '<span class="term">Heterogeneous</span> transactions span different technologies — two vendors\' databases, or a database and a message broker — and must still commit atomically despite being entirely different under the hood. This is the much harder case.',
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
        'Heterogeneous distributed transactions let you acknowledge a queue message as processed <b>if and only if</b> the database transaction handling it committed — one distributed transaction covering both, even across unrelated technologies.',
        'If either side fails, both abort, and the broker safely redelivers later — so each message is effectively processed <b>exactly once</b>, even with retries. But this only works if <b>every</b> affected system supports the same commit protocol: if a message side effect sends an email with no 2PC support, that email can still be duplicated on retry.',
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
        '<span class="term">X/Open XA</span> (1991) is a <b>C API</b> for a transaction coordinator, not a network protocol. It is supported by PostgreSQL, MySQL, DB2, SQL Server, Oracle and brokers like ActiveMQ and IBM MQ — in Java EE, exposed as JTA, under JDBC and JMS drivers.',
        'The driver calls into XA to learn whether an operation is part of a distributed transaction; the coordinator — usually just a <b>library loaded into the application process</b>, not a separate service — tracks participants, collects prepare responses via driver callbacks, and logs the outcome to local disk.',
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
        'A transaction holds row-level locks until it commits or aborts (and shared locks too, for serializable 2PL). With 2PC, a transaction holds those locks for the <b>entire in-doubt period</b>: if the coordinator takes 20 minutes to restart, the locks are held for 20 minutes. If the coordinator\'s log is lost entirely, the locks are held <b>forever</b>, until an administrator intervenes.',
        'While held, other transactions touching those rows — sometimes even readers — are blocked. This can make large parts of an application unavailable until the in-doubt transaction is resolved.',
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
        'In theory, a restarted coordinator cleanly resolves everything from its log. In practice, <span class="term">orphaned in-doubt transactions</span> do occur — e.g. the transaction log itself is lost or corrupted. An administrator must then manually inspect each participant and apply the same outcome everywhere, usually under time pressure during an outage.',
        'Many XA implementations offer <span class="term">heuristic decisions</span>: letting a participant unilaterally commit or abort an in-doubt transaction without the coordinator\'s say-so. "Heuristic" here is a euphemism for <b>probably breaking atomicity</b> — an emergency escape hatch, not for routine use.',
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
        'A non-replicated coordinator is a <b>single point of failure</b> for the whole system — surprisingly, many implementations are not highly available by default. Because the coordinator\'s log is now as critical as the data stores it coordinates, "stateless" app servers built around it are no longer actually stateless.',
        'Because XA must be a lowest common denominator across technologies, it cannot do cross-system deadlock detection, and it does not work with Serializable Snapshot Isolation. And since 2PC needs <b>every</b> participant to respond, a broken part breaks the whole transaction — distributed transactions amplify failures, which runs against the goal of fault tolerance. (Database-internal transactions avoid some of these, e.g. a distributed SSI is possible — but the all-participants-must-respond problem remains.)',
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
        'XA lets heterogeneous systems commit atomically, enabling things like exactly-once message processing — a genuinely useful guarantee. But the coordinator is itself a database that needs the same operational care: its failure holds locks indefinitely, orphaned transactions need manual (heuristic) resolution, and it becomes a single point of failure that amplifies, rather than tolerates, faults.',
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

// Chapter 9 · Consistency guarantees and linearizability (pp. 311–320, Figures 9-1 … 9-4)
const L = (id, label, kind = 'client', tone) => ({ id, label, kind, ...(tone ? { tone } : {}) });

export default {
  id: 'c9-linearizability',
  chapter: 9,
  order: 1,
  title: 'Linearizability: One Copy of the Data',
  summary: 'Linearizability makes replicas look like one copy. It is a recency guarantee, not serializability.',
  minutes: 16,
  level: 'intermediate',
  pages: '311–320',
  covers: ['Consistency Guarantees', 'What makes a system linearizable?'],
  legend: ['write', 'read', 'repl'],
  metrics: [
    { id: 'model', label: 'Guarantee', icon: 'Shield' },
    { id: 'copies', label: 'Copies seen', icon: 'Copy' },
  ],
  goals: [
    { text: 'Eventual consistency only says replicas converge at some unknown time.', step: 2 },
    { text: 'Linearizability means one copy: a later read sees the latest write.', step: 4 },
    { text: 'A read that overlaps a write may return the old value or the new one.', step: 6 },
    { text: 'After a read returns the new value, later reads cannot go back unless another write changes it.', step: 7 },
    { text: 'Strict serializability requires a serial order of transactions that respects real time.', step: 9 },
  ],
  steps: [
    {
      short: 'Abstractions',
      tag: 'setup',
      title: 'Two servers claim to be leader. Which one can take writes?',
      body: [
        'A stops answering. B and C elect C. But A was only cut off, and some clients can still reach it. If A and C both confirm a sale of the last seat, the cluster has a <span class="term">split brain</span>.',
        '<span class="term">Consensus</span> lets nodes agree on a decision, such as who leads a given term. The old leader may not know it lost authority. The system must also prevent it from committing conflicting writes.',
      ],
      metrics: { model: '?', copies: '—' },
      scene: {
        nodes: {
          a: { kind: 'server', x: 0, y: 6, label: 'Node A', tags: [{ text: 'I am leader', tone: 'red' }], icon: 'Crown', tone: 'amber' },
          b: { kind: 'server', x: 14, y: 6, label: 'Node B', state: 'dim' },
          c: { kind: 'server', x: 28, y: 6, label: 'Node C', tags: [{ text: 'I am leader', tone: 'red' }], icon: 'Crown', tone: 'amber' },
        },
        links: { ab: { from: 'a', to: 'b', broken: true }, bc: { from: 'b', to: 'c' } },
        notes: [{ x: 4, y: 11, w: 22, text: 'Split brain: both accept writes, data diverges. Consensus must prevent this.', tone: 'red' }],
      },
    },
    {
      short: 'Eventual',
      tag: 'problem',
      title: 'Eventual consistency: replicas converge… sometime',
      body: [
        'You save x=1, get “ok,” then read x=0 from Replica 2. <span class="term">Eventual consistency</span> promises convergence: if writes stop and communication recovers, replicas eventually agree.',
        'Nothing says when that happens. Until then a read may return anything, or nothing. Write a value and read it back at once, and the read can miss your write on another replica.',
      ],
      callout: { kind: 'warn', text: 'The bad cases show up on a network break or under high concurrency. Tests often miss them.' },
      metrics: { model: 'Eventual', copies: 2 },
      bad: ['model'],
      scene: {
        timeline: {
          w: 38, span: [0, 10],
          lanes: [L('c', 'Client'), L('l', 'Replica 1', 'db'), L('f', 'Replica 2', 'db')],
          items: [
            { msg: 'write x=1', lane: 'c', to: 'l', t: 0.5, t2: 1.8, tone: 'orange' },
            { msg: 'ok', lane: 'l', to: 'c', t: 2, t2: 3.2 },
            { msg: 'read x', lane: 'c', to: 'f', t: 3.6, t2: 4.8, tone: 'blue' },
            { msg: 'x = 0 (old)', lane: 'f', to: 'c', t: 5, t2: 6.2, tone: 'red' },
            { msg: 'replicate', lane: 'l', to: 'f', t: 2.2, t2: 7.8, tone: 'teal' },
            { note: 'converged only now', lane: 'f', t: 8.2 },
          ],
        },
      },
    },
    {
      short: 'Stronger models',
      tag: 'insight',
      title: 'Stronger guarantees cost something',
      body: [
        'A variable in one thread does not do this. You write it, you read it, and you do not get the old value. A database looks like that variable. Its rules are not the same.',
        'Stronger models are easier to use. They may be slower, or they may survive fewer faults. <b>Isolation</b> is about races between transactions. <b>Distributed consistency</b> is about replica state under delay and faults.',
      ],
      metrics: { model: 'Choose', copies: '—' },
      scene: {
        groups: {
          road: { x: 0, y: 2, dir: 'col', cw: 20, ch: 2.6, gap: 0.6, label: 'Roadmap of this chapter', cells: [
            { t: '1 · Linearizability', tone: 'violet', mark: 'new' },
            { t: '2 · Ordering: causality, total order', tone: 'blue' },
            { t: '3 · Distributed transactions → consensus', tone: 'teal' },
          ] },
          scale: { x: 26, y: 2, dir: 'col', cw: 12, ch: 2.6, gap: 0.6, label: 'Stronger ↔ weaker', cells: [
            { t: 'linearizable', tone: 'green' }, { t: 'causal', tone: 'amber' }, { t: 'eventual', tone: 'red' },
          ] },
        },
        notes: [{ x: 26, y: 13.5, w: 13, text: 'Stronger guarantees can cost latency or availability.' }],
      },
    },
    {
      short: 'One copy',
      tag: 'technique',
      title: 'Linearizability: pretend there is only one copy',
      body: [
        'For <span class="term">linearizability</span>, imagine one copy of x. Place each operation at a single instant between its request and response. Can every read return the value of the last write before that instant?',
        'If A gets “ok” for x=1 before B starts reading, B cannot see the earlier x=0 unless another write changes x back. That real-time constraint is the <span class="term">recency guarantee</span>.',
      ],
      metrics: { model: 'Linearizable', copies: 1 },
      good: ['model', 'copies'],
      scene: {
        zones: [{ x: 13, y: -1, w: 20, h: 14, label: 'What clients see: one register x', tone: 'violet' }],
        nodes: {
          c1: { kind: 'client', x: 0, y: 0, label: 'Client A' },
          c2: { kind: 'client', x: 0, y: 6, label: 'Client B' },
          c3: { kind: 'client', x: 0, y: 12, label: 'Client C' },
          x: { kind: 'db', x: 18, y: 6, label: 'x', sub: 'single copy', size: 'lg', tone: 'violet' },
          r: { kind: 'db', x: 28, y: 2, label: 'replica', state: 'dim' },
          r2: { kind: 'db', x: 28, y: 10, label: 'replica', state: 'dim' },
        },
        links: { a: { from: 'c1', to: 'x' }, b: { from: 'c2', to: 'x' }, c: { from: 'c3', to: 'x' }, d: { from: 'x', to: 'r', dash: true }, e: { from: 'x', to: 'r2', dash: true } },
        flows: [{ link: 'a', kind: 'write', bounce: true }, { link: 'b', kind: 'read', bounce: true, rate: 0.8 }, { link: 'c', kind: 'read', bounce: true, rate: 0.6 }],
      },
    },
    {
      short: 'Alice & Bob',
      tag: 'case',
      title: 'Figure 9-1: the World Cup final',
      body: [
        'Alice and Bob are in the same room for the 2014 World Cup final. Germany 1, Argentina 0 reaches the leader and Follower 1. Alice sees it and tells Bob.',
        'Bob reloads <b>after</b> he hears her. His request hits lagging Follower 2, which still says the game is playing. Simultaneous reloads may differ. His query started <i>after</i> hers finished, so the stale page breaks linearizability.',
      ],
      metrics: { model: 'Violated', copies: 2 },
      bad: ['model'],
      scene: {
        timeline: {
          w: 38, span: [0, 10],
          lanes: [L('ref', 'Referee', 'user'), L('ld', 'Leader', 'db'), L('f1', 'Follower 1', 'db'), L('f2', 'Follower 2', 'db'), L('al', 'Alice', 'phone'), L('bo', 'Bob', 'phone')],
          items: [
            { msg: 'insert score', lane: 'ref', to: 'ld', t: 0.3, t2: 1.3, tone: 'orange' },
            { msg: 'replicate', lane: 'ld', to: 'f1', t: 1.5, t2: 2.4, tone: 'teal' },
            { msg: 'replicate (late)', lane: 'ld', to: 'f2', t: 1.5, t2: 8.8, tone: 'teal' },
            { msg: 'select', lane: 'al', to: 'f1', t: 2.8, t2: 3.6, tone: 'blue' },
            { msg: '1–0', lane: 'f1', to: 'al', t: 3.8, t2: 4.6, tone: 'green' },
            { msg: '"Germany won!"', lane: 'al', to: 'bo', t: 4.8, t2: 5.5, tone: 'pink' },
            { msg: 'select', lane: 'bo', to: 'f2', t: 5.6, t2: 6.4, tone: 'blue' },
            { msg: 'still playing', lane: 'f2', to: 'bo', t: 7.6, t2: 8.8, tone: 'red' },
          ],
        },
      },
    },
    {
      short: 'Registers',
      tag: 'technique',
      title: 'Figure 9-2: reads concurrent with a write',
      body: [
        'Clients A, B, and C share one key x, a <span class="term">register</span>: one key, one row, or one document. Each bar runs from request to response. The database handled it somewhere inside the bar. x starts at 0. C writes 1.',
        'A read that <b>ends before</b> the write starts must return 0. A read that <b>starts after</b> the write ends must return 1. A read that <b>overlaps</b> the write may return 0 or 1.',
      ],
      callout: { kind: 'book', text: 'The time axis pretends there is one global clock. That is fine for analysis, if the algorithm cannot read that clock.' },
      metrics: { model: 'Regular?', copies: 2 },
      scene: {
        timeline: {
          w: 38, span: [0, 10],
          lanes: [L('a', 'Client A'), L('b', 'Client B'), L('c', 'Client C')],
          items: [
            { bar: 'read ⇒ 0', lane: 'a', t: 0.3, t2: 2, tone: 'green' },
            { bar: 'read ⇒ 0 or 1', lane: 'a', t: 3.4, t2: 6, tone: 'amber' },
            { bar: 'read ⇒ 1', lane: 'a', t: 8, t2: 9.7, tone: 'green' },
            { bar: 'read ⇒ 0 or 1', lane: 'b', t: 2.6, t2: 5.4, tone: 'amber' },
            { bar: 'read ⇒ 0 or 1', lane: 'b', t: 5.8, t2: 7.4, tone: 'amber' },
            { bar: 'write(x, 1) ⇒ ok', lane: 'c', t: 2.3, t2: 7.6, tone: 'orange' },
          ],
        },
      },
    },
    {
      short: 'Atomic flip',
      tag: 'solution',
      title: 'Figure 9-3: can the next read go back to 0?',
      body: [
        'If an overlapping read may return either value, readers can see x flip 0, then 1, then 0, then 1 during one write. That is a <span class="term">regular register</span>, not one copy.',
        'Linearizability picks <b>one moment</b> inside the write\'s bar where x flips. After any read returns 1, every later read returns 1, <b>even if the write has not finished</b>.',
        'A returns 1 at 4.6. B starts at 5, so B must get 1. A read that started before 4.6 could still return 0 if it overlapped the flip, even if its response arrived last.',
      ],
      metrics: { model: 'Linearizable', copies: 1 },
      good: ['model'],
      scene: {
        timeline: {
          w: 38, span: [0, 10],
          lanes: [L('a', 'Client A'), L('b', 'Client B'), L('c', 'Client C')],
          items: [
            { bar: 'read ⇒ 0', lane: 'a', t: 0.3, t2: 2, tone: 'green' },
            { bar: 'read ⇒ 1', lane: 'a', t: 3, t2: 4.6, tone: 'violet' },
            { bar: 'read ⇒ 1', lane: 'a', t: 7.6, t2: 9.6, tone: 'green' },
            { bar: 'read ⇒ 0', lane: 'b', t: 1.6, t2: 3.2, tone: 'green' },
            { bar: 'read ⇒ 1', lane: 'b', t: 5, t2: 6.6, tone: 'violet' },
            { bar: 'write(x, 1) ⇒ ok', lane: 'c', t: 2.4, t2: 8.4, tone: 'orange' },
            { mark: 'x flips 0→1', t: 3.6, tone: 'violet' },
            { msg: 'must also see 1', lane: 'a', to: 'b', t: 4.6, t2: 5, tone: 'violet' },
          ],
        },
      },
    },
    {
      short: 'CAS & order',
      tag: 'insight',
      title: 'Figure 9-4: joining the dots forward in time',
      body: [
        '<code>cas(x, v_old, v_new)</code> is an atomic <span class="term">compare-and-set</span>. It writes v_new only while x is still v_old. Mark when each operation takes effect. Those marks must be a valid register history, and they must <b>move forward in time</b>.',
        'B may read 1 even if that read was sent before A and D wrote, because the three requests overlap. B may see 1 before A\'s "ok" arrives, because the reply was delayed. D\'s <code>cas(x, 0, 3)</code> fails: x is no longer 0. B must not read 2 after A has already read 4.',
      ],
      callout: { kind: 'tip', text: 'Record every request and response time, then check that some valid order fits. The check is expensive.' },
      metrics: { model: 'Violated', copies: 2 },
      bad: ['model'],
      scene: {
        timeline: {
          w: 40, span: [0, 12],
          lanes: [L('a', 'Client A'), L('b', 'Client B'), L('c', 'Client C'), L('d', 'Client D')],
          items: [
            { bar: 'write(x,1)', lane: 'a', t: 1, t2: 3.6, tone: 'orange' },
            { bar: 'read ⇒ 4', lane: 'a', t: 8.2, t2: 9.6, tone: 'green' },
            { bar: 'read ⇒ 1', lane: 'b', t: 0.3, t2: 2.6, tone: 'green' },
            { bar: 'cas(1,2)', lane: 'b', t: 4.2, t2: 6, tone: 'orange' },
            { bar: 'read ⇒ 2 ✗', lane: 'b', t: 9.9, t2: 11.8, tone: 'red' },
            { bar: 'read⇒1', lane: 'c', t: 2.4, t2: 4, tone: 'green' },
            { bar: 'read⇒2', lane: 'c', t: 6.2, t2: 7.4, tone: 'green' },
            { bar: 'cas(2,4)', lane: 'c', t: 7.8, t2: 11.2, tone: 'orange' },
            { bar: 'write(x,0)', lane: 'd', t: 0.6, t2: 2.2, tone: 'orange' },
            { bar: 'cas(0,3)⇒err', lane: 'd', t: 4.4, t2: 7.2, tone: 'red' },
          ],
        },
      },
    },
    {
      short: 'vs serializable',
      tag: 'tradeoff',
      title: 'Linearizability is not serializability',
      body: [
        'Two doctors each check that the other is on call, then update separate rows to go off duty. Each read and write can be linearizable, yet both doctors leave. This is <b>write skew</b>.',
        '<span class="term">Serializability</span> requires the whole transactions to behave as if run one at a time. The second doctor would see the first leave. <span class="term">Strict serializability</span> also puts a transaction that finished before another began first.',
        'Check the scope of the promise. A query inside a transaction using serializable snapshot isolation (SSI) may miss a write completed after the snapshot but before the query. The query looks stale in isolation, yet the overlapping transactions may still have a valid real-time order.',
      ],
      metrics: { model: 'Different', copies: '—' },
      compare: {
        head: ['', 'Serializability', 'Linearizability'],
        rows: [
          ['Scope', 'Transactions, many objects', 'One register (object)'],
          ['Promise', 'Some serial order', 'Real-time recency'],
          ['Stops write skew?', 'Yes', 'No (unless conflicts are materialized)'],
        ],
      },
      scene: {
        groups: {
          ser: { x: 0, y: 2, dir: 'col', cw: 15, ch: 2.4, gap: 0.5, label: 'Unit being ordered', cells: [{ t: 'Register operations', tone: 'blue' }, { t: 'Transactions', tone: 'green' }, { t: 'Transactions', tone: 'violet' }] },
          lin: { x: 20, y: 2, dir: 'col', cw: 14, ch: 2.4, gap: 0.5, label: 'Required order', cells: [{ t: 'Single copy + real time', tone: 'blue' }, { t: 'Some serial order', tone: 'green' }, { t: 'Serial + real time', tone: 'violet', mark: 'hit' }] },
        },
        links: { s1: { from: 'ser.0', to: 'lin.0', heads: 'none', dash: true }, s2: { from: 'ser.1', to: 'lin.1', heads: 'none', dash: true }, s3: { from: 'ser.2', to: 'lin.2', heads: 'none', dash: true } },
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: what makes a system linearizable',
      body: [
        'Eventual consistency only says replicas converge at an unknown time. Linearizability is one copy: each operation takes effect at one point between request and response, and those points move forward in time.',
      ],
      metrics: { model: 'Linearizable', copies: 1 },
      good: ['model'],
      compare: {
        head: ['Situation', 'Allowed result'],
        rows: [
          ['Read ends before write starts', 'Old value'],
          ['Read starts after write ends', 'New value'],
          ['Read overlaps write', 'Either, but no flip back once anyone saw new'],
          ['Query using an earlier snapshot', 'May miss a write completed before the query began'],
        ],
      },
      quiz: {
        q: 'The only write changes x from 0 to 1 and is still in progress. A has just read 1. B starts a read after A finishes. What must B’s successful linearizable read return?',
        options: ['0 or 1, since B overlaps the write', '1', '0, because the write has not completed', 'An error until the write completes'],
        answer: 1,
        explain: 'Once any read has returned the new value, every read that starts later must also return it, even while the write is still in progress (Figure 9-3).',
      },
      scene: {
        timeline: {
          w: 36, span: [0, 10], static: true,
          lanes: [L('a', 'Client A'), L('b', 'Client B'), L('c', 'Client C')],
          items: [
            { bar: 'read ⇒ 1', lane: 'a', t: 2.6, t2: 4.4, tone: 'violet' },
            { bar: 'read ⇒ ?', lane: 'b', t: 5, t2: 7, tone: 'amber' },
            { bar: 'write(x, 1)', lane: 'c', t: 1.5, t2: 9, tone: 'orange' },
          ],
        },
      },
    },
  ],
};

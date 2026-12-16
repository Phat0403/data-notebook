// Chapter 9 · Consistency guarantees and linearizability (pp. 311–320, Figures 9-1 … 9-4)
const L = (id, label, kind = 'client', tone) => ({ id, label, kind, ...(tone ? { tone } : {}) });

export default {
  id: 'c9-linearizability',
  chapter: 9,
  order: 1,
  title: 'Linearizability: One Copy of the Data',
  summary: 'From weak eventual consistency to the strongest common model: make a replicated system behave as if there were a single copy.',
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
    { text: 'Why eventual consistency is a weak guarantee that is hard to program against', step: 2 },
    { text: 'The idea of linearizability: the illusion of a single copy, a recency guarantee', step: 4 },
    { text: 'Read register timing diagrams: concurrent reads may return old or new values', step: 6 },
    { text: 'The atomic flip: once any read sees the new value, all later reads must too', step: 7 },
    { text: 'Linearizability vs serializability, and strict serializability', step: 9 },
  ],
  steps: [
    {
      short: 'Abstractions',
      tag: 'setup',
      title: 'Find general abstractions, implement them once',
      body: [
        'Chapter 8 showed everything that breaks: lost, reordered, duplicated and delayed packets, approximate clocks, nodes that pause or crash. Transactions (Chapter 7) hid crashes, concurrency and bad disks behind one abstraction. This chapter looks for abstractions that hide distributed-systems problems.',
        'The most important one is <span class="term">consensus</span>: getting all nodes to agree on something. For example, after a leader dies the remaining nodes must elect exactly one new leader. Two nodes that both think they lead is <span class="term">split brain</span>, which often loses data.',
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
        'Look at two replicas at the same instant and they often disagree, whatever the replication method. Most replicated databases promise at least <span class="term">eventual consistency</span>: stop writing, wait some unspecified time, and all reads return the same value. A better name might be <span class="term">convergence</span>.',
        'It is a <b>very weak</b> guarantee: nothing says <i>when</i>. Until then reads may return anything or nothing. Write a value and read it back right away, and the read may go to another replica and miss your write.',
      ],
      callout: { kind: 'warn', text: 'The edge cases only show up during faults (a network interruption) or at high concurrency, so the bugs are subtle and hard to find by testing.' },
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
        'Eventual consistency is unlike a variable in a single-threaded program: assign it, read it back, and you never expect the old value or a failure. A database looks like a variable, but its semantics are far more complicated.',
        'Stronger consistency models are easier to use correctly, but may have worse performance or tolerate fewer faults. They resemble the isolation-level hierarchy of Chapter 7, but the concerns are mostly independent: <b>isolation</b> is about races between concurrent transactions; <b>distributed consistency</b> is about coordinating replica state despite delays and faults.',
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
        notes: [{ x: 26, y: 13.5, w: 13, text: 'Stronger = easier to use, slower / less fault-tolerant.' }],
      },
    },
    {
      short: 'One copy',
      tag: 'technique',
      title: 'Linearizability: pretend there is only one copy',
      body: [
        '<span class="term">Linearizability</span> (also atomic, strong, immediate or external consistency) makes the system <b>appear as if there were a single copy of the data</b>, with every operation on it atomic. There may be many replicas, but the application cannot tell.',
        'As soon as one client\'s write completes, every client reading afterwards must see it, not a stale cache or replica. Linearizability is a <span class="term">recency guarantee</span>.',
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
        'Alice and Bob sit in the same room checking the 2014 World Cup final. The referee\'s final score (Germany 1, Argentina 0) reaches the leader and Follower 1, and Alice sees it and tells Bob.',
        'Bob hits reload <b>after</b> hearing her, but his request hits the lagging Follower 2: the game is "still playing". Had they reloaded simultaneously, different answers would be fine. Bob knows his query began <i>after</i> Alice\'s completed, so a stale result violates linearizability.',
      ],
      metrics: { model: 'Violated', copies: 2 },
      bad: ['model'],
      scene: {
        timeline: {
          w: 38, span: [0, 10],
          lanes: [L('ref', 'Referee', 'user'), L('ld', 'Leader', 'db'), L('f1', 'Follower 1', 'db'), L('f2', 'Follower 2', 'db'), L('al', 'Alice', 'phone'), L('bo', 'Bob', 'phone')],
          items: [
            { msg: 'insert score', lane: 'ref', to: 'ld', t: 0.3, t2: 1.3, tone: 'orange' },
            { msg: '', lane: 'ld', to: 'f1', t: 1.5, t2: 2.4, tone: 'teal' },
            { msg: '', lane: 'ld', to: 'f2', t: 1.5, t2: 8.8, tone: 'teal' },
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
        'Clients A, B, C use one key x, called a <span class="term">register</span> (a key, a row or a document). Each bar runs from sending the request to receiving the response; the database processed it somewhere inside the bar. x starts at 0 and C writes 1.',
        'A read that <b>ends before</b> the write starts must return 0. A read that <b>starts after</b> the write ends must return 1. Reads that <b>overlap</b> the write are concurrent with it and may return 0 or 1.',
      ],
      callout: { kind: 'book', text: 'Footnote: the horizontal axis assumes a global clock. That is fine for analysing an algorithm, as long as the algorithm itself cannot access it.' },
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
      title: 'Figure 9-3: once anyone sees 1, everyone must',
      body: [
        'If concurrent reads could return either value, readers might see x flip 0 → 1 → 0 → 1 while the write is in progress. That model is a <span class="term">regular register</span>, not a single copy.',
        'Linearizability adds: there is <b>one point in time</b>, inside the write\'s bar, where x atomically flips. After any read returns 1, every later read, on any client, returns 1, <b>even though the write has not finished</b>. A reads 1, then B starts a read, so B must get 1. It is Alice and Bob again.',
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
            { msg: 'must also see 1', lane: 'a', to: 'b', t: 3.6, t2: 4.5, tone: 'violet' },
          ],
        },
      },
    },
    {
      short: 'CAS & order',
      tag: 'insight',
      title: 'Figure 9-4: joining the dots forward in time',
      body: [
        'Add <code>cas(x, v_old, v_new)</code>, an atomic <span class="term">compare-and-set</span> that writes only if x still equals v_old. Mark the moment each operation takes effect and join the markers: they must form a valid register history and <b>always move forward in time</b>.',
        'Things that are allowed: B\'s read returns 1 even though it was sent before D\'s and A\'s writes (the requests were concurrent), and B sees 1 before A gets its "ok" (the response was delayed). D\'s <code>cas(x,0,3)</code> fails because x is no longer 0. What is <b>not</b> allowed: B\'s final read returns 2 after A already read 4.',
      ],
      callout: { kind: 'tip', text: 'You can test linearizability (expensively) by recording all request/response timings and checking whether some valid sequential order fits them.' },
      metrics: { model: 'Violated', copies: 2 },
      bad: ['model'],
      scene: {
        timeline: {
          w: 40, span: [0, 12],
          lanes: [L('a', 'Client A'), L('b', 'Client B'), L('c', 'Client C'), L('d', 'Client D'), L('db', 'Database', 'db')],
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
            { op: 'x=0', lane: 'db', t: 1.3 }, { op: 'x=1', lane: 'db', t: 2 }, { op: 'read', lane: 'db', t: 3.1 },
            { op: 'x=2', lane: 'db', t: 5 }, { op: 'x=4', lane: 'db', t: 8.6 }, { op: 'read', lane: 'db', t: 9.4 },
          ],
        },
      },
    },
    {
      short: 'vs serializable',
      tag: 'tradeoff',
      title: 'Linearizability is not serializability',
      body: [
        '<span class="term">Serializability</span> is an <b>isolation property of transactions</b> touching many objects: they behave as if run in <i>some</i> serial order, which may differ from the real order. <b>Linearizability</b> is a <b>recency guarantee on single-object</b> reads and writes; it does not group operations, so it does not prevent write skew on its own.',
        'Having both is <span class="term">strict serializability</span> (strong one-copy serializability, strong-1SR). Two-phase locking and actual serial execution are typically linearizable. <b>Serializable snapshot isolation is not</b>: reading from a consistent snapshot means deliberately not seeing newer writes.',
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
          ser: { x: 0, y: 2, dir: 'col', cw: 15, ch: 2.4, gap: 0.5, label: 'Implementation', cells: [{ t: '2PL', tone: 'green' }, { t: 'Serial execution', tone: 'green' }, { t: 'SSI', tone: 'red' }] },
          lin: { x: 20, y: 2, dir: 'col', cw: 14, ch: 2.4, gap: 0.5, label: 'Linearizable?', cells: [{ t: 'typically yes', tone: 'green' }, { t: 'typically yes', tone: 'green' }, { t: 'no — snapshot', tone: 'red', mark: 'hit' }] },
        },
        links: { s1: { from: 'ser.0', to: 'lin.0', heads: 'none', dash: true }, s2: { from: 'ser.1', to: 'lin.1', heads: 'none', dash: true }, s3: { from: 'ser.2', to: 'lin.2', heads: 'none', dash: true } },
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: what makes a system linearizable',
      body: [
        'Eventual consistency only promises convergence at an unknown time. Linearizability gives the illusion of one copy: each operation takes effect atomically at a single point between its request and response, and those points move forward in time.',
      ],
      metrics: { model: 'Linearizable', copies: 1 },
      good: ['model'],
      compare: {
        head: ['Situation', 'Allowed result'],
        rows: [
          ['Read ends before write starts', 'Old value'],
          ['Read starts after write ends', 'New value'],
          ['Read overlaps write', 'Either, but no flip back once anyone saw new'],
          ['Snapshot read (SSI)', 'Not linearizable'],
        ],
      },
      quiz: {
        q: 'Client C is still writing x=1. Client A has just read 1. Client B starts a read after A\'s read finished. In a linearizable system B must get…',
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

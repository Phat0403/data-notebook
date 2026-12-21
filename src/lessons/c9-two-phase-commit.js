// Chapter 9 · Atomic commit and two-phase commit (pp. 343–350, Figures 9-9, 9-10)
const L = (id, label, kind = 'client', tone) => ({ id, label, kind, ...(tone ? { tone } : {}) });

export default {
  id: 'c9-two-phase-commit',
  chapter: 9,
  order: 7,
  title: 'Atomic Commit and Two-Phase Commit',
  summary: '2PC makes every node commit or every node abort. If the coordinator dies after yes votes, participants block.',
  minutes: 17,
  level: 'advanced',
  pages: '343–350',
  covers: ['Atomic commit and two-phase commit (2PC)'],
  legend: ['write', 'req', 'res'],
  metrics: [
    { id: 'phase', label: 'Phase', icon: 'ListTree' },
    { id: 'votes', label: 'Participants voted yes', icon: 'Check' },
  ],
  goals: [
    { text: 'Asking every node to commit on its own can commit some nodes and abort others.', step: 2 },
    { text: 'On one node, the commit record on one disk is the moment the transaction commits.', step: 1 },
    { text: '2PC: every participant says yes, then the coordinator tells them all to commit or all to abort.', step: 4 },
    { text: 'A yes vote cannot be taken back. The coordinator\'s decision on disk cannot be taken back.', step: 5 },
    { text: 'After voting yes, a participant that cannot hear the coordinator is in doubt and must wait.', step: 6 },
    { text: '3PC needs bounded delay and a perfect failure detector. Real networks have neither.', step: 7 },
  ],
  steps: [
    {
      short: 'One node',
      tag: 'setup',
      title: 'Atomicity on a single node',
      body: [
        'On one node, commit writes the data durably, usually in a write-ahead log, then appends a <b>commit record</b>. If the crash comes before that record hits disk, restart rolls the transaction back. If the record hit disk, the transaction is committed.',
        'The deciding moment is the disk finishing that record. Before it, abort is still possible. After it, the transaction is committed even if the database crashes. One disk makes the commit atomic.',
      ],
      metrics: { phase: 'single-node', votes: 1 },
      scene: {
        nodes: {
          app: { kind: 'app', x: 0, y: 5, label: 'Transaction' },
          log: { kind: 'log', x: 16, y: 5, label: 'WAL on disk', sub: 'data, then commit record' },
        },
        links: { a: { from: 'app', to: 'log' } },
        flows: [{ link: 'a', kind: 'write', bounce: true }],
        notes: [{ x: 14, y: 10, w: 16, text: 'Commit record lands → committed forever, even across a crash.' }],
      },
    },
    {
      short: 'Why hard',
      tag: 'problem',
      title: 'Why distributed commit is not "just ask everyone"',
      body: [
        'Sending commit to every node, and letting each decide alone, can split the outcome. One node hits a constraint and aborts. The others commit.',
        'A commit message can be lost and time out on one node. Or a node crashes before its commit record is durable and rolls back on recovery, after the others committed.',
        'Once a node commits, other transactions can see the data. The commit cannot be taken back. That is what read committed isolation relies on.',
        'A compensating transaction is a new transaction, not an undo. Distributed atomicity needs a protocol.',
      ],
      metrics: { phase: 'naive', votes: '1/2' },
      bad: ['phase'],
      scene: {
        nodes: {
          co: { kind: 'app', x: 0, y: 5, label: 'Coordinator' },
          d1: { kind: 'db', x: 18, y: 0, label: 'DB 1', tags: [{ text: 'commit ✓', tone: 'green' }] },
          d2: { kind: 'db', x: 18, y: 10, label: 'DB 2', tags: [{ text: 'conflict — abort', tone: 'red' }] },
        },
        links: { a: { from: 'co', to: 'd1' }, b: { from: 'co', to: 'd2' } },
        flows: [{ link: 'a', kind: 'write', bounce: true }, { link: 'b', kind: 'write', bounce: true, rate: 0.9 }],
        notes: [{ x: 12, y: 13, w: 16, text: 'Now inconsistent: committed on DB 1, aborted on DB 2.', tone: 'red' }],
      },
    },
    {
      short: 'FLP',
      tag: 'insight',
      title: 'A detour: is consensus even possible?',
      body: [
        'The <span class="term">FLP result</span> (Fischer, Lynch, Paterson) says no algorithm reliably reaches consensus if a node may crash. The proof assumes a deterministic algorithm with <b>no clocks or timeouts</b>.',
        'Timeouts, or any suspicion that a node has crashed, make consensus solvable even when the suspicion is sometimes wrong. Random numbers are enough too. FLP matters as theory. Real systems do reach consensus.',
      ],
      metrics: { phase: 'theory vs practice', votes: '1/2' },
      scene: {
        groups: {
          g: { x: 0, y: 2, dir: 'col', cw: 26, ch: 2.4, gap: 0.5, label: 'FLP model vs practice', cells: [
            { t: 'FLP: no clocks, no timeouts → impossible', tone: 'red' },
            { t: 'Real systems: timeouts or randomness → solvable', tone: 'green', mark: 'hit' },
          ] },
        },
      },
    },
    {
      short: 'Fig 9-9',
      tag: 'technique',
      title: 'Figure 9-9: two-phase commit, successful case',
      body: [
        'A <span class="term">coordinator</span>, or transaction manager, splits commit into two phases. In <b>prepare</b>, after the app has written on each <span class="term">participant</span>, the coordinator asks "can you commit?" In <b>commit or abort</b>, every yes means commit everywhere. Any no means abort everywhere.',
        'A wedding works the same way. The minister asks each person. Only after both say "I do" does the minister pronounce them married, to every witness at once.',
        'Atomic commit is consensus with a stricter validity rule, not the same formal problem as leader election. Plain consensus may decide <i>any one</i> proposed value, the way one customer wins a seat. Atomic commit may only decide commit if <b>every</b> participant proposed yes, and must decide abort the moment <b>any</b> one proposes no. The two problems can still be converted into each other, which is why 2PC counts as a (poor) consensus algorithm.',
      ],
      metrics: { phase: 'prepare → commit', votes: '2/2' },
      good: ['phase'],
      scene: {
        timeline: {
          w: 36, span: [0, 10],
          lanes: [L('co', 'Coordinator'), L('d1', 'Database 1', 'db'), L('d2', 'Database 2', 'db')],
          items: [
            { msg: 'prepare', lane: 'co', to: 'd1', t: 0.4, t2: 1.6, tone: 'orange' },
            { msg: 'prepare', lane: 'co', to: 'd2', t: 0.4, t2: 1.8, tone: 'orange' },
            { msg: 'yes', lane: 'd1', to: 'co', t: 2, t2: 3.2, tone: 'green' },
            { msg: 'yes', lane: 'd2', to: 'co', t: 2.2, t2: 3.4, tone: 'green' },
            { msg: 'commit', lane: 'co', to: 'd1', t: 4, t2: 5.2, tone: 'violet' },
            { msg: 'commit', lane: 'co', to: 'd2', t: 4, t2: 5.4, tone: 'violet' },
            { msg: 'ok', lane: 'd1', to: 'co', t: 5.6, t2: 6.8 }, { msg: 'ok', lane: 'd2', to: 'co', t: 6.2, t2: 7.4 },
          ],
        },
      },
    },
    {
      short: 'Promises',
      tag: 'solution',
      title: 'A system of promises',
      body: [
        'Each participant gets one global transaction id and runs its part as a local transaction. On <b>prepare</b> it writes everything to disk and checks constraints, then says yes. That yes is a <b>promise to commit if asked</b>. The participant has given up abort, and has not committed yet.',
        'When every vote is yes, the coordinator writes the decision to its own log. That write is the <b>commit point</b>. Only then does it send commit or abort, retrying until every participant answers. The two points of no return are the participant\'s yes and the coordinator\'s decision on disk.',
      ],
      metrics: { phase: 'promise made', votes: '2/2' },
      scene: {
        groups: {
          g: { x: 0, y: 2, dir: 'col', cw: 28, ch: 2.4, gap: 0.5, label: 'Two points of no return', cells: [
            { t: 'Participant votes "yes" → can\'t abort unilaterally', tone: 'amber' },
            { t: 'Coordinator writes decision → must enforce it, forever', tone: 'violet', mark: 'hit' },
          ] },
        },
      },
    },
    {
      short: 'Fig 9-10',
      tag: 'problem',
      title: 'Figure 9-10: coordinator crashes mid-decision',
      body: [
        'Database 2 gets "commit". The coordinator crashes <b>before</b> telling database 1. Database 1 already voted yes and cannot decide alone. It is <span class="term">in doubt</span>. Abort may split from database 2. Commit is unsafe if some other participant aborted.',
        'A timeout does not let database 1 choose. Aborting after database 2 committed splits the nodes. Committing is unsafe if another participant aborted.',
        '2PC finishes only when the coordinator recovers and reads its log. That reduces the decision to one disk on the coordinator. The wait is why 2PC is a blocking protocol.',
      ],
      metrics: { phase: 'in doubt', votes: '2/2' },
      bad: ['votes'],
      scene: {
        timeline: {
          w: 36, span: [0, 10],
          lanes: [L('co', 'Coordinator'), L('d1', 'Database 1', 'db'), L('d2', 'Database 2', 'db')],
          items: [
            { msg: 'prepare', lane: 'co', to: 'd1', t: 0.3, t2: 1.4, tone: 'orange' },
            { msg: 'prepare', lane: 'co', to: 'd2', t: 0.3, t2: 1.6, tone: 'orange' },
            { msg: 'yes', lane: 'd1', to: 'co', t: 1.8, t2: 3, tone: 'green' },
            { msg: 'yes', lane: 'd2', to: 'co', t: 2, t2: 3.2, tone: 'green' },
            { msg: 'commit', lane: 'co', to: 'd2', t: 3.6, t2: 4.8, tone: 'violet' },
            { mark: 'coordinator crashes', t: 5.2, tone: 'red' },
            { note: 'in doubt: must wait', lane: 'd1', t: 6.6 },
          ],
        },
      },
    },
    {
      short: '3PC',
      tag: 'tradeoff',
      title: 'Why three-phase commit does not save us',
      body: [
        '2PC is a <span class="term">blocking</span> atomic commit protocol. It can sit waiting for the coordinator. <span class="term">Three-phase commit (3PC)</span> adds a phase so a crash does not block, but only if delay and node response time are bounded.',
        'Real networks have unbounded delay, and processes pause. There, 3PC cannot guarantee atomicity. Non-blocking atomic commit needs a perfect failure detector.',
        'A timeout is not that detector. Congestion can time a request out when no node has crashed. Systems still use 2PC, and they still block.',
      ],
      metrics: { phase: '3PC: unreliable', votes: '2/2' },
      scene: {
        groups: {
          g: { x: 0, y: 2, dir: 'col', cw: 26, ch: 2.4, gap: 0.5, label: '3PC\'s hidden assumption', cells: [
            { t: 'Needs: bounded delay + perfect failure detector', tone: 'blue' },
            { t: 'Reality: unbounded delay, timeouts lie', tone: 'red', mark: 'hit' },
          ] },
        },
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: two-phase commit',
      body: [
        'Independent commits are not atomic. 2PC collects a yes from every participant, writes one decision, and enforces it.',
        'If the coordinator dies after those yes votes, participants stay in doubt and hold locks until it recovers. 3PC does not remove that block when delay is unbounded.',
      ],
      metrics: { phase: 'prepare → commit', votes: '2/2' },
      compare: {
        head: ['Moment', 'Can still abort?', 'Can still commit?'],
        rows: [['Before prepare', 'Yes', 'Yes'], ['After voting "yes" (in doubt)', 'No', 'No (must wait)'], ['After coordinator writes decision', 'No', 'Enforced forever'],],
      },
      quiz: {
        q: 'Why can a participant that voted "yes" in 2PC not simply abort after a timeout waiting for the coordinator?',
        options: [
          'Because timeouts are disabled in 2PC',
          'Because another participant may already have been told to commit, so unilaterally aborting would make the nodes inconsistent — the "yes" vote is a binding promise',
          'Because the participant has already committed by that point',
          'Because 2PC does not use timeouts at all',
        ],
        answer: 1,
        explain: 'Voting "yes" means promising to commit on request; since the coordinator may have already told another node to commit, unilaterally aborting risks a split outcome — so the node must wait, "in doubt".',
      },
      scene: {
        timeline: {
          w: 32, span: [0, 8], static: true,
          lanes: [L('co', 'Coordinator'), L('d1', 'Database 1', 'db')],
          items: [{ msg: 'prepare', lane: 'co', to: 'd1', t: 0.4, t2: 1.6, tone: 'orange' }, { msg: 'yes', lane: 'd1', to: 'co', t: 2, t2: 3.2, tone: 'green' }, { mark: 'crash — stuck', t: 3.6, tone: 'red' }],
        },
      },
    },
  ],
};

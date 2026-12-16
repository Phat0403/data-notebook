// Chapter 9 · Atomic commit and two-phase commit (pp. 343–350, Figures 9-9, 9-10)
const L = (id, label, kind = 'client', tone) => ({ id, label, kind, ...(tone ? { tone } : {}) });

export default {
  id: 'c9-two-phase-commit',
  chapter: 9,
  order: 7,
  title: 'Atomic Commit and Two-Phase Commit',
  summary: 'Getting several nodes to all commit or all abort a transaction — and what happens when the coordinator itself fails.',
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
    { text: 'Atomic commit: all nodes commit, or all abort — why it is hard across nodes', step: 2 },
    { text: 'Single-node commit relies on one disk writing the commit record', step: 1 },
    { text: 'Two-phase commit: a coordinator, a prepare phase, a commit phase', step: 4 },
    { text: 'The "system of promises": two points of no return that make 2PC atomic', step: 5 },
    { text: 'Coordinator failure leaves participants "in doubt", holding locks', step: 6 },
    { text: 'Why three-phase commit does not solve this in practice', step: 7 },
  ],
  steps: [
    {
      short: 'One node',
      tag: 'setup',
      title: 'Atomicity on a single node',
      body: [
        'A single-node transaction commits by writing all its data durably (usually to a write-ahead log), then appending a <b>commit record</b>. If the database crashes before that record lands on disk, the transaction is rolled back on restart; if it lands, the transaction is considered committed, even after a crash.',
        'So on one node, the moment the disk finishes writing the commit record is the single deciding instant: before it, abort is still possible; after it, the transaction is committed, no matter what. One device makes the commit atomic.',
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
        'Sending a commit request to every node independently, and letting each commit on its own, can leave the nodes <b>inconsistent</b>: one node detects a conflict and must abort while others succeed; a commit request is lost in the network and times out on one node while others get through; a node crashes mid-write and rolls back on recovery while others already committed.',
        'Once a transaction is committed on one node, it becomes visible to others and <b>cannot be retracted</b> — commit must be irrevocable (this underlies read-committed isolation). So atomicity across nodes needs something more careful than independent commits.',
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
        'The famous <span class="term">FLP result</span> (Fischer, Lynch, Paterson) proves that no algorithm reliably reaches consensus if a node might crash — in a very restrictive model: a deterministic algorithm with <b>no clocks or timeouts</b>.',
        'Allow the algorithm to use timeouts (or any way to suspect a node has crashed, even if sometimes wrong), or even just random numbers, and consensus becomes solvable. So FLP is theoretically important, but real distributed systems achieve consensus in practice, as this lesson and the next show.',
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
        'A <span class="term">coordinator</span> (transaction manager) splits commit into two phases. <b>Phase 1 — prepare:</b> after the app has written data normally on each <span class="term">participant</span> node, the coordinator asks each "can you commit?" <b>Phase 2 — commit/abort:</b> if every participant replied "yes", the coordinator tells them all to commit; if any said "no", it tells them all to abort.',
        'Like a wedding ceremony: the minister asks bride and groom individually, and only after both say "I do" pronounces them married — committed to all witnesses at once.',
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
            { msg: 'ok', lane: 'd1', to: 'co', t: 5.6, t2: 6.8 }, { msg: 'ok', lane: 'd2', to: 'co', t: 5.8, t2: 7 },
            { bar: 'phase 1', lane: 'co', t: 0.2, t2: 3.6, tone: 'orange' }, { bar: 'phase 2', lane: 'co', t: 3.8, t2: 7.2, tone: 'violet' },
          ],
        },
      },
    },
    {
      short: 'Promises',
      tag: 'solution',
      title: 'A system of promises',
      body: [
        'Why does this actually work? Each participant gets a global transaction ID, runs its part as a local single-node transaction, then <b>on receiving prepare</b> it writes everything to disk and checks constraints — only then replies "yes", which is a <b>promise it will not refuse to commit later</b>. It has given up the right to abort, without yet committing.',
        'Once the coordinator has every "yes", it writes its decision to its own log — the <b>commit point</b> — and only then sends out commit/abort, retrying forever until every participant acknowledges. Those are the protocol\'s two points of no return: a participant\'s "yes", and the coordinator\'s written decision.',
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
        'Database 2 receives "commit". But the coordinator crashes <b>before</b> telling database 1 — which already voted "yes" and cannot unilaterally decide anything. It is <span class="term">in doubt</span>: it can\'t safely abort (database 2 may have committed) and can\'t safely commit (another participant may have aborted).',
        'Database 1 can only wait for the coordinator to recover and consult its own on-disk log — reducing the distributed decision back to a single-node atomic commit, on the coordinator.',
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
            { mark: 'coordinator crashes', t: 3.5, tone: 'red' },
            { note: 'stuck in "prepared" — in doubt', lane: 'd1', t: 5.5 },
          ],
        },
      },
    },
    {
      short: '3PC',
      tag: 'tradeoff',
      title: 'Why three-phase commit does not save us',
      body: [
        '2PC is a <span class="term">blocking</span> atomic commit protocol: it can get stuck waiting for the coordinator. A proposed alternative, <span class="term">three-phase commit (3PC)</span>, adds a phase to make commit non-blocking — but it assumes bounded network delay and bounded node response times.',
        'In practice, with unbounded delays and process pauses (Chapter 8), 3PC cannot guarantee atomicity. Non-blocking atomic commit in general needs a <b>perfect failure detector</b> — a timeout is never reliable enough in a network with unbounded delay, because a request can time out from congestion alone, with no node actually crashed. So 2PC, with its known blocking flaw, remains what is actually used.',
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
        'Distributed atomic commit needs more than independently committing on each node. 2PC\'s coordinator runs a prepare phase (collect promises) then a commit phase (enforce the decision). That gives atomicity, but at the cost of blocking: if the coordinator dies after participants vote "yes", they are stuck in doubt, holding locks, until it recovers. 3PC does not fix this under realistic network assumptions.',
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

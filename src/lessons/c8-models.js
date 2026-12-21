// Chapter 8 · System Model and Reality: timing models, node-failure models, safety vs liveness (pp. 298–302)
export default {
  id: 'c8-models',
  chapter: 8,
  order: 8,
  title: 'System Models and Correctness',
  summary: 'Write down what an algorithm may assume about time and crashes. Prove it inside that model. Reality can still break the assumption.',
  minutes: 12,
  level: 'advanced',
  pages: '298–302',
  covers: ['System model and reality'],
  legend: ['event', 'fail'],
  metrics: [
    { id: 'models', label: 'System models', icon: 'ListChecks' },
    { id: 'properties', label: 'Correctness properties', icon: 'Shield' },
  ],
  goals: [
    { text: 'A system model says what the algorithm is allowed to assume', step: 1 },
    { text: 'Timing: synchronous, partially synchronous, or asynchronous', step: 2 },
    { text: 'Crashes: crash-stop, crash-recovery, or Byzantine', step: 3 },
    { text: 'Correctness is a list of properties, shown on fencing tokens', step: 4 },
    { text: 'Safety can be pointed at when it breaks. Liveness can still happen later', step: 5 },
    { text: 'A model can say a disk never forgets. A real disk sometimes does', step: 7 },
  ],
  steps: [
    {
      short: 'Formalize it',
      tag: 'setup',
      title: 'A token server reboots. Can it issue 41 again?',
      body: [
        'The server returned token 41 before it crashed. On restart its counter reads 40. Was the counter only in memory, or did the disk lose a confirmed write? Those failures require different fixes.',
        'A <span class="term">system model</span> lists the faults an algorithm must handle and what it can rely on. If the proof assumes durable writes survive a crash, the implementation must persist 41 before replying. A disk that loses the persisted value breaks the assumption itself.',
      ],
      metrics: { models: 0, properties: 0 },
      scene: {
        nodes: {
          real: { kind: 'cloud', x: 0, y: 2, size: 'lg', label: 'Messy reality', sub: 'faults, delay, pauses' },
          model: { kind: 'app', x: 18, y: 2, size: 'lg', icon: 'ListChecks', label: 'System model', sub: 'stated assumptions', tone: 'blue' },
        },
        links: { a: { from: 'real', to: 'model', dash: true, label: 'abstracts' } },
      },
    },
    {
      short: 'Timing models',
      tag: 'technique',
      title: 'Three timing models',
      body: [
        '<span class="term">Synchronous:</span> network delay, process pauses, and clock error all have a known cap. Not zero delay. Just a fixed upper bound. Most practical systems are not like this. Unbounded delays and pauses do happen.',
        '<span class="term">Partially synchronous:</span> in the version used here, delays may exceed any proposed bound before an unknown recovery time. Eventually timing bounds hold again. A good average is not this guarantee.',
        '<span class="term">Asynchronous:</span> no timing assumptions at all. The algorithm does not even have a clock, so it cannot use a timeout. Some algorithms work this way. It is very restrictive.',
      ],
      metrics: { models: 3 },
      scene: {
        groups: {
          models: {
            x: 0, y: 0, dir: 'col', cw: 32, ch: 3, label: 'Timing models',
            cells: [
              { t: 'Synchronous: delay, pause, clock error all bounded', tone: 'green' },
              { t: 'Partially synchronous: bounds eventually hold', tone: 'amber' },
              { t: 'Asynchronous: no timing assumptions, no clock at all', tone: 'red' },
            ],
          },
        },
      },
    },
    {
      short: 'Failure models',
      tag: 'technique',
      title: 'Three node-failure models',
      body: [
        '<span class="term">Crash-stop:</span> a node fails only by crashing, and it never comes back. <span class="term">Crash-recovery:</span> a node may crash and later answer again. Stable storage survives the crash. Memory does not.',
        '<span class="term">Byzantine:</span> a node may do anything, including lying to the others. The previous lesson covers that.',
        'For real systems, the useful pair is usually <b>partially synchronous timing and crash-recovery</b>.',
      ],
      metrics: { models: 3 },
      scene: {
        nodes: {
          cs: { kind: 'server', x: 0, y: 2, icon: 'Skull', tone: 'gray', label: 'Crash-stop', sub: 'gone forever' },
          cr: { kind: 'server', x: 14, y: 2, icon: 'RefreshCw', tone: 'blue', label: 'Crash-recovery', sub: 'disk survives' },
          bz: { kind: 'server', x: 28, y: 2, icon: 'Ghost', tone: 'red', label: 'Byzantine', sub: 'may lie' },
        },
      },
    },
    {
      short: 'Define correctness',
      tag: 'solution',
      title: 'Correctness means stated properties always hold',
      body: [
        'For a fencing service, demand <b>uniqueness</b> across distinct grants. Also demand a <b>monotonic sequence</b>: if X finishes before Y starts, X’s token must be smaller. If X and Y overlap, that rule alone does not order them by start time.',
        'A service that never responds would trivially avoid returning duplicate numbers. Add <b>availability</b>: under stated recovery conditions, a live requester eventually gets an answer. Correctness means meeting all three requirements wherever their assumptions hold.',
      ],
      metrics: { properties: 3 },
      scene: {
        groups: {
          props: {
            x: 0, y: 0, dir: 'col', cw: 32, ch: 2.8, label: 'Fencing token properties',
            cells: [
              { t: 'Uniqueness: no two requests get the same token', tone: 'blue' },
              { t: 'X finishes before Y starts → token X < token Y', tone: 'blue' },
              { t: 'Availability: eventual reply under recovery conditions', tone: 'green' },
            ],
          },
        },
      },
    },
    {
      short: 'Safety vs liveness',
      tag: 'insight',
      title: 'Two kinds of property: safety and liveness',
      body: [
        'Two grants of token 41 break <span class="term">safety</span>. The second grant proves a violation; issuing token 42 later cannot erase it. Returning 40 after a completed grant of 41 also breaks safety if the new request started afterward.',
        'An unanswered request after one minute does not yet refute <span class="term">liveness</span>: an answer might still come. A promise to reply <b>within one minute</b> is different. Once that deadline passes, the trace already proves a violation.',
      ],
      callout: { kind: 'insight', text: 'Safety must hold even if every node crashes or the network fails. Liveness may say “only if a majority is up, and the network eventually recovers.”' },
      metrics: { properties: '2 safety, 1 live' },
      scene: {
        nodes: {
          safety: { kind: 'lock', x: 0, y: 2, size: 'lg', label: 'Safety', sub: 'nothing bad happens', tone: 'blue' },
          liveness: { kind: 'app', x: 18, y: 2, size: 'lg', icon: 'Hourglass', label: 'Liveness', sub: 'something good… eventually', tone: 'green' },
        },
      },
    },
    {
      short: 'Partial synchrony',
      tag: 'insight',
      title: 'Liveness caveats need a return to normal',
      body: [
        'Suppose a five-node service needs three votes to grant a token. During a 2–3 split, the pair must wait rather than invent a grant. The trio can make progress if its members can communicate and follow the protocol. A client isolated with the pair still cannot reach them.',
        'An eventual reply requires more than a live majority: the client must be able to reach it, requests must be retried if lost, and timing must stabilize enough for the protocol to finish. The recovery time is not a deadline.',
      ],
      scene: {
        timeline: {
          w: 30, span: [0, 10], axis: 'time →',
          lanes: [{ id: 'sys', label: 'System', kind: 'server' }],
          items: [
            { bar: 'synchronous', lane: 'sys', t: 0, t2: 3, tone: 'green' },
            { bar: 'asynchronous spike', lane: 'sys', t: 3, t2: 6, tone: 'red' },
            { bar: 'synchronous again (required)', lane: 'sys', t: 6, t2: 9.5, tone: 'green' },
          ],
        },
      },
    },
    {
      short: 'Reality bites back',
      tag: 'case',
      title: 'Mapping the model to the real world',
      body: [
        'A and B durably vote for one candidate. B reboots with a wiped disk and votes again in the same term, this time with C for another candidate. The two majorities still intersect at B, but B has forgotten the first vote.',
        'If a voter loses its state, do not let it restart as an empty voter under the same identity. Stop it, alert an operator, and restore trusted state or rejoin through the protocol’s membership procedure.',
      ],
      callout: { kind: 'warn', text: 'A proof does not make the implementation correct. It is still the right first step. It finds problems before an unusual failure breaks the assumption.' },
      bad: ['properties'],
      scene: {
        nodes: {
          model: { kind: 'app', x: 0, y: 2, icon: 'ListChecks', tone: 'blue', label: 'Model assumes', sub: 'disk survives crash' },
          reality: { kind: 'disk', x: 18, y: 2, icon: 'TriangleAlert', tone: 'red', label: 'Reality', sub: 'disk corrupted / wiped' },
        },
        links: { a: { from: 'model', to: 'reality', broken: true, label: 'assumption fails' } },
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: models make correctness provable, not guaranteed',
      body: ['A system model is the short list of assumptions you prove against. The proof is useful. Reality can still break an assumption.'],
      compare: {
        head: ['Dimension', 'Options', 'Most useful for real systems'],
        rows: [
          ['Timing', 'Synchronous · partially synchronous · asynchronous', 'Partially synchronous'],
          ['Node failure', 'Crash-stop · crash-recovery · Byzantine', 'Crash-recovery'],
          ['Property type', 'Safety (always) · liveness (eventually)', 'Both, with liveness allowed caveats'],
        ],
      },
      quiz: {
        q: 'What distinguishes a safety property from a liveness property?',
        options: ['Safety properties are optional; liveness properties are mandatory', 'A finite trace can prove a safety violation; a finite wait alone cannot disprove an eventual reply', 'Liveness properties only apply to Byzantine fault models'],
        answer: 1,
        explain: 'A duplicate token proves safety failed. A delayed reply could still arrive. Liveness fails if the promised reply never comes despite the progress conditions holding.',
      },
      metrics: { models: 3, properties: '2 safety, 1 live' },
      scene: {
        nodes: {
          m: { kind: 'app', x: 0, y: 3, icon: 'ListChecks', tone: 'blue', label: 'System model', sub: 'proof enables reasoning' },
          r: { kind: 'cloud', x: 18, y: 3, icon: 'TriangleAlert', tone: 'amber', label: 'Real system', sub: 'still needs a human fallback' },
        },
        links: { a: { from: 'm', to: 'r', dash: true } },
      },
    },
  ],
};

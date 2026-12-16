// Chapter 8 · System Model and Reality: timing models, node-failure models, safety vs liveness (pp. 298–302)
export default {
  id: 'c8-models',
  chapter: 8,
  order: 8,
  title: 'System Models and Correctness',
  summary: 'Pin down what an algorithm is allowed to assume about timing and failures, then prove it correct within that model — and watch reality push back.',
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
    { text: 'Why algorithms need a formal system model instead of hardware assumptions', step: 1 },
    { text: 'Three timing models: synchronous, partially synchronous, asynchronous', step: 2 },
    { text: 'Three node-failure models: crash-stop, crash-recovery, Byzantine', step: 3 },
    { text: 'Defining correctness via properties — using fencing tokens as the example', step: 4 },
    { text: 'Safety vs liveness, and why the distinction matters for proofs', step: 5 },
    { text: 'Why mapping a model to real hardware is still imperfect', step: 7 },
  ],
  steps: [
    {
      short: 'Formalize it',
      tag: 'setup',
      title: 'Why we need a system model',
      body: [
        'Algorithms for consensus and other distributed problems (Chapter 9) must tolerate the faults covered in this chapter. To reason about them without depending on exact hardware and network details, we formalize the kinds of fault an algorithm may assume: the <span class="term">system model</span>.',
        'A system model states what an algorithm is <b>allowed to assume</b> — about timing, and about how nodes can fail — so that an algorithm proven correct in that model is correct wherever those assumptions hold.',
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
        '<span class="term">Synchronous:</span> bounded network delay, bounded process pauses, bounded clock error. Not zero delay — just a known fixed upper bound. Unrealistic for most practical systems, since unbounded delays and pauses do occur.',
        '<span class="term">Partially synchronous:</span> behaves synchronously <i>most</i> of the time, but occasionally exceeds those bounds, with delay, pauses or clock error becoming arbitrarily large when it does. This is a realistic model of most real systems.',
        '<span class="term">Asynchronous:</span> no timing assumptions at all — an algorithm here doesn’t even have a clock, so it can’t use timeouts. Some algorithms can be built this way, but it is very restrictive.',
      ],
      metrics: { models: 3 },
      scene: {
        groups: {
          models: {
            x: 0, y: 0, dir: 'col', cw: 32, ch: 3, label: 'Timing models',
            cells: [
              { t: 'Synchronous: delay, pause, clock error all bounded', tone: 'green' },
              { t: 'Partially synchronous: bounded most of the time', tone: 'amber' },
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
        '<span class="term">Crash-stop:</span> a node can fail only by crashing — once gone, it never comes back. <span class="term">Crash-recovery:</span> nodes may crash and later start responding again; the model assumes stable (non-volatile) storage survives a crash, while in-memory state is lost.',
        '<span class="term">Byzantine:</span> nodes may do absolutely anything, including trying to deceive other nodes — covered in the previous lesson.',
        'For modeling real systems, <b>partially synchronous timing + crash-recovery failures</b> is generally the most useful combination.',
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
        'To call an algorithm "correct," write down the properties it must satisfy. For <b>fencing tokens</b> (previous lesson), three properties define correctness: <b>Uniqueness</b> — no two requests return the same token. <b>Monotonic sequence</b> — if request x returned before request y began, then token(x) < token(y). <b>Availability</b> — a non-crashing node that requests a token eventually gets a response.',
        'An algorithm is correct in a given system model if it satisfies these properties in <b>every</b> situation the model allows. But if all nodes crash, or all delays become infinite, no algorithm can get anything done — so we need to be more careful about which properties must hold always, and which only "eventually."',
      ],
      metrics: { properties: 3 },
      scene: {
        groups: {
          props: {
            x: 0, y: 0, dir: 'col', cw: 32, ch: 2.8, label: 'Fencing token properties',
            cells: [
              { t: 'Uniqueness: no two requests get the same token', tone: 'blue' },
              { t: 'Monotonic sequence: earlier request → smaller token', tone: 'blue' },
              { t: 'Availability: a live node eventually gets a response', tone: 'green' },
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
        'Uniqueness and monotonic sequence are <span class="term">safety</span> properties; availability is a <span class="term">liveness</span> property. A giveaway: liveness definitions often contain the word "eventually" (yes — <b>eventual consistency</b> is a liveness property).',
        'Informally: safety means "nothing bad happens," liveness means "something good eventually happens" — but the precise, mathematical definitions matter more: if a <b>safety</b> property is violated, you can point to the exact moment it broke, and the damage <b>cannot be undone</b>. A <b>liveness</b> property may not hold right now, but there is always hope it holds later.',
      ],
      callout: { kind: 'insight', text: 'Distributed algorithms are usually required to guarantee safety properties always — even if every node crashes or the whole network fails — while liveness properties are allowed caveats (e.g. "only if a majority of nodes is up and the network eventually recovers").' },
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
        'The partially synchronous model requires that eventually the system returns to behaving synchronously — any network interruption lasts only a finite time and is then repaired. That caveat is exactly what lets a liveness property like "a request eventually gets a response" still be provable, as long as a majority of nodes aren’t crashed and the network eventually heals.',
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
        'Models help, but reality can defeat the cleanest assumption. Crash-recovery assumes stable storage survives a crash — but what if disk data gets corrupted or wiped by hardware error or firmware bug? <span class="term">Quorum</span> algorithms rely on a node correctly remembering what it has stored; if a node can suffer "amnesia" and forget, the quorum condition — and the algorithm’s correctness — breaks.',
        'A theoretical description can simply declare certain things "cannot happen" — but a real implementation still needs code for the case where the impossible happens anyway, even if that code is just a loud failure and a human operator cleaning up the mess. (Arguably, this is the difference between computer science and software engineering.)',
      ],
      callout: { kind: 'warn', text: 'Theoretical correctness doesn’t guarantee a real implementation always behaves correctly — but proving correctness in a model is still a very good first step, since it can expose problems long before unusual real-world circumstances defeat your assumptions.' },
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
      body: ['A system model distills reality into assumptions an algorithm can be proven correct against — proof is powerful, but reality can still violate the assumptions.'],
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
        options: ['Safety properties are optional; liveness properties are mandatory', 'A safety violation can be pinpointed to a moment and can never be undone; a liveness property can still be satisfied later, so you always "have hope"', 'Liveness properties only apply to Byzantine fault models'],
        answer: 1,
        explain: 'Safety means nothing bad ever happens, and once violated the damage is permanent and identifiable. Liveness means something good eventually happens — it may not hold right now, but isn’t broken forever either.',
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

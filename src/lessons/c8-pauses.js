// Chapter 8 · Process Pauses (pp. 287–291)
export default {
  id: 'c8-pauses',
  chapter: 8,
  order: 6,
  title: 'Process Pauses',
  summary: 'A thread can freeze for seconds and not notice. It can still think it holds a lease that already expired.',
  minutes: 12,
  level: 'advanced',
  pages: '287–291',
  covers: ['Process pauses'],
  legend: ['req', 'repl', 'event'],
  metrics: [
    { id: 'lease', label: 'Lease remaining', icon: 'Timer', unit: 's' },
    { id: 'belief', label: 'Node believes', icon: 'Lightbulb' },
  ],
  goals: [
    { text: 'Why a valid lease check can become stale', step: 2 },
    { text: 'A 15-second pause between the check and the write', step: 3 },
    { text: 'GC, VM suspend, steal time, disk, swap, and SIGSTOP', step: 4 },
    { text: 'Hard real-time can bound the pause, and it costs throughput', step: 6 },
    { text: 'Treat a GC pause like a short planned outage', step: 7 },
  ],
  steps: [
    {
      short: 'The lease',
      tag: 'setup',
      title: 'Only the leader may write — how does it know it still is?',
      body: [
        'A leader gets permission to write for 30 seconds. This time-limited grant is a <span class="term">lease</span>. If the leader stops renewing it, another node can take over after expiry without waiting for the old leader to confirm that it stopped.',
      ],
      metrics: { lease: 30, belief: 'I am leader' },
      good: ['belief'],
      scene: {
        nodes: {
          l: { kind: 'server', x: 0, y: 5, size: 'lg', label: 'Leader', sub: 'holds lease', state: 'focus', tags: ['lease: 30s'] },
          f1: { kind: 'server', x: 18, y: 0, label: 'Follower' },
          f2: { kind: 'server', x: 18, y: 10, label: 'Follower' },
        },
        links: { a: { from: 'l', to: 'f1' }, b: { from: 'l', to: 'f2' } },
        flows: [{ link: 'a', kind: 'repl' }, { link: 'b', kind: 'repl' }],
      },
    },
    {
      short: 'The naive loop',
      tag: 'problem',
      title: 'What’s wrong with the obvious code?',
      body: [
        'The loop says: if under 10 seconds remain, renew; if the lease is valid, process the request. The expiry was set on <b>another machine</b> and compared to the <b>local clock</b>. A few seconds of skew makes this misbehave.',
        'Even perfect clocks would not close the gap between checking and writing. The 10-second renewal threshold helps only if the operation finishes before the lease runs out.',
      ],
      metrics: { lease: 10, belief: 'assumes fast execution' },
      bad: ['belief'],
      scene: {
        groups: {
          loop: {
            x: 0, y: 0, dir: 'col', cw: 32, ch: 3, label: 'Request loop (pseudocode)',
            cells: [
              { t: 'if lease < 10s remaining: renew()' },
              { t: 'if lease.isValid(): process(request)', mark: 'new' },
            ],
            tone: 'blue',
          },
        },
      },
    },
    {
      short: 'The pause hits',
      tag: 'problem',
      title: 'But what if the thread pauses for 15 seconds right there?',
      body: [
        'Exactly <b>10 seconds</b> remain. The loop renews only below 10 seconds, so it skips renewal. The validity check returns true. Immediately afterward, garbage collection (GC) pauses the thread for <b>15 seconds</b>.',
        'The lease expires 10 seconds into the pause. A successor takes over. The old thread resumes <b>5 seconds after expiry</b> at the next instruction: <code>process(request)</code>. That instruction uses the old check result.',
      ],
      callout: { kind: 'warn', text: 'Moving the check closer to the write narrows the gap but cannot eliminate it. Even a request already sent can be delayed.' },
      metrics: { lease: -5, belief: 'still thinks it’s leader' },
      bad: ['lease', 'belief'],
      scene: {
        timeline: {
          w: 34, span: [0, 24], axis: 'elapsed seconds →',
          lanes: [{ id: 'n1', label: 'Old leader', kind: 'server' }, { id: 'n2', label: 'New leader', kind: 'server' }],
          items: [
            { bar: 'check passes', lane: 'n1', t: 0, t2: 3, tone: 'blue' },
            { mark: 'GC pause starts', t: 3 },
            { bar: 'paused 15s', lane: 'n1', t: 3, t2: 18, tone: 'red' },
            { mark: 'lease expires', t: 13 },
            { bar: 'elected leader', lane: 'n2', t: 14, t2: 24, tone: 'green' },
            { bar: 'resumes, writes anyway', lane: 'n1', t: 18, t2: 24, tone: 'red' },
            { note: 'both nodes now believe they lead', lane: 'n1', t: 18 },
          ],
        },
      },
    },
    {
      short: 'Where pauses hide',
      tag: 'case',
      title: 'Unbounded pauses: not a hypothetical',
      body: [
        'A stop-the-world garbage collection pauses application threads. Some pauses have lasted minutes. Even a collector that works mostly in parallel with the application can have stop-the-world phases.',
        'A VM may pause during migration. A hypervisor can also give its CPU to another VM. Time a runnable VM loses this way is called <span class="term">steal time</span>. Neither requires a bug in the application.',
        'Synchronous disk I/O pauses the thread. The Java classloader can do that the first time it loads a class, with no file call in your code. On a network disk such as Amazon EBS, the wait also includes network delay.',
        'Swapping can turn a memory access into disk I/O. A system that spends most of its time moving pages instead of doing work is <span class="term">thrashing</span>. An operator can also suspend a process with <code>SIGSTOP</code> and resume it with <code>SIGCONT</code>.',
      ],
      metrics: { lease: 'any', belief: 'unaware it paused' },
      scene: {
        groups: {
          causes: {
            x: 0, y: 0, dir: 'col', cw: 32, ch: 2.8, label: 'Causes of unbounded pause',
            cells: [
              { t: 'Stop-the-world GC (can be minutes)' },
              { t: 'VM suspend / live migration' },
              { t: 'OS/hypervisor context switch, steal time' },
              { t: 'Synchronous disk I/O (classloader, EBS)' },
              { t: 'Swapping / thrashing' },
              { t: 'SIGSTOP until SIGCONT' },
            ],
            tone: 'amber',
          },
        },
      },
    },
    {
      short: 'No shared memory',
      tag: 'insight',
      title: 'Multi-threaded problem, without the usual tools',
      body: [
        'A local mutex protects shared memory inside a process. It cannot stop another machine from writing the same file. In a shared-nothing system, even a distributed lock service communicates with its clients through messages that can arrive late.',
        'Assume your own code can pause for a long time <b>at any point</b>, even in the middle of a function. The rest of the system keeps going, and it may declare you dead.',
      ],
      metrics: { lease: 'unknown', belief: 'no shared memory to check' },
      scene: {
        nodes: {
          thread: { kind: 'cpu', x: 0, y: 5, size: 'lg', label: 'Paused thread', state: 'dim' },
          world: { kind: 'cloud', x: 18, y: 5, size: 'lg', label: 'Rest of the system', sub: 'keeps moving', state: 'focus' },
        },
        links: { a: { from: 'thread', to: 'world', broken: true } },
      },
    },
    {
      short: 'Hard real-time',
      tag: 'tradeoff',
      title: 'Response-time guarantees exist, at a cost',
      body: [
        'Aircraft, rockets, robots, cars, and airbags cannot miss a deadline. Those are <span class="term">hard real-time systems</span>. You need a real-time OS that guarantees CPU time, libraries with a documented worst-case time, and little or no dynamic memory allocation.',
        'That is expensive, and it limits the languages and tools you can use. It is mostly for safety-critical embedded devices. Real-time is <b>not</b> the same as high throughput. These systems often do less work so the answer arrives on time. For most servers, that cost is not worth it.',
      ],
      metrics: { lease: 'not implied', belief: 'bounded local work' },
      scene: {
        nodes: {
          rtos: { kind: 'cpu', x: 0, y: 2, size: 'lg', label: 'RTOS', sub: 'guaranteed CPU slice', tone: 'blue' },
          app: { kind: 'app', x: 18, y: 2, size: 'lg', icon: 'Shield', label: 'Hard real-time app', sub: 'airbag, flight control', tone: 'blue' },
        },
        links: { a: { from: 'rtos', to: 'app' } },
        notes: [{ x: 0, y: 11, w: 30, text: 'Expensive, restrictive — and usually lower throughput, not higher.', tone: 'paper' }],
      },
    },
    {
      short: 'Limiting GC',
      tag: 'solution',
      title: 'Limiting the impact of garbage collection',
      body: [
        'If the runtime can warn before a collection, stop routing new requests to that node, drain current work, then collect. Other nodes need enough spare capacity to absorb the traffic. This reduces latency spikes; it does not make a lease safe.',
        'Another approach: collect only short-lived objects, and <b>restart the process</b> before long-lived garbage needs a full collection. Restart one node at a time, and move traffic off first, like a rolling upgrade. This does not remove GC pauses. It cuts their impact.',
      ],
      changes: ['+ Warn before GC, drain in-flight requests first', '+ Periodic rolling restarts to avoid full-heap GC', '~ Pauses still happen, impact is contained'],
      metrics: { lease: 'can still expire', belief: 'drained before pause' },
      good: ['belief'],
      scene: {
        timeline: {
          w: 32, span: [0, 10], axis: 'time →',
          lanes: [{ id: 'n', label: 'GC node', kind: 'server' }, { id: 'lb', label: 'Load balancer', kind: 'lb' }],

          items: [
            { msg: 'GC warning', lane: 'n', to: 'lb', t: 0, t2: 2 },
            { bar: 'draining', lane: 'n', t: 2, t2: 4, tone: 'amber' },
            { bar: 'GC pause', lane: 'n', t: 4, t2: 7, tone: 'blue' },
            { bar: 'serving traffic', lane: 'lb', t: 2, t2: 7, tone: 'green' },
            { msg: 'back in rotation', lane: 'n', to: 'lb', t: 7, t2: 9 },
          ],
        },
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: process pauses break timing assumptions',
      body: ['A node can freeze for seconds and not know it. The rest of the system keeps going.'],
      compare: {
        head: ['Cause', 'Typical trigger', 'Mitigation'],
        rows: [
          ['Stop-the-world GC', 'Allocation pressure, heap size', 'Warn + drain, periodic restarts, tune GC'],
          ['VM suspend / steal time', 'Live migration, noisy neighbor', 'Fencing tokens (next lesson), monitoring'],
          ['Disk I/O / swapping', 'Classloader, network block storage', 'Limit memory pressure, async I/O'],
          ['SIGSTOP', 'Operator suspends process', 'Access control, alerting'],
        ],
      },
      quiz: {
        q: 'Why is a naive "check if lease.isValid() then process the request" loop unsafe?',
        options: ['Because leases should never have an expiry time', 'Because the thread can pause for an unbounded time between the check and processing the request, during which the lease may expire', 'Because it uses too much memory'],
        answer: 1,
        explain: 'Even with accurate clocks, a pause after the final check can outlast the lease. The thread resumes with a stale result. A later check cannot retract a write that already took effect.',
      },
      metrics: { lease: 'can expire mid-pause', belief: 'must assume a pause' },
      scene: {
        nodes: {
          n: { kind: 'server', x: 0, y: 4, size: 'lg', label: 'Any node', sub: 'always assume: I may have paused', state: 'focus' },
        },
      },
    },
  ],
};

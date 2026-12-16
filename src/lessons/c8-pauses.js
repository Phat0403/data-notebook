// Chapter 8 · Process Pauses (pp. 287–291)
export default {
  id: 'c8-pauses',
  chapter: 8,
  order: 6,
  title: 'Process Pauses',
  summary: 'A node’s own thread can freeze for seconds without noticing — and still believe it holds a lock that expired long ago.',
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
    { text: 'The lease pattern for leadership, and the naive loop that checks it', step: 2 },
    { text: 'What happens if the thread pauses right before processing a request', step: 3 },
    { text: 'All the real-world causes of unbounded pauses: GC, VM suspend, swapping, SIGSTOP, disk I/O', step: 4 },
    { text: 'Hard real-time systems as the (expensive) alternative', step: 6 },
    { text: 'Limiting GC impact: treat GC like a planned outage', step: 7 },
  ],
  steps: [
    {
      short: 'The lease',
      tag: 'setup',
      title: 'Only the leader may write — how does it know it still is?',
      body: [
        'Say a database has a single leader per partition; only the leader accepts writes. A common pattern: the leader holds a <span class="term">lease</span>, like a lock with a timeout, obtained from the other nodes. Only one node can hold it at a time. To stay leader, it must periodically <b>renew</b> the lease before it expires; if it fails, another node can take over once the lease runs out.',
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
        'A request loop might check: "if the lease has under 10 seconds left, renew it; if the lease is valid, process the request." Two bugs: first, the expiry time is set by <b>another machine</b> and compared against the <b>local clock</b> — if clocks are out of sync by more than a few seconds, this misbehaves.',
        'Second, even using only a local monotonic clock, the code assumes <b>very little time passes</b> between checking the lease and finishing <code>process(request)</code>. Normally true — the 10 second buffer is ample.',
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
        'Imagine the thread stops for <b>15 seconds</b> right around <code>lease.isValid()</code>, then continues. By the time <code>process(request)</code> finally runs, the lease has <b>already expired</b> and another node has taken over as leader — but this thread has no way to know it was paused, and happily processes the request anyway.',
        'It won’t notice the lease expired until its <b>next loop iteration</b> — by which point it may already have done something unsafe.',
      ],
      callout: { kind: 'warn', text: 'The thread doesn’t feel the pause. From its own perspective, barely any time passed at all.' },
      metrics: { lease: -5, belief: 'still thinks it’s leader' },
      bad: ['lease', 'belief'],
      scene: {
        timeline: {
          w: 34, span: [0, 10], axis: 'wall-clock time →',
          lanes: [{ id: 'n1', label: 'Old leader', kind: 'server' }, { id: 'n2', label: 'New leader', kind: 'server' }],
          items: [
            { bar: 'lease valid', lane: 'n1', t: 0, t2: 2, tone: 'blue' },
            { mark: 'GC pause starts', t: 2 },
            { bar: 'paused 15s', lane: 'n1', t: 2, t2: 7, tone: 'red' },
            { note: 'thread has no idea time is passing', lane: 'n1', t: 2.3 },
            { bar: 'elected leader', lane: 'n2', t: 3, t2: 9, tone: 'green' },
            { bar: 'resumes, writes anyway', lane: 'n1', t: 7, t2: 9.5, tone: 'red' },
            { note: 'both nodes now believe they lead', lane: 'n1', t: 7.3 },
          ],
        },
      },
    },
    {
      short: 'Where pauses hide',
      tag: 'case',
      title: 'Unbounded pauses: not a hypothetical',
      body: [
        '<b>GC pauses:</b> a stop-the-world garbage collector pauses all threads; such pauses have lasted several minutes. Even "concurrent" collectors like the JVM’s CMS can’t fully avoid stopping the world.',
        '<b>VM suspend/resume:</b> live migration of a virtual machine can pause execution for an arbitrary time while memory is copied. <b>Laptops</b> suspend when the lid closes. <b>Context switches</b> (OS or hypervisor) can pause a thread at any point; under heavy load, a paused thread may wait a long time to run again (the time lost to other VMs is called <span class="term">steal time</span>).',
        '<b>Synchronous disk I/O</b> can pause a thread unexpectedly (e.g. Java’s classloader lazily loading a class file). <b>Swapping/paging</b> to disk can pause a thread on a simple memory access, and under memory pressure can cause <span class="term">thrashing</span> — often disabled on servers for this reason. And a plain Unix <code>SIGSTOP</code> (Ctrl+Z) halts a process until <code>SIGCONT</code> — even accidentally, by an operator.',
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
              { t: 'SIGSTOP (Ctrl+Z), even accidental' },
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
        'Any of these can preempt a thread at any point and resume it later, unnoticed — the same problem as writing thread-safe code on one machine, where you can’t assume anything about timing. But in a distributed system we <b>don’t have mutexes, semaphores or atomic counters</b> across machines — only unreliable messages over a network.',
        'A node must assume its own execution can pause for a significant time <b>at any point</b>, even mid-function, while the rest of the world moves on and may declare it dead.',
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
        'Some software (aircraft, rockets, robots, cars, airbags) cannot tolerate missing a deadline — these are <span class="term">hard real-time systems</span>. Providing that guarantee needs a real-time OS (RTOS) that schedules guaranteed CPU time, library functions with documented worst-case execution time, and restricted or disallowed dynamic memory allocation.',
        'This is expensive and restricts which languages/tools you can use, so it’s mostly reserved for safety-critical embedded devices. Real-time is also <b>not</b> the same as high performance — in fact real-time systems often sacrifice throughput to prioritize timely responses. For most server-side data systems, real-time is simply not economical.',
      ],
      metrics: { lease: 'guaranteed', belief: 'bounded' },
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
        'Without full real-time guarantees, you can soften pauses: an emerging idea treats a GC pause like a <b>brief planned outage</b> — the runtime warns the application a GC is coming, the app stops sending new requests to that node, waits for in-flight ones to finish, then lets the GC run while idle. This hides the pause from clients and reduces high-percentile response times; it’s used in some latency-sensitive trading systems.',
        'A variant: use the GC only for short-lived objects, and <b>restart processes periodically</b> before long-lived garbage accumulates — restarting one node at a time, shifting traffic away first, like a rolling upgrade. None of this eliminates GC pauses, but it can usefully reduce their impact.',
      ],
      changes: ['+ Warn before GC, drain in-flight requests first', '+ Periodic rolling restarts to avoid full-heap GC', '~ Pauses still happen, impact is contained'],
      metrics: { lease: 'protected', belief: 'drained before pause' },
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
      body: ['A node can be unknowingly frozen for seconds, during which the rest of the system — and reality — moves on without it.'],
      compare: {
        head: ['Cause', 'Typical trigger', 'Mitigation'],
        rows: [
          ['Stop-the-world GC', 'Allocation pressure, heap size', 'Warn + drain, periodic restarts, tune GC'],
          ['VM suspend / steal time', 'Live migration, noisy neighbor', 'Fencing tokens (next lesson), monitoring'],
          ['Disk I/O / swapping', 'Classloader, network block storage', 'Disable paging, async I/O'],
          ['SIGSTOP', 'Operator error, Ctrl+Z', 'Access control, alerting'],
        ],
      },
      quiz: {
        q: 'Why is a naive "check if lease.isValid() then process the request" loop unsafe?',
        options: ['Because leases should never have an expiry time', 'Because the thread can pause for an unbounded time between the check and processing the request, during which the lease may expire', 'Because it uses too much memory'],
        answer: 1,
        explain: 'GC pauses, VM suspension, swapping and more can freeze a thread for an unpredictable duration right after the check. By the time it resumes, the lease may already have expired and another node already promoted — but the thread has no way to know it was paused.',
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

// Chapter 8 · Timeouts and unbounded delays; synchronous vs. asynchronous networks (pp. 273–278)
export default {
  id: 'c8-timeouts',
  chapter: 8,
  order: 3,
  title: 'Timeouts, Queueing, and Why Networks Stay Unpredictable',
  summary: 'There is no correct timeout value, because congestion and queueing make delays unbounded — and could only be fixed by giving up flexibility.',
  minutes: 12,
  level: 'intermediate',
  pages: '273–278',
  covers: ['Timeouts and unbounded delays', 'Synchronous vs. asynchronous networks'],
  legend: ['req', 'res', 'slow', 'event'],
  metrics: [
    { id: 'queue', label: 'Senders queued', icon: 'Signal' },
    { id: 'slot', label: 'Circuit interval', icon: 'Waves', unit: 'µs' },
  ],
  goals: [
    { text: 'The long-vs-short timeout trade-off, and cascading failure', step: 1 },
    { text: 'The fictitious 2d+r bound, and why real networks don’t offer it', step: 2 },
    { text: 'Network congestion and queueing: four places delay hides', step: 3 },
    { text: 'TCP vs UDP: reliability traded for bounded-ish delay', step: 4 },
    { text: 'Circuit switching (telephone) vs packet switching (internet), and why we chose the latter', step: 6 },
  ],
  steps: [
    {
      short: 'No right answer',
      tag: 'setup',
      title: 'If timeout is the only fault detector, how long should it be?',
      body: [
        'A <b>long</b> timeout means a long wait before declaring a node dead — users wait, or see errors. A <b>short</b> timeout detects faults faster, but risks declaring a node dead when it only suffered a temporary slowdown.',
        'Declaring a node dead prematurely is costly: its load shifts to other nodes and the network, which can make an already-struggling system worse, even triggering a <span class="term">cascading failure</span> where nodes declare each other dead in a chain reaction.',
      ],
      callout: { kind: 'warn', text: 'In the extreme case, every node declares every other node dead, and everything stops working.' },
      scene: {
        nodes: {
          n1: { kind: 'server', x: 0, y: 2, label: 'Node 1', state: 'down' },
          n2: { kind: 'server', x: 14, y: 2, label: 'Node 2', load: 0.95, tags: ['overloaded'] },
          n3: { kind: 'server', x: 28, y: 2, label: 'Node 3', load: 0.9 },
          n4: { kind: 'server', x: 14, y: 13, label: 'Node 4', state: 'down', tags: ['declared dead'] },
        },
        links: { a: { from: 'n1', to: 'n2', dash: true, label: 'load shifts' }, b: { from: 'n4', to: 'n2', dash: true }, c: { from: 'n4', to: 'n3', dash: true } },
      },
    },
    {
      short: 'A fictitious bound',
      tag: 'setup',
      title: 'If delay had a known upper bound…',
      body: [
        'Imagine a network that guarantees every packet is delivered within some maximum time <code>d</code>, or lost — never slower. And assume a non-failed node always handles a request within time <code>r</code>.',
        'Then every successful request would get a response within <code>2d + r</code>; if not, you’d <b>know</b> the network or the node had failed, and that would be a reasonable timeout.',
        'Unfortunately, most real systems have <b>neither guarantee</b>: asynchronous networks have unbounded delays, and most servers cannot promise a maximum handling time.',
      ],
      metrics: { queue: 0, slot: 0 },
      scene: {
        timeline: {
          w: 32, span: [0, 10], axis: 'if bounds existed →',
          lanes: [{ id: 'c', label: 'Client', kind: 'client' }, { id: 's', label: 'Server', kind: 'server' }],
          items: [
            { bar: 'd (max network delay)', lane: 'c', t: 0, t2: 3, tone: 'blue' },
            { bar: 'r (max handling time)', lane: 's', t: 3, t2: 5, tone: 'green' },
            { bar: 'd (max network delay)', lane: 'c', t: 5, t2: 8, tone: 'blue' },
            { mark: 'timeout = 2d+r', t: 8 },
          ],
        },
      },
    },
    {
      short: 'Where delay hides',
      tag: 'problem',
      title: 'Network congestion and queueing',
      body: [
        'Variability in packet delay is mostly due to <span class="term">queueing</span>, in several places: (1) a <b>switch</b> queues packets converging on the same output link — if the queue fills, packets are dropped and must be re-sent; (2) at the destination, if all CPU cores are busy, the incoming request <b>queues in the OS</b> until the app is ready.',
        '(3) In virtualized environments, a VM is often <b>paused for tens of ms</b> while another VM uses the core — incoming data queues at the hypervisor meanwhile. (4) TCP itself does <b>flow control</b>, throttling the sender to avoid overload, which adds queueing before data even enters the network; and TCP retransmits a packet it thinks is lost, which the application sees only as extra delay.',
      ],
      callout: { kind: 'book', text: 'Figure 8-2: if ports 1, 2 and 4 all send to port 3 at once, port 3’s output queue fills and packets must wait their turn.' },
      metrics: { queue: 3 },
      bad: ['queue'],
      scene: {
        groups: {
          sw: { x: 6, y: 0, label: 'Switch — output queue for port 3', cells: [{ t: 'pkt' }, { t: 'pkt' }, { t: 'pkt' }, { t: '…', tone: 'gray' }], cw: 4, dir: 'row' },
        },
        nodes: {
          p1: { kind: 'server', x: 0, y: 9, size: 'sm', label: 'Port 1' },
          p2: { kind: 'server', x: 9, y: 9, size: 'sm', label: 'Port 2' },
          p4: { kind: 'server', x: 18, y: 9, size: 'sm', label: 'Port 4' },
          p3: { kind: 'server', x: 27, y: 2, size: 'sm', label: 'Port 3', tags: ['destination'] },
        },
        links: { a: { from: 'p1', to: 'sw' }, b: { from: 'p2', to: 'sw' }, c: { from: 'p4', to: 'sw' }, out: { from: 'sw', to: 'p3' } },
        flows: [{ link: 'a', kind: 'req' }, { link: 'b', kind: 'req' }, { link: 'c', kind: 'req' }, { link: 'out', kind: 'slow' }],
      },
    },
    {
      short: 'TCP vs UDP',
      tag: 'tradeoff',
      title: 'TCP vs UDP: reliability vs timeliness',
      body: [
        'Latency-sensitive apps like video conferencing or VoIP often use <span class="term">UDP</span> instead of TCP. UDP skips flow control and retransmission, avoiding some causes of variable delay — though it still suffers from switch queues and scheduling delays.',
        'UDP is right when <b>delayed data is worthless</b>: in a voice call, there’s no time to retransmit a lost packet before its slot is due to play, so the app fills the gap with silence and moves on.',
      ],

      scene: {
        nodes: {
          tcp: { kind: 'server', x: 0, y: 2, size: 'lg', icon: 'RefreshCw', label: 'TCP', sub: 'retransmit lost packets' },
          udp: { kind: 'server', x: 18, y: 2, size: 'lg', icon: 'Waves', label: 'UDP', sub: 'drop and move on' },
          web: { kind: 'app', x: 0, y: 12, label: 'Web page', sub: 'wants it all, eventually' },
          voip: { kind: 'app', x: 18, y: 12, label: 'VoIP call', sub: 'wants it now, or not at all' },
        },
        links: { a: { from: 'tcp', to: 'web' }, b: { from: 'udp', to: 'voip' } },
      },
    },
    {
      short: 'Choose by testing',
      tag: 'solution',
      title: 'Timeouts must be chosen experimentally',
      body: [
        'In public clouds and multitenant datacenters, the network, switches and each machine’s NIC and CPUs are <b>shared</b>. Batch workloads like MapReduce can saturate links; a <span class="term">noisy neighbor</span> on shared infrastructure can make delays highly variable, and you have no control over it.',
        'There is no "correct" fixed timeout — you measure the <b>distribution of round-trip times</b> over time and many machines, and trade off detection speed against risk of false positives. Better still: continually measure response times and jitter, and adjust automatically — a <span class="term">Phi Accrual failure detector</span> does this (used in Akka and Cassandra); TCP’s own retransmission timeout works similarly.',
      ],
      callout: { kind: 'tip', text: 'Phi Accrual: instead of a fixed threshold, output a suspicion level that rises the longer you’ve heard nothing, calibrated against the normal distribution of delays.' },
      scene: {
        nodes: {
          det: { kind: 'worker', x: 10, y: 6, size: 'lg', label: 'Phi Accrual detector', sub: 'adaptive suspicion' },
          hist: { kind: 'chart', x: 0, y: 15, label: 'RTT history' },
          out: { kind: 'app', x: 22, y: 15, icon: 'TriangleAlert', tone: 'amber', label: 'Suspicion level', sub: 'not binary' },
        },
        links: { a: { from: 'hist', to: 'det' }, b: { from: 'det', to: 'out' } },
      },
    },
    {
      short: 'Circuits vs packets',
      tag: 'case',
      title: 'Could the network just guarantee bounded delay?',
      body: [
        'The fixed-line telephone network is extremely reliable because it uses <span class="term">circuit switching</span>: making a call reserves a fixed amount of bandwidth along the whole route. An ISDN network runs at 4,000 frames/s, and a call gets 16 bits of guaranteed space per frame — exactly 16 bits every 250 μs, for the call’s duration.',
        'Because that space is reserved ahead of time, there is <b>no queueing</b>, so end-to-end latency has a fixed upper bound — a <span class="term">bounded delay</span>. Datacenter networks and the internet use <span class="term">packet switching</span> instead: Ethernet and IP packets opportunistically share whatever bandwidth is free, which means queueing and unbounded delay.',
      ],
      metrics: { slot: 250, queue: 0 },
      good: ['slot', 'queue'],
      scene: {
        nodes: {
          a1: { kind: 'phone', x: 0, y: 2, label: 'Caller A' },
          a2: { kind: 'phone', x: 24, y: 2, label: 'Caller B' },
          b1: { kind: 'client', x: 0, y: 13, label: 'Host A' },
          b2: { kind: 'server', x: 24, y: 13, label: 'Host B' },
        },
        links: {
          circuit: { from: 'a1', to: 'a2', label: 'reserved circuit', tone: 'green' },
          packet: { from: 'b1', to: 'b2', label: 'best-effort packets', tone: 'orange', dash: true },
        },
        flows: [{ link: 'circuit', kind: 'event', rate: 1 }, { link: 'packet', kind: 'slow' }],
      },
    },
    {
      short: 'Why packets won',
      tag: 'insight',
      title: 'Packet switching is optimized for bursty traffic',
      body: [
        'A circuit suits a call: roughly constant bits per second for its whole duration. A web page, email or file transfer has no fixed rate — you just want it done fast. On a circuit you’d have to <b>guess a bandwidth</b>: too low wastes capacity, too high and the circuit can’t even be set up.',
        'TCP instead adapts its rate to whatever capacity is available. Hybrid attempts exist (ATM; InfiniBand reduces queueing with link-layer flow control but still suffers congestion), and QoS/admission control can emulate circuits on packet networks — but this is <b>not enabled</b> in multitenant clouds or over the internet today.',
        'More generally: variable delay is the price of <span class="term">dynamic resource partitioning</span> — better utilization, at the cost of unpredictable queueing. A statically partitioned resource (a dedicated circuit, a dedicated CPU) buys bounded latency, at the cost of being idle whenever it isn’t being used.',
      ],
      callout: { kind: 'insight', text: 'Variable delay is not a law of nature — it’s a cost/benefit trade-off between utilization and predictability.' },

      scene: {
        nodes: {
          circuit: { kind: 'lock', x: 0, y: 4, size: 'lg', label: 'Static partition', sub: 'bounded delay, lower utilization', tone: 'blue' },
          packet: { kind: 'network', x: 18, y: 4, size: 'lg', label: 'Dynamic sharing', sub: 'unbounded delay, high utilization', tone: 'orange' },
        },
        links: { ab: { from: 'circuit', to: 'packet', dash: true, heads: 'both', label: 'trade-off' } },
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: timeouts and network types',
      body: ['No timeout is ever "correct" because queueing makes delays unbounded by design — the network trades predictability for utilization.'],
      compare: {
        head: ['', 'Circuit-switched (telephone)', 'Packet-switched (internet/datacenter)'],
        rows: [
          ['Bandwidth', 'Reserved ahead of time', 'Shared opportunistically'],
          ['Queueing', 'None', 'At switches, OS, hypervisor, TCP'],
          ['Delay', 'Bounded', 'Unbounded'],
          ['Good for', 'Steady streams (voice, video)', 'Bursty traffic (web, email, files)'],
          ['Utilization', 'Lower (reserved capacity idles)', 'Higher (packets fill gaps)'],
        ],
      },
      quiz: {
        q: 'Why can’t datacenter networks simply guarantee a fixed maximum round-trip time, the way a telephone circuit does?',
        options: ['Because Ethernet hardware is too slow to support it', 'Because packet switching shares bandwidth dynamically, which means queueing whenever multiple senders converge, and no fixed bound', 'Because TCP forbids bounded-delay networks'],
        answer: 1,
        explain: 'Circuit switching reserves bandwidth ahead of time, so there’s no queueing and a fixed bound. Packet switching deliberately shares bandwidth dynamically for better utilization, which introduces queueing and unbounded delay.',
      },
      metrics: { queue: 0, slot: 250 },
      scene: {
        nodes: {
          a: { kind: 'phone', x: 0, y: 4, label: 'Circuit', sub: 'bounded', tone: 'blue' },
          b: { kind: 'network', x: 18, y: 4, label: 'Packet net', sub: 'unbounded', tone: 'orange' },
          c: { kind: 'worker', x: 9, y: 14, label: 'Adaptive timeout', sub: 'measured, not guessed' },

        },
        links: { x: { from: 'a', to: 'c', dash: true }, y: { from: 'b', to: 'c', dash: true } },
      },
    },
  ],
};

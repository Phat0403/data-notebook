// Chapter 8 · Timeouts and unbounded delays; synchronous vs. asynchronous networks (pp. 273–278)
export default {
  id: 'c8-timeouts',
  chapter: 8,
  order: 3,
  title: 'Timeouts, Queueing, and Why Networks Stay Unpredictable',
  summary: 'A shorter timeout speeds up failover but can move work off healthy nodes. Queueing makes that tradeoff load-dependent.',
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
    { text: 'Long timeouts wait. Short ones can mark a slow node dead and cascade', step: 1 },
    { text: 'When 2d + r is a bound, and what a missed deadline still cannot prove', step: 2 },
    { text: 'Five places a packet waits: switch, OS, VM, TCP flow control, retransmit', step: 3 },
    { text: 'Why voice calls can skip late packets without eliminating delay', step: 4 },
    { text: 'A phone circuit reserves bandwidth. The internet shares it, and queues', step: 6 },
  ],
  steps: [
    {
      short: 'No right answer',
      tag: 'setup',
      title: 'Should a 500 ms silence trigger failover?',
      body: [
        'A heartbeat normally arrives every 100 ms. Today a busy worker goes quiet for 600 ms. A 500 ms timeout would trigger failover even if the worker recovered a moment later. A longer timeout would also leave users waiting longer after a real crash.',
        'Calling a node dead too soon moves its work onto the other nodes and the network. If the system is already struggling, that makes it worse. Nodes can then mark each other dead. That is a <span class="term">cascading failure</span>.',
      ],
      callout: { kind: 'warn', text: 'In the extreme, every node marks every other node dead, and the system stops.' },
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
        'Assume a single request and reply, no retries, and an accurate timer. Each message arrives within <code>d</code> or is lost. A healthy server replies within <code>r</code> of receipt, including queueing.',
        'If both messages arrive and the server stays healthy, the reply takes at most <code>d + r + d</code>. After that bound, at least one condition failed. Even here, the server could have finished the work and lost the reply.',
        'On a best-effort network, “unbounded” means <b>no guaranteed maximum</b>. Even a year of fast responses cannot rule out a slower one tomorrow.',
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
        'Three inputs feed a single switch output. When packets arrive faster than that link can send them, they wait in a <span class="term">queue</span>. Once it fills, packets may be dropped. Near capacity, there is little spare bandwidth to drain a burst.',
        'If every CPU is busy, the OS queues the request until the app can take it. That wait has no cap. A VM is often paused for tens of milliseconds while another VM uses the core. The hypervisor queues incoming data during the pause.',
        'TCP <b>flow control</b> protects the receiver’s buffers. <b>Congestion control</b> limits traffic in response to network conditions. Both can leave bytes waiting at the sender. If TCP recovers a loss by retransmitting, the application sees extra delay.',
      ],
      callout: { kind: 'book', text: 'Figure 8-2: ports 1, 2, and 4 all send to port 3. Port 3’s output queue fills, and packets wait.' },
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
      title: 'TCP vs UDP: reliability vs delay variability',
      body: [
        'Video calls and VoIP often use <span class="term">UDP</span> instead of TCP. UDP does not do flow control, and it does not resend lost packets. That removes some causes of variable delay. Switch queues and scheduling delays remain.',
        'UDP fits when <b>late data is worthless</b>. In a voice call there is no time to resend a packet before it should play. The app fills the gap with silence and moves on.',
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
        'In public clouds and shared datacenters, links, switches, NICs, and CPUs are <b>shared</b>. A batch job such as MapReduce can fill a link. A <span class="term">noisy neighbor</span> can make delay swing, and you do not control it.',
        'Measure round-trip times under normal and peak load. Compare false alarms with the cost of waiting through a crash. A <span class="term">Phi Accrual failure detector</span> uses past heartbeat gaps to score how unusual the current silence is. Your policy decides when to act.',
      ],
      callout: { kind: 'tip', text: 'Phi Accrual and TCP’s retransmission timeout both follow measured delay. Neither one proves the node is dead.' },
      scene: {
        nodes: {
          det: { kind: 'worker', x: 10, y: 6, size: 'lg', label: 'Phi Accrual detector', sub: 'adaptive suspicion' },
          hist: { kind: 'chart', x: 0, y: 15, label: 'Heartbeat gaps' },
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
        'A traditional telephone call reserves capacity at each hop. In the ISDN example, the circuit gets 16 bits per direction in each of 4,000 frames per second. That is one slot every 250 μs, even if nobody speaks.',
        'Once the circuit is set up, other calls cannot take its slots. That gives a <span class="term">bounded delay</span> on a functioning route. Best-effort packets share links without such reservations, so competing traffic can delay them.',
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
        'Reserve too little bandwidth for a file transfer and it finishes slowly even on an idle link. Reserve too much and the network might refuse the circuit or leave capacity unused.',
        'Packet switching lets bursts use idle capacity. A packet network can also offer bounds if it reserves resources, controls how much traffic enters and enforces the limits at every hop. Ordinary internet traffic has no such end-to-end contract.',
        'A bound on the network alone still leaves server time. A request can sit in an application queue long after its last byte arrives.',
      ],
      callout: { kind: 'insight', text: 'Variable delay is not a law of nature. It is the price of using the hardware more fully.' },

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
      body: ['Choose a timeout from measured delays and the cost of mistakes. Best-effort networks share spare capacity efficiently but promise no maximum delay.'],
      compare: {
        head: ['', 'Circuit-switched (telephone)', 'Best-effort packets'],
        rows: [
          ['Bandwidth', 'Reserved ahead of time', 'Shared opportunistically'],
          ['Queueing', 'None', 'At switches, OS, hypervisor, TCP'],
          ['Delay', 'Bounded', 'Unbounded'],
          ['Good for', 'Steady streams (voice, video)', 'Bursty traffic (web, email, files)'],
          ['Utilization', 'Lower (reserved capacity idles)', 'Higher (packets fill gaps)'],
        ],
      },
      quiz: {
        q: 'Why does an ordinary best-effort datacenter network offer no fixed delay bound like a reserved phone circuit?',
        options: ['Because Ethernet hardware is too slow to support it', 'Because competing bursts share links without a guaranteed slot at each hop', 'Because TCP forbids bounded-delay networks'],
        answer: 1,
        explain: 'Reserved slots isolate an established call from competing traffic. Best-effort packets can queue behind other bursts. Packet switching itself does not rule out guarantees; they require extra controls.',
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

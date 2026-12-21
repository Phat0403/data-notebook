// Chapter 8 · Unreliable Networks; network faults in practice; detecting faults (pp. 269–273)
const client = { kind: 'client', x: 0, y: 7, label: 'Client' };
const net = { kind: 'network', x: 13, y: 7, label: 'Network', sub: 'async packets' };

export default {
  id: 'c8-networks',
  chapter: 8,
  order: 2,
  title: 'Unreliable Networks',
  summary: 'A packet network does not promise that a message arrives, or when. Silence can mean many things.',
  minutes: 11,
  level: 'intermediate',
  pages: '269–273',
  covers: ['Network faults in practice', 'Detecting faults'],
  legend: ['req', 'res', 'fail', 'ping'],
  metrics: [
    { id: 'reasons', label: 'Possible causes', icon: 'CircleAlert' },
    { id: 'faults', label: 'Faults/month', icon: 'TriangleAlert' },
    { id: 'signals', label: 'Detection signals', icon: 'Signal' },
  ],
  goals: [
    { text: 'In a shared-nothing system, nodes talk only over the network', step: 1 },
    { text: 'Six reasons a reply may be missing, even if the work succeeded', step: 2 },
    { text: 'Why a timeout is only a guess that nothing more is coming', step: 3 },
    { text: 'What one datacenter study found and how one-way failures look', step: 4 },
    { text: 'The few signals that a node is down, and why you cannot count on them', step: 6 },
  ],
  steps: [
    {
      short: 'Shared-nothing',
      tag: 'setup',
      title: 'Can the API tell whether a worker saved a file?',
      body: [
        'An API server asks a worker to save an upload. In a <span class="term">shared-nothing system</span>, each machine has its own disk and memory. To check the file, the API needs another message from the worker or a service that knows the result.',
        'The internet, and most datacenter networks (often Ethernet), are <span class="term">asynchronous packet networks</span>. A node can send a packet. The network makes <b>no promise about when it arrives, or whether it arrives</b>.',
      ],
      metrics: { reasons: 0, faults: 0, signals: 0 },
      scene: {
        nodes: { a: client, net, b: { kind: 'server', x: 26, y: 7, label: 'Service' } },
        links: { ab: { from: 'a', to: 'net' }, bc: { from: 'net', to: 'b' } },
      },
    },
    {
      short: 'Six causes',
      tag: 'problem',
      title: 'What could go wrong with one request?',
      body: [
        'You send a request and expect a response. The request may be <b>lost</b>, or <b>queued</b> and delivered later. The remote node may have <b>crashed</b>, or it may be <b>paused</b> (a long GC) and will answer later. The node may have done the work, and the response was <b>lost</b> or <b>delayed</b>.',
        'From the sender, all six look the same: silence. If nothing comes back, you cannot tell which one happened.',
      ],
      metrics: { reasons: 6 },
      bad: ['reasons'],
      scene: {
        nodes: { a: client, net, b: { kind: 'server', x: 26, y: 7, label: '???', state: 'dim' } },
        links: { ab: { from: 'a', to: 'net' }, bc: { from: 'net', to: 'b', broken: true } },
        flows: [{ link: 'ab', kind: 'req' }],
        notes: [{ x: 0, y: 14, w: 36, text: 'Lost request · queued · node crashed · node unresponsive · lost response · delayed response — indistinguishable.', tone: 'amber' }],
      },
    },
    {
      short: 'Silence = ?',
      tag: 'insight',
      title: 'The sender can’t even tell if it arrived',
      body: [
        'Imagine a trace that ends with “sent upload” and then “timed out.” The worker might have saved the file and lost its reply. Or the upload might still be on its way, as in the timeline below.',
        'A <span class="term">timeout</span> ends the caller’s wait. It neither cancels the request nor rolls back work. Ask for the result by upload ID, or retry with the same ID if the worker safely recognizes duplicates.',
      ],
      callout: { kind: 'warn', text: 'A request that timed out may still succeed later. A retry can charge a payment twice.' },

      scene: {
        timeline: {
          w: 34, span: [0, 10], axis: 'time →',
          lanes: [{ id: 'c', label: 'Client', kind: 'client' }, { id: 's', label: 'Service', kind: 'server' }],
          items: [
            { msg: 'delayed upload', lane: 'c', to: 's', t: 0, t2: 9 },
            { bar: 'waiting…', lane: 'c', t: 0, t2: 8, tone: 'amber' },
            { mark: 'timeout: give up', t: 8 },
            { note: 'arrives after timeout', lane: 's', t: 9 },
          ],
        },
      },
    },
    {
      short: 'In practice',
      tag: 'case',
      title: 'Network faults are common, even in one datacenter',
      body: [
        'Networks are still not reliable. One study of a medium-sized datacenter found about <b>12 network faults per month</b>. Half cut off one machine. Half cut off a whole rack.',
        'Extra networking gear does not cut faults as much as you would hope. It does not stop <b>human error</b>, such as a misconfigured switch. That is a major cause of outages.',
        'Even a planned switch upgrade can disrupt traffic. In one incident, a change in network routes delayed packets for <b>more than a minute</b>. Redundancy helps only if the alternate path still works.',
      ],
      callout: { kind: 'book', text: 'A network interface can drop every inbound packet and still send outbound packets. One direction working does not mean the other works.' },
      metrics: { faults: 12 },
      bad: ['faults'],
      scene: {
        zones: [{ x: 0, y: 0, w: 36, h: 18, label: 'Datacenter', tone: 'gray' }],
        nodes: {
          sw: { kind: 'network', x: 8, y: 2, label: 'Rack A switch', state: 'down' },
          sw2: { kind: 'network', x: 28, y: 2, label: 'Rack B switch' },
          n1: { kind: 'server', x: 4, y: 11, label: 'Rack A', state: 'down' },
          n2: { kind: 'server', x: 14, y: 11, label: 'Rack A', state: 'down' },
          n3: { kind: 'server', x: 24, y: 11, label: 'Rack B', tags: ['single fault'] },
          n4: { kind: 'server', x: 32, y: 11, label: 'Rack B' },
        },
        links: { a: { from: 'sw', to: 'n1', broken: true }, b: { from: 'sw', to: 'n2', broken: true }, c: { from: 'sw2', to: 'n3', broken: true }, d: { from: 'sw2', to: 'n4' } },
      },
    },
    {
      short: 'Not optional',
      tag: 'insight',
      title: 'A network partition can leave both sides running',
      body: [
        'A cut that splits the network is sometimes called a <span class="term">network partition</span>, or a netsplit. This book says <b>network fault</b> instead, so it is not confused with storage shards from Chapter 6.',
        'Rare or common, the software still has to handle them. Any message on a network can fail. If that path is untested, the cluster can deadlock for good, or it can delete data.',
        'Handling a fault does not mean hiding it. Showing the user an error is fine, if you chose that and tested it.',
      ],

      scene: {
        nodes: {
          sys: { kind: 'server', x: 10, y: 2, size: 'lg', label: 'System', sub: 'under fault' },
          deadlock: { kind: 'bug', x: 0, y: 11, icon: 'Lock', tone: 'red', label: 'Deadlocked', sub: 'untested path' },
          erruser: { kind: 'app', x: 22, y: 11, icon: 'CircleAlert', tone: 'amber', label: 'Show error', sub: 'tested, chosen' },
        },
        links: { a: { from: 'sys', to: 'deadlock', tone: 'red' }, b: { from: 'sys', to: 'erruser', tone: 'amber' } },
      },
    },
    {
      short: 'Any feedback?',
      tag: 'technique',
      title: 'Detecting faults: the little feedback you do get',
      body: [
        'A load balancer must stop sending work to a dead node. If a single leader dies, a follower has to take over. Silence has many causes, so that call is hard.',
        'A reachable host with no listener may refuse a new TCP connection with a <b>reset (RST)</b>. A <b>FIN</b> signals the end of one direction of an existing stream. Neither tells you whether an earlier request committed. If the process dies but its OS survives, a script can alert peers, as in the HBase example.',
        'A switch may report a failed link if you can reach its management interface. A router may send <b>ICMP Destination Unreachable</b>. Both describe connectivity, not the state of the remote application.',
      ],
      metrics: { signals: 4 },
      good: ['signals'],
      scene: {
        nodes: {
          c: client,
          os: { kind: 'worker', x: 13, y: 2, label: 'Remote OS', sub: 'process gone' },

          hbase: { kind: 'server', x: 13, y: 12, label: 'HBase peer', sub: 'crash script notifies' },
          router: { kind: 'network', x: 26, y: 7, label: 'Router', sub: 'ICMP unreachable' },
        },
        links: { a: { from: 'c', to: 'os' }, b: { from: 'os', to: 'hbase', dash: true }, c2: { from: 'c', to: 'router' } },
        flows: [{ link: 'a', kind: 'fail' }, { link: 'c2', kind: 'fail' }],
      },
    },
    {
      short: 'Need positive ack',
      tag: 'tradeoff',
      title: 'Rapid feedback helps, but you can’t count on it',
      body: [
        'A TCP acknowledgment (ACK) confirms that the remote TCP stack received bytes. The application might crash before reading them. Even an application reply saying “queued” does not mean “saved.” Check which event the reply promises.',
        'TCP can retransmit bytes within a connection without duplicating them in the stream. Retrying an entire request on a new connection is different: the application can see it twice.',
      ],
      callout: { kind: 'tip', text: 'A TCP ack is not application success. If the result matters, wait for the application to say so.' },
      bad: ['signals'],
      scene: {
        timeline: {
          w: 34, span: [0, 10],
          lanes: [{ id: 'c', label: 'Client', kind: 'client' }, { id: 'tcp', label: 'TCP layer', kind: 'network' }, { id: 'app', label: 'Application', kind: 'server' }],
          items: [
            { msg: 'request', lane: 'c', to: 'tcp', t: 0, t2: 1.5 },
            { msg: 'ACK', lane: 'tcp', to: 'c', t: 1.6, t2: 2.8 },
            { op: 'bytes buffered', lane: 'tcp', t: 3.2, tone: 'green' },
            { mark: 'app crashes here', t: 4 },
            { bar: 'no application response ever comes', lane: 'app', t: 4, t2: 9.5, tone: 'red' },
          ],
        },
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: unreliable networks',
      body: ['A timeout means no reply by a deadline. An explicit error may narrow the causes, but even a closed connection does not reveal the outcome of an earlier write.'],
      compare: {
        head: ['Signal', 'What it tells you', 'Limitation'],
        rows: [
          ['TCP RST/FIN', 'Reset / end of stream', 'No info if crash happened mid-request'],
          ['Crash notification script (HBase)', 'OS alive, process died', 'Needs OS-level access'],
          ['Switch management query', 'Link down at hardware level', 'Needs datacenter access, not over internet'],
          ['ICMP unreachable', 'Router thinks IP unreachable', 'Router has the same network limits as you'],
          ['Timeout', 'Deadline passed without a reply', 'Can’t distinguish a slow node from a dead one'],
        ],
      },
      quiz: {
        q: 'With only a timeout in the log, why can’t the sender tell a lost request from a lost response or slow processing?',
        options: ['Because TCP always drops the connection on any fault', 'Because each of these histories can produce the same missing reply', 'Because routers always return an ICMP error in these cases'],
        answer: 1,
        explain: 'An asynchronous network gives no delivery guarantee and no universal failure signal; from the sender’s perspective every one of these causes looks exactly like silence.',
      },
      metrics: { reasons: 6, faults: 12, signals: 4 },
      scene: {
        nodes: {
          a: client,
          net,
          b: { kind: 'server', x: 26, y: 7, label: 'Service', state: 'dim' },
        },
        links: { ab: { from: 'a', to: 'net' }, bc: { from: 'net', to: 'b', dash: true } },
        notes: [{ x: 0, y: 14, w: 36, text: 'A timeout is not proof the node is dead. The request may still arrive.', tone: 'paper' }],
      },
    },
  ],
};

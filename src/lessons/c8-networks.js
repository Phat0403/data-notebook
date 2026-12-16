// Chapter 8 · Unreliable Networks; network faults in practice; detecting faults (pp. 269–273)
const client = { kind: 'client', x: 0, y: 7, label: 'Client' };
const net = { kind: 'network', x: 13, y: 7, label: 'Network', sub: 'async packets' };

export default {
  id: 'c8-networks',
  chapter: 8,
  order: 2,
  title: 'Unreliable Networks',
  summary: 'An asynchronous packet network gives no guarantee a message arrives, or when — and silence is ambiguous.',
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
    { text: 'Shared-nothing systems: the network is the only way nodes talk', step: 1 },
    { text: 'Six things that can go wrong with one request/response', step: 2 },
    { text: 'Why silence is ambiguous: timeouts are the fallback', step: 3 },
    { text: 'Real network faults: datacenter studies, EC2, one-directional failures', step: 4 },
    { text: 'What limited feedback is available for detecting a dead node', step: 6 },
  ],
  steps: [
    {
      short: 'Shared-nothing',
      tag: 'setup',
      title: 'The network is the only connection between nodes',
      body: [
        'This book focuses on <span class="term">shared-nothing systems</span>: a bunch of machines connected only by a network. Each machine has its own memory and disk; one machine cannot read another’s memory except by sending it a request over the network.',
        'The internet, and most datacenter networks (often Ethernet), are <span class="term">asynchronous packet networks</span>: one node can send a packet to another, but the network makes <b>no promise about when it arrives, or whether it arrives at all</b>.',
      ],
      metrics: { reasons: 0, faults: 0, signals: 0 },
      scene: {
        nodes: { a: client, net, b: { kind: 'server', x: 26, y: 7, label: 'Service' } },
        links: { ab: { from: 'a', to: 'net' }, bc: { from: 'net', to: 'b' } },
      },
    },
    {
      short: 'Six failures',
      tag: 'problem',
      title: 'What could go wrong with one request?',
      body: [
        'You send a request and expect a response. Six things could happen: (1) the request was <b>lost</b>; (2) it is <b>queued</b>, delivered later; (3) the remote node <b>crashed</b>; (4) the remote node is <b>temporarily unresponsive</b> (e.g. a long GC pause) but will recover; (5) the response was <b>processed but lost</b> on the way back; (6) the response was <b>processed but delayed</b>.',
        'All six look <b>identical</b> from the sender’s side: silence. If you send a request and get nothing back, it is impossible to tell which of these happened.',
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
        'The only way to know a packet was delivered is for the recipient to send a response — but that response can itself be lost or delayed. All of the issues above are <b>indistinguishable in an asynchronous network</b>: the only information you have is that you haven’t heard back yet.',
        'The usual fallback is a <span class="term">timeout</span>: after some time, give up waiting and assume no response is coming. But even after a timeout fires, you still don’t know whether the remote node got the request — it might still be queued somewhere and get delivered after you’ve given up.',
      ],
      callout: { kind: 'warn', text: 'A request that "timed out" may still succeed later, invisibly — e.g. a payment charged twice because the client retried after a timeout.' },

      scene: {
        timeline: {
          w: 34, span: [0, 10], axis: 'time →',
          lanes: [{ id: 'c', label: 'Client', kind: 'client' }, { id: 's', label: 'Service', kind: 'server' }],
          items: [
            { msg: 'request', lane: 'c', to: 's', t: 0, t2: 2, lost: true },
            { bar: 'waiting…', lane: 'c', t: 2, t2: 8, tone: 'amber' },
            { mark: 'timeout: give up', t: 8 },
            { note: 'request may still arrive, unseen', lane: 's', t: 5 },
          ],
        },
      },
    },
    {
      short: 'In practice',
      tag: 'case',
      title: 'Network faults are common, even in one datacenter',
      body: [
        'We have built computer networks for decades, yet they still aren’t reliable. One study of a medium-sized datacenter found about <b>12 network faults per month</b>: half disconnected a single machine, half an entire rack.',
        'Another study found that adding redundant networking gear doesn’t cut faults as much as hoped, because it doesn’t guard against <b>human error</b> (e.g. a misconfigured switch) — a major cause of outages.',
        'Public clouds like EC2 are notorious for frequent transient glitches; well-managed private datacenters can be more stable, but nobody is immune. A switch software upgrade once triggered a reconfiguration that delayed packets for <b>over a minute</b>.',
      ],
      callout: { kind: 'book', text: 'A network interface can drop all inbound packets while sending outbound ones fine — a link working one way doesn’t mean it works the other way.' },
      metrics: { faults: 12 },
      bad: ['faults'],
      scene: {
        zones: [{ x: 0, y: 0, w: 36, h: 18, label: 'Datacenter', tone: 'gray' }],
        nodes: {
          sw: { kind: 'network', x: 18, y: 2, label: 'Top-of-rack switch', state: 'down' },
          n1: { kind: 'server', x: 4, y: 11, label: 'Rack A', state: 'down' },
          n2: { kind: 'server', x: 14, y: 11, label: 'Rack A', state: 'down' },
          n3: { kind: 'server', x: 24, y: 11, label: 'Rack B', tags: ['single fault'] },
          n4: { kind: 'server', x: 32, y: 11, label: 'Rack B' },
        },
        links: { a: { from: 'sw', to: 'n1', broken: true }, b: { from: 'sw', to: 'n2', broken: true }, c: { from: 'sw', to: 'n3', broken: true }, d: { from: 'sw', to: 'n4' } },
      },
    },
    {
      short: 'Not optional',
      tag: 'insight',
      title: 'Partition ≠ the term we use, but the risk is real',
      body: [
        'When part of the network is cut off, it’s sometimes called a <span class="term">network partition</span> or netsplit — the book prefers the plainer <b>network fault</b>, to avoid confusing it with storage partitions (sharding, Chapter 6).',
        'Whether network faults are rare or common in your environment, your software still has to handle them: any communication over a network may fail, there is no way around it. Undefined, untested error handling can cause arbitrarily bad outcomes — a permanently deadlocked cluster, or even deleted data.',
        'Handling a fault doesn’t have to mean tolerating it silently: showing users an error is a valid response, if that’s what you choose and test for.',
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
        'Load balancers must stop sending to dead nodes; a single-leader database must promote a follower when the leader fails. But the network’s uncertainty makes detection hard. A few specific signals help:',
        'If you can reach the host but no process listens on the port, the OS replies with a TCP <b>RST or FIN</b> — but if the node crashed mid-request, you still don’t know how much it had processed. If a process crashes but the OS stays up, a script (as <b>HBase</b> does) can notify others immediately, skipping the timeout wait.',
        'If you can query datacenter switch management interfaces, you can see link failures directly — but that’s ruled out over the internet or in a shared DC. A router may reply with an <b>ICMP Destination Unreachable</b>, but it’s subject to the same network limits as everyone else.',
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
        'Even if TCP acknowledges a packet was delivered, the application might have crashed before handling it. To be sure a request succeeded, you need a <b>positive response from the application itself</b>, not just the transport layer.',
        'Conversely, if something failed you may get an error at some layer of the stack — but in general you must assume <b>no response at all</b>. The usual recipe: retry a few times (TCP retries transparently; you can retry at the app level too), wait for a timeout, and eventually declare the node dead.',
      ],
      callout: { kind: 'tip', text: 'TCP ack ≠ application success. Always wait for an application-level reply if correctness depends on it.' },
      bad: ['signals'],
      scene: {
        timeline: {
          w: 34, span: [0, 10],
          lanes: [{ id: 'c', label: 'Client', kind: 'client' }, { id: 'tcp', label: 'TCP layer', kind: 'network' }, { id: 'app', label: 'Application', kind: 'server' }],
          items: [
            { msg: 'request', lane: 'c', to: 'tcp', t: 0, t2: 1.5 },
            { msg: 'delivered', lane: 'tcp', to: 'app', t: 1.5, t2: 3 },
            { op: 'ACK', lane: 'tcp', t: 3.2, tone: 'green' },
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
      body: ['Asynchronous packet networks give no delivery guarantee. Faults happen regularly even in datacenters, and silence is the only signal you reliably get.'],
      compare: {
        head: ['Signal', 'What it tells you', 'Limitation'],
        rows: [
          ['TCP RST/FIN', 'Port closed, process not listening', 'No info if crash happened mid-request'],
          ['Crash notification script (HBase)', 'OS alive, process died', 'Needs OS-level access'],
          ['Switch management query', 'Link down at hardware level', 'Needs datacenter access, not over internet'],
          ['ICMP unreachable', 'Router thinks IP unreachable', 'Router has the same network limits as you'],
          ['Timeout', 'Always available', 'Can’t distinguish a slow node from a dead one'],
        ],
      },
      quiz: {
        q: 'Why can’t a sender distinguish "request lost" from "response lost" from "node is just slow"?',
        options: ['Because TCP always drops the connection on any fault', 'Because in an asynchronous network the only information the sender has is the absence of a reply', 'Because routers always return an ICMP error in these cases'],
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
        notes: [{ x: 0, y: 14, w: 36, text: 'Only reliable fallback: a timeout — imperfect, but unavoidable.', tone: 'paper' }],
      },
    },
  ],
};

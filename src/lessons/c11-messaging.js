// Chapter 11 · Transmitting event streams: messaging systems (pp. 425–432, Figures 11-1, 11-2)
const prod = (x, y, label = 'Producer', extra = {}) => ({ kind: 'app', x, y, label, ...extra });
const cons = (x, y, label = 'Consumer', extra = {}) => ({ kind: 'worker', x, y, label, ...extra });

export default {
  id: 'c11-messaging',
  chapter: 11,
  order: 1,
  title: 'Event Streams and Message Brokers',
  summary: 'From bounded batch input to never-ending event streams: how producers reach consumers, directly or through a broker.',
  minutes: 14,
  level: 'intermediate',
  pages: '425–432',
  covers: ['Messaging systems'],
  legend: ['event', 'res', 'fail'],
  metrics: [
    { id: 'queue', label: 'Queued messages', icon: 'Rows3', unit: '' },
    { id: 'lost', label: 'Lost messages', icon: 'CircleX', unit: '' },
  ],
  goals: [
    { text: 'Why unbounded data calls for streams, not daily batches', step: 1 },
    { text: 'Events, producers, consumers and topics', step: 2 },
    { text: 'The two questions that classify messaging systems', step: 3 },
    { text: 'Direct messaging vs. message brokers, and brokers vs. databases', step: 4 },
    { text: 'Load balancing vs. fan-out, and how redelivery reorders messages', step: 7 },
  ],
  steps: [
    {
      short: 'Unbounded data',
      tag: 'setup',
      title: 'Batch assumes input ends; real data never does',
      body: [
        'Chapter 10’s batch jobs assumed a <b>bounded</b> input of known size. A sort, for example, cannot output anything until it has read the last record, which might have the lowest key.',
        'Real data is <b>unbounded</b>: users produced data yesterday, today, and will tomorrow. Batch systems slice it artificially into a day’s or an hour’s worth, so output lags by up to a day.',
        'Shrink the slice to a second, or drop slices entirely and process each event as it happens: that is <span class="term">stream processing</span>. A <span class="term">stream</span> is data made available incrementally over time (stdin, TCP connections, video).',
      ],
      metrics: { queue: null, lost: null },
      scene: {
        groups: {
          day: { x: 0, y: 1, label: 'Daily batch: wait for the day to end', cells: ['Mon', 'Tue', 'Wed', 'Thu'], cw: 4, tone: 'gray' },
          ev: { x: 0, y: 8, label: 'Stream: one event at a time', cells: ['e1', 'e2', 'e3', 'e4', 'e5', 'e6', '…'], tone: 'orange' },
        },
        nodes: {
          job: { kind: 'batch', x: 26, y: 2.5, label: 'Batch job', sub: 'output a day late' },
          sp: { kind: 'stream', x: 26, y: 9.5, label: 'Stream processor', sub: 'output in seconds' },
        },
        links: { a: { from: 'day', to: 'job', dash: true }, b: { from: 'ev', to: 'sp' } },
        flows: [{ link: 'b', kind: 'event', rate: 2 }],
      },
    },
    {
      short: 'Events & topics',
      tag: 'technique',
      title: 'Events, producers, consumers, topics',
      body: [
        'The streaming equivalent of a record is an <span class="term">event</span>: a small, self-contained, immutable object describing something that happened, usually with a timestamp: a page view, a purchase, a temperature reading, a line in a web server log.',
        'An event is written once by a <span class="term">producer</span> (publisher) and may be processed by many <span class="term">consumers</span> (subscribers). Related events are grouped into a <span class="term">topic</span>, much as a filename groups related records.',
        'A file or database could connect them, with consumers <b>polling</b> for new events. But the more often you poll, the fewer polls find anything new, so overhead grows. It is better to be <b>notified</b>, and database triggers are too limited for this.',
      ],
      callout: { kind: 'insight', text: 'Batch: a file written once, read by many jobs. Streams: an event produced once, consumed by many consumers.' },
      scene: {
        nodes: {
          p1: prod(0, 3, 'Web server'),
          p2: prod(0, 11, 'Sensor'),
          t: { kind: 'stream', x: 14, y: 7, label: 'Topic', sub: 'page views' },
          c1: cons(28, 3, 'Analytics'),
          c2: cons(28, 11, 'Alerts'),
        },
        links: { a: { from: 'p1', to: 't' }, b: { from: 'p2', to: 't' }, c: { from: 't', to: 'c1' }, d: { from: 't', to: 'c2' } },
        flows: [{ link: 'a', kind: 'event', rate: 1.5 }, { link: 'b', kind: 'event', rate: 1 }, { link: 'c', kind: 'event', rate: 1.5 }, { link: 'd', kind: 'event', rate: 1.5 }],
      },
    },
    {
      short: 'Two questions',
      tag: 'problem',
      title: 'Two questions that tell messaging systems apart',
      body: [
        'A <span class="term">messaging system</span> pushes events to consumers. Unlike a Unix pipe or TCP connection (one sender, one receiver), it lets many producers and many consumers share a topic: the <span class="term">publish/subscribe</span> model.',
        '<b>1. Producers faster than consumers?</b> Drop messages, buffer them in a queue, or apply <span class="term">backpressure</span> (block the sender, as pipes and TCP do with their small fixed buffer). If you queue, what happens when the queue outgrows memory?',
        '<b>2. Nodes crash or go offline?</b> Durability needs disk writes and/or replication, which costs. If losing some messages is acceptable, you get more throughput and lower latency on the same hardware.',
      ],
      callout: { kind: 'warn', text: 'A missing sensor reading is soon replaced by the next one. But if you are counting events, every lost message makes the counter wrong, and mass drops may go unnoticed.' },
      metrics: { queue: 9, lost: 0 },
      bad: ['queue'],
      scene: {
        nodes: {
          p: prod(0, 6, 'Fast producer', { tags: [{ text: '1000 msg/s', tone: 'orange' }] }),
          c: cons(32, 6, 'Slow consumer', { load: 0.95, state: 'hot', tags: [{ text: '100 msg/s', tone: 'red' }] }),
        },
        groups: { q: { x: 10, y: 5, label: 'Buffer grows', cells: ['m9', 'm8', 'm7', 'm6', 'm5', 'm4', 'm3'], tone: 'orange' } },
        links: { a: { from: 'p', to: 'q.0' }, b: { from: 'q.6', to: 'c' } },
        flows: [{ link: 'a', kind: 'event', rate: 3 }, { link: 'b', kind: 'event', rate: 0.5 }],
        notes: [{ x: 6, y: 11, w: 24, text: 'Options: drop · queue · backpressure (block producer)' }],
      },
    },
    {
      short: 'Direct messaging',
      tag: 'technique',
      title: 'Direct messaging: no intermediary',
      body: [
        'Some systems connect producers straight to consumers: <b>UDP multicast</b> for low-latency stock feeds (the producer remembers packets to retransmit), brokerless libraries like <b>ZeroMQ</b> and nanomsg, <b>StatsD</b>/Brubeck metrics over unreliable UDP, and <span class="term">webhooks</span>, where a service calls a registered callback URL whenever an event occurs.',
        'They work well in their niche, but application code must expect message loss. They generally assume producers and consumers stay online. An offline consumer misses messages, and if a retrying producer crashes, its retry buffer is gone.',
      ],
      callout: { kind: 'book', text: 'StatsD counters are only correct if every message arrives, so over UDP they are at best approximate.' },
      metrics: { queue: 0, lost: 3 },
      bad: ['lost'],
      scene: {
        nodes: {
          p: prod(0, 6, 'Producer', { sub: 'UDP multicast' }),
          c1: cons(24, 1, 'Consumer A'),
          c2: cons(24, 7.5, 'Consumer B', { state: 'down', sub: 'offline' }),
          c3: cons(24, 14, 'Webhook URL'),
        },
        links: { a: { from: 'p', to: 'c1' }, b: { from: 'p', to: 'c2', broken: true }, c: { from: 'p', to: 'c3', dash: true } },
        flows: [{ link: 'a', kind: 'event', rate: 1.5 }, { link: 'b', kind: 'fail', rate: 1 }, { link: 'c', kind: 'req', rate: 0.8 }],
      },
    },
    {
      short: 'Message broker',
      tag: 'solution',
      title: 'A message broker sits in the middle',
      body: [
        'A <span class="term">message broker</span> (message queue) is a server, essentially a database optimized for message streams. Producers write to it, consumers read from it, and both connect as clients.',
        'Clients can come and go, since durability is now the broker’s job (memory only, or disk too). Faced with slow consumers, brokers usually allow <b>unbounded queueing</b> instead of dropping messages or applying backpressure.',
        'Consumers become <b>asynchronous</b>: the producer only waits for the broker to confirm it has buffered the message. Delivery happens later, usually within a fraction of a second, but much later if a backlog builds up.',
      ],
      metrics: { queue: 4, lost: 0 },
      good: ['lost'],
      scene: {
        nodes: {
          p: prod(0, 6, 'Producer'),
          b: { kind: 'queue', x: 14, y: 6, label: 'Broker', sub: 'buffers messages', size: 'lg' },
          c1: cons(28, 2, 'Consumer A'),
          c2: cons(28, 10, 'Consumer B', { state: 'dim', sub: 'reconnecting' }),
        },
        links: { a: { from: 'p', to: 'b' }, c: { from: 'b', to: 'c1' }, d: { from: 'b', to: 'c2', dash: true } },
        flows: [{ link: 'a', kind: 'event', rate: 1.5, bounce: true, backKind: 'res' }, { link: 'c', kind: 'event', rate: 1.2 }],
        notes: [{ x: 4, y: 12, w: 14, text: 'Producer waits only for “buffered”, not “processed”' }],
      },
    },
    {
      short: 'Broker vs DB',
      tag: 'tradeoff',
      title: 'Brokers compared to databases',
      body: [
        'Some brokers even take part in two-phase commit (XA/JTA), which makes them look like databases. Practical differences remain, in the traditional view standardized by <b>JMS</b> and <b>AMQP</b> (RabbitMQ, ActiveMQ, HornetQ, Qpid, TIBCO EMS, IBM MQ, Azure Service Bus).',
      ],
      compare: {
        head: ['', 'Database', 'Message broker'],
        rows: [
          ['Retention', 'Until explicitly deleted', 'Deleted once delivered'],
          ['Working set', 'Can be large', 'Assumes short queues; long ones degrade throughput'],
          ['Selecting data', 'Secondary indexes, search', 'Subscribe to topics matching a pattern'],
          ['Change awareness', 'Point-in-time result; must poll', 'Notifies clients of new data'],
        ],
      },
      scene: {
        nodes: {
          db: { kind: 'db', x: 2, y: 5, label: 'Database', sub: 'keeps data, answers queries' },
          br: { kind: 'queue', x: 24, y: 5, label: 'Broker', sub: 'deletes, notifies' },
        },
        groups: {
          dbr: { x: -3, y: 10, label: 'rows (kept)', cells: ['r1', 'r2', 'r3', 'r4'], tone: 'violet' },
          brq: { x: 19, y: 10, label: 'queue (delivered = gone)', cells: [{ t: 'm1', mark: 'ghost' }, { t: 'm2', mark: 'ghost' }, 'm3', 'm4'], tone: 'orange' },
        },
      },
    },
    {
      short: 'Multiple consumers',
      tag: 'technique',
      title: 'Load balancing vs. fan-out',
      body: [
        '<span class="term">Load balancing</span>: each message goes to <b>one</b> consumer, so consumers share the work. This helps when messages are expensive to process (AMQP: several clients on one queue; JMS: shared subscription).',
        '<span class="term">Fan-out</span>: each message goes to <b>all</b> consumers, which “tune in” independently, like several batch jobs reading one input file (JMS topic subscriptions, AMQP exchange bindings).',
        'The two combine: two consumer groups each receive every message, but within a group only one node gets each one.',
      ],
      callout: { kind: 'book', text: 'Figure 11-1: (a) consumer 1 gets m1, m3, m5 and consumer 2 gets m2, m4; (b) both get m1…m5.' },
      scene: {
        zones: [{ x: -3, y: -2, w: 20, h: 18, label: '(a) load balancing', tone: 'blue' }, { x: 19, y: -2, w: 20, h: 18, label: '(b) fan-out', tone: 'teal' }],
        nodes: {
          b1: { kind: 'queue', x: 2, y: 6, label: 'Broker' },
          lc1: cons(12, 2, 'Consumer 1', { sub: 'm1 m3 m5' }),
          lc2: cons(12, 11, 'Consumer 2', { sub: 'm2 m4' }),
          b2: { kind: 'queue', x: 24, y: 6, label: 'Broker' },
          fc1: cons(34, 2, 'Consumer 1', { sub: 'm1…m5' }),
          fc2: cons(34, 11, 'Consumer 2', { sub: 'm1…m5' }),
        },
        links: { a: { from: 'b1', to: 'lc1' }, b: { from: 'b1', to: 'lc2' }, c: { from: 'b2', to: 'fc1' }, d: { from: 'b2', to: 'fc2' } },
        flows: [{ link: 'a', kind: 'event', rate: 0.8 }, { link: 'b', kind: 'event', rate: 0.8 }, { link: 'c', kind: 'event', rate: 1.6 }, { link: 'd', kind: 'event', rate: 1.6 }],
      },
    },
    {
      short: 'Acknowledgments',
      tag: 'technique',
      title: 'Acknowledgments and redelivery',
      body: [
        'A consumer can crash halfway through a message. So brokers use <span class="term">acknowledgments</span>: the client tells the broker explicitly when it has finished, and only then is the message removed.',
        'If the connection closes or times out without an ack, the broker assumes the message was not processed and <b>redelivers</b> it to another consumer.',
      ],
      callout: { kind: 'warn', text: 'The message may actually have been fully processed and only the ack lost in the network. Handling that needs an atomic commit protocol (Chapter 9).' },
      scene: {
        timeline: {
          w: 36, span: [0, 10], axis: 'time →',
          lanes: [{ id: 'b', label: 'Broker', kind: 'queue' }, { id: 'c1', label: 'Consumer 1', kind: 'worker' }, { id: 'c2', label: 'Consumer 2', kind: 'worker', tone: 'red' }],
          items: [
            { msg: 'm1', lane: 'b', to: 'c1', t: 0.3, t2: 1.2 },
            { msg: 'ack', lane: 'c1', to: 'b', t: 2.4, t2: 3.2, tone: 'green' },
            { msg: 'm2', lane: 'b', to: 'c2', t: 1, t2: 2 },
            { bar: 'processing… crash', lane: 'c2', t: 2, t2: 4.5, tone: 'red' },
            { mark: 'timeout: no ack for m2', t: 6 },
            { msg: 'm2 again', lane: 'b', to: 'c1', t: 6.3, t2: 7.3, tone: 'orange' },
            { msg: 'ack', lane: 'c1', to: 'b', t: 8.3, t2: 9.2, tone: 'green' },
          ],
        },
      },
    },
    {
      short: 'Reordering',
      tag: 'insight',
      title: 'Load balancing + redelivery = reordering',
      body: [
        'Figure 11-2: consumer 2 crashes while processing <b>m3</b>, at the same moment consumer 1 is processing <b>m4</b>. m3 is redelivered to consumer 1, which ends up processing <b>m4, m3, m5</b>, a different order from the one producer 1 sent.',
        'Even if the broker otherwise preserves order (JMS and AMQP both require it), combining load balancing with redelivery <b>inevitably</b> reorders messages. Harmless for independent messages; a problem when there are causal dependencies between them.',
      ],
      scene: {
        timeline: {
          w: 36, span: [0, 12], axis: 'time →',
          lanes: [{ id: 'b', label: 'Broker', kind: 'queue' }, { id: 'c1', label: 'Consumer 1', kind: 'worker' }, { id: 'c2', label: 'Consumer 2', kind: 'worker', tone: 'red' }],
          items: [
            { msg: 'm1', lane: 'b', to: 'c2', t: 0.2, t2: 1 },
            { msg: 'm2', lane: 'b', to: 'c1', t: 0.8, t2: 1.6 },
            { msg: 'm3', lane: 'b', to: 'c2', t: 2.4, t2: 3.2 },
            { msg: 'm4', lane: 'b', to: 'c1', t: 3, t2: 3.8 },
            { bar: 'crashed', lane: 'c2', t: 3.6, t2: 6, tone: 'red' },
            { bar: 'm4', lane: 'c1', t: 3.8, t2: 6, tone: 'blue' },
            { msg: 'm3 (redelivered)', lane: 'b', to: 'c1', t: 6.2, t2: 7.2, tone: 'orange' },
            { msg: 'm5', lane: 'b', to: 'c1', t: 8.6, t2: 9.4 },
            { note: 'c1 order: m4, m3, m5', lane: 'c1', t: 9.8 },
          ],
        },
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: getting events from producers to consumers',
      body: [
        'Streams are the unbounded counterpart of batch input. Messaging systems differ in how they handle overload (drop, buffer, backpressure) and crashes (durability).',
        'Brokers centralize buffering and durability, delete messages once acknowledged, and support load balancing and fan-out. Redelivery after a crash can reorder messages.',
      ],
      compare: {
        head: ['', 'Direct messaging', 'Message broker (JMS/AMQP)'],
        rows: [
          ['Examples', 'UDP multicast, ZeroMQ, StatsD, webhooks', 'RabbitMQ, ActiveMQ, IBM MQ'],
          ['Offline consumer', 'Misses messages', 'Broker queues for it'],
          ['Producer crash', 'Retry buffer lost', 'Message already in broker'],
          ['After delivery', 'Gone', 'Deleted after ack'],
        ],
      },
      quiz: {
        q: 'Why does a JMS/AMQP broker that preserves order still deliver m4 before m3 in Figure 11-2?',
        options: ['Load balancing plus redelivery of an unacknowledged message', 'The producer sent them out of order', 'UDP lost m3 in the network'],
        answer: 0,
        explain: 'Consumer 2 crashed holding m3 without acknowledging it. The broker redelivered m3 to consumer 1, which had already started on m4.',
      },
      metrics: { queue: 0, lost: 0 },
      scene: {
        nodes: {
          p: prod(0, 6, 'Producer'),
          b: { kind: 'queue', x: 14, y: 6, label: 'Broker', sub: 'ack → delete' },
          c1: cons(28, 2, 'Consumer 1'),
          c2: cons(28, 10, 'Consumer 2', { state: 'down' }),
        },
        links: { a: { from: 'p', to: 'b' }, c: { from: 'b', to: 'c1' }, d: { from: 'b', to: 'c2', broken: true } },
        flows: [{ link: 'a', kind: 'event', rate: 1 }, { link: 'c', kind: 'event', rate: 1.5, bounce: true, backKind: 'res' }],
      },
    },
  ],
};

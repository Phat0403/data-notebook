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
      title: 'How long can a fraud alert wait?',
      body: [
        'A suspicious payment arrives one minute after midnight. A job that reads each day’s payments after the day ends will wait almost 24 hours before it can raise an alert.',
        'A daily file is <b>bounded</b>: it has an end. That makes a global sort possible, since even the last record could have the smallest key. The payment feed is <b>unbounded</b>: there is no last record to wait for.',
        '<span class="term">Stream processing</span> updates results as records arrive, individually or in small batches. A fraud rule can check a payment against recent activity immediately. It cannot use tomorrow’s payments to decide today’s alert.',
      ],
      metrics: { queue: null, lost: null },
      scene: {
        groups: {
          day: { x: 0, y: 1, label: 'Daily batch: wait for the day to end', cells: ['Mon', 'Tue', 'Wed', 'Thu'], cw: 4, tone: 'gray' },
          ev: { x: 0, y: 8, label: 'Stream: one event at a time', cells: ['e1', 'e2', 'e3', 'e4', 'e5', 'e6', '…'], tone: 'orange' },
        },
        nodes: {
          job: { kind: 'batch', x: 26, y: 2.5, label: 'Batch job', sub: 'after midnight' },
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
        'In a stream, a record is called an <span class="term">event</span>. It is a small, self-contained, immutable object that says what happened at some point in time. It usually carries a timestamp. A page view, a purchase, a temperature reading, or one line of a web server log is an event.',
        'A <span class="term">producer</span> (publisher or sender) generates the event once. Many <span class="term">consumers</span> (subscribers or recipients) may then process it. Related events are grouped into a <span class="term">topic</span> or stream, the way a filename groups related records.',
        'A file or a database can sit between them. The producer writes each event, and each consumer <b>polls</b> for anything new since last time. Polling gets expensive as you poll more often: fewer polls find anything new, so the overhead rises. Consumers should be <b>notified</b> instead. Database triggers can react to a change, but they are limited, and they were an afterthought in database design.',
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
        'In <span class="term">publish/subscribe</span> messaging, producers publish to a topic rather than naming each recipient. Subscribers can receive pushed messages or fetch them from a broker.',
        '<b>1. What if producers outrun consumers?</b> Three broad options: drop messages, buffer them in a queue, or apply <span class="term">backpressure</span> (block the producer). Unix pipes and TCP use backpressure. They have a small fixed buffer, and a full buffer blocks the sender until the recipient drains it.',
        'If you queue instead, ask what happens when the queue no longer fits in memory. Does the process crash, or does it spill to disk? What does that do to throughput?',
        '<b>2. What if a node crashes or goes offline?</b> Are messages lost? Durability, as with databases, may mean writing to disk and/or replicating, and that has a cost. If you can afford to lose some messages, the same hardware can give higher throughput and lower latency.',
      ],
      callout: { kind: 'warn', text: 'A missing sensor reading is soon replaced by the next one. But if you are counting events, every lost message makes the counter wrong, and mass drops may go unnoticed.' },
      metrics: { queue: 7, lost: 0 },
      bad: ['queue'],
      scene: {
        nodes: {
          p: prod(0, 6, 'Fast producer'),
          c: cons(32, 6, 'Slow consumer', { load: 0.95, state: 'hot' }),
        },
        groups: { q: { x: 10, y: 5, label: 'Buffer grows', cells: ['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7'], tone: 'orange' } },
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
        'Some systems talk directly, with no broker in the middle. <b>UDP multicast</b> carries low-latency feeds such as stock-market data. UDP can drop packets, so the producer remembers what it sent and retransmits on demand.',
        '<b>ZeroMQ</b> and nanomsg do brokerless publish/subscribe over TCP or IP multicast. <b>StatsD</b> and Brubeck collect metrics over unreliable UDP. A <span class="term">webhook</span> is a direct HTTP or RPC call to a callback URL registered for the event.',
        'These designs fit the cases they were built for, but the application has to expect loss. They also assume producers and consumers stay online. Protocols can retransmit packets lost in the network. An offline consumer still misses what was sent while it was unreachable. If the producer retries failed deliveries and then crashes, the buffer of messages it meant to retry is gone.',
      ],
      callout: { kind: 'book', text: 'StatsD counters are only correct if every message arrives, so over UDP they are at best approximate.' },
      metrics: { queue: 0, lost: 1 },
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
        'A <span class="term">message broker</span> (also called a message queue) is a server. It is a kind of database optimized for message streams. Producers and consumers connect as clients. Producers write messages to the broker. Consumers receive them by reading from the broker.',
        'Because the data sits in one place, clients can connect, disconnect, and crash. Durability is the broker’s problem. Some brokers keep messages only in memory. Others write them to disk, depending on configuration, so a broker crash does not lose them.',
        'A queue absorbs bursts, but memory and disk are finite. Check what happens at capacity: does the broker block publishers, reject writes, or discard messages?',
        'Consumers are then <b>asynchronous</b>. The producer waits only until the broker confirms it has buffered the message. It does not wait until a consumer has processed it. Delivery happens later, often within a fraction of a second, and sometimes much later if a backlog has built up.',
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
        'Some brokers can join a two-phase commit using XA or JTA, so they look a lot like databases. The traditional broker, the one standardized by <b>JMS</b> and <b>AMQP</b>, is still different in practice. That includes RabbitMQ, ActiveMQ, HornetQ, Qpid, TIBCO Enterprise Message Service, IBM MQ, and Azure Service Bus.',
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
        '<span class="term">Load balancing</span> delivers each message to <b>one</b> consumer, so the consumers share the work. The broker may assign messages arbitrarily. This is what you want when messages are expensive to process and you add consumers to parallelize. In AMQP, several clients consume from the same queue. In JMS, this is a shared subscription.',
        '<span class="term">Fan-out</span> delivers each message to <b>all</b> of the consumers. Each one tunes in to the same broadcast and does not affect the others. That is the streaming version of several batch jobs reading one input file. JMS does this with topic subscriptions. AMQP does it with exchange bindings.',
        'The two patterns combine. Two separate groups can each receive every message, while inside a group only one node receives each message.',
      ],
      callout: { kind: 'book', text: 'Figure 11-1: (a) consumer 1 gets m2 and m4, consumer 2 gets m1 and m3, and m5 is still only at the broker; (b) both consumers get m1 through m4.' },
      scene: {
        zones: [{ x: -3, y: -2, w: 20, h: 18, label: '(a) load balancing', tone: 'blue' }, { x: 19, y: -2, w: 20, h: 18, label: '(b) fan-out', tone: 'teal' }],
        nodes: {
          b1: { kind: 'queue', x: 2, y: 6, label: 'Broker' },
          lc1: cons(12, 2, 'Consumer 1', { sub: 'm2 m4' }),
          lc2: cons(12, 11, 'Consumer 2', { sub: 'm1 m3' }),
          b2: { kind: 'queue', x: 24, y: 6, label: 'Broker' },
          fc1: cons(30, 2, 'Consumer 1', { sub: 'm1…m4' }),
          fc2: cons(30, 11, 'Consumer 2', { sub: 'm1…m4' }),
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
        'A worker records a refund, then loses its connection before its <span class="term">acknowledgment</span> reaches the queue. The broker cannot tell whether the worker crashed before or after recording the refund.',
        'With manual acknowledgments, the broker can <b>redeliver</b> an unacknowledged message. Acknowledge too early and a crash can lose work. Acknowledge after the write and the next worker may repeat it.',
      ],
      callout: { kind: 'warn', text: 'For a refund recorded in one database, insert the unique refund ID and apply the credit in one transaction. On redelivery, skip an already recorded ID. Only acknowledge after commit.' },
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
        'Figure 11-2: consumers normally process messages in the order the producers sent them. Consumer 2 crashes while processing <b>m3</b>, at the same time as consumer 1 is processing <b>m4</b>. The unacknowledged m3 is redelivered to consumer 1. Consumer 1 then processes <b>m4, m3, m5</b>. That is not the order producer 1 sent.',
        'The broker dispatched m3 first. That does not guarantee it finishes first across workers. If m3 creates an account and m4 updates it, route both to the same ordered worker and finish the create before applying the update.',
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
        'A stream is the unbounded counterpart of a batch input. Messaging systems differ on two questions: what happens when producers outrun consumers (drop, queue, or backpressure), and whether a crash loses messages.',
        'A JMS or AMQP broker centralizes the queue and the durability. It deletes a message once the consumer acknowledges it. It can load-balance or fan out. Redelivery after a crash can still reorder messages, as in Figure 11-2.',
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
        q: 'Why does consumer 1 process m4 before m3 even though the broker dispatched m3 first?',
        options: ['Load balancing plus redelivery of an unacknowledged message', 'The producer sent them out of order', 'UDP lost m3 in the network'],
        answer: 0,
        explain: 'Consumer 2 crashed holding m3 without acknowledging it. The broker redelivered m3 to consumer 1, which had already started on m4.',
      },
      metrics: { queue: 0, lost: 0 },
      scene: {
        nodes: {
          p: prod(0, 6, 'Producer'),
          b: { kind: 'queue', x: 14, y: 6, label: 'Broker', sub: 'ack → delete' },
          c1: cons(28, 2, 'Consumer 1', { sub: 'm4, then m3' }),
          c2: cons(28, 10, 'Consumer 2', { state: 'down', sub: 'crashed on m3' }),
        },
        links: { a: { from: 'p', to: 'b' }, c: { from: 'b', to: 'c1' }, d: { from: 'b', to: 'c2', broken: true } },
        flows: [{ link: 'a', kind: 'event', rate: 1 }, { link: 'c', kind: 'event', rate: 1.5, bounce: true, backKind: 'res' }],
        notes: [{ x: 2, y: 13, w: 16, text: 'Unacked m3 is redelivered after m4' }],
      },
    },
  ],
};

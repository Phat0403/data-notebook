// Chapter 11 · Partitioned logs (pp. 432–436, Figure 11-3)
export default {
  id: 'c11-logs',
  chapter: 11,
  order: 2,
  title: 'Partitioned Logs',
  summary: 'A log-based broker keeps messages durably on disk, so consuming is a read, not a delete.',
  minutes: 13,
  level: 'intermediate',
  pages: '432–436',
  covers: ['Partitioned logs'],
  legend: ['write', 'read', 'event'],
  metrics: [
    { id: 'off', label: 'Consumer offset', icon: 'Signal', unit: '' },
    { id: 'disk', label: 'Disk · write rate', icon: 'HardDrive', unit: '' },
    { id: 'buffer', label: 'Buffer', icon: 'Clock', unit: '' },
  ],
  goals: [
    { text: 'Why log-based brokers combine database durability with messaging', step: 1 },
    { text: 'Partitions, offsets, and Kafka-style throughput', step: 2 },
    { text: 'Fan-out and load balancing the log way, and its downsides', step: 3 },
    { text: 'Consumer offsets replace per-message acks', step: 4 },
    { text: 'Disk space, falling behind, and replaying history', step: 6 },
  ],
  steps: [
    {
      short: 'Transient vs. durable',
      tag: 'setup',
      title: 'Messaging is transient; databases are durable',
      body: [
        'A packet on the network leaves no permanent trace; even brokers that write messages to disk delete them again once delivered, since they are built around a <b>transient</b> messaging mindset.',
        'Databases and files take the opposite approach: everything written is expected to stay, until someone explicitly deletes it. This affects derived data: a batch job can be rerun any number of times because its read-only input is never damaged — but AMQP/JMS consumption is <b>destructive</b>, so rerunning a consumer does not reproduce the same result.',
        'Can we combine durable storage with low-latency notification? That is the idea of a <span class="term">log-based message broker</span>.',
      ],
      metrics: { off: null, disk: null, buffer: null },
      scene: {
        nodes: {
          mb: { kind: 'queue', x: 2, y: 6, label: 'AMQP/JMS broker', sub: 'delivered → deleted' },
          lb: { kind: 'log', x: 24, y: 6, label: 'Log-based broker', sub: 'append-only, kept on disk' },
        },
        groups: {
          mq: { x: -3, y: 11, label: 'queue', cells: [{ t: 'm1', mark: 'ghost' }, 'm2'], tone: 'orange' },
          lg: { x: 19, y: 11, label: 'log', cells: ['m1', 'm2', 'm3', 'm4'], tone: 'orange' },
        },
      },
    },
    {
      short: 'Partitions & offsets',
      tag: 'technique',
      title: 'A partitioned, append-only log',
      body: [
        'A <span class="term">log</span> is simply an append-only sequence of records on disk — the same idea behind storage engines, write-ahead logs (Chapter 3) and replication logs (Chapter 5). A producer appends; a consumer reads sequentially, waiting (like <code>tail -f</code>) when it hits the end.',
        'To scale past one disk, the log is <span class="term">partitioned</span> (Chapter 6): each partition can live on a different machine, and several partitions form a <span class="term">topic</span>. Within a partition the broker assigns a monotonically increasing <span class="term">offset</span> to every message, so messages in one partition are totally ordered — but there is no ordering guarantee across partitions.',
        '<b>Apache Kafka</b>, Amazon Kinesis Streams and Twitter’s DistributedLog all work this way, reaching millions of messages/second by partitioning across machines and replicating for fault tolerance.',
      ],
      callout: { kind: 'book', text: 'Figure 11-3: partitions 0 and 1 of topic B hold offsets 1–8 and 1–10; a consumer group tracks offset 4 on B.0 and offset 5 on B.1.' },
      metrics: { off: 4, disk: '6 TB @ 150 MB/s', buffer: '?' },
      scene: {
        nodes: {
          p1: { kind: 'app', x: 0, y: 1, label: 'Producer' },
          p2: { kind: 'app', x: 0, y: 13, label: 'Producer' },
        },
        groups: {
          part0: { x: 12, y: 0, label: 'Topic B · partition 0', cells: ['1', '2', '3', '4', { t: '5', mark: 'new' }, '6', '7'], cw: 2.2, tone: 'orange' },
          part1: { x: 12, y: 6, label: 'Topic B · partition 1', cells: ['1', '2', '3', '4', '5', { t: '6', mark: 'new' }, '7', '8', '9'], cw: 2.2, tone: 'orange' },
          part2: { x: 12, y: 12, label: 'Topic B · partition 2', cells: ['1', '2', '3', '4', '5', '6', '7', { t: '8', mark: 'new' }, '9'], cw: 2.2, tone: 'orange' },
        },
        links: { a: { from: 'p1', to: 'part0.0' }, b: { from: 'p2', to: 'part1.0' } },
        flows: [{ link: 'a', kind: 'write', rate: 1 }, { link: 'b', kind: 'write', rate: 1 }],
        notes: [{ x: 32, y: 6, w: 8, text: 'Total order within a partition, none across partitions' }],
      },
    },
    {
      short: 'Fan-out & LB',
      tag: 'technique',
      title: 'Fan-out is trivial; load balancing moves to partitions',
      body: [
        'Fan-out falls out for free: several consumers can each read the log independently without affecting one another. For load balancing, the broker assigns <b>entire partitions</b> to nodes in a consumer group, rather than individual messages; each node then reads its partitions sequentially, single-threaded.',
        'Two downsides follow: the number of nodes sharing the work is capped at the number of partitions (one partition → one node), and a slow message holds up every later message in its partition — <span class="term">head-of-line blocking</span>.',
        'So: expensive-to-process messages where order barely matters favor JMS/AMQP-style brokers; high-throughput, fast-to-process, order-sensitive workloads favor the log-based approach.',
      ],
      scene: {
        groups: {
          p0: { x: 0, y: 1, label: 'Partition 0', cells: ['1', '2', '3', '4', '5'], cw: 2, tone: 'orange' },
          p1: { x: 0, y: 7, label: 'Partition 1', cells: ['1', '2', '3', '4', '5'], cw: 2, tone: 'orange' },
          p2: { x: 0, y: 13, label: 'Partition 2', cells: ['1', '2', '3', '4', '5'], cw: 2, tone: 'orange' },
        },
        nodes: {
          c1: { kind: 'worker', x: 22, y: 1, label: 'Node A', sub: 'reads partition 0' },
          c2: { kind: 'worker', x: 22, y: 7, label: 'Node B', sub: 'reads partition 1', state: 'hot', load: 0.9 },
          c3: { kind: 'worker', x: 22, y: 13, label: 'Node C', sub: 'reads partition 2' },
        },
        links: { a: { from: 'p0', to: 'c1' }, b: { from: 'p1', to: 'c2' }, c: { from: 'p2', to: 'c3' } },
        flows: [{ link: 'a', kind: 'read', rate: 1 }, { link: 'b', kind: 'read', rate: 0.4 }, { link: 'c', kind: 'read', rate: 1 }],
        notes: [{ x: 2, y: 19, w: 30, text: 'Node B blocked on one slow message → head-of-line blocking', tone: 'amber' }],
      },
    },
    {
      short: 'Consumer offsets',
      tag: 'solution',
      title: 'Consumer offsets replace per-message acks',
      body: [
        'Because a partition is read sequentially, it is trivial to tell what is processed: every message with offset less than the consumer’s current offset is done; everything after is not. The broker only needs to record offsets periodically, not an ack per message — less bookkeeping, more room for batching and pipelining, hence higher throughput.',
        'This offset is just like the log sequence number used in single-leader replication (Chapter 5): it lets a follower reconnect and resume without skipping writes. Here the broker plays leader, the consumer plays follower.',
        'If a consumer node fails, another node in the group takes over its partitions from the last recorded offset. Messages processed but not yet recorded get <b>reprocessed</b> — a theme we return to under fault tolerance.',
      ],
      metrics: { off: 7 },
      scene: {
        groups: {
          part: { x: 2, y: 4, label: 'Partition', cells: [{ t: '…', tone: 'paper' }, { t: '6', mark: 'hit' }, { t: '7', mark: 'hit' }, { t: '8', mark: 'new' }, '9', '10'], cw: 2.4, tone: 'orange' },
        },
        nodes: { c: { kind: 'worker', x: 2, y: 11, label: 'Consumer', sub: 'offset = 7' } },
        links: { a: { from: 'part.2', to: 'c' } },
        flows: [{ link: 'a', kind: 'read', rate: 1 }],
      },
    },
    {
      short: 'Disk space',
      tag: 'case',
      title: 'Disk space and the circular buffer',
      body: [
        'Appending forever eventually runs out of space, so the log is split into <span class="term">segments</span>, and old segments are deleted or archived. If a slow consumer falls so far behind that its offset points at a deleted segment, it misses messages: the log behaves like a bounded <span class="term">circular buffer</span> — but one that lives on disk, so it can be large.',
        'Back-of-the-envelope: a 6 TB disk writing sequentially at 150 MB/s fills in about <b>11 hours</b>. That ratio holds even across many disks and machines; in practice deployments rarely use full write bandwidth, so the buffer often holds days or weeks of messages.',
        'You can monitor how far a consumer lags behind the head of the log and alert on it — there is time for a human to fix a slow consumer before it starts missing messages, and even then only that consumer is affected, not the others.',
      ],
      callout: { kind: 'book', text: '6 TB at 150 MB/s ≈ 11 hours to fill — the disk-backed circular buffer’s natural size.' },
      metrics: { off: 2, buffer: '≈ 11 h' },
      bad: ['buffer'],
      scene: {
        groups: {
          seg: { x: 0, y: 2, label: 'Log (segments, oldest first)', cells: [{ t: 'seg1', mark: 'dead' }, { t: 'seg2', mark: 'dead' }, 'seg3', 'seg4', 'seg5', { t: 'seg6', mark: 'new' }], cw: 3, tone: 'orange' },
        },
        nodes: { slow: { kind: 'worker', x: 2, y: 10, label: 'Slow consumer', sub: 'offset in seg1', state: 'dim' } },
        links: { a: { from: 'slow', to: 'seg.0', dash: true, broken: true } },
        notes: [{ x: 16, y: 10, w: 16, text: 'seg1 already deleted → consumer misses those messages' }],
      },
    },
    {
      short: 'Replaying',
      tag: 'insight',
      title: 'Replaying old messages',
      body: [
        'With AMQP/JMS, acknowledging a message deletes it — destructive. In a log-based broker, consuming is a <b>read-only</b> operation like reading a file: it never changes the log.',
        'The only effect of processing is that the consumer’s offset moves forward — and the offset is under the consumer’s control. Start a copy of a consumer with yesterday’s offset, write its output somewhere new, and you have re-processed the last day’s messages. Repeat as many times as you like, varying the code each time.',
        'This makes log-based messaging behave like the batch processes of Chapter 10: derived data is clearly separated from input through a repeatable transformation, which encourages experimentation and eases recovery from bugs.',
      ],
      metrics: { off: 8 },
      scene: {
        groups: { log: { x: 0, y: 2, label: 'Log (never deleted by reading)', cells: ['1', '2', '3', '4', '5', '6', '7', '8'], cw: 2.2, tone: 'orange' } },
        nodes: {
          live: { kind: 'worker', x: 2, y: 9, label: 'Live consumer', sub: 'offset 8' },
          replay: { kind: 'worker', x: 16, y: 9, label: 'Replay copy', sub: 'offset 1 (yesterday)', tone: 'teal' },
          out: { kind: 'db', x: 30, y: 9, label: 'New output', tone: 'teal' },
        },
        links: { a: { from: 'log.7', to: 'live' }, b: { from: 'log.0', to: 'replay' }, c: { from: 'replay', to: 'out' } },
        flows: [{ link: 'a', kind: 'read', rate: 0.6 }, { link: 'b', kind: 'read', rate: 1.2 }, { link: 'c', kind: 'write', rate: 1 }],
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: logs as durable, replayable message storage',
      body: [
        'Partitioned, append-only logs give messaging the durability of a database: fan-out for free, offset-based tracking instead of per-message acks, a disk-sized circular buffer, and the ability to replay history by rewinding an offset.',
        'The cost is coarser load balancing (partition-granularity, head-of-line blocking) compared to per-message JMS/AMQP brokers.',
      ],
      compare: {
        head: ['', 'AMQP/JMS broker', 'Log-based broker'],
        rows: [
          ['Delivery unit', 'Individual message to a consumer', 'Entire partition to a consumer'],
          ['Tracking', 'Per-message ack', 'Periodic offset'],
          ['After delivery', 'Deleted', 'Kept until segment rotates out'],
          ['Replay', 'Not possible', 'Rewind the offset'],
          ['Best for', 'Expensive messages, order less critical', 'High throughput, order matters'],
        ],
      },
      quiz: {
        q: 'Why can a log-based broker skip per-message acknowledgments and still track progress safely?',
        options: ['A partition is append-only and totally ordered, so one offset marks everything before it as done', 'Kafka never loses messages', 'Consumers in a group never crash'],
        answer: 0,
        explain: 'Because each partition is sequential, the consumer offset alone distinguishes processed messages (before it) from unseen ones (after it) — no need to ack every message individually.',
      },
      metrics: { off: 8, buffer: '≈ 11 h' },
      scene: {
        nodes: {
          p: { kind: 'app', x: 0, y: 6, label: 'Producer' },
          log: { kind: 'log', x: 16, y: 6, label: 'Partitioned log', sub: '11 hrs buffer', size: 'lg' },
          c1: { kind: 'worker', x: 32, y: 1, label: 'Consumer A', sub: 'fan-out' },
          c2: { kind: 'worker', x: 32, y: 11, label: 'Consumer B', sub: 'replay from offset 1' },
        },
        links: { a: { from: 'p', to: 'log' }, b: { from: 'log', to: 'c1' }, c: { from: 'log', to: 'c2' } },
        flows: [{ link: 'a', kind: 'write', rate: 1 }, { link: 'b', kind: 'read', rate: 1.2 }, { link: 'c', kind: 'read', rate: 0.6 }],
      },
    },
  ],
};

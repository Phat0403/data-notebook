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
      title: 'Can a new consumer read yesterday’s orders?',
      body: [
        'A bug undercounted orders yesterday. The queue survived a broker restart, but workers already acknowledged every order. Can you rerun the fixed code?',
        'A traditional work queue removes acknowledged messages. <b>Durability</b> protects pending work from a crash; it does not promise a history of completed work.',
        'A <span class="term">log-based message broker</span> keeps records independently of who has read them. A second reader can process yesterday’s orders if the log still retains them.',
      ],
      metrics: { off: null, disk: null, buffer: null },
      scene: {
        nodes: {
          mb: { kind: 'queue', x: 2, y: 6, label: 'Work queue', sub: 'ack → remove' },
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
        'A <span class="term">log</span> is an append-only sequence of records on disk. Storage engines and write-ahead logs (Chapter 3) and replication logs (Chapter 5) use the same idea. A producer appends a message. A consumer reads the log in order. At the end it waits for a notification that something new was appended, the way <code>tail -f</code> watches a file.',
        'To go past one disk’s throughput, <span class="term">partition</span> the log (Chapter 6). Different partitions can live on different machines. A <span class="term">topic</span> is several partitions grouped together.',
        'Inside one partition the broker gives every message a monotonically increasing sequence number, the <span class="term">offset</span>. That partition is totally ordered. There is no ordering guarantee across partitions.',
        '<b>Apache Kafka</b>, Amazon Kinesis Streams, and Twitter’s DistributedLog work this way. They write every message to disk and still reach millions of messages per second, by partitioning across machines and replicating for fault tolerance.',
      ],
      callout: { kind: 'book', text: 'Figure 11-3: topic B partition 0 holds offsets 1–4 (consumer offset 4); partition 1 holds 1–7 (offset 5); partition 2 holds 1–12 (offset 9).' },
      metrics: { off: 4 },
      scene: {
        nodes: {
          p1: { kind: 'app', x: 0, y: 1, label: 'Producer' },
          p2: { kind: 'app', x: 0, y: 8, label: 'Producer' },
        },
        groups: {
          part0: { x: 12, y: 0, label: 'Topic B · partition 0', cells: ['1', '2', '3', { t: '4', mark: 'new' }], cw: 2.2, tone: 'orange' },
          part1: { x: 12, y: 5, label: 'Topic B · partition 1', cells: ['1', '2', '3', '4', { t: '5', mark: 'new' }, '6', '7'], cw: 2.2, tone: 'orange' },
          part2: { x: 12, y: 10, label: 'Topic B · partition 2', cells: ['1', '2', '3', '4', '5', '6', '7', '8', { t: '9', mark: 'new' }, '10', '11', '12'], cw: 1.7, tone: 'orange' },
        },
        links: { a: { from: 'p1', to: 'part0.0' }, b: { from: 'p2', to: 'part1.0' } },
        flows: [{ link: 'a', kind: 'write', rate: 1 }, { link: 'b', kind: 'write', rate: 1 }],
        notes: [{ x: 0, y: 14.5, w: 22, text: 'Order holds inside one partition only' }],
      },
    },
    {
      short: 'Fan-out & LB',
      tag: 'technique',
      title: 'Fan-out is trivial; load balancing moves to partitions',
      body: [
        'Fan-out is straightforward. Several consumers read the same log independently, and one reader does not affect the others. Load balancing works differently from JMS/AMQP. The broker assigns <b>whole partitions</b> to nodes in a consumer group, not individual messages. Each node reads its partitions in order, usually on one thread.',
        'Two limits follow. The number of nodes sharing a topic is at most the number of partitions, because one partition goes to one node. And a single slow message holds up later messages in that partition. That is <span class="term">head-of-line blocking</span>.',
        'Use a JMS/AMQP broker when messages are expensive and you want to parallelize one message at a time, and order does not matter much. Use a log when throughput is high, each message is fast to process, and order matters.',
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
        notes: [{ x: 22, y: 4.2, w: 12, text: 'Slow message blocks this partition', tone: 'amber' }],
      },
    },
    {
      short: 'Consumer offsets',
      tag: 'solution',
      title: 'Consumer offsets replace per-message acks',
      body: [
        'A group saves <b>P0: 7, P1: 42</b>. Here the committed offset means the <b>next position to read</b>. The group has completed work through 6 in partition 0 and 41 in partition 1. Neither number tells you which partition is further behind.',
        'If a worker finishes P0 records 7 and 8 but crashes before saving 9, its replacement starts at 7. Those effects may repeat. P1 still resumes at 42, regardless of which worker owns it.',
        'One number per group and partition replaces individual acknowledgments because it marks an unbroken run of completed work. If 8 finishes while 7 is still running, saving 9 would skip 7 on recovery.',
      ],
      metrics: { off: 7 },
      scene: {
        groups: {
          part: { x: 2, y: 4, label: 'Partition', cells: [{ t: '5', mark: 'hit' }, { t: '6', mark: 'hit' }, { t: '7', mark: 'new' }, '8', '9', '10'], cw: 2.4, tone: 'orange' },
        },
        nodes: { c: { kind: 'worker', x: 22, y: 6, label: 'Consumer', sub: 'P0: resume at 7' } },
        links: { a: { from: 'part.2', to: 'c' } },
        flows: [{ link: 'a', kind: 'read', rate: 1 }],
        notes: [{ x: 2, y: 11, w: 28, text: 'Through 6 committed. Restart includes 7.' }],
      },
    },
    {
      short: 'Disk space',
      tag: 'case',
      title: 'Disk space and the circular buffer',
      body: [
        'Append forever and the disk fills up. The log is split into <span class="term">segments</span>. From time to time old segments are deleted or moved to archive storage.',
        'If a slow consumer’s offset points into a deleted segment, it misses those messages. The log is a bounded <span class="term">circular buffer</span>, a ring buffer, that drops the oldest messages when it is full. Because the buffer is on disk, it can be large.',
        'A typical large drive at the time of writing holds 6 TB and writes sequentially at 150 MB/s. Writing as fast as the disk allows fills it in about <b>11 hours</b>. The same ratio holds if you add more drives and machines. Deployments rarely use the full write bandwidth, so the log often keeps several days or even weeks of messages.',
        'Alert on the age of the oldest unread record per partition. Leave time for repairs and catch-up before retention expires. Saving an offset does not pin a segment on disk.',
      ],
      callout: { kind: 'book', text: '6 TB at 150 MB/s fills in about 11 hours. That is the size of this disk-backed circular buffer at full write speed.' },
      metrics: { disk: '6 TB @ 150 MB/s', buffer: '≈ 11 h' },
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
        'On an AMQP/JMS broker, acknowledging a message deletes it. Consuming is destructive. On a log-based broker, consuming is a <b>read-only</b> operation, like reading a file. It does not change the log.',
        'To fix yesterday’s count, start a <b>separate group</b> at yesterday’s retained positions. Record an end position for each partition and write to a fresh output. Reusing the live group could move its offsets; reusing its counter could count orders twice.',
        'Derived data is then separated from the input by a repeatable transformation, as in the batch jobs of Chapter 10. That makes it easier to experiment, and easier to recover from bugs.',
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
        'Each group tracks a restart position per partition. Independent readers can replay retained records without removing them. At 150 MB/s, 6 TB of usable space holds about 11 hours of writes.',
        'The cost is coarser load balancing than a JMS or AMQP broker. Work is shared by partition, not by message, and a slow message blocks the rest of its partition.',
      ],
      compare: {
        head: ['', 'AMQP/JMS broker', 'Log-based broker'],
        rows: [
          ['Delivery unit', 'Individual message to a consumer', 'Entire partition to a consumer'],
          ['Tracking', 'Per-message ack', 'Periodic offset'],
          ['After acknowledgment', 'Removed from queue', 'Kept under retention policy'],
          ['Replay', 'Not from the drained queue', 'Seek to retained offsets'],
          ['Best for', 'Expensive messages, order less critical', 'High throughput, order matters'],
        ],
      },
      quiz: {
        q: 'Why can a log-based broker skip per-message acknowledgments and still track progress safely?',
        options: ['The group commits only past completed work in each ordered partition', 'Kafka never loses messages', 'Consumers in a group never crash'],
        answer: 0,
        explain: 'The committed offset is a restart point, not a record of everything fetched. Work at or beyond it may run again after a crash.',
      },
      metrics: { off: 8, disk: '6 TB @ 150 MB/s', buffer: '≈ 11 h' },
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

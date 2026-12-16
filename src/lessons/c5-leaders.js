// Chapter 5 · Leaders and followers, sync vs. async, setting up new followers (pp. 145–150, Figures 5-1, 5-2)
const tl = (lanes, items, extra = {}) => ({ w: 38, span: [0, 10], lanes, items, ...extra });
const L = { id: 'L', label: 'Leader', kind: 'db', icon: 'Crown', tone: 'violet' };
const F1 = { id: 'f1', label: 'Follower 1', kind: 'db' };
const F2 = { id: 'f2', label: 'Follower 2', kind: 'db' };
const U1 = { id: 'u', label: 'User 1234', kind: 'user' };

const leader = { kind: 'db', x: 12, y: 6, label: 'Leader', sub: 'accepts writes', icon: 'Crown' };
const f1 = { kind: 'db', x: 26, y: 1, label: 'Follower 1', sub: 'read-only' };
const f2 = { kind: 'db', x: 26, y: 11, label: 'Follower 2', sub: 'read-only' };

export default {
  id: 'c5-leaders',
  chapter: 5,
  order: 1,
  title: 'Leaders, Followers and Synchronous Replication',
  summary: 'One leader takes every write and streams the changes to its followers. When and how the leader waits for them decides how durable a write is.',
  minutes: 14,
  level: 'beginner',
  pages: '145–150',
  covers: ['Synchronous vs. asynchronous replication', 'Setting up new followers'],
  legend: ['write', 'repl', 'read'],
  metrics: [
    { id: 'copies', label: 'Guaranteed up-to-date copies', icon: 'Copy' },
    { id: 'waits', label: 'Leader waits for', icon: 'Hourglass' },
  ],
  goals: [
    { text: 'Why replicate, and what makes it hard', step: 1 },
    { text: 'Leader-based (master–slave) replication', step: 2 },
    { text: 'Synchronous vs. asynchronous followers', step: 4 },
    { text: 'Semi-synchronous: one sync follower, the rest async', step: 6 },
    { text: 'Adding a follower with a snapshot and a log position', step: 9 },
  ],
  steps: [
    {
      short: 'Why replicate',
      tag: 'setup',
      title: 'Replication: a copy of the same data on several machines',
      body: [
        '<span class="term">Replication</span> keeps a copy of the same data on several machines connected by a network. The book gives three reasons: keep data <b>geographically close</b> to users (latency), keep working when parts fail (<b>availability</b>), and add machines that serve reads (<b>read throughput</b>).',
        'In this chapter every machine holds the <i>whole</i> dataset; splitting it up is Chapter 6. If the data never changed, replication would be trivial — copy it once. <b>All of the difficulty is in handling changes.</b>',
        'Three algorithms cover almost all distributed databases: <b>single-leader</b>, <b>multi-leader</b> and <b>leaderless</b>.',
      ],
      callout: { kind: 'book', text: 'The principles have barely changed since they were studied in the 1970s, because the basic constraints of networks are the same.' },
      metrics: { copies: null, waits: null },
      scene: {
        zones: [
          { x: -4, y: -3, w: 10, h: 12, label: 'Europe', tone: 'teal' },
          { x: 9, y: -3, w: 10, h: 12, label: 'US', tone: 'teal' },
          { x: 22, y: -3, w: 10, h: 12, label: 'Asia', tone: 'teal' },
        ],
        nodes: {
          r1: { kind: 'db', x: 1, y: 5, label: 'Replica' },
          r2: { kind: 'db', x: 14, y: 5, label: 'Replica' },
          r3: { kind: 'db', x: 27, y: 5, label: 'Replica' },
          ua: { kind: 'user', x: 1, y: 0, label: 'Nearby user' },
          ub: { kind: 'user', x: 27, y: 0, label: 'Nearby user' },
        },
        links: { a: { from: 'r1', to: 'r2', dash: true, heads: 'both' }, b: { from: 'r2', to: 'r3', dash: true, heads: 'both' }, ra: { from: 'ua', to: 'r1' }, rb: { from: 'ub', to: 'r3' } },
        flows: [{ link: 'a', kind: 'repl', rate: 0.6 }, { link: 'b', kind: 'repl', rate: 0.6 }, { link: 'ra', kind: 'read', rate: 1 }, { link: 'rb', kind: 'read', rate: 1 }],
        notes: [{ x: -4, y: 11, w: 36, text: 'Easy if data never changes. Hard part: every change must reach every replica.' }],
      },
    },
    {
      short: 'Leader-based',
      tag: 'technique',
      title: 'Writes go to the leader; followers copy its changes',
      body: [
        'Each copy is a <span class="term">replica</span>. With <span class="term">leader-based replication</span> (also called active/passive or master–slave) one replica is the <span class="term">leader</span> (master, primary). Clients must send every write to it, and it writes the data to its local storage first.',
        'The other replicas are <span class="term">followers</span> (read replicas, slaves, hot standbys). The leader sends each change to them as a <span class="term">replication log</span> or change stream, and each follower applies the writes <b>in the same order</b> as the leader.',
        'Reads can go to the leader or to any follower. Followers are read-only for clients. This is the book’s Figure 5-1: user 1234 changes a profile picture while user 2345 views it from a follower.',
      ],
      metrics: { copies: null, waits: null },
      scene: {
        nodes: {
          u1: { kind: 'user', x: 0, y: 6, label: 'User 1234', sub: 'new profile picture' },
          leader, f1, f2,
          u2: { kind: 'user', x: 38, y: 11, label: 'User 2345', sub: 'views the profile' },
        },
        groups: {
          chg: { x: 3, y: 12, label: 'Data change', dir: 'col', cw: 9, cells: ['table: users', 'key: 1234', 'picture_url', 'old: me-old.jpg', { t: 'new: me-new.jpg', tone: 'green' }] },
        },
        links: { w: { from: 'u1', to: 'leader', label: 'write' }, l1: { from: 'leader', to: 'f1' }, l2: { from: 'leader', to: 'f2' }, rd: { from: 'f2', to: 'u2', label: 'read' } },
        flows: [{ link: 'w', kind: 'write', rate: 0.8 }, { link: 'l1', kind: 'repl', rate: 0.8 }, { link: 'l2', kind: 'repl', rate: 0.8 }, { link: 'rd', kind: 'read', rate: 1 }],
      },
    },
    {
      short: 'One log',
      tag: 'insight',
      title: 'Same log, same order, same data',
      body: [
        'Followers stay identical to the leader because they replay <b>one ordered stream</b> of changes. A follower that is behind is simply at an earlier position in the same log.',
        'This design is built into PostgreSQL (since 9.0), MySQL, Oracle Data Guard and SQL Server AlwaysOn; into MongoDB, RethinkDB and Espresso; and even into message brokers such as Kafka and RabbitMQ’s highly available queues. Replicated block devices such as DRBD are similar.',
      ],
      metrics: { copies: 2, waits: 'nobody (default async)' },
      scene: {
        nodes: {
          leader: { ...leader, x: 0, y: 6 },
          f1: { ...f1, x: 30, y: 1, tags: [{ text: 'applied up to #4', tone: 'green' }] },
          f2: { ...f2, x: 30, y: 12, tags: [{ text: 'applied up to #2', tone: 'amber' }] },
        },
        groups: {
          log: { x: 6, y: 5, label: 'Replication log (in leader order)', cells: ['#1 insert', '#2 update', '#3 delete', { t: '#4 update', mark: 'new' }] },
        },
        links: { a: { from: 'leader', to: 'log.0' }, b: { from: 'log.3', to: 'f1' }, c: { from: 'log.1', to: 'f2', dash: true } },
        flows: [{ link: 'b', kind: 'repl', rate: 1 }, { link: 'c', kind: 'repl', rate: 0.5 }],
      },
    },
    {
      short: 'Sync vs async',
      tag: 'technique',
      title: 'Figure 5-2: one synchronous and one asynchronous follower',
      body: [
        'With <span class="term">synchronous replication</span> the leader waits until the follower confirms it received the write, then reports success to the user and makes the write visible. Follower 1 below is synchronous.',
        'With <span class="term">asynchronous replication</span> the leader sends the change and does not wait. Follower 2 is asynchronous — and it applies the change much later.',
        'Replication is usually fast (under a second), but there is <b>no upper bound</b>: a follower can fall minutes behind while recovering from a failure, when the system is near capacity, or when the network has problems.',
      ],
      metrics: { copies: 2, waits: 'Follower 1' },
      good: ['copies'],
      scene: {
        timeline: tl([U1, L, F1, F2], [
          { msg: 'update picture', lane: 'u', to: 'L', t: 0.3, t2: 1.7 },
          { bar: 'waiting for ok', lane: 'L', t: 2.8, t2: 8.2, tone: 'amber' },
          { msg: '', lane: 'L', to: 'f1', t: 2.8, t2: 4.2 },
          { msg: 'ok', lane: 'f1', to: 'L', t: 5.2, t2: 6.6, tone: 'green' },
          { msg: 'ok', lane: 'L', to: 'u', t: 8.4, t2: 9.8, tone: 'green' },
          { msg: '', lane: 'L', to: 'f2', t: 2.8, t2: 13.4, tone: 'gray' },
          { note: 'applied much later', lane: 'f2', t: 12.6 },
        ], { span: [0, 14], w: 48 }),
      },
    },
    {
      short: 'Sync stalls',
      tag: 'tradeoff',
      title: 'A synchronous follower that stops answering stops every write',
      body: [
        'The upside of synchronous replication: the follower is guaranteed to hold an up-to-date copy, so if the leader suddenly fails the data still exists.',
        'The downside: if the synchronous follower does not respond — crashed, network fault, any reason — <b>the write cannot be processed</b>. The leader must block all writes until that replica is back.',
        'So making <i>every</i> follower synchronous is impractical: any single node outage would bring the whole system to a halt.',
      ],
      metrics: { copies: 2, waits: 'Follower 1 (down)' },
      bad: ['waits'],
      scene: {
        timeline: tl([U1, { id: 'u2', label: 'User 2345', kind: 'user' }, L, { ...F1, tone: 'red' }], [
          { op: 'crashed', lane: 'f1', t: 0.6, tone: 'red' },
          { msg: 'update', lane: 'u', to: 'L', t: 0.6, t2: 2.0 },
          { msg: '', lane: 'L', to: 'f1', t: 2.4, t2: 3.6, lost: true },
          { bar: 'blocked: no ok', lane: 'L', t: 2.4, t2: 12.5, tone: 'red' },
          { msg: 'another write', lane: 'u2', to: 'L', t: 6.5, t2: 8.1 },
          { bar: 'waiting…', lane: 'u2', t: 9.0, t2: 12.5, tone: 'amber' },
        ], { span: [0, 13], w: 48 }),
      },
    },
    {
      short: 'Semi-sync',
      tag: 'solution',
      title: 'Semi-synchronous: exactly one follower is synchronous',
      body: [
        'In practice, “synchronous replication” usually means <b>one</b> follower is synchronous and the others are asynchronous. If the synchronous follower becomes unavailable or slow, an asynchronous one is promoted to synchronous.',
        'That guarantees an up-to-date copy on at least two nodes — the leader and one follower. This configuration is called <span class="term">semi-synchronous</span>.',
      ],
      changes: ['~ follower 1 is down', '~ follower 2 is made synchronous'],
      metrics: { copies: 2, waits: 'Follower 2' },
      good: ['copies'],
      scene: {
        nodes: {
          leader: { ...leader, x: 0, y: 7 },
          f1: { ...f1, x: 16, y: 0, sub: 'was sync', state: 'down', tags: [{ text: 'unavailable', tone: 'red' }] },
          f2: { ...f2, x: 16, y: 8, sub: 'async → sync', tags: [{ text: 'synchronous now', tone: 'green' }] },
          f3: { kind: 'db', x: 16, y: 16, label: 'Follower 3', sub: 'async' },
        },
        links: { a: { from: 'leader', to: 'f1', broken: true }, b: { from: 'leader', to: 'f2', label: 'wait for ok', heads: 'both' }, c: { from: 'leader', to: 'f3', dash: true } },
        flows: [{ link: 'b', kind: 'repl', rate: 1, bounce: true }, { link: 'c', kind: 'repl', rate: 0.6 }],
        notes: [{ x: 24, y: 5, w: 12, text: 'Leader + 1 follower always hold the latest write.', tone: 'green' }],
      },
    },
    {
      short: 'Fully async',
      tag: 'tradeoff',
      title: 'Fully asynchronous: fast, but a confirmed write can vanish',
      body: [
        'Leader-based replication is often configured to be <b>completely asynchronous</b>. If the leader then fails and cannot be recovered, any writes not yet replicated are lost — a write is <b>not guaranteed to be durable even after it was confirmed</b> to the client.',
        'The upside: the leader keeps processing writes even if all its followers have fallen behind.',
        'Weaker durability sounds bad, but asynchronous replication is almost unavoidable with many followers or geographically distributed ones.',
      ],
      metrics: { copies: 1, waits: 'nobody' },
      bad: ['copies'],
      scene: {
        timeline: tl([U1, L, F1, F2], [
          { msg: 'update', lane: 'u', to: 'L', t: 0.4, t2: 1.6 },
          { msg: 'ok', lane: 'L', to: 'u', t: 2, t2: 3.2, tone: 'green' },
          { op: 'leader dies', lane: 'L', t: 5, tone: 'red' },
          { msg: '', lane: 'L', to: 'f1', t: 5.4, t2: 7, lost: true },
          { msg: '', lane: 'L', to: 'f2', t: 5.4, t2: 8, lost: true },
          { note: 'write never arrives', lane: 'f2', t: 7 },
          { mark: 'confirmed write lost', t: 8.6, tone: 'red' },
        ]),
      },
    },
    {
      short: 'New follower',
      tag: 'problem',
      title: 'Adding a follower: copying files is not enough',
      body: [
        'You add followers to increase the number of replicas or to replace failed nodes. How does the new one get an accurate copy?',
        'Plain file copying does not work: clients keep writing, so a file copy sees <b>different parts of the database at different points in time</b>, and the result may make no sense.',
        'Locking the database makes the files consistent, but makes it unavailable for writes — against the goal of high availability.',
      ],
      metrics: { copies: null, waits: null },
      scene: {
        nodes: {
          leader: { ...leader, x: 0, y: 6, sub: 'still taking writes' },
          nf: { kind: 'db', x: 30, y: 6, label: 'New follower', tone: 'gray', tags: [{ text: 'inconsistent copy', tone: 'red' }] },
        },
        groups: {
          files: { x: 7, y: 5, label: 'Data files during cp', cells: [{ t: 'file 1 @ 10:00', mark: 'ghost' }, { t: 'file 2 @ 10:03' }, { t: 'file 3 @ 10:07', tone: 'red' }] },
        },
        links: { cp: { from: 'files.2', to: 'nf', label: 'cp' } },
        flows: [{ link: 'cp', kind: 'slow', rate: 0.6 }],
      },
    },
    {
      short: 'Snapshot',
      tag: 'solution',
      title: 'Step 1–2: copy a consistent snapshot tied to a log position',
      body: [
        '1. Take a <b>consistent snapshot</b> of the leader’s database at some point in time — ideally without locking the whole database. Most databases can do this because backups need it; sometimes third-party tools such as innobackupex for MySQL are needed.',
        '2. Copy the snapshot to the new follower.',
        'The snapshot must be associated with an exact position in the leader’s replication log: PostgreSQL calls it the <span class="term">log sequence number</span>, MySQL calls it the <b>binlog coordinates</b>.',
      ],
      metrics: { copies: null, waits: null },
      scene: {
        nodes: {
          leader: { ...leader, x: 0, y: 4 },
          snap: { kind: 'disk', x: 16, y: 13, label: 'Snapshot', sub: 'at LSN 1042' },
          nf: { kind: 'db', x: 32, y: 13, label: 'New follower', tone: 'gray', tags: [{ text: 'state = LSN 1042', tone: 'blue' }] },
        },
        groups: {
          log: { x: 6, y: 3, label: 'Leader log', cells: ['1040', '1041', { t: '1042', mark: 'hit' }, '1043', '1044', { t: '1045', mark: 'new' }] },
        },
        links: { s: { from: 'leader', to: 'snap' }, c: { from: 'snap', to: 'nf', label: 'copy' } },
        flows: [{ link: 'c', kind: 'repl', rate: 0.8 }],
      },
    },
    {
      short: 'Catch up',
      tag: 'solution',
      title: 'Step 3–4: request the backlog, then follow live',
      body: [
        '3. The follower connects to the leader and requests <b>every change since the snapshot’s log position</b>.',
        '4. Once it has processed that backlog it has <span class="term">caught up</span>, and it continues to process changes as they happen — with no downtime for the leader.',
        'In some systems this is fully automated; in others it is an arcane multi-step workflow run by an administrator.',
      ],
      metrics: { copies: null, waits: null },
      scene: {
        nodes: {
          leader: { ...leader, x: 0, y: 4 },
          nf: { kind: 'db', x: 32, y: 13, label: 'New follower', tags: [{ text: 'caught up', tone: 'green' }] },
        },
        groups: {
          log: { x: 6, y: 3, label: 'Leader log', cells: ['1040', '1041', { t: '1042', mark: 'ghost' }, { t: '1043', tone: 'green' }, { t: '1044', tone: 'green' }, { t: '1045', tone: 'green' }] },
        },
        links: { b: { from: 'log.4', to: 'nf', label: 'backlog 1043+' } },
        flows: [{ link: 'b', kind: 'repl', rate: 1.4 }],
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: how long does the leader wait?',
      body: [
        'Single-leader replication: all writes go through the leader, which streams an ordered log to followers. The key setting is what the leader waits for before confirming a write.',
        'New followers start from a snapshot tied to an exact log position, then catch up from the log.',
      ],
      compare: {
        head: ['', 'Synchronous (all)', 'Semi-synchronous', 'Asynchronous'],
        rows: [
          ['Leader waits for', 'Every follower', 'One follower', 'Nobody'],
          ['Copies with the latest write', 'All', 'At least 2', '1 (the leader)'],
          ['One follower fails', 'All writes stop', 'Promote another sync follower', 'No effect on writes'],
          ['Leader dies for good', 'No loss', 'No loss', 'Unreplicated writes lost'],
        ],
      },
      quiz: {
        q: 'A new follower restores a snapshot. What else must it know to catch up correctly?',
        options: ['The exact replication-log position (e.g. LSN, binlog coordinates) the snapshot corresponds to', 'The wall-clock time the snapshot finished copying', 'Nothing — it can just replay the leader’s whole log from the start'],
        answer: 0,
        explain: 'The follower asks the leader for every change after the snapshot’s log position. Without that position it would either skip or double-apply changes.',
      },
      metrics: { copies: 2, waits: 'one follower' },
      scene: {
        nodes: { leader: { ...leader, x: 0, y: 7 }, f1: { ...f1, x: 16, y: 1, sub: 'synchronous' }, f2: { ...f2, x: 16, y: 13, sub: 'asynchronous' } },
        links: { a: { from: 'leader', to: 'f1', heads: 'both' }, b: { from: 'leader', to: 'f2', dash: true } },
        flows: [{ link: 'a', kind: 'repl', rate: 1, bounce: true }, { link: 'b', kind: 'repl', rate: 0.6 }],
      },
    },
  ],
};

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
    { id: 'copies', label: 'Minimum copies at success', icon: 'Copy' },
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
        'A user in Europe saves a new profile picture. A friend in Asia opens the profile. Can a nearby server serve the picture without a round trip to Europe? What if the European server just failed?',
        '<span class="term">Replication</span> keeps copies of the same data on several machines. Nearby copies can shorten reads, share the load and keep serving traffic during an outage. But the new picture must reach those copies.',
        'Here each machine holds the whole dataset. <b>Partitioning</b> splits it into pieces; each piece can itself be replicated.',
      ],
      callout: { kind: 'insight', text: 'Who accepts changes? One leader, several leaders, or any replica without a designated leader. Start with one.' },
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
        'User 1234 changes the picture URL. Only one copy of the profile, the <span class="term">leader</span> or primary, accepts the client’s write. It stores the change locally.',
        'The leader sends an ordered stream of changes, the <span class="term">replication log</span>, to the other copies. These <span class="term">followers</span> replay the log in order. User 2345 can read the profile from a follower but cannot update it there.',
        'Each copy is a <b>replica</b>. With partitioning, the rule is one leader <i>per partition</i>. Different machines can lead different partitions without ever accepting independent writes to the same profile.',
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
        'Followers match the leader because they replay <b>one ordered stream</b> of changes. A follower that is behind is simply at an earlier position in that same log.',
        'Follower 2 has applied only entries #1 and #2. It can still return the row deleted at #3. Replaying #3 and #4 in order brings it to the same state as follower 1, assuming the changes have the same effect on both.',
      ],
      metrics: { copies: null, waits: null },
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
        'Trace the two “ok” messages. The leader waits for follower 1 before telling the user the save succeeded. That makes follower 1 <span class="term">synchronous</span>. Follower 2 is <span class="term">asynchronous</span>: its delay does not hold up the reply.',
        'Check what “ok” means. Receiving a log entry, saving it to durable storage and applying it so queries can see it are different milestones. Here the leader and its synchronous follower both save the entry durably before success.',
        'That protects the write against losing one machine. It does <b>not</b> mean either follower is ready to show the new picture. A slow network or a backlog can delay replay indefinitely.',
      ],
      metrics: { copies: 2, waits: 'Follower 1' },
      good: ['copies'],
      scene: {
        timeline: tl([U1, L, F1, F2], [
          { msg: 'update picture', lane: 'u', to: 'L', t: 0.3, t2: 1.7 },
          { bar: 'waiting for ok', lane: 'L', t: 2.8, t2: 6.6, tone: 'amber' },
          { msg: '', lane: 'L', to: 'f1', t: 2.8, t2: 4.2 },
          { msg: 'ok', lane: 'f1', to: 'L', t: 5.2, t2: 6.6, tone: 'green' },
          { msg: 'ok', lane: 'L', to: 'u', t: 8.4, t2: 9.8, tone: 'green' },
          { msg: '', lane: 'L', to: 'f2', t: 2.8, t2: 13.4, tone: 'gray' },
          { note: 'arrives much later', lane: 'f2', t: 13.4 },
        ], { span: [0, 14], w: 48 }),
      },
    },
    {
      short: 'Sync stalls',
      tag: 'tradeoff',
      title: 'A required acknowledgement can hold up every write',
      body: [
        'Follower 1 crashes. The leader may have saved both requests locally, but it cannot confirm either while the policy specifically requires follower 1. Clients may wait or time out.',
        'Requiring <i>every</i> follower to acknowledge a write makes any one outage enough to block write confirmations. Reads may still work.',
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
      title: 'Semi-synchronous here: wait for one follower, not all',
      body: [
        'Instead of requiring follower 1 forever, the leader can switch to follower 2. In this <span class="term">semi-synchronous</span> setup it waits for one follower while the others copy asynchronously.',
        'The switch may take time. Before confirming a new write, the leader must wait for the replacement to store the log through that write. Otherwise a success could mean only one durable copy.',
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
        notes: [{ x: 24, y: 5, w: 12, text: 'Leader + 1 follower hold the latest write.', tone: 'green' }],
      },
    },
    {
      short: 'Fully async',
      tag: 'tradeoff',
      title: 'Fully asynchronous: fast, but a confirmed write can vanish',
      body: [
        'Leader-based replication is often configured to be <b>completely asynchronous</b>. If the leader then fails and cannot be recovered, writes that have not yet reached a follower are lost. A write is <b>not guaranteed to be durable even after the client was told it succeeded</b>.',
        'The advantage: the leader can keep processing writes even when every follower has fallen behind.',
        'A distant synchronous follower adds a network round trip to every confirmation. One compromise is to wait for a nearby copy and replicate to other regions asynchronously. Losing the whole local region can then lose recent writes.',
      ],
      metrics: { copies: 1, waits: 'nobody' },
      bad: ['copies'],
      scene: {
        timeline: tl([U1, L, F1, F2], [
          { msg: 'update', lane: 'u', to: 'L', t: 0.4, t2: 1.6 },
          { msg: 'ok', lane: 'L', to: 'u', t: 2, t2: 3.2, tone: 'green' },
          { op: 'leader dies', lane: 'L', t: 5, tone: 'red' },
          { msg: '', lane: 'L', to: 'f1', t: 3.4, t2: 4.8, lost: true },
          { msg: '', lane: 'L', to: 'f2', t: 3.4, t2: 4.9, lost: true },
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
        'You add a follower to get more replicas, or to replace a failed node. The new node needs an accurate copy of the leader’s data.',
        'Suppose a transfer moves $50 from A to B. A file copy reads A before the debit and B after the credit. Both files are readable, yet the copy contains $50 that never existed. It combines two different points in the database’s history.',
        'Locking the database makes the files consistent, but then writes stop. That fights the goal of high availability. A new follower can usually be set up without that downtime.',
      ],
      metrics: { copies: null, waits: null },
      scene: {
        nodes: {
          leader: { ...leader, x: 0, y: 6, sub: 'still taking writes' },
          nf: { kind: 'db', x: 30, y: 6, label: 'New follower', tone: 'gray', tags: [{ text: 'inconsistent copy', tone: 'red' }] },
        },
        groups: {
          files: { x: 7, y: 5, label: 'Data files during cp', cells: [{ t: 'file 1, early', mark: 'ghost' }, { t: 'file 2, later' }, { t: 'file 3, later still', tone: 'red' }] },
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
        '1. Use the database’s backup mechanism to capture a <b>consistent snapshot</b>: every table reflects the same point in the history, even if copying the files takes hours.',
        '2. Copy that snapshot to the new follower.',
        'The snapshot must be tied to an exact position in the leader’s replication log. PostgreSQL calls that position the <span class="term">log sequence number</span>. MySQL calls it the <b>binlog coordinates</b>.',
      ],
      metrics: { copies: null, waits: null },
      scene: {
        nodes: {
          leader: { ...leader, x: 0, y: 4 },
          snap: { kind: 'disk', x: 16, y: 13, label: 'Snapshot', sub: 'at log position S' },
          nf: { kind: 'db', x: 32, y: 13, label: 'New follower', tone: 'gray', tags: [{ text: 'state = position S', tone: 'blue' }] },
        },
        groups: {
          log: { x: 6, y: 3, label: 'Leader log', cells: ['before', { t: 'S', mark: 'hit' }, 'after', { t: 'later', mark: 'new' }] },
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
        '4. Keep replaying until the follower has <span class="term">caught up</span> with the moving end of the log. If the leader adds 100 entries per second and the follower applies 130, the backlog shrinks by only 30 per second. At 100 or less it never drains under that load.',
        'Keep the log after S available while the snapshot travels. If the leader deletes S+1 before the follower fetches it, starting at S+2 silently skips a change. Recover the missing history or take a fresh snapshot.',
      ],
      metrics: { copies: null, waits: null },
      scene: {
        nodes: {
          leader: { ...leader, x: 0, y: 4 },
          nf: { kind: 'db', x: 32, y: 13, label: 'New follower', tags: [{ text: 'caught up', tone: 'green' }] },
        },
        groups: {
          log: { x: 6, y: 3, label: 'Leader log', cells: [{ t: 'S', mark: 'ghost' }, { t: 'S+1', tone: 'green' }, { t: 'S+2', tone: 'green' }, { t: 'live', tone: 'green' }] },
        },
        links: { b: { from: 'log.3', to: 'nf', label: 'backlog after S' } },
        flows: [{ link: 'b', kind: 'repl', rate: 1.4 }],
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: how long does the leader wait?',
      body: [
        'Single-leader replication sends every write through one leader. The leader streams an ordered log, and followers apply it in that order. What the leader waits for, before it confirms the write, decides whether a confirmed write can still be lost.',
        'A new follower starts from a consistent snapshot tied to an exact log position, then asks for every change after that position.',
      ],
      compare: {
        head: ['', 'Synchronous (all)', 'Semi-synchronous', 'Asynchronous'],
        rows: [
          ['Leader waits for', 'Every follower', 'One follower', 'Nobody'],
          ['Minimum durable copies at success', 'All', '2', '1 (the leader)'],
          ['One follower fails', 'Confirmations stop', 'If required, wait for a replacement', 'No wait for that follower'],
          ['Leader alone is lost', 'All followers have confirmed writes', 'Recover from the acknowledging copy', 'Unreplicated writes lost'],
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

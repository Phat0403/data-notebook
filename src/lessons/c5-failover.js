// Chapter 5 · Handling node outages: follower catch-up and leader failover (pp. 150–152)
const tl = (lanes, items, extra = {}) => ({ w: 38, span: [0, 10], lanes, items, ...extra });

export default {
  id: 'c5-failover',
  chapter: 5,
  order: 2,
  title: 'Handling Node Outages',
  summary: 'A crashed follower just replays the log it missed. A crashed leader needs a failover — and failover is where things go wrong.',
  minutes: 13,
  level: 'intermediate',
  pages: '150–152',
  covers: ['Handling node outages'],
  legend: ['repl', 'fail', 'ping'],
  metrics: [
    { id: 'timeout', label: 'Leader timeout', icon: 'Timer', unit: 's' },
    { id: 'risk', label: 'Failover risk', icon: 'TriangleAlert' },
  ],
  goals: [
    { text: 'Follower failure: catch-up recovery from its own log', step: 1 },
    { text: 'Leader failure needs failover: detect, elect, reconfigure', step: 2 },
    { text: 'Pitfall: discarded writes and the GitHub incident', step: 4 },
    { text: 'Pitfall: split brain', step: 5 },
    { text: 'Pitfall: choosing the right timeout', step: 6 },
  ],
  steps: [
    {
      short: 'Any node',
      tag: 'setup',
      title: 'Nodes go down — planned and unplanned',
      body: [
        'Any node can go down: an unexpected fault, or planned maintenance such as a kernel security reboot. The goal is to keep the whole system running despite individual node outages, and to make the impact of an outage as small as possible.',
        'Leader-based replication has two very different failure cases: a <b>follower</b> going down, and the <b>leader</b> going down.',
      ],
      metrics: { timeout: null, risk: '1 follower down' },
      scene: {
        nodes: {
          leader: { kind: 'db', x: 10, y: 6, label: 'Leader', icon: 'Crown' },
          f1: { kind: 'db', x: 24, y: 1, label: 'Follower 1', state: 'down', tags: [{ text: 'crashed', tone: 'red' }] },
          f2: { kind: 'db', x: 24, y: 11, label: 'Follower 2' },
        },
        links: { a: { from: 'leader', to: 'f1', broken: true }, b: { from: 'leader', to: 'f2' } },
        flows: [{ link: 'b', kind: 'repl', rate: 0.8 }],
      },
    },
    {
      short: 'Follower back',
      tag: 'solution',
      title: 'Follower failure: catch-up recovery is easy',
      body: [
        'Each follower keeps a local log of every change it received. If it crashes or the network drops, on restart it reads its own log to find the <b>last transaction it had processed</b> before the fault.',
        'It then reconnects to the leader and asks for every change since that point. Once applied, it has caught up and resumes receiving the live stream, exactly like the catch-up step for a brand-new follower.',
      ],
      metrics: { timeout: null, risk: null },
      scene: {
        nodes: {
          leader: { kind: 'db', x: 0, y: 6, label: 'Leader', icon: 'Crown' },
          f1: { kind: 'db', x: 30, y: 6, label: 'Follower 1', tags: [{ text: 'restarted', tone: 'blue' }] },
        },
        groups: { log: { x: 8, y: 5, label: 'Leader log', cells: ['40', '41', { t: '42', mark: 'ghost' }, { t: '43', tone: 'green' }, { t: '44', tone: 'green' }] } },
        links: { b: { from: 'log.3', to: 'f1', label: 'missed changes' } },
        flows: [{ link: 'b', kind: 'repl', rate: 1.2 }],
      },
    },
    {
      short: 'Failover',
      tag: 'problem',
      title: 'Leader failure is trickier: it needs a failover',
      body: [
        'If the leader dies, a follower must be promoted to leader, clients must be redirected to it, and the remaining followers must start consuming from the new leader. This process is called <span class="term">failover</span>.',
        'Failover can be manual (an operator is paged) or automatic, which usually means: 1) <b>detect</b> that the leader has failed, 2) <b>elect</b> a new leader, 3) <b>reconfigure</b> the system to use it.',
      ],
      metrics: { timeout: 30, risk: 'consensus needed' },
      scene: {
        nodes: {
          oldL: { kind: 'db', x: 2, y: 2, label: 'Old leader', state: 'down', tags: [{ text: 'dead', tone: 'red' }] },
          f1: { kind: 'db', x: 2, y: 13, label: 'Follower', tags: [{ text: 'most up to date', tone: 'green' }] },
          f2: { kind: 'db', x: 20, y: 13, label: 'Follower' },
          newL: { kind: 'db', x: 2, y: 20, label: 'New leader', icon: 'Crown', tone: 'violet' },
        },
        links: { e: { from: 'f1', to: 'newL', label: 'elected', dash: true } },
      },
    },
    {
      short: 'Lost writes',
      tag: 'tradeoff',
      title: 'Pitfall 1: the old leader’s unreplicated writes are discarded',
      body: [
        'With asynchronous replication the new leader may not have received every write the old leader accepted. If the old leader rejoins, the usual fix is to simply <b>discard</b> its unreplicated writes — which can violate a client’s durability expectations.',
        'This is especially dangerous when other systems depend on the database’s contents. In an incident at GitHub, a stale MySQL follower was promoted to leader. Its auto-incrementing primary-key counter lagged behind, so it <b>reused primary keys</b> the old leader had already assigned. Those keys were also used in a Redis store, so the reuse caused inconsistency between MySQL and Redis — and private data was disclosed to the wrong users.',
      ],
      callout: { kind: 'warn', text: 'GitHub incident: reused auto-increment IDs after failover leaked private data via a Redis store keyed on those IDs.' },
      metrics: { timeout: null, risk: 'high' },
      bad: ['risk'],
      scene: {
        timeline: tl(
          [{ id: 'old', label: 'Old leader', kind: 'db' }, { id: 'new', label: 'New leader', kind: 'db' }, { id: 'redis', label: 'Redis', kind: 'cache' }],
          [
            { bar: 'assigns id=501', lane: 'old', t: 0.4, t2: 2.2, tone: 'blue' },
            { msg: '', lane: 'old', to: 'new', t: 2.2, t2: 3.6, lost: true },
            { op: 'leader crashes', lane: 'old', t: 3.6, tone: 'red' },
            { bar: 'reuses id=501', lane: 'new', t: 4.4, t2: 6.4, tone: 'red' },
            { msg: 'id 501 → user B', lane: 'new', to: 'redis', t: 6.6, t2: 8 },
            { mark: 'id collision', t: 6.6, tone: 'red' },
          ],
        ),
      },
    },
    {
      short: 'Split brain',
      tag: 'tradeoff',
      title: 'Pitfall 2: split brain — two nodes both think they lead',
      body: [
        'In certain fault scenarios (Chapter 8) two nodes can each believe <b>they</b> are the leader. This is <span class="term">split brain</span>, and it is dangerous: if both accept writes with no conflict-resolution process, data is likely to be lost or corrupted.',
        'Some systems add a safety mechanism that shuts a node down once two leaders are detected (sometimes called <b>fencing</b>, or more bluntly, STONITH — Shoot The Other Node In The Head). If you are unlucky, both nodes can end up shut down.',
      ],
      metrics: { timeout: null, risk: 'high' },
      bad: ['risk'],
      scene: {
        nodes: {
          a: { kind: 'db', x: 4, y: 6, label: 'Node A', icon: 'Crown', tone: 'violet', tags: [{ text: '"I am leader"', tone: 'violet' }] },
          b: { kind: 'db', x: 28, y: 6, label: 'Node B', icon: 'Crown', tone: 'red', tags: [{ text: '"I am leader"', tone: 'red' }] },
          ca: { kind: 'user', x: 4, y: 14, label: 'Client A' },
          cb: { kind: 'user', x: 28, y: 14, label: 'Client B' },
        },
        links: { net: { from: 'a', to: 'b', broken: true, label: 'network split' }, wa: { from: 'ca', to: 'a' }, wb: { from: 'cb', to: 'b' } },
        flows: [{ link: 'wa', kind: 'write', rate: 0.8 }, { link: 'wb', kind: 'write', rate: 0.8 }],
      },
    },
    {
      short: 'Timeout?',
      tag: 'tradeoff',
      title: 'Pitfall 3: there is no good timeout to declare a leader dead',
      body: [
        'There is no foolproof way to detect what went wrong, so most systems use a <b>timeout</b>: if a node hasn’t responded for, say, 30 seconds, it is assumed dead.',
        'A longer timeout means slower recovery when the leader really has failed. A <b>shorter</b> timeout causes unnecessary failovers: a temporary load spike or network glitch can push response times above it. An unnecessary failover tends to make an already-struggling system worse, not better.',
      ],
      callout: { kind: 'insight', text: 'Because of these pitfalls, some teams prefer manual failover even when their software can do it automatically.' },
      metrics: { timeout: 30, risk: 'tuning trade-off' },
      scene: {
        timeline: tl(
          [{ id: 'l', label: 'Leader (slow, not dead)', kind: 'db' }, { id: 'o', label: 'Observers', kind: 'ops' }],
          [
            { op: 'ping', lane: 'l', t: 0.4, tone: 'gray' },
            { bar: 'load spike — slow to respond', lane: 'l', t: 1, t2: 6.6, tone: 'amber' },
            { mark: 'timeout = 30s elapses', t: 6.8, tone: 'red' },
            { op: 'failover triggered', lane: 'o', t: 7.4, tone: 'red' },
            { note: 'leader was fine — now two leaders briefly race', lane: 'l', t: 7.6 },
          ],
        ),
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: outages are fundamental to distributed systems',
      body: [
        'A follower outage is simple: replay the missed log segment. A leader outage needs failover — detect, elect, reconfigure — and each step has sharp edges: discarded writes, split brain, and timeout tuning.',
        'These problems — unreliable nodes, unreliable networks, trade-offs between consistency, durability, availability and latency — reappear throughout Chapters 8 and 9.',
      ],
      compare: {
        head: ['Pitfall', 'Cause', 'Consequence'],
        rows: [
          ['Discarded writes', 'Async replication; old leader had writes the new one never saw', 'Violates durability; can corrupt dependent systems (GitHub/Redis)'],
          ['Split brain', 'Network partition; both nodes think they lead', 'Conflicting writes with no resolution → data loss/corruption'],
          ['Bad timeout', 'No way to tell "dead" from "slow"', 'Too long = slow recovery; too short = spurious failovers'],
        ],
      },
      quiz: {
        q: 'Why was the GitHub incident especially damaging, compared to an ordinary lost write?',
        options: ['A reused auto-increment primary key caused data meant for one user to be associated with another, via a dependent Redis store', 'The new leader simply ran out of disk space', 'The timeout was set to zero seconds'],
        answer: 0,
        explain: 'Discarding the old leader’s unreplicated writes let the new leader reuse a primary key. Because Redis was keyed on that same ID, the collision leaked private data across users — a failure outside the database itself.',
      },
      metrics: { timeout: 30, risk: 'inherent, not eliminable' },
      scene: {
        nodes: {
          old: { kind: 'db', x: 2, y: 6, label: 'Old leader', state: 'down' },
          f1: { kind: 'db', x: 18, y: 1, label: 'Follower', tags: [{ text: 'promoted', tone: 'green' }], icon: 'Crown' },
          f2: { kind: 'db', x: 18, y: 11, label: 'Follower' },
        },
        links: { r: { from: 'f1', to: 'f2' } },
        flows: [{ link: 'r', kind: 'repl', rate: 0.8 }],
      },
    },
  ],
};

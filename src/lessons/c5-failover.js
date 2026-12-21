// Chapter 5 · Handling node outages: follower catch-up and leader failover (pp. 150–152)
const tl = (lanes, items, extra = {}) => ({ w: 38, span: [0, 10], lanes, items, ...extra });

export default {
  id: 'c5-failover',
  chapter: 5,
  order: 2,
  title: 'Handling Node Outages',
  summary: 'Resume a follower from a known position, then decide when a replacement leader can safely take writes.',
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
    { text: 'Resume a follower from its last applied transaction', step: 2 },
    { text: 'Leader failover: suspect, choose, reconfigure', step: 3 },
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
        'You reboot follower 1 for a security patch. Can checkout keep taking orders? Yes, if the leader can still meet its acknowledgement policy without that follower.',
        'Now imagine the leader stops answering instead. Another node needs permission to accept orders. Before handing over, ask two separate questions: <b>Which orders does it have?</b> And <b>can the old leader still take orders?</b>',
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
      title: 'Follower recovery: which transaction comes next?',
      body: [
        'After recovery the follower’s local log shows it applied transaction 42. The leader is at 44. The follower requests 43 and 44 in order, applies them, then continues with the live stream. This is <span class="term">catch-up recovery</span>.',
        'That position only helps if the missing entries still exist. If 43 has expired, restore it from an archive or start from a newer consistent snapshot. Skipping to 44 would leave a gap.',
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
        '<span class="term">Failover</span> transfers the right to accept writes. An operator or an automated controller can run it.',
        '1. <b>Suspect failure.</b> No reply for 30 seconds in this example means the leader is unreachable from here. It might still be serving other clients.',
        '2. <b>Choose a successor.</b> Use the configured election rules or an elected controller. A majority means a majority of configured voters, not of whoever answers. Prefer the eligible replica with the most complete history; even it may lack asynchronous writes.',
        '3. <b>Transfer authority.</b> Prevent the old leader from committing writes before the new one takes traffic. Redirect clients and followers. Reconcile any divergent history before the old leader rejoins as a follower.',
      ],
      metrics: { timeout: 30, risk: 'consensus needed' },
      scene: {
        nodes: {
          oldL: { kind: 'db', x: 2, y: 2, label: 'Old leader', state: 'down', tags: [{ text: 'no reply', tone: 'red' }] },
          f1: { kind: 'db', x: 2, y: 13, label: 'Follower', tags: [{ text: 'most up to date', tone: 'green' }] },
          f2: { kind: 'db', x: 20, y: 13, label: 'Other follower' },
          newL: { kind: 'db', x: 2, y: 22, label: 'New leader', icon: 'Crown', tone: 'violet' },
          clients: { kind: 'app', x: 20, y: 22, label: 'Checkout' },
        },
        links: {
          e: { from: 'f1', to: 'newL', label: 'promoted', dash: true },
          feed: { from: 'newL', to: 'f2', label: 'new log source' },
          route: { from: 'clients', to: 'newL', label: 'writes after fencing' },
        },
      },
    },
    {
      short: 'Lost writes',
      tag: 'tradeoff',
      title: 'Pitfall 1: the old leader’s unreplicated writes are discarded',
      body: [
        'Suppose the old leader assigns ID 501 to user A. Redis stores data under 501, but the follower misses the database insert. After promotion its counter still says 500. The next insert gives 501 to user B.',
        'The new leader now has its own history. Discarding the old leader’s unmatched writes makes the database copies agree but does not undo what Redis recorded. Looking up B by ID can expose A’s data.',
      ],
      callout: { kind: 'warn', text: 'The IDs are illustrative. At GitHub, a lagging MySQL counter and reused Redis keys caused a real privacy breach. Check dependent stores before resuming traffic.' },
      metrics: { timeout: null, risk: 'high' },
      bad: ['risk'],
      scene: {
        timeline: tl(
          [{ id: 'old', label: 'Old leader', kind: 'db' }, { id: 'new', label: 'New leader', kind: 'db' }, { id: 'redis', label: 'Redis', kind: 'cache' }],
          [
            { bar: 'A gets 501', lane: 'old', t: 0.4, t2: 2.2, tone: 'blue' },
            { note: '501 stores A’s data', lane: 'redis', t: 1.8 },
            { msg: '', lane: 'old', to: 'new', t: 2.2, t2: 3.6, lost: true },
            { op: 'leader crashes', lane: 'old', t: 3.6, tone: 'red' },
            { bar: 'B gets 501', lane: 'new', t: 4.4, t2: 6.4, tone: 'red' },
            { msg: 'lookup 501', lane: 'new', to: 'redis', t: 6.6, t2: 8 },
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
        'A network split isolates A from B, but each can still reach some clients. B is promoted while A still thinks it leads. This is <span class="term">split brain</span>. Both might sell the last seat.',
        'Changing the write endpoint does not revoke A’s existing connections. <b>Fencing</b> prevents A from writing, for example by confirming that an independent controller has powered it off before B accepts writes.',
        'If you cannot establish exclusive write access, pause writes rather than risk two histories. Uncoordinated shutdown attempts can even take both nodes offline.',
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
      title: 'Pitfall 3: a timeout cannot tell a slow leader from a dead one',
      body: [
        'A load spike delays a reply for 31 seconds. With a 30-second timeout, observers start failover just before the reply arrives. Moving traffic can add more work to an already overloaded system.',
        'A longer timeout would avoid this false alarm but delay recovery after a real crash. Track both time to recover and unnecessary promotions. Neither metric alone tells you whether the timeout works well.',
        'A checkout request can also time out after its order committed. Before retrying, check the recovered history using the same order ID. A timeout is not proof that the order failed.',
      ],
      callout: { kind: 'insight', text: 'There is no easy fix. Some operations teams prefer to fail over by hand, even when the software can do it automatically.' },
      metrics: { timeout: 30, risk: 'tuning trade-off' },
      scene: {
        timeline: tl(
          [{ id: 'l', label: 'Leader (slow, not dead)', kind: 'db' }, { id: 'o', label: 'Observers', kind: 'ops' }],
          [
            { msg: 'ping', lane: 'o', to: 'l', t: 0.4, t2: 1, tone: 'gray' },
            { bar: 'load spike — slow to respond', lane: 'l', t: 1, t2: 6.6, tone: 'amber' },
            { mark: 'timeout = 30s elapses', t: 6.8, tone: 'red' },
            { op: 'failover triggered', lane: 'o', t: 7.4, tone: 'red' },
            { note: 'reply after 31 s', lane: 'l', t: 7.1 },
          ],
        ),
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: outages are fundamental to distributed systems',
      body: [
        'For a follower, check the last applied position and the available log. For a leader, check the successor’s history and revoke the former leader’s write access.',
        'Fencing prevents new conflicts. It cannot recover an order that never reached the successor. A shorter timeout fixes neither problem.',
      ],
      compare: {
        head: ['Pitfall', 'Cause', 'Consequence'],
        rows: [
          ['Discarded writes', 'Async replication; old leader had writes the new one never saw', 'Violates durability; can corrupt dependent systems (GitHub/Redis)'],
          ['Split brain', 'Both nodes think they lead, and nothing resolves conflicts', 'Conflicting writes → data loss or corruption; fencing can shut both down'],
          ['Bad timeout', 'No way to tell "dead" from "slow"', 'Too long = slow recovery; too short = unnecessary failovers that make load worse'],
        ],
      },
      quiz: {
        q: 'Why was the GitHub incident especially damaging, compared to an ordinary lost write?',
        options: ['A reused auto-increment primary key caused data meant for one user to be associated with another, via a dependent Redis store', 'The new leader simply ran out of disk space', 'The timeout was set to zero seconds'],
        answer: 0,
        explain: 'The promoted follower’s counter was behind, so it assigned a previously used ID. Redis still associated that ID with another user’s private data.',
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

// Chapter 5 · Detecting concurrent writes: LWW, happens-before, version vectors (pp. 178–186)
const tl = (lanes, items, extra = {}) => ({ w: 38, span: [0, 10], lanes, items, ...extra });

export default {
  id: 'c5-concurrent',
  chapter: 5,
  order: 7,
  title: 'Detecting Concurrent Writes',
  summary: 'When two writes to the same key arrive in different orders at different nodes, the database needs a precise way to tell "concurrent" from "one happened before the other".',
  minutes: 16,
  level: 'advanced',
  pages: '178–186',
  covers: ['Detecting concurrent writes'],
  legend: ['write', 'repl'],
  metrics: [
    { id: 'version', label: 'Version seen', icon: 'Hash' },
    { id: 'siblings', label: 'Concurrent siblings kept', icon: 'GitMerge' },
  ],
  goals: [
    { text: 'Concurrent writes with no well-defined order', step: 1 },
    { text: 'Last write wins and why it silently loses data', step: 2 },
    { text: 'The happens-before relationship defines concurrency', step: 3 },
    { text: 'Version numbers: a worked shopping-cart example', step: 4 },
    { text: 'Merging siblings, tombstones, and version vectors', step: 7 },
  ],
  steps: [
    {
      short: 'No order',
      tag: 'setup',
      title: 'Writes can arrive in a different order at every node',
      body: [
        'Two clients, A and B, write concurrently to key <code>X</code> in a three-node leaderless store. Node 1 gets only A’s write (a transient outage drops B’s). Node 2 gets A then B. Node 3 gets B then A.',
        'If each node simply kept whatever it received last, the replicas would disagree <b>forever</b>: a later read might see <code>X=B</code> on node 2 but <code>X=A</code> everywhere else. This is not just a multi-leader problem — leaderless databases hit the same conflicts during read repair and hinted handoff.',
      ],
      metrics: { version: null, siblings: null },
      scene: {
        timeline: tl(
          [{ id: 'a', label: 'Client A', kind: 'user' }, { id: 'n1', label: 'Node 1', kind: 'db' }, { id: 'n2', label: 'Node 2', kind: 'db' }, { id: 'n3', label: 'Node 3', kind: 'db' }, { id: 'b', label: 'Client B', kind: 'user' }],
          [
            { msg: 'set X=A', lane: 'a', to: 'n1', t: 0.3, t2: 1.4 },
            { msg: 'set X=A', lane: 'a', to: 'n2', t: 0.3, t2: 2.2 },
            { msg: 'set X=B', lane: 'b', to: 'n2', t: 0.5, t2: 3 },
            { msg: 'set X=B', lane: 'b', to: 'n3', t: 0.5, t2: 1.6 },
            { msg: 'set X=A', lane: 'a', to: 'n3', t: 0.3, t2: 3.4 },
            { msg: '', lane: 'a', to: 'n1', t: 3.6, t2: 4.6, lost: true, tone: 'gray' },
            { note: 'n2 now = B, n1 & n3 = A', lane: 'n2', t: 3.4 },
          ],
        ),
      },
    },
    {
      short: 'LWW',
      tag: 'technique',
      title: 'Last write wins: pick one, discard the rest',
      body: [
        'The simplest fix: attach a timestamp to every write, keep only the one with the biggest timestamp, and discard the others. <span class="term">Last write wins (LWW)</span> is Cassandra’s only conflict-resolution method, and an optional one in Riak.',
        'But "most recent" is misleading here — neither client knew about the other, so neither write truly happened "first"; they are <span class="term">concurrent</span>, and their order is genuinely undefined. LWW achieves convergence, but at the cost of <b>durability</b>: if several concurrent writes all got "ok" back to their clients, only one survives — the rest are silently discarded, even writes that weren’t concurrent (clock skew can make LWW drop a definitely-later write too).',
        'The only safe way to use LWW is to make a key write-once and immutable afterwards — e.g. use a UUID as the key for every write, so concurrent writes to the <i>same</i> key never happen.',
      ],
      callout: { kind: 'warn', text: 'LWW is the only conflict resolution Cassandra offers — fine for immutable, UUID-keyed writes, risky for anything mutable.' },
      metrics: { version: 'timestamp only', siblings: 0 },
      bad: ['siblings'],
      scene: {
        nodes: {
          wa: { kind: 'db', x: 0, y: 6, label: 'Write A', sub: 't=100', tags: [{ text: 'discarded', tone: 'red' }] },
          wb: { kind: 'db', x: 18, y: 6, label: 'Write B', sub: 't=104', tags: [{ text: 'kept', tone: 'green' }] },
        },
      },
    },
    {
      short: 'Happens-before',
      tag: 'insight',
      title: 'What "concurrent" precisely means: happens-before',
      body: [
        'Operation A <b>happens before</b> B if B knows about A, depends on it, or builds on it. Two operations are <span class="term">concurrent</span> if <i>neither</i> happens before the other — neither knows about the other — regardless of their real-world timing.',
        'This is unrelated to physical clocks: even if a network delay means two operations are far apart in wall-clock time, they are still concurrent if neither could have known about the other when it started. Given any two operations, there are exactly three possibilities: A before B, B before A, or concurrent.',
      ],
      metrics: { version: null, siblings: null },
      scene: {
        nodes: {
          a: { kind: 'app', x: 0, y: 2, label: 'Op A', sub: 'insert row' },
          b: { kind: 'app', x: 20, y: 2, label: 'Op B', sub: 'update that row' },
          c: { kind: 'app', x: 0, y: 14, label: 'Op C', sub: 'insert (unrelated)' },
          d: { kind: 'app', x: 20, y: 14, label: 'Op D', sub: 'insert (unrelated)' },
        },
        links: { ab: { from: 'a', to: 'b', label: 'A before B' }, cd: { from: 'c', to: 'd', dash: true, label: 'concurrent' } },
      },
    },
    {
      short: 'Cart v1–v2',
      tag: 'case',
      title: 'Worked example: two clients, one shopping cart (steps 1–2)',
      body: [
        'Single replica, version number per key. 1) Client 1 adds <code>milk</code> — first write, so the server stores version 1 and echoes it back. 2) Client 2, unaware of client 1, adds <code>eggs</code> — the server assigns version 2, and because client 2 never read version 1 first, it keeps <b>both</b> values as separate, concurrent versions and returns them both.',
        'Rule: a client must read a key (getting back its current version and all unresolved values) before writing it.',
      ],
      metrics: { version: 2, siblings: 2 },
      scene: {
        nodes: {
          c1: { kind: 'user', x: 0, y: 1, label: 'Client 1' },
          c2: { kind: 'user', x: 0, y: 13, label: 'Client 2' },
          db: { kind: 'db', x: 18, y: 7, label: 'Server' },
        },
        groups: { cart: { x: 26, y: 5, label: 'Stored (v2)', cells: [{ t: '[milk]', tone: 'blue' }, { t: '[eggs]', tone: 'green' }] } },
        links: { a: { from: 'c1', to: 'db', label: 'set [milk], v1' }, b: { from: 'c2', to: 'db', label: 'set [eggs]' }, s: { from: 'db', to: 'cart.0' } },
        flows: [{ link: 'a', kind: 'write', rate: 0.8 }, { link: 'b', kind: 'write', rate: 0.8 }],
      },
    },
    {
      short: 'Cart v3',
      tag: 'case',
      title: 'Worked example: version numbers tell overwrite from concurrent (step 3)',
      body: [
        'Client 1, still unaware of client 2, wants to add <code>flour</code>: it thinks the cart is <code>[milk]</code>, sends <code>[milk, flour]</code> along with the version 1 it was given earlier.',
        'The server can tell from the version number that <code>[milk, flour]</code> <b>supersedes</b> the old <code>[milk]</code> (v1) — but is <b>concurrent</b> with <code>[eggs]</code> (v2), which client 1 never saw. So it assigns version 3, discards the superseded <code>[milk]</code>, and keeps <code>[eggs]</code> and <code>[milk, flour]</code> as two siblings — returning both.',
      ],
      metrics: { version: 3, siblings: 2 },
      good: ['version'],
      scene: {
        groups: {
          before: { x: 0, y: 2, label: 'Before (v2)', cells: [{ t: '[milk] v1', mark: 'ghost' }, { t: '[eggs] v2' }] },
          after: { x: 20, y: 2, label: 'After client 1 writes (v3)', cells: [{ t: '[milk,flour] v3', mark: 'new', tone: 'blue' }, { t: '[eggs] v2' }] },
        },
        links: { x: { from: 'before.0', to: 'after.0', label: 'superseded → replaced' } },
      },
    },
    {
      short: 'Cart v4–v5',
      tag: 'case',
      title: 'Worked example: merging on write, step by step (steps 4–5)',
      body: [
        'Client 2 wants to add <code>ham</code>. It last saw <code>[milk]</code> and <code>[eggs]</code> (v2), so it <b>merges</b> them into <code>[eggs, milk, ham]</code> and sends that with version 2. The server sees v2 supersedes <code>[eggs]</code>, but is concurrent with <code>[milk, flour]</code> (v3) — assigns version 4, keeps both as siblings.',
        'Client 1 wants to add <code>bacon</code>. It last saw <code>[milk, flour]</code> and <code>[eggs]</code> (v3), merges them, adds bacon → <code>[milk, flour, eggs, bacon]</code>, sends with version 3. The server assigns version 5, keeping that alongside the still-unseen <code>[eggs, milk, ham]</code>.',
        'The algorithm: the server increments a version every write, returns all <b>not-yet-overwritten</b> values plus the latest version on every read, and a client must merge everything it read before writing back. A write with no prior-read version number is treated as concurrent with everything — it overwrites nothing.',
      ],
      metrics: { version: 5, siblings: 2 },
      scene: {
        groups: {
          g: { x: 0, y: 0, label: 'Final siblings (v5)', cells: [{ t: '[milk, flour, eggs, bacon]', tone: 'blue', mark: 'new' }, { t: '[eggs, milk, ham]', tone: 'green' }] },
        },
      },
    },
    {
      short: 'Merging',
      tag: 'technique',
      title: 'Merging siblings: union, and the deletion problem',
      body: [
        'No data is ever silently dropped, but the client must do the merging — Riak calls these concurrent values <span class="term">siblings</span>. For an additive structure like a cart, a reasonable merge is to take the <b>union</b>: the final siblings <code>[milk,flour,eggs,bacon]</code> and <code>[eggs,milk,ham]</code> merge to <code>[milk,flour,eggs,bacon,ham]</code> without duplicates.',
        'Union breaks if items can also be <b>removed</b>: naive union would resurrect anything deleted in one sibling but still present in the other. The fix is a <span class="term">tombstone</span> — a deletion marker with its own version number, so merges know to keep an item removed rather than let it reappear.',
        'Hand-written merge logic is error-prone; <b>CRDTs</b> are a family of data structures designed to merge automatically and correctly, including preserving deletions — Riak’s datatypes use them.',
      ],
      metrics: { version: 5, siblings: 2 },
      scene: {
        nodes: {
          m: { kind: 'doc', x: 10, y: 6, label: 'Merged result', sub: '[milk,flour,eggs,bacon,ham]', tags: [{ text: 'union, no duplicates', tone: 'green' }] },
        },
        groups: {
          del: { x: 10, y: 12, label: 'Without tombstones', cells: [{ t: 'removed item reappears', tone: 'red' }] },
        },
      },
    },
    {
      short: 'Version vectors',
      tag: 'solution',
      title: 'Version vectors: one counter per replica, not just per key',
      body: [
        'The cart example used a <b>single replica</b>. With multiple leaderless replicas all accepting writes, a single version number per key is not enough — each replica needs its <b>own</b> counter, and must track what it has seen from every other replica. The collection of all these per-replica counters for a key is a <span class="term">version vector</span>.',
        'Version vectors are sent to clients on reads and must be sent back on writes, exactly like the single-number scheme — letting the database distinguish an overwrite from a concurrent write even across multiple replicas, and letting a client safely read from one replica and later write to a different one (possibly creating siblings, but never silently losing data). Riak 2.0 uses a refinement called <b>dotted version vectors</b>. A closely related idea for peer-to-peer systems is called a <b>vector clock</b>.',
      ],
      metrics: { version: 'per-replica vector', siblings: 'tracked across replicas' },
      good: ['version'],
      scene: {
        nodes: {
          r1: { kind: 'db', x: 0, y: 1, label: 'Replica 1', sub: '[r1:4, r2:2, r3:1]' },
          r2: { kind: 'db', x: 20, y: 7, label: 'Replica 2', sub: '[r1:3, r2:3, r3:1]' },
          r3: { kind: 'db', x: 0, y: 13, label: 'Replica 3', sub: '[r1:3, r2:2, r3:2]' },
        },
        links: { a: { from: 'r1', to: 'r2', dash: true }, b: { from: 'r2', to: 'r3', dash: true }, c: { from: 'r3', to: 'r1', dash: true } },
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: concurrency is about causality, not clocks',
      body: [
        'Detecting concurrent writes needs a notion of causality (happens-before), not wall-clock time. Version numbers do this on one replica; version vectors generalize it across many. LWW is simpler but trades away durability.',
      ],
      compare: {
        head: ['Approach', 'Loses data?', 'Needs client cooperation?'],
        rows: [
          ['Last write wins', 'Yes — all but one concurrent write silently dropped', 'No'],
          ['Version number (1 replica)', 'No', 'Yes — client must read-merge-write'],
          ['Version vectors (n replicas)', 'No', 'Yes — same, generalized per replica'],
        ],
      },
      quiz: {
        q: 'Why does the shopping-cart server keep both [milk, flour] and [eggs] as "siblings" instead of picking one?',
        options: ['Neither write’s version number showed it had seen the other — they are concurrent, so discarding either would silently lose data', 'The server ran out of storage and had to keep both', 'Version numbers are always kept in pairs by convention'],
        answer: 0,
        explain: 'Version numbers only let the server detect that [eggs] (v2) was never incorporated into client 1’s write (based on v1) — that is exactly the definition of concurrent, and the safe response is to keep both and let the client merge them.',
      },
      metrics: { version: 'happens-before, not clock time', siblings: 'merged, not discarded' },
      scene: {
        groups: {
          g: { x: 4, y: 4, label: 'Siblings kept forever until merged', cells: [{ t: '[milk, flour]', tone: 'blue' }, { t: '[eggs]', tone: 'green' }] },
        },
      },
    },
  ],
};

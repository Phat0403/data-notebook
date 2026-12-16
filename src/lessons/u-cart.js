// Use case · An always-writable shopping cart across regions (Dynamo-style)
const ring = (o = {}) => ({
  n1: { kind: 'db', x: 14, y: 0, label: 'Node 1', ...o.n1 },
  n2: { kind: 'db', x: 24, y: 6, label: 'Node 2', ...o.n2 },
  n3: { kind: 'db', x: 14, y: 12, label: 'Node 3', ...o.n3 },
});

export default {
  id: 'u-cart',
  chapter: 'U',
  order: 3,
  title: 'An Always-Writable Shopping Cart',
  summary: '“Add to cart” must never fail, even when a datacenter link breaks. Trade consistency for availability — and merge the conflicts.',
  minutes: 12,
  level: 'advanced',
  pages: '',
  builds: [5, 6, 8],
  legend: ['write', 'read', 'repl', 'fail'],
  metrics: [
    { id: 'nwr', label: 'n / w / r', icon: 'Vote' },
    { id: 'avail', label: 'Writes accepted', icon: 'CircleCheck' },
    { id: 'cart', label: 'Cart', icon: 'ShoppingCart' },
  ],
  goals: [
    { text: 'Why the requirement points to leaderless replication (Ch 5)', step: 1 },
    { text: 'Partition carts by hash of customer id (Ch 6)', step: 2 },
    { text: 'Quorums, sloppy quorums and hinted handoff (Ch 5)', step: 3 },
    { text: 'Concurrent writes, siblings and version vectors (Ch 5)', step: 5 },
    { text: 'Why clocks can’t pick the winner (Ch 8)', step: 7 },
  ],
  steps: [
    {
      short: 'Requirement',
      tag: 'case',
      title: 'Availability beats freshness for carts',
      body: [
        'A customer adding an item must <b>always succeed</b> — a failed add-to-cart is lost revenue (Chapter 1: Amazon measured 1% sales per 100 ms). Seeing a slightly stale cart for a moment is acceptable.',
        'A single leader would reject writes when it is unreachable. That points to <span class="term">leaderless replication</span>, the approach Amazon’s Dynamo used for exactly this.',
      ],
      metrics: { nwr: '—', avail: 'must be 100%', cart: '—' },
      scene: {
        nodes: {
          c: { kind: 'user', icon: 'ShoppingCart', tone: 'amber', x: 0, y: 6, label: 'Customer' },
          leader: { kind: 'db', icon: 'Crown', x: 14, y: 6, label: 'Single leader', state: 'down', tags: [{ text: 'unreachable → writes fail', tone: 'red' }] },
        },
        links: { a: { from: 'c', to: 'leader', broken: true } },
        flows: [{ link: 'a', kind: 'fail', rate: 0.8 }],
      },
    },
    {
      short: 'Partition',
      tag: 'technique',
      title: 'Partition carts by hash of customer id',
      body: [
        'Carts are independent per customer, so partition by <b>hash of customer id</b> (Chapter 6): load spreads evenly and we only ever look up a cart by key, so losing range queries costs nothing.',
        'Each partition is replicated to <b>n = 3</b> nodes, chosen around the hash ring.',
      ],
      metrics: { nwr: 'n=3', avail: '—', cart: '—' },
      scene: {
        groups: { hash: { x: 0, y: 2, label: 'hash(customer_id) ranges', cells: [{ t: '0–3F', tone: 'blue' }, { t: '40–7F', tone: 'green', mark: 'new' }, { t: '80–BF', tone: 'orange' }, { t: 'C0–FF', tone: 'pink' }], cw: 3 } },
        nodes: {
          n1: { kind: 'db', x: 20, y: 0, label: 'Node 1', sub: 'replica' },
          n2: { kind: 'db', x: 20, y: 7, label: 'Node 2', sub: 'replica' },
          n3: { kind: 'db', x: 20, y: 14, label: 'Node 3', sub: 'replica' },
        },
        links: { a: { from: 'hash.1', to: 'n1' }, b: { from: 'hash.1', to: 'n2' }, c: { from: 'hash.1', to: 'n3' } },
        flows: [{ link: 'a', kind: 'repl', rate: 0.5 }, { link: 'b', kind: 'repl', rate: 0.5 }, { link: 'c', kind: 'repl', rate: 0.5 }],
      },
    },
    {
      short: 'Quorum',
      tag: 'technique',
      title: 'Write to w, read from r, with w + r > n',
      body: [
        'The client sends each write to all 3 replicas and waits for <b>w = 2</b> acks; reads query all and wait for <b>r = 2</b>. Because w + r &gt; n, every read overlaps at least one replica with the latest write.',
        'Stale replicas are fixed by <span class="term">read repair</span> and a background <span class="term">anti-entropy</span> process.',
      ],
      metrics: { nwr: '3 / 2 / 2', avail: '1 node down OK', cart: '[book]' },
      good: ['avail'],
      scene: {
        nodes: { c: { kind: 'client', x: 0, y: 6, label: 'Cart service' }, ...ring({ n3: { state: 'down' } }) },
        links: { a: { from: 'c', to: 'n1' }, b: { from: 'c', to: 'n2' }, x: { from: 'c', to: 'n3', broken: true } },
        flows: [{ link: 'a', kind: 'write', ok: true, rate: 0.7 }, { link: 'b', kind: 'write', ok: true, rate: 0.7 }],
        notes: [{ x: 28, y: 12, w: 9, text: '2 of 3 acks → write succeeds.', tone: 'green' }],
      },
    },
    {
      short: 'Sloppy',
      tag: 'tradeoff',
      title: 'Network split? Use a sloppy quorum',
      body: [
        'A link failure cuts the customer off from 2 of the 3 home replicas. A strict quorum would reject the write.',
        'With a <span class="term">sloppy quorum</span> the write goes to any reachable nodes (here 4 and 5), which keep it as a <b>hint</b>. When the network heals, <span class="term">hinted handoff</span> delivers it home.',
        'Writes stay available — but a read may no longer see the latest write, even with w + r &gt; n.',
      ],
      changes: ['+ Nodes 4–5 accept writes for others', '+ Hinted handoff on recovery'],
      metrics: { nwr: '3 / 2 / 2 (sloppy)', avail: '100%', cart: '[book, pen]' },
      good: ['avail'],
      scene: {
        zones: [{ x: 10, y: -3, w: 20, h: 20, label: 'Home replicas', tone: 'gray' }],
        nodes: {
          c: { kind: 'client', x: 0, y: 6, label: 'Cart service' },
          ...ring({ n1: { state: 'dim' }, n2: { state: 'dim' } }),
          n4: { kind: 'db', x: -10, y: 1, label: 'Node 4', tags: [{ text: 'hint', tone: 'amber' }] },
          n5: { kind: 'db', x: -10, y: 11, label: 'Node 5', tags: [{ text: 'hint', tone: 'amber' }] },
        },
        links: { a: { from: 'c', to: 'n1', broken: true }, b: { from: 'c', to: 'n2', broken: true }, c3: { from: 'c', to: 'n3' }, h4: { from: 'c', to: 'n4' }, h5: { from: 'c', to: 'n5' } },
        flows: [{ link: 'h4', kind: 'write', rate: 0.7 }, { link: 'h5', kind: 'write', rate: 0.7 }, { link: 'c3', kind: 'write', rate: 0.7 }],
      },
    },
    {
      short: 'Concurrent',
      tag: 'problem',
      title: 'Two devices edit the cart concurrently',
      body: [
        'On the phone, the customer adds <b>milk</b>; on the laptop, at the same time, adds <b>eggs</b>. Neither write knew about the other — they are <span class="term">concurrent</span> (no happens-before relation).',
        'Different replicas receive them in different orders. Which one is “the” cart?',
      ],
      metrics: { nwr: '3 / 2 / 2', avail: '100%', cart: '? ' },
      bad: ['cart'],
      scene: {
        timeline: {
          w: 36, span: [0, 10],
          lanes: [{ id: 'p', label: 'Phone', kind: 'phone' }, { id: 'n1', label: 'Node 1', kind: 'db' }, { id: 'n2', label: 'Node 2', kind: 'db' }, { id: 'l', label: 'Laptop', kind: 'client' }],
          items: [
            { msg: '+milk', lane: 'p', to: 'n1', t: 1, t2: 2, tone: 'blue' },
            { msg: '+eggs', lane: 'l', to: 'n2', t: 1.2, t2: 2.2, tone: 'orange' },
            { msg: '+milk', lane: 'p', to: 'n2', t: 3, t2: 5, tone: 'blue' },
            { msg: '+eggs', lane: 'l', to: 'n1', t: 3.2, t2: 5.2, tone: 'orange' },
            { op: 'eggs last', lane: 'n1', t: 7, tone: 'orange' },
            { op: 'milk last', lane: 'n2', t: 7, tone: 'blue' },
          ],
        },
      },
    },
    {
      short: 'Siblings',
      tag: 'solution',
      title: 'Keep both: version vectors and siblings',
      body: [
        'Each replica tracks a <span class="term">version vector</span>. A write carries the vector it last read; the replica overwrites only values that write has seen, and keeps the rest as concurrent <span class="term">siblings</span>.',
        'On the next read the client gets both siblings and <b>merges</b> them: for a cart, take the union → [book, pen, milk, eggs]. That is Dynamo’s cart design.',
      ],
      metrics: { nwr: '3 / 2 / 2', avail: '100%', cart: 'milk + eggs ✓' },
      good: ['cart'],
      scene: {
        groups: {
          s1: { x: 0, y: 0, label: 'sibling A  {n1:2, n2:1}', cells: ['book', 'pen', { t: 'milk', tone: 'blue', mark: 'new' }] },
          s2: { x: 0, y: 7, label: 'sibling B  {n1:1, n2:2}', cells: ['book', 'pen', { t: 'eggs', tone: 'orange', mark: 'new' }] },
          m: { x: 22, y: 3.5, label: 'merged  {n1:2, n2:2}', cells: ['book', 'pen', { t: 'milk', tone: 'blue' }, { t: 'eggs', tone: 'orange' }], tone: 'green' },
        },
        links: { a: { from: 's1', to: 'm' }, b: { from: 's2', to: 'm' } },
      },
    },
    {
      short: 'Deletes',
      tag: 'tradeoff',
      title: 'Deletes need tombstones; clocks can’t decide',
      body: [
        'Union-merge has a catch: an item removed on one device reappears if the other sibling still has it. Removal must be recorded as a <span class="term">tombstone</span> so the merge knows to drop it.',
        'Why not just keep the write with the latest timestamp (last write wins)? Chapter 8: clocks on different devices drift and jump, so LWW <b>silently drops</b> one of two concurrent adds — fine for a cache, wrong for a cart.',
      ],
      metrics: { nwr: '3 / 2 / 2', avail: '100%', cart: 'no lost adds' },
      scene: {
        nodes: {
          lww: { kind: 'clock', x: 0, y: 4, label: 'Last write wins', tags: [{ text: 'drops eggs ✕', tone: 'red' }] },
          vv: { kind: 'server', icon: 'GitMerge', tone: 'green', x: 14, y: 4, label: 'Version vectors', tags: [{ text: 'keeps both ✓', tone: 'green' }] },
          tomb: { kind: 'file', icon: 'Trash2', x: 28, y: 4, label: 'Tombstone', sub: '“pen removed”' },
        },
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: availability first, merge later',
      body: ['When writes must never fail, accept them anywhere and reconcile concurrent versions explicitly.'],
      compare: {
        head: ['Decision', 'Choice', 'Cost'],
        rows: [
          ['Replication', 'Leaderless, n = 3', 'No single order of writes'],
          ['Partitioning', 'Hash of customer id', 'No range scans (not needed)'],
          ['Quorum', 'w = 2, r = 2, sloppy', 'Reads may be stale during splits'],
          ['Conflicts', 'Version vectors + union merge', 'App merge logic, tombstones'],
        ],
      },
      quiz: {
        q: 'Why is last-write-wins a bad choice for the cart?',
        options: ['Timestamps take too much space', 'It silently discards one of two concurrent additions, and clock skew makes “last” arbitrary', 'It requires a single leader'],
        answer: 1,
        explain: 'LWW resolves concurrency by throwing writes away. With unsynchronized clocks the “winner” is effectively random. Version vectors detect concurrency so both can be merged.',
      },
      metrics: { nwr: '3 / 2 / 2', avail: '100%', cart: 'merged' },
      scene: { nodes: { c: { kind: 'client', x: 0, y: 6, label: 'Cart service' }, ...ring() }, links: { a: { from: 'c', to: 'n1' }, b: { from: 'c', to: 'n2' }, d: { from: 'c', to: 'n3' } }, flows: [{ link: 'a', kind: 'write' }, { link: 'b', kind: 'write' }, { link: 'd', kind: 'write' }] },
    },
  ],
};

// Use case · Keep a search index and cache in sync with the database
const app = { kind: 'app', x: 9, y: 7, label: 'App server' };
const db = (o = {}) => ({ kind: 'db', x: 20, y: 7, label: 'Database', ...o });
const idx = (o = {}) => ({ kind: 'index', x: 32, y: 1, label: 'Search index', ...o });
const cache = (o = {}) => ({ kind: 'cache', x: 32, y: 13, label: 'Cache', ...o });
const users = { kind: 'users', x: 0, y: 7, label: 'Users' };

export default {
  id: 'u-search-sync',
  chapter: 'U',
  order: 1,
  title: 'Keeping Search & Cache in Sync',
  summary: 'Two price edits reach search in the wrong order. Trace the race, then use a change log to make the index converge.',
  minutes: 12,
  level: 'intermediate',
  pages: '',
  builds: [1, 3, 5, 11],
  legend: ['write', 'event', 'read', 'fail'],
  metrics: [
    { id: 'stores', label: 'Stores', icon: 'Boxes' },
    { id: 'agree', label: 'Stores agree?', icon: 'Scale' },
  ],
  goals: [
    { text: 'Why one app ends up with several stores (Ch 1, 3)', step: 1 },
    { text: 'The dual-write race and partial failure (Ch 11)', step: 3 },
    { text: 'Treat the database log as the source of truth: CDC (Ch 5, 11)', step: 5 },
    { text: 'Rebuild or add a derived view by replaying (Ch 11)', step: 7 },
  ],
  steps: [
    {
      short: 'The need',
      tag: 'case',
      title: 'A shop with three views of the same data',
      body: [
        'An online shop stores products in a relational <b>database</b> (the system of record). Shoppers search by keyword, so there is a <b>full-text index</b>. Product pages are hot, so there is a <b>cache</b>.',
        'This is Chapter 1’s composite data system: each tool is good at one access pattern (Chapter 3 explains why no single index does all three well).',
      ],
      metrics: { stores: 3, agree: '?' },
      scene: {
        nodes: { users, app, db: db({ tags: [{ text: 'system of record', tone: 'violet' }] }), idx: idx(), cache: cache() },
        links: { u: { from: 'users', to: 'app' }, d: { from: 'app', to: 'db' }, i: { from: 'app', to: 'idx', dash: true }, c: { from: 'app', to: 'cache', dash: true } },
        flows: [{ link: 'u', kind: 'req', bounce: true }],
      },
    },
    {
      short: 'Dual writes',
      tag: 'technique',
      title: 'Obvious approach: write to all three',
      body: [
        'On every price change, the app writes to the database, then updates the index, then invalidates the cache. This is a <span class="term">dual write</span> (here, a triple write).',
        'It looks fine in a demo. Two problems show up under real load and real failures.',
      ],
      changes: ['+ App writes DB', '+ App writes index', '+ App invalidates cache'],
      metrics: { stores: 3, agree: 'usually' },
      scene: {
        nodes: { users, app, db: db(), idx: idx(), cache: cache() },
        links: { u: { from: 'users', to: 'app' }, d: { from: 'app', to: 'db' }, i: { from: 'app', to: 'idx' }, c: { from: 'app', to: 'cache' } },
        flows: [{ link: 'd', kind: 'write' }, { link: 'i', kind: 'write' }, { link: 'c', kind: 'write' }],
      },
    },
    {
      short: 'Race',
      tag: 'problem',
      title: 'Problem 1: concurrent writes arrive in different orders',
      body: [
        'Two admins set the price at almost the same time: A sets 10, B sets 12. The database sees A then B (final 12). The index happens to see B then A (final 10).',
        'Nothing failed, yet the stores now <b>permanently disagree</b>. No error was raised — this is Chapter 11’s dual-write race.',
      ],
      metrics: { stores: 3, agree: 'no' },
      bad: ['agree'],
      scene: {
        timeline: {
          w: 36, span: [0, 10],
          lanes: [{ id: 'a', label: 'Admin A', kind: 'user' }, { id: 'db', label: 'Database', kind: 'db' }, { id: 'ix', label: 'Search index', kind: 'index' }, { id: 'b', label: 'Admin B', kind: 'user' }],
          items: [
            { msg: 'price=10', lane: 'a', to: 'db', t: 0.5, t2: 1.8, tone: 'blue' },
            { msg: 'price=12', lane: 'b', to: 'db', t: 1.2, t2: 2.8, tone: 'orange' },
            { msg: 'price=12', lane: 'b', to: 'ix', t: 3.2, t2: 4.4, tone: 'orange' },
            { msg: 'price=10', lane: 'a', to: 'ix', t: 3.6, t2: 5.6, tone: 'blue' },
            { op: 'final: 12', lane: 'db', t: 7, tone: 'green' },
            { op: 'final: 10', lane: 'ix', t: 7, tone: 'red' },
          ],
        },
      },
    },
    {
      short: 'Half done',
      tag: 'problem',
      title: 'Problem 2: one write succeeds, the next fails',
      body: [
        'The database commits the new price. The app crashes before sending the index update. A product page reading from the database now shows 12 while search still shows 10.',
        'A timeout is different: the index may have applied the update even if its reply was lost. Without a shared transaction or a recovery plan, neither case repairs itself.',
      ],
      metrics: { stores: 3, agree: 'no' },
      bad: ['agree'],
      scene: {
        nodes: { users, app: { ...app, state: 'down', tags: [{ text: 'crashed', tone: 'red' }] }, db: db({ tags: [{ text: 'price=12 ✓', tone: 'green' }] }), idx: idx({ tags: [{ text: 'price=10 (stale)', tone: 'red' }] }), cache: cache() },
        links: { d: { from: 'app', to: 'db' }, i: { from: 'app', to: 'idx', broken: true }, c: { from: 'app', to: 'cache', broken: true } },
        flows: [{ link: 'd', kind: 'write', rate: 0.6 }],
      },
    },
    {
      short: 'One log',
      tag: 'solution',
      title: 'Make the database the only writer: change data capture',
      body: [
        'Write the price to the database only. <span class="term">Change data capture (CDC)</span> turns committed changes into events, often by reading the replication log.',
        'Route every change for a product to the same log partition in commit order. Search and cache workers each follow that partition. Updates to unrelated products do not need one global order.',
      ],
      changes: ['- Dual writes from the app', '+ CDC from the DB log', '+ Partitioned log (e.g. Kafka)', '+ Index & cache consumers'],
      metrics: { stores: 3, agree: 'eventually' },
      good: ['agree'],
      scene: {
        nodes: {
          users, app, db: db(),
          log: { kind: 'log', x: 20, y: 15, label: 'Change log', sub: 'commit order' },
          ixw: { kind: 'worker', x: 32, y: 15, label: 'Consumers' },
          idx: idx({ x: 32, y: 6 }), cache: cache({ x: 42, y: 15 }),
        },
        links: { u: { from: 'users', to: 'app' }, d: { from: 'app', to: 'db' }, cdc: { from: 'db', to: 'log', label: 'CDC' }, w: { from: 'log', to: 'ixw' }, i: { from: 'ixw', to: 'idx' }, c: { from: 'ixw', to: 'cache' } },
        flows: [{ link: 'd', kind: 'write', rate: 0.7 }, { link: 'cdc', kind: 'event', rate: 0.7 }, { link: 'w', kind: 'event', rate: 0.7 }, { link: 'i', kind: 'write', rate: 0.7 }, { link: 'c', kind: 'write', rate: 0.7 }],
      },
    },
    {
      short: 'Same order',
      tag: 'insight',
      title: 'Why the race disappears',
      body: [
        'The database commits 10 and then 12. If both consumers apply this product’s events in order, each ends at 12 once it catches up.',
        'A crash can replay events from the last saved <span class="term">offset</span>. Setting the price to 12 twice is <b>idempotent</b>. But replaying 10 after 12 could briefly move the price backwards.',
        'To reject stale or repeated updates, store the last applied position with the product and update both atomically. An increment needs this protection even for immediate retries.',
      ],
      metrics: { stores: 3, agree: 'yes (after lag)' },
      good: ['agree'],
      scene: {
        groups: {
          log: { x: 0, y: 2, label: 'change log (offsets)', cells: [{ t: '41 stock=3' }, { t: '42 price=10', tone: 'blue' }, { t: '43 price=12', tone: 'orange', mark: 'new' }], cw: 6 },
        },
        nodes: {
          ix: { kind: 'index', x: 26, y: 0, label: 'Index', sub: 'offset 43 → 12' },
          ca: { kind: 'cache', x: 26, y: 8, label: 'Cache', sub: 'offset 43 → 12' },
        },
        links: { a: { from: 'log.2', to: 'ix' }, b: { from: 'log.2', to: 'ca' } },
        flows: [{ link: 'a', kind: 'event', rate: 0.6 }, { link: 'b', kind: 'event', rate: 0.6 }],
      },
    },
    {
      short: 'Replay',
      tag: 'technique',
      title: 'New view? Replay the log',
      body: [
        'Product wants a recommendations store. Start a new consumer from an <b>initial snapshot</b> of the database plus the log position at that snapshot, or from the start of a <span class="term">log-compacted</span> topic that keeps the latest value per key.',
        'The new view catches up in the background, then keeps following. Nothing in the app changes — derived data is decoupled from the system of record.',
      ],
      changes: ['+ Recommendations consumer', '~ Rebuilt from snapshot + log'],
      metrics: { stores: 4, agree: 'eventually' },
      scene: {
        nodes: {
          db: db({ x: 0, y: 7 }),
          log: { kind: 'log', x: 11, y: 7, label: 'Compacted log' },
          idx: idx({ x: 23, y: 0 }), cache: cache({ x: 23, y: 7 }),
          rec: { kind: 'chart', x: 23, y: 14, label: 'Recommendations', tags: [{ text: 'catching up…', tone: 'amber' }] },
        },
        links: { cdc: { from: 'db', to: 'log' }, i: { from: 'log', to: 'idx' }, c: { from: 'log', to: 'cache' }, r: { from: 'log', to: 'rec', tone: 'green' } },
        flows: [{ link: 'cdc', kind: 'event', rate: 0.5 }, { link: 'r', kind: 'event', rate: 3 }],
      },
    },
    {
      short: 'Trade-offs',
      tag: 'tradeoff',
      title: 'What you gave up',
      body: [
        'Search can still show an old price while its consumer catches up. To confirm an edit immediately, read the product from the primary database, not a lagging index.',
        'The new design needs a broker, consumer monitoring and enough retained history for recovery. In return, adding a new view no longer requires changing every writer.',
      ],
      metrics: { stores: 4, agree: 'eventually' },
      scene: {
        timeline: {
          w: 36, span: [0, 10],
          lanes: [{ id: 'adm', label: 'Admin', kind: 'user' }, { id: 'db', label: 'Database', kind: 'db' }, { id: 'ix', label: 'Index', kind: 'index' }, { id: 'shop', label: 'Shopper', kind: 'user' }],
          items: [
            { msg: 'price=12', lane: 'adm', to: 'db', t: 0.5, t2: 1.5, tone: 'orange' },
            { msg: 'search', lane: 'shop', to: 'ix', t: 2, t2: 3, tone: 'blue' },
            { op: 'still 10', lane: 'ix', t: 3.6, tone: 'red' },
            { bar: 'CDC lag', lane: 'ix', t: 1.5, t2: 6, tone: 'amber' },
            { op: 'now 12', lane: 'ix', t: 7, tone: 'green' },
          ],
        },
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: one source of truth, many views',
      body: ['Write once to the system of record; derive everything else from its ordered change log.'],
      compare: {
        head: ['', 'Dual writes', 'CDC + log'],
        rows: [
          ['Ordering', 'Each store may differ', 'One order per product'],
          ['Partial failure', 'Stores silently diverge', 'Consumer resumes from offset'],
          ['New view', 'Change app code + backfill', 'Add a consumer, replay'],
          ['Freshness', 'Synchronous-ish', 'Asynchronous (lag)'],
        ],
      },
      quiz: {
        q: 'Why can dual writes leave the database and index permanently different even with no crashes?',
        options: ['Indexes cannot store prices', 'Two concurrent writers can reach the two stores in different orders', 'The cache overwrites the index'],
        answer: 1,
        explain: 'Each store applies writes in arrival order, and nothing forces the same order across stores. A single ordered log removes the race.',
      },
      metrics: { stores: 4, agree: 'eventually' },
      scene: {
        nodes: { db: db({ x: 0, y: 7 }), log: { kind: 'log', x: 11, y: 7, label: 'Change log' }, idx: idx({ x: 23, y: 0 }), cache: cache({ x: 23, y: 7 }), rec: { kind: 'chart', x: 23, y: 14, label: 'Recommendations' } },
        links: { cdc: { from: 'db', to: 'log' }, i: { from: 'log', to: 'idx' }, c: { from: 'log', to: 'cache' }, r: { from: 'log', to: 'rec' } },
        flows: [{ link: 'cdc', kind: 'event', rate: 0.6 }, { link: 'i', kind: 'event', rate: 0.6 }, { link: 'c', kind: 'event', rate: 0.6 }, { link: 'r', kind: 'event', rate: 0.6 }],
      },
    },
  ],
};

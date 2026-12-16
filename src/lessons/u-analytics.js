// Use case · Clickstream analytics: from events to dashboards
export default {
  id: 'u-analytics',
  chapter: 'U',
  order: 4,
  title: 'Clickstream Analytics Pipeline',
  summary: 'Billions of page-view events a day, and two questions: what happened yesterday, and what is happening right now?',
  minutes: 13,
  level: 'intermediate',
  pages: '',
  builds: [3, 4, 10, 11],
  legend: ['event', 'write', 'read'],
  metrics: [
    { id: 'events', label: 'Events / day', icon: 'Activity' },
    { id: 'fresh', label: 'Freshness', icon: 'Timer' },
    { id: 'scan', label: 'Bytes scanned', icon: 'HardDrive' },
  ],
  goals: [
    { text: 'Keep analytics off the OLTP database (Ch 3)', step: 1 },
    { text: 'Encode events with an evolvable schema (Ch 4)', step: 2 },
    { text: 'Use an append-only log as the backbone (Ch 11)', step: 3 },
    { text: 'Batch jobs and column storage for history (Ch 3, 10)', step: 4 },
    { text: 'Stream windows for real-time counts (Ch 11)', step: 6 },
  ],
  steps: [
    {
      short: 'Not OLTP',
      tag: 'case',
      title: 'Don’t run analytics on the shop database',
      body: [
        'The product team asks: “page views per country per hour, last 90 days”. Running that scan on the <span class="term">OLTP</span> database would hurt checkout latency.',
        'Chapter 3: analytic queries scan many rows but few columns — a different access pattern that deserves its own store, a <b>data warehouse</b>.',
      ],
      metrics: { events: '2 B', fresh: '—', scan: 'all 100+ cols' },
      scene: {
        nodes: {
          shop: { kind: 'app', x: 0, y: 6, label: 'Shop' },
          db: { kind: 'db', x: 12, y: 6, label: 'OLTP database', state: 'hot', load: 0.95 },
          an: { kind: 'chart', x: 24, y: 6, label: 'Analyst query', sub: 'scan 90 days' },
        },
        links: { a: { from: 'shop', to: 'db' }, b: { from: 'an', to: 'db', tone: 'red' } },
        flows: [{ link: 'a', kind: 'req', bounce: true, rate: 1.5 }, { link: 'b', kind: 'slow', rate: 0.4 }],
      },
    },
    {
      short: 'Encoding',
      tag: 'technique',
      title: 'Events with a schema that can evolve',
      body: [
        'Each page view becomes an event: <code>{user, url, country, ts, referrer}</code>. Encode with <b>Avro</b> (Chapter 4): compact binary, and the writer’s schema is registered so readers can resolve old and new versions.',
        'When the app adds a <code>device</code> field with a default, old consumers keep working (forward compatibility) and new consumers can read old events (backward compatibility).',
      ],
      metrics: { events: '2 B', fresh: '—', scan: '—' },
      scene: {
        groups: {
          v1: { x: 0, y: 0, label: 'schema v1', cells: ['user', 'url', 'country', 'ts', 'referrer'], tone: 'blue' },
          v2: { x: 0, y: 6, label: 'schema v2', cells: ['user', 'url', 'country', 'ts', 'referrer', { t: 'device = null', tone: 'green', mark: 'new' }], tone: 'blue' },
        },
        nodes: { reg: { kind: 'file', icon: 'FileJson', x: 30, y: 3, label: 'Schema registry' } },
        links: { a: { from: 'v1', to: 'reg', dash: true }, b: { from: 'v2', to: 'reg', dash: true } },
      },
    },
    {
      short: 'Log',
      tag: 'technique',
      title: 'One partitioned log for every consumer',
      body: [
        'Web servers append events to a <b>partitioned log</b> (Chapter 11), partitioned by user id so one user’s events stay in order.',
        'Each consumer tracks its own offset. The batch loader, the real-time counter and a fraud detector all read the same events independently — and any of them can be replayed.',
      ],
      changes: ['+ Event log, 12 partitions', '+ Independent consumers'],
      metrics: { events: '2 B', fresh: '—', scan: '—' },
      scene: {
        nodes: {
          web: { kind: 'server', x: 0, y: 7, label: 'Web servers' },
          batch: { kind: 'batch', x: 28, y: 0, label: 'Nightly loader', sub: 'offset 9.1 M' },
          rt: { kind: 'stream', x: 28, y: 7, label: 'Real-time counts', sub: 'offset 9.4 M' },
          fraud: { kind: 'worker', icon: 'Shield', x: 28, y: 14, label: 'Fraud detector', sub: 'offset 9.4 M' },
        },
        groups: { log: { x: 8, y: 6, label: 'partition 3', cells: ['…', 'e1', 'e2', 'e3', 'e4', { t: 'e5', mark: 'new', tone: 'amber' }], tone: 'orange' } },
        links: { w: { from: 'web', to: 'log.5' }, b: { from: 'log', to: 'batch' }, r: { from: 'log', to: 'rt' }, f: { from: 'log', to: 'fraud' } },
        flows: [{ link: 'w', kind: 'event', rate: 2 }, { link: 'r', kind: 'event', rate: 2 }, { link: 'f', kind: 'event', rate: 2 }, { link: 'b', kind: 'event', rate: 0.4 }],
      },
    },
    {
      short: 'Batch',
      tag: 'technique',
      title: 'Nightly batch: immutable inputs, rebuildable outputs',
      body: [
        'Every night, a batch job (Chapter 10) reads yesterday’s files from the distributed filesystem, joins them with the <code>users</code> dimension (a <b>sort-merge join</b> on user id), and writes a fact table partition.',
        'Inputs are never modified, so a buggy job is fixed by rerunning it — the output is simply replaced. That is the batch philosophy of <b>human fault tolerance</b>.',
      ],
      metrics: { events: '2 B', fresh: '~24 h', scan: '—' },
      scene: {
        nodes: {
          hdfs: { kind: 'disk', x: 0, y: 2, label: 'Raw events', sub: 'HDFS / object store' },
          dim: { kind: 'table', x: 0, y: 12, label: 'users snapshot' },
          m: { kind: 'worker', x: 12, y: 7, label: 'Map', sub: 'key by user_id' },
          r: { kind: 'worker', x: 22, y: 7, label: 'Reduce', sub: 'join + enrich' },
          out: { kind: 'table', x: 33, y: 7, label: 'fact_page_views', sub: 'partition 2026-12-15' },
        },
        links: { a: { from: 'hdfs', to: 'm' }, b: { from: 'dim', to: 'm' }, c: { from: 'm', to: 'r', label: 'sort & shuffle' }, d: { from: 'r', to: 'out' } },
        flows: [{ link: 'a', kind: 'read' }, { link: 'b', kind: 'read', rate: 0.5 }, { link: 'c', kind: 'event' }, { link: 'd', kind: 'write', rate: 0.6 }],
      },
    },
    {
      short: 'Columns',
      tag: 'solution',
      title: 'Store the facts column by column',
      body: [
        'The fact table has 100+ columns, but a typical query touches 3. In <span class="term">column-oriented storage</span> each column is its own file, so the query reads only <code>country</code>, <code>ts</code>, <code>url</code>.',
        'Columns compress very well — <code>country</code> has ~200 distinct values, perfect for bitmap + run-length encoding — and sorting by <code>(date, country)</code> makes the common filter a range scan.',
      ],
      metrics: { events: '2 B', fresh: '~24 h', scan: '3 of 100 columns' },
      good: ['scan'],
      scene: {
        groups: {
          c1: { x: 0, y: 0, dir: 'col', label: 'country', cells: ['DE', 'DE', 'DE', 'FR', 'FR', 'VN'], tone: 'green' },
          c2: { x: 5, y: 0, dir: 'col', label: 'ts', cells: ['09:01', '09:03', '09:07', '09:02', '09:05', '09:04'], tone: 'green' },
          c3: { x: 10, y: 0, dir: 'col', label: 'url', cells: ['/a', '/b', '/a', '/c', '/a', '/b'], tone: 'green' },
          c4: { x: 15, y: 0, dir: 'col', label: 'referrer', cells: ['…', '…', '…', '…', '…', '…'].map((t) => ({ t, mark: 'ghost' })) },
          c5: { x: 19, y: 0, dir: 'col', label: '+97 more', cells: ['…', '…', '…', '…', '…', '…'].map((t) => ({ t, mark: 'ghost' })) },
        },
        notes: [{ x: 26, y: 1, w: 10, text: 'country run-length: DE×3, FR×2, VN×1', tone: 'amber' }],
      },
    },
    {
      short: 'Real time',
      tag: 'technique',
      title: 'Real-time counts with windows',
      body: [
        'For a live dashboard, a stream processor (Chapter 11) counts views per country in <b>1-minute tumbling windows</b>, keyed by <b>event time</b> — when the click happened — not when it arrived.',
        'Mobile clients buffer events offline, so some arrive late. The processor emits a window after a watermark and either drops stragglers or publishes a correction.',
      ],
      metrics: { events: '2 B', fresh: '~5 s', scan: '—' },
      good: ['fresh'],
      scene: {
        timeline: {
          w: 38, span: [0, 12], axis: 'event time →',
          lanes: [{ id: 'in', label: 'Events', kind: 'stream' }, { id: 'w', label: 'Windows', kind: 'clock' }, { id: 'out', label: 'Dashboard', kind: 'chart' }],
          items: [
            { op: 'DE', lane: 'in', t: 0.6, tone: 'blue' }, { op: 'FR', lane: 'in', t: 1.6, tone: 'blue' }, { op: 'DE', lane: 'in', t: 2.8, tone: 'blue' },
            { bar: '09:00–09:01', lane: 'w', t: 0, t2: 4, tone: 'green' },
            { op: 'DE', lane: 'in', t: 5, tone: 'blue' }, { op: 'VN', lane: 'in', t: 6.2, tone: 'blue' },
            { bar: '09:01–09:02', lane: 'w', t: 4, t2: 8, tone: 'green' },
            { msg: 'DE 2 · FR 1', lane: 'w', to: 'out', t: 4.2, t2: 5.4, tone: 'green' },
            { op: 'late DE (09:00)', lane: 'in', t: 9, tone: 'red' },
            { msg: 'correction', lane: 'w', to: 'out', t: 9.6, t2: 11, tone: 'amber' },
          ],
        },
      },
    },
    {
      short: 'Two paths',
      tag: 'tradeoff',
      title: 'Batch and stream from the same log',
      body: [
        'The stream gives fast, approximate numbers; the nightly batch gives complete, corrected ones and can be rerun from raw events. Both derive from the same immutable log, so they can be reconciled.',
        'Many teams now run one stream job and replay the log for backfills, instead of maintaining two codebases.',
      ],
      metrics: { events: '2 B', fresh: '5 s + 24 h', scan: '3 cols' },
      scene: {
        nodes: {
          web: { kind: 'server', x: 0, y: 7, label: 'Web servers' },
          log: { kind: 'log', x: 10, y: 7, label: 'Event log' },
          rt: { kind: 'stream', x: 21, y: 1, label: 'Stream job' },
          bt: { kind: 'batch', x: 21, y: 13, label: 'Batch job' },
          dash: { kind: 'chart', x: 33, y: 1, label: 'Live dashboard' },
          wh: { kind: 'table', icon: 'Columns3', x: 33, y: 13, label: 'Warehouse', sub: 'columnar' },
        },
        links: { a: { from: 'web', to: 'log' }, b: { from: 'log', to: 'rt' }, c: { from: 'log', to: 'bt' }, d: { from: 'rt', to: 'dash' }, e: { from: 'bt', to: 'wh' } },
        flows: [{ link: 'a', kind: 'event', rate: 2 }, { link: 'b', kind: 'event', rate: 2 }, { link: 'd', kind: 'write' }, { link: 'c', kind: 'event', rate: 0.4 }, { link: 'e', kind: 'write', rate: 0.4 }],
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: the analytics pipeline',
      body: ['Separate analytics from OLTP, put an immutable log at the centre, and derive both fresh and complete views from it.'],
      compare: {
        head: ['Stage', 'Choice', 'From'],
        rows: [
          ['Event format', 'Avro + schema registry', 'Ch 4'],
          ['Transport', 'Partitioned log, per-consumer offsets', 'Ch 11'],
          ['History', 'Batch join, rerunnable outputs', 'Ch 10'],
          ['Storage', 'Columnar, compressed, sorted', 'Ch 3'],
          ['Live view', 'Event-time windows + watermarks', 'Ch 11'],
        ],
      },
      quiz: {
        q: 'Why does column-oriented storage make “views per country per hour” fast?',
        options: ['It keeps every row in memory', 'The query reads only the few columns it needs, which compress well', 'It uses a B-tree on every column'],
        answer: 1,
        explain: 'Analytic queries touch few columns over many rows. Storing each column separately avoids reading the other ~97 columns, and low-cardinality columns compress dramatically.',
      },
      metrics: { events: '2 B', fresh: '5 s + 24 h', scan: '3 cols' },
      scene: {
        nodes: { web: { kind: 'server', x: 0, y: 7, label: 'Web' }, log: { kind: 'log', x: 10, y: 7, label: 'Log' }, rt: { kind: 'stream', x: 21, y: 1, label: 'Stream' }, bt: { kind: 'batch', x: 21, y: 13, label: 'Batch' }, wh: { kind: 'table', icon: 'Columns3', x: 32, y: 7, label: 'Warehouse' } },
        links: { a: { from: 'web', to: 'log' }, b: { from: 'log', to: 'rt' }, c: { from: 'log', to: 'bt' }, d: { from: 'rt', to: 'wh' }, e: { from: 'bt', to: 'wh' } },
        flows: [{ link: 'a', kind: 'event', rate: 2 }, { link: 'b', kind: 'event' }, { link: 'c', kind: 'event', rate: 0.4 }],
      },
    },
  ],
};

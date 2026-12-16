// Chapter 11 · Uses of stream processing; Reasoning about time (pp. 448–459, Figure 11-7)
export default {
  id: 'c11-uses-time',
  chapter: 11,
  order: 5,
  title: 'Uses of Stream Processing, and Time',
  summary: 'From alerting and materialized views to search-on-streams, then the trap of confusing processing time with event time.',
  minutes: 14,
  level: 'intermediate',
  pages: '448–459',
  covers: ['Uses of stream processing', 'Reasoning about time'],
  legend: ['event', 'write', 'slow'],
  metrics: [
    { id: 'rate', label: 'Measured rate', icon: 'ChartColumn', unit: '/s' },
    { id: 'win', label: 'Window', icon: 'Clock', unit: '' },
  ],
  goals: [
    { text: 'Three things you can do with a stream once you have it', step: 1 },
    { text: 'Complex event processing, stream analytics, materialized views', step: 2 },
    { text: 'Search on streams, and where message passing/RPC differs', step: 4 },
    { text: 'Event time vs. processing time, and the backlog-replay trap', step: 5 },
    { text: 'Knowing when a window is ready; whose clock to trust; four window types', step: 7 },
  ],
  steps: [
    {
      short: 'What to do',
      tag: 'setup',
      title: 'Three things to do with a stream',
      body: [
        'Once you have a stream, broadly three options: (1) write the events into a database, cache, or search index for others to query — the streaming analogue of a batch job’s output; (2) push events to a human, as alerts, push notifications, or a realtime dashboard; (3) feed one or more input streams into a processor that derives one or more <b>output streams</b>, possibly chained into a pipeline.',
        'A piece of code doing (3) is an <span class="term">operator</span> or job, closely related to Unix processes and MapReduce jobs: it consumes input streams read-only and appends output. Partitioning and parallelization work like Chapter 10. But a stream <b>never ends</b> — sorting (hence sort-merge joins) doesn’t apply, and fault tolerance can’t simply restart “from the beginning” for a job that has run for years.',
      ],
      metrics: { rate: null, win: null },
      scene: {
        nodes: {
          in1: { kind: 'stream', x: 0, y: 1, label: 'Input stream' },
          op: { kind: 'worker', x: 16, y: 5, label: 'Operator' },
          db: { kind: 'db', x: 32, y: 0, label: 'Database/cache' },
          human: { kind: 'user', x: 32, y: 6, label: 'Dashboard/alert' },
          out: { kind: 'stream', x: 32, y: 12, label: 'Output stream' },
        },
        links: { a: { from: 'in1', to: 'op' }, b: { from: 'op', to: 'db' }, c: { from: 'op', to: 'human' }, d: { from: 'op', to: 'out' } },
        flows: [{ link: 'a', kind: 'event', rate: 1.4 }, { link: 'b', kind: 'write', rate: 0.6 }, { link: 'c', kind: 'event', rate: 0.6 }, { link: 'd', kind: 'event', rate: 1 }],
      },
    },
    {
      short: 'CEP & analytics',
      tag: 'technique',
      title: 'Complex event processing and stream analytics',
      body: [
        '<span class="term">Complex event processing (CEP)</span>, from the 1990s, searches for patterns of events — as a regex searches a string — using a declarative language or GUI; a match emits a <b>complex event</b>. Fraud detection, trading rule engines, factory-floor monitoring, and military/intelligence threat tracking all fit this mold (Esper, IBM InfoSphere Streams, Apama, TIBCO StreamBase).',
        'Unlike a normal database (data persists, queries are transient), CEP engines store <b>queries</b> long-term and stream events past them.',
        '<span class="term">Stream analytics</span> cares less about specific sequences and more about aggregation: event rate, rolling averages, comparisons against the same period last week — usually over fixed <b>windows</b>. Frameworks: Storm, Spark Streaming, Flink, Samza, Kafka Streams. Probabilistic structures (bloom filters, HyperLogLog, percentile estimators) trade exactness for memory — but stream processing is not inherently approximate; that’s a choice.',
      ],
      callout: { kind: 'insight', text: 'CEP: queries wait for a matching pattern. Databases: data waits for a matching query. It is the same relationship, reversed.' },
      metrics: { rate: 850, win: '5 min' },
      scene: {
        nodes: {
          stream: { kind: 'stream', x: 0, y: 6, label: 'Card transactions' },
          cep: { kind: 'worker', x: 16, y: 1, label: 'CEP engine', sub: 'stored pattern query' },
          an: { kind: 'chart', x: 16, y: 11, label: 'Stream analytics', sub: 'rate, p99, rolling avg' },
        },
        links: { a: { from: 'stream', to: 'cep' }, b: { from: 'stream', to: 'an' } },
        flows: [{ link: 'a', kind: 'event', rate: 1.2 }, { link: 'b', kind: 'event', rate: 1.2 }],
      },
    },
    {
      short: 'Materialized views',
      tag: 'technique',
      title: 'Maintaining materialized views',
      body: [
        'Keeping a cache, search index, or warehouse in sync via CDC (earlier in this chapter) is a special case of maintaining a <span class="term">materialized view</span> — an alternative, efficiently queryable representation of a dataset, kept current as the underlying data changes. Event sourcing’s derived application state is the same idea.',
        'Unlike stream analytics, this usually can’t restrict itself to a time window: a materialized view needs <b>every</b> event that ever happened, possibly after log compaction has discarded obsolete ones — effectively a window that stretches back to the beginning of time. Samza and Kafka Streams support this, built on Kafka’s log compaction.',
      ],
      metrics: { rate: 850, win: 'all time' },
      scene: {
        groups: { log: { x: 0, y: 2, label: 'Compacted change log', cells: ['k1=A', 'k2=X', { t: 'k1=B', mark: 'hit' }, 'k3=Y'], cw: 2.8, tone: 'orange' } },
        nodes: { mv: { kind: 'table', x: 4, y: 9, label: 'Materialized view', sub: 'always reflects the full log' } },
        links: { a: { from: 'log', to: 'mv' } },
      },
    },
    {
      short: 'Search & RPC',
      tag: 'technique',
      title: 'Search on streams; message passing vs. RPC',
      body: [
        'Searching a stream turns indexing inside-out: instead of indexing documents and running queries against the index, you store the <b>query</b> and run each new document past it — useful for media monitoring (alert when a keyword appears in news) or real-estate sites (alert on a new matching listing). Naively testing every document against every query is slow at scale, so queries themselves can be indexed too, to narrow which ones might match.',
        'Message-passing/actor systems (Chapter 4) look similar but differ: actors manage <b>concurrency and distributed execution</b>, stream processing manages <b>data</b>; actor messages are ephemeral and one-to-one, while event logs are durable and multi-subscriber; actors can form cycles (request/response), stream processors are usually acyclic pipelines. Apache Storm’s <b>distributed RPC</b> blurs this line, interleaving user queries with the event stream.',
      ],
      scene: {
        nodes: {
          docs: { kind: 'doc', x: 0, y: 1, label: 'News stream' },
          qidx: { kind: 'index', x: 16, y: 1, label: 'Indexed queries' },
          actor1: { kind: 'app', x: 0, y: 10, label: 'Actor A' },
          actor2: { kind: 'app', x: 16, y: 10, label: 'Actor B' },
        },
        links: { a: { from: 'docs', to: 'qidx' }, b: { from: 'actor1', to: 'actor2', curve: 0.25 }, c: { from: 'actor2', to: 'actor1', curve: 0.25 } },
        flows: [{ link: 'a', kind: 'event', rate: 1.2 }, { link: 'b', kind: 'req', rate: 1 }, { link: 'c', kind: 'res', rate: 1 }],
      },
    },
    {
      short: 'Event vs. proc. time',
      tag: 'problem',
      title: 'Event time versus processing time',
      body: [
        'A batch job can read a year of history in minutes; what matters is the <b>event timestamp</b> embedded in each record, not the system clock while the job runs — this also keeps processing deterministic.',
        'Many stream frameworks instead default to <span class="term">processing time</span> (the local clock when the event is handled). Fine if the lag between creation and processing is negligible, but it breaks down under real delay: network faults, broker/processor contention, a consumer restart, or replaying old events while recovering from a bug — all shift processing time away from event time.',
        'Delays also scramble <b>ordering</b>: if server A handles a request before server B handles a later one, but B’s event reaches the broker first, a stream processor sees B before A even though A happened first (think of watching the Star Wars films release-order vs. episode-order).',
      ],
      callout: { kind: 'warn', text: 'Figure 11-7: redeploy a stream processor, it pauses a minute, then drains the backlog — measuring by processing time shows a fake traffic spike where the real rate was steady.' },
      metrics: { rate: 2400, win: '1 min' },
      bad: ['rate'],
      scene: {
        timeline: {
          w: 40, span: [0, 10], axis: 'time →',
          lanes: [{ id: 'w', label: 'Web server', kind: 'server' }, { id: 's', label: 'Stream processor', kind: 'worker' }],
          items: [
            { bar: 'steady requests', lane: 'w', t: 0, t2: 10, tone: 'blue' },
            { bar: 'processing', lane: 's', t: 0, t2: 3, tone: 'green' },
            { bar: 'restarting (down)', lane: 's', t: 3, t2: 5.5, tone: 'red' },
            { bar: 'draining backlog', lane: 's', t: 5.5, t2: 7.8, tone: 'orange' },
            { bar: 'processing', lane: 's', t: 7.8, t2: 10, tone: 'green' },
          ],
        },
      },
    },
    {
      short: 'Knowing when ready',
      tag: 'problem',
      title: 'Knowing when a window is ready',
      body: [
        'When counting requests per one-minute window by event time, how do you know every event for minute 37 has arrived before you emit the count? You can never be <b>certain</b> — a straggler, buffered elsewhere due to a network interruption, may still turn up later.',
        'Two broad options: (1) <b>ignore</b> stragglers (track how many you drop, and alert if the fraction grows), or (2) <b>recalculate</b> the window with stragglers included and publish a correction (possibly retracting the earlier output).',
        'A <span class="term">low watermark</span> — “no more messages older than t will arrive” — lets consumers wait for the watermark before declaring a window ready. But if timestamps come from clients, stragglers past the watermark remain possible.',
      ],
      metrics: { rate: 120, win: 'minute 37' },
      scene: {
        timeline: {
          w: 36, span: [0, 10], axis: 'time →',
          lanes: [{ id: 'in', label: 'Incoming events', kind: 'stream' }],
          items: [
            { op: 'min 37 events', lane: 'in', t: 1.8 },
            { op: 'min 38–39 events', lane: 'in', t: 4.2 },
            { mark: 'watermark: window 37 declared ready', t: 5.8 },
            { op: 'straggler (min 37!)', lane: 'in', t: 7.8, tone: 'red' },
            { note: 'late correction needed', lane: 'in', t: 9.3 },
          ],
        },
      },
    },
    {
      short: 'Whose clock?',
      tag: 'case',
      title: 'Whose clock are you using, anyway?',
      body: [
        'Timestamping gets harder when events buffer at several points. A mobile app may log usage offline, then upload hours or days later; to any consumer, those events look like extreme stragglers.',
        'The “true” timestamp should be the device clock at interaction time — but a user-controlled device clock may be wrong, accidentally or deliberately (Chapter 8 clock sync). The server-receipt timestamp is more trustworthy but less meaningful for the user’s actual action.',
        'A practical fix: log three timestamps — event time (device clock), send time (device clock), and receive time (server clock) — to estimate the device/server clock offset and recover a corrected event time. Batch processing has exactly the same problem; it is just more visible in streaming.',
      ],
      scene: {
        timeline: {
          w: 32, span: [0, 10],
          lanes: [{ id: 'd', label: 'Device (offline)', kind: 'phone' }, { id: 's', label: 'Server', kind: 'server' }],
          items: [
            { op: 'interaction (device clock)', lane: 'd', t: 1.8 },
            { bar: 'offline, buffering', lane: 'd', t: 2.1, t2: 7, tone: 'gray' },
            { msg: '3 timestamps sent', lane: 'd', to: 's', t: 7, t2: 8.5 },
            { note: 'estimate offset, correct event time', lane: 's', t: 9.3 },
          ],
        },
      },
    },
    {
      short: 'Window types',
      tag: 'solution',
      title: 'Four types of window',
      body: [
        '<b>Tumbling</b>: fixed length, no overlap — every event in exactly one window (e.g. 10:03:00–10:03:59). <b>Hopping</b>: fixed length, overlapping by a smaller hop (e.g. a 5-minute window hopping every minute), smoothing the output; implementable as aggregated 1-minute tumbling windows.',
        '<b>Sliding</b>: all events within some interval of <b>each other</b>, no fixed boundaries — two events 5 minutes apart land in the same window even if a tumbling/hopping scheme would have split them; implemented with a time-sorted buffer, evicting expired events. <b>Session</b>: no fixed duration at all — groups a user’s events until a gap of inactivity (e.g. 30 minutes) closes the session; common for website analytics.',
      ],
      metrics: { rate: 850, win: '5 min' },
      scene: {
        groups: {
          tumble: { x: 0, y: 0, label: 'Tumbling (1 min each)', cells: ['10:03', '10:04', '10:05'], cw: 4, tone: 'blue' },
          hop: { x: 0, y: 5, label: 'Hopping (5 min, hop 1)', cells: ['10:03–07', '10:04–08'], cw: 7, tone: 'teal' },
          slide: { x: 0, y: 10, label: 'Sliding (events ≤5 min apart)', cells: ['10:03:39', '10:08:12'], cw: 6, tone: 'orange' },
          sess: { x: 0, y: 15, label: 'Session (ends after 30 min idle)', cells: ['click', 'click', { t: 'gap', tone: 'gray' }, 'click'], cw: 3, tone: 'violet' },
        },
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: what streams are used for, and the trouble with time',
      body: [
        'Stream processing powers CEP, analytics, materialized views, search-on-streams, and sits near (but distinct from) message passing/RPC.',
        'Event time is what matters for correctness and determinism; processing time is simpler but misleads under lag. Watermarks and straggler handling decide when a window is “ready”; four window flavors (tumbling, hopping, sliding, session) answer “which window does this event belong to?”.',
      ],
      compare: {
        head: ['Window', 'Boundaries', 'Use'],
        rows: [
          ['Tumbling', 'Fixed, non-overlapping', 'Simple per-minute counts'],
          ['Hopping', 'Fixed, overlapping', 'Smoothed trend lines'],
          ['Sliding', 'Relative to each event', 'Click pairs within N minutes'],
          ['Session', 'Gap-defined, variable', 'Per-user activity sessions'],
        ],
      },
      quiz: {
        q: 'In Figure 11-7, why does processing-time windowing show a fake spike after a stream processor restarts?',
        options: ['It counts events by the time it happens to process them, so a drained backlog lands all at once instead of spread over real event time', 'The web server actually sent more requests during that period', 'Event-time windowing was used instead of processing time'],
        answer: 0,
        explain: 'The real request rate was steady; the processor just grouped the backlog it processed in one burst into one processing-time window, manufacturing a spike.',
      },
      metrics: { rate: 850, win: '5 min' },
      scene: {
        nodes: {
          stream: { kind: 'stream', x: 0, y: 6, label: 'Event stream', sub: 'event-time stamped' },
          proc: { kind: 'worker', x: 16, y: 6, label: 'Stream processor', sub: 'windows by event time' },
          out: { kind: 'chart', x: 32, y: 6, label: 'Correct rate graph' },
        },
        links: { a: { from: 'stream', to: 'proc' }, b: { from: 'proc', to: 'out' } },
        flows: [{ link: 'a', kind: 'event', rate: 1.2 }, { link: 'b', kind: 'write', rate: 0.6 }],
      },
    },
  ],
};

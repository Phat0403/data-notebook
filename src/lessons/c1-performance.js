// Chapter 1 · Scalability: Describing performance (pp. 11–15, Figures 1-4, 1-5)
// 20 sorted response times (ms) standing in for the book's 100-request sample.
const RT = [24, 27, 29, 31, 33, 35, 38, 40, 43, 46, 49, 53, 58, 64, 72, 85, 110, 160, 420, 1500];
const cells = (marks = {}) => RT.map((v, i) => ({ t: String(v), tone: v >= 400 ? 'red' : v >= 100 ? 'amber' : 'green', sub: marks[i], mark: marks[i] ? 'new' : undefined }));
const sample = (marks, note) => ({ samples: { x: 0, y: 3, cw: 2.4, label: '20 requests, sorted by response time (ms)', note, cells: cells(marks) } });

export default {
  id: 'c1-performance',
  chapter: 1,
  order: 4,
  title: 'Scalability: Describing Performance (Percentiles)',
  summary: 'Response time is a distribution, not a number. Percentiles tell you what users actually experience.',
  minutes: 14,
  level: 'intermediate',
  pages: '11–15',
  covers: ['Describing performance'],
  legend: ['req', 'res', 'slow'],
  metrics: [
    { id: 'mean', label: 'Mean', icon: 'Sigma', unit: 'ms' },
    { id: 'p50', label: 'p50', icon: 'Gauge', unit: 'ms' },
    { id: 'p95', label: 'p95', icon: 'Gauge', unit: 'ms' },
    { id: 'p99', label: 'p99', icon: 'Flame', unit: 'ms' },
  ],
  goals: [
    { text: 'Two questions about growing load; throughput vs response time', step: 1 },
    { text: 'Latency is not response time', step: 2 },
    { text: 'Why the mean misleads and percentiles don’t', step: 4 },
    { text: 'Tail latency, SLOs and SLAs', step: 6 },
    { text: 'Queueing, head-of-line blocking and honest load tests', step: 7 },
    { text: 'Tail latency amplification across backend calls', step: 9 },
  ],
  steps: [
    {
      short: 'Two questions',
      tag: 'setup',
      title: 'What happens when load grows?',
      body: [
        'Once load is described, look at growth two ways. <b>Keep resources fixed</b> and increase a load parameter: how does performance change? Or: <b>how much must resources grow</b> to keep performance unchanged?',
        'Both need performance numbers. In batch systems like Hadoop we care about <span class="term">throughput</span> — records per second, or total job time. In online systems the <span class="term">response time</span> matters more: from sending a request to getting the response.',
      ],
      metrics: {},
      scene: {
        nodes: {
          b: { kind: 'batch', x: 0, y: 4, label: 'Batch job', tags: [{ text: 'throughput: records/s', tone: 'green' }] },
          c: { kind: 'client', x: 14, y: 4, label: 'Client' },
          s: { kind: 'server', x: 24, y: 4, label: 'Online service', tags: [{ text: 'response time', tone: 'violet' }] },
        },
        links: { r: { from: 'c', to: 's' } },
        flows: [{ link: 'r', kind: 'req', bounce: true }],
      },
    },
    {
      short: 'Latency',
      tag: 'insight',
      title: 'Latency ≠ response time',
      body: [
        'They are often used as synonyms, but they differ. <span class="term">Response time</span> is what the client sees: the actual processing (the <span class="term">service time</span>) <b>plus</b> network delays and queueing delays.',
        '<span class="term">Latency</span> is how long a request waits to be handled — while it is <i>latent</i>, awaiting service.',
      ],
      metrics: {},
      scene: {
        timeline: {
          w: 36, span: [0, 10], axis: 'one request →',
          lanes: [{ id: 'c', label: 'Client', kind: 'client' }, { id: 'q', label: 'Queue', kind: 'queue' }, { id: 's', label: 'Server', kind: 'server' }],
          items: [
            { msg: 'request', lane: 'c', to: 'q', t: 0, t2: 1.5, tone: 'violet' },
            { bar: 'waiting = latency', lane: 'q', t: 1.5, t2: 4.5, tone: 'amber' },
            { bar: 'service time', lane: 's', t: 4.5, t2: 7.5, tone: 'blue' },
            { msg: 'response', lane: 's', to: 'c', t: 7.5, t2: 9.5, tone: 'green' },
            { bar: 'response time (what the client sees)', lane: 'c', t: 0, t2: 9.5, tone: 'violet' },
          ],
        },
      },
    },
    {
      short: 'A distribution',
      tag: 'problem',
      title: 'Every request takes a different time',
      body: [
        'Send the same request again and again and you get a slightly different response time each try. So think of response time as a <b>distribution</b> of values.',
        'Most requests are fast, with occasional outliers. Some are intrinsically expensive. But random latency also comes from a context switch, a lost packet and TCP retransmission, a garbage-collection pause, a page fault, even <b>vibration in the server rack</b>.',
      ],
      metrics: { mean: null, p50: null, p95: null, p99: null },
      scene: { groups: sample({}, 'Most are fast; a few are much slower') },
    },
    {
      short: 'Mean vs median',
      tag: 'technique',
      title: 'The mean hides; the median tells',
      body: [
        'The <b>mean</b> (add everything, divide by n) is a poor “typical” value: it doesn’t say how many users actually experienced that delay. Here two slow outliers drag the mean to <b>146 ms</b> — slower than 85% of requests.',
        'Sort the times instead. The <span class="term">median</span> (<span class="term">p50</span>) is the half-way point: half the requests are faster, half slower. Here it is <b>48 ms</b> (between 46 and 49).',
      ],
      callout: { kind: 'warn', text: 'The median is for a single request. If one page needs several requests, the chance that at least one is slower than the median is much greater than 50%.' },
      metrics: { mean: 146, p50: 48, p95: null, p99: null },
      bad: ['mean'],
      scene: { groups: sample({ 10: 'p50' }, 'mean = 146 ms — almost no request took that long') },
    },
    {
      short: 'High percentiles',
      tag: 'technique',
      title: 'Higher percentiles show the outliers',
      body: [
        'To see how bad outliers are, look at <span class="term">p95</span>, <span class="term">p99</span> and <span class="term">p999</span>: the thresholds that 95%, 99% and 99.9% of requests are faster than.',
        'If p95 is 1.5 s, then 95 of 100 requests take less than 1.5 s, and 5 take 1.5 s or more.',
        'These high percentiles are called <span class="term">tail latencies</span>.',
      ],
      metrics: { mean: 146, p50: 48, p95: 420, p99: 1500 },
      bad: ['p99'],
      scene: { groups: sample({ 10: 'p50', 18: 'p95', 19: 'p99' }, 'The tail is where users suffer') },
    },
    {
      short: 'Why the tail',
      tag: 'insight',
      title: 'Why the tail matters: SLOs and SLAs',
      body: [
        'Tail latency directly affects user experience. Amazon specifies internal response times at <b>p999</b>, even though that is 1 in 1,000 requests — the slowest requests often belong to customers with the most data, i.e. the <b>most valuable</b> ones. Amazon saw 100 ms extra response time cut sales by 1%; others report a 1 s slowdown cut satisfaction by 16%.',
        'Optimising <b>p9999</b> was deemed too expensive for too little benefit: very high percentiles are dominated by random events you can’t control.',
        'Percentiles go into <span class="term">service level objectives (SLOs)</span> and <span class="term">service level agreements (SLAs)</span>, e.g. “up if median &lt; 200 ms and p99 &lt; 1 s, and up at least 99.9% of the time”.',
      ],
      metrics: { mean: 146, p50: 48, p95: 420, p99: 1500 },
      bad: ['p99'],
      scene: {
        nodes: {
          sla: { kind: 'file', icon: 'Handshake', tone: 'teal', x: 0, y: 4, size: 'lg', label: 'SLA', sub: 'p50 < 200 ms · p99 < 1 s · 99.9% up' },
          vip: { kind: 'user', icon: 'ShoppingCart', tone: 'amber', x: 16, y: 4, label: 'Big customer', sub: 'most data → slowest requests', state: 'hot' },
        },
        notes: [{ x: 24, y: 2, w: 10, text: '+100 ms response time → −1% sales (Amazon).', tone: 'red' }],
      },
    },
    {
      short: 'Queueing',
      tag: 'problem',
      title: 'Queueing and head-of-line blocking',
      body: [
        'Queueing delays are a large part of high-percentile response times. A server handles only a few things in parallel (e.g. its CPU cores), so a few slow requests hold up everything behind them: <span class="term">head-of-line blocking</span>.',
        'Even fast requests then look slow to the client. That’s why you must <b>measure response time on the client side</b>.',
      ],
      metrics: { mean: 146, p50: 48, p95: 420, p99: 1500 },
      scene: {
        timeline: {
          w: 36, span: [0, 10], axis: 'one CPU core →',
          lanes: [{ id: 's', label: 'Server core', kind: 'cpu' }, { id: 'a', label: 'Fast request A', kind: 'client' }, { id: 'b', label: 'Fast request B', kind: 'client' }],
          items: [
            { bar: 'slow request', lane: 's', t: 0, t2: 6, tone: 'red' },
            { bar: 'A', lane: 's', t: 6, t2: 7, tone: 'green' },
            { bar: 'B', lane: 's', t: 7, t2: 8, tone: 'green' },
            { bar: 'waiting…', lane: 'a', t: 0.5, t2: 6, tone: 'amber' },
            { bar: 'waiting…', lane: 'b', t: 1, t2: 7, tone: 'amber' },
            { note: '1 ms of work, ~6 of waiting', lane: 'a', t: 2 },
          ],
        },
      },
    },
    {
      short: 'Load testing',
      tag: 'tradeoff',
      title: 'Honest load tests',
      body: [
        'When generating artificial load, the client must keep sending requests <b>independently of response time</b>.',
        'If it waits for each response before sending the next, queues stay artificially short in the test — and the measurements look better than reality.',
      ],
      metrics: { mean: null, p50: null, p95: null, p99: null },
      scene: {
        timeline: {
          w: 36, span: [0, 10],
          lanes: [{ id: 'bad', label: 'Waits for reply', kind: 'client', tone: 'red' }, { id: 's', label: 'Server', kind: 'server' }, { id: 'good', label: 'Fixed rate', kind: 'client', tone: 'green' }],
          items: [
            { msg: '', lane: 'bad', to: 's', t: 0, t2: 1, tone: 'red' }, { msg: '', lane: 's', to: 'bad', t: 3, t2: 4, tone: 'red' }, { msg: '', lane: 'bad', to: 's', t: 4, t2: 5, tone: 'red' },
            { msg: '', lane: 'good', to: 's', t: 0, t2: 1, tone: 'green' }, { msg: '', lane: 'good', to: 's', t: 1.5, t2: 2.5, tone: 'green' }, { msg: '', lane: 'good', to: 's', t: 3, t2: 4, tone: 'green' }, { msg: '', lane: 'good', to: 's', t: 4.5, t2: 5.5, tone: 'green' }, { msg: '', lane: 'good', to: 's', t: 6, t2: 7, tone: 'green' },
            { note: 'queue never builds up → too optimistic', lane: 'bad', t: 5.5 },
            { note: 'real arrival pattern → real queues', lane: 'good', t: 7.2 },
          ],
        },
      },
    },
    {
      short: 'Amplification',
      tag: 'problem',
      title: 'One slow call slows the whole page',
      body: [
        'Backend services are often called many times to serve one end-user request. Even in parallel, the user waits for the <b>slowest</b> call.',
        'So if a request needs several backend calls, the chance of hitting a slow one grows — and a larger share of end-user requests become slow. This is <span class="term">tail latency amplification</span>.',
      ],
      metrics: { mean: null, p50: null, p95: null, p99: 487 },
      bad: ['p99'],
      scene: {
        nodes: {
          user: { kind: 'user', x: 0, y: 15, label: 'End user', sub: 'waits 487 ms' },
          web: { kind: 'app', x: 9, y: 15, label: 'Web app' },
          b1: { kind: 'server', x: 21, y: 0, size: 'sm', label: 'Backend 1', sub: '92 ms' },
          b2: { kind: 'server', x: 21, y: 5, size: 'sm', label: 'Backend 2', sub: '76 ms' },
          b3: { kind: 'server', x: 21, y: 10, size: 'sm', label: 'Backend 3', sub: '103 ms' },
          b4: { kind: 'server', x: 21, y: 15, size: 'sm', label: 'Backend 4', sub: '143 ms' },
          b5: { kind: 'server', x: 21, y: 20, size: 'sm', label: 'Backend 5', sub: '86 ms' },
          b6: { kind: 'server', x: 21, y: 25, size: 'sm', label: 'Backend 6', sub: '487 ms', state: 'hot' },
          b7: { kind: 'server', x: 21, y: 30, size: 'sm', label: 'Backend 7', sub: '133 ms' },
        },
        links: Object.fromEntries([['u', { from: 'user', to: 'web' }], ...[1, 2, 3, 4, 5, 7].map((i) => [`l${i}`, { from: 'web', to: `b${i}` }]), ['l6', { from: 'web', to: 'b6', tone: 'red' }]]),
        flows: [{ link: 'u', kind: 'req', bounce: true, rate: 0.5 }, ...[1, 2, 3, 4, 5, 7].map((i) => ({ link: `l${i}`, kind: 'req', bounce: true, rate: 0.7 })), { link: 'l6', kind: 'slow', rate: 0.5 }],
      },
    },
    {
      short: 'In practice',
      tag: 'technique',
      title: 'Computing percentiles in practice',
      body: [
        'For dashboards, keep a <b>rolling window</b> (say the last 10 minutes) and recompute median and percentiles every minute.',
        'Naïvely: keep every response time and sort the list each minute. Cheaper approximations exist: <span class="term">forward decay</span>, <span class="term">t-digest</span>, <span class="term">HdrHistogram</span>.',
      ],
      callout: { kind: 'warn', text: 'Averaging percentiles (across time or machines) is mathematically meaningless. To aggregate, add the histograms.' },
      metrics: {},
      scene: {
        nodes: {
          m1: { kind: 'server', x: 0, y: 0, label: 'Machine A', sub: 'histogram' },
          m2: { kind: 'server', x: 0, y: 9, label: 'Machine B', sub: 'histogram' },
          sum: { kind: 'chart', x: 12, y: 4.5, label: 'Σ histograms', tags: [{ text: 'then take p99 ✓', tone: 'green' }] },
          bad: { kind: 'chart', x: 24, y: 4.5, label: 'avg(p99 A, p99 B)', state: 'hot', tags: [{ text: 'meaningless ✕', tone: 'red' }] },
        },
        links: { a: { from: 'm1', to: 'sum' }, b: { from: 'm2', to: 'sum' } },
        flows: [{ link: 'a', kind: 'event', rate: 0.7 }, { link: 'b', kind: 'event', rate: 0.7 }],
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: describing performance',
      body: ['Report response times as percentiles, measured at the client, aggregated with histograms. Watch the tail — especially when one request fans out to many backends.'],
      compare: {
        head: ['Metric', 'Tells you', 'Watch out'],
        rows: [
          ['Mean', 'Total work / n', 'Not what any user felt'],
          ['p50 (median)', 'Typical single request', 'Pages make many requests'],
          ['p95 / p99 / p999', 'How bad the outliers are', 'p9999 is costly and noisy'],
        ],
      },
      quiz: {
        q: 'p95 response time is 1.5 s. What does that mean?',
        options: ['The average request takes 1.5 s', '95 of 100 requests finish in under 1.5 s; 5 take 1.5 s or more', '95% of the time the service is up'],
        answer: 1,
        explain: 'A percentile is a threshold on the sorted distribution: 95% of requests are faster than the p95 value.',
      },
      metrics: { mean: 146, p50: 48, p95: 420, p99: 1500 },
      scene: { groups: sample({ 10: 'p50', 18: 'p95', 19: 'p99' }, 'Sort, then read off the percentiles') },
    },
  ],
};

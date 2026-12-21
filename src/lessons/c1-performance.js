// Chapter 1 · Scalability: Describing performance (pp. 11–15, Figures 1-4, 1-5)
// 20 sorted times. Median is the book’s 200 ms example: 10 under 200 ms, 10 over.
// Worked sample: nearest-rank p95 is item 19. Figure 1-4 uses a different sample.
const RT = [60, 60, 80, 100, 120, 140, 150, 170, 180, 190, 210, 220, 240, 260, 280, 320, 400, 520, 800, 1500];
const sample = (marks, note) => {
  const cells = RT.map((v, i) => ({ t: String(v), tone: v >= 400 ? 'red' : v >= 100 ? 'amber' : 'green', sub: marks[i], mark: marks[i] ? 'new' : undefined }));
  return {
    first: { x: 0, y: 1, cw: 2.7, label: 'Ranks 1–10 · fastest first (ms)', cells: cells.slice(0, 10) },
    last: { x: 0, y: 6, cw: 2.7, label: 'Ranks 11–20 (ms)', cells: cells.slice(10), note },
  };
};

const shown = { mean: 300, p50: 200, p95: 800, p99: 1500 };

export default {
  id: 'c1-performance',
  chapter: 1,
  order: 4,
  title: 'Scalability: Describing Performance (Percentiles)',
  summary: 'Averages hide slow requests. Read a response-time distribution, then check whether the service meets its targets.',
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
    { text: 'Two questions when load grows, and throughput versus response time', step: 1 },
    { text: 'Latency is the wait. Response time is what the client sees', step: 2 },
    { text: 'Why the mean is a poor typical value, and what a percentile says', step: 4 },
    { text: 'High percentiles, and how an SLO or SLA uses them', step: 6 },
    { text: 'Queueing, head-of-line blocking, and load tests that do not wait', step: 7 },
    { text: 'One slow backend call sets the time for the whole user request', step: 9 },
  ],
  steps: [
    {
      short: 'Two questions',
      tag: 'setup',
      title: 'What happens when load grows?',
      body: [
        'Once you can describe the load, look at growth in two ways. Keep the resources fixed (CPU, memory, network) and increase a load parameter: how does performance change? Or, if you want performance unchanged, how much do you have to increase the resources?',
        'Both questions need performance numbers. In a batch system such as Hadoop, we usually care about <span class="term">throughput</span>: how many records we can process per second, or the total time to run a job on a dataset of a certain size.',
        'In an online system, <span class="term">response time</span> usually matters more. That is the time between a client sending a request and receiving a response.',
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
      title: 'Latency is not response time',
      body: [
        'A request spends time in transit, waits in a queue, runs on the server and travels back. The client measures that whole interval as <span class="term">response time</span>.',
        'In this book, <span class="term">latency</span> means the wait before processing starts. The work itself takes <span class="term">service time</span>. Check which interval a dashboard measures before comparing numbers.',
      ],
      metrics: {},
      scene: {
        timeline: {
          w: 36, span: [0, 10], axis: 'one request',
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
        'Repeat the same request and you still get a slightly different response time each time. In a system handling a variety of requests, response time varies a lot. Treat it as a <b>distribution</b> you can measure, not as one number.',
        'Most requests are reasonably fast. Occasional outliers take much longer. Some outliers are just more expensive, because they process more data.',
        'You also get variation when every request should take the same time. A context switch to a background process, a lost packet and a TCP retransmission, a garbage-collection pause, a page fault that reads from disk, or mechanical vibration in the server rack can all add delay.',
      ],
      metrics: { mean: null, p50: null, p95: null, p99: null },
      scene: { groups: sample({}, 'Most are fast. A few take much longer.') },
    },
    {
      short: 'Mean vs median',
      tag: 'technique',
      title: 'The mean hides what users waited',
      body: [
        'Add all 20 times and divide by 20: the <b>mean</b> is 300 ms. Yet 15 requests were faster. A few long waits pulled the average up.',
        'To find the <span class="term">median</span> (p50), sort the sample and look in the middle. With 20 requests, average positions 10 and 11: <b>(190 + 210) / 2 = 200 ms</b>.',
        'That describes a typical request, not a typical page. A page may need many requests to finish.',
      ],
      callout: { kind: 'warn', text: 'Try replacing the slowest request with a 10-second timeout. The mean jumps, but the two middle values stay put.' },
      metrics: { mean: 300, p50: 200, p95: null, p99: null },
      bad: ['mean'],
      scene: { groups: sample({ 9: '#10', 10: '#11' }, 'Median = (190 + 210) / 2 = 200 ms.') },
    },
    {
      short: 'High percentiles',
      tag: 'technique',
      title: 'Higher percentiles show the outliers',
      body: [
        'How slow are the slowest requests? Use a high <span class="term">percentile</span>, such as p95, p99 or p99.9 (also written p999).',
        'For this example and the workbook, use <b>nearest rank</b> for the tail: multiply the fraction by the sample size and round the position up, counting from 1. For p95, 0.95 × 20 = 19. Request 19 took <b>800 ms</b>.',
        'For p99, round 19.8 up to 20: <b>1,500 ms</b>. With only 20 samples, p99 is just the maximum. The book’s separate 100-request illustration uses 1.5 s as a p95 threshold.',
      ],
      metrics: { ...shown },
      scene: { groups: sample({ 18: 'p95', 19: 'p99' }, '19 of 20 requests took 800 ms or less.') },
    },
    {
      short: 'Why the tail',
      tag: 'insight',
      title: 'Why the tail matters',
      body: [
        'Slow requests may come from frequent customers with long order histories. Amazon tracked p99.9 for internal services but judged p99.99 too costly to optimize. That trade-off depends on who is waiting.',
        'A <span class="term">service level objective (SLO)</span> is a target. A <span class="term">service level agreement (SLA)</span> can attach consequences, such as refunds, to missing a target.',
        'The book’s example counts a period as up only if <b>p50 &lt; 200 ms and p99 &lt; 1 s</b>. Our sample misses both: 200 ms equals the first limit and 1,500 ms exceeds the second. One sample cannot establish 99.9% uptime over the whole agreement period.',
      ],
      metrics: { ...shown },
      bad: ['p50', 'p99'],
      scene: {
        nodes: {
          sla: { kind: 'file', icon: 'Handshake', tone: 'teal', x: 0, y: 4, size: 'lg', label: 'Example SLA', sub: 'p50 < 200 ms · p99 < 1 s · 99.9% up' },
          vip: { kind: 'user', icon: 'ShoppingCart', tone: 'amber', x: 16, y: 4, label: 'Valuable customer', sub: 'many purchases, often the slow requests', state: 'hot' },
        },
        notes: [{ x: 16, y: 11, w: 16, text: 'Amazon: +100 ms response time, sales down 1%.', tone: 'red' }],
      },
    },
    {
      short: 'Queueing',
      tag: 'problem',
      title: 'Queueing and head-of-line blocking',
      body: [
        'Queueing delay is often a large part of response time at high percentiles. A server can process only a small number of things at once, limited for example by its CPU cores, so a few slow requests hold up the ones behind them. That effect is called <span class="term">head-of-line blocking</span>.',
        'The later request may be fast to process on the server. The client still sees a slow response, because it waited for the earlier request to finish. Because of this, measure response times on the <b>client side</b>.',
      ],
      metrics: { ...shown },
      scene: {
        timeline: {
          w: 36, span: [0, 10], axis: 'one CPU core',
          lanes: [{ id: 's', label: 'Server core', kind: 'cpu' }, { id: 'a', label: 'Request A', kind: 'client' }, { id: 'b', label: 'Request B', kind: 'client' }],
          items: [
            { bar: 'slow request', lane: 's', t: 0, t2: 6, tone: 'red' },
            { bar: 'A runs', lane: 's', t: 6, t2: 7, tone: 'green' },
            { bar: 'B runs', lane: 's', t: 7, t2: 8, tone: 'green' },
            { bar: 'waiting', lane: 'a', t: 0.5, t2: 6, tone: 'amber' },
            { bar: 'waiting', lane: 'b', t: 1, t2: 7, tone: 'amber' },
            { note: 'fast work, long wait', lane: 'a', t: 8.2 },
          ],
        },
      },
    },
    {
      short: 'Load testing',
      tag: 'tradeoff',
      title: 'Load tests must not wait for the reply',
      body: [
        'When you generate load to test scalability, the client needs to keep sending requests independently of the response time.',
        'If the client waits for the previous request to finish before sending the next one, the queues in the test stay shorter than they would be in reality. That skews the measurements.',
      ],
      metrics: { ...shown },
      scene: {
        timeline: {
          w: 36, span: [0, 10],
          lanes: [{ id: 'bad', label: 'Waits for reply', kind: 'client', tone: 'red' }, { id: 's', label: 'Server', kind: 'server' }, { id: 'good', label: 'Sends on its own', kind: 'client', tone: 'green' }],
          items: [
            { msg: '', lane: 'bad', to: 's', t: 0, t2: 1, tone: 'red' }, { msg: '', lane: 's', to: 'bad', t: 3, t2: 4, tone: 'red' }, { msg: '', lane: 'bad', to: 's', t: 4, t2: 5, tone: 'red' },
            { msg: '', lane: 'good', to: 's', t: 0, t2: 1, tone: 'green' }, { msg: '', lane: 'good', to: 's', t: 1.5, t2: 2.5, tone: 'green' }, { msg: '', lane: 'good', to: 's', t: 3, t2: 4, tone: 'green' }, { msg: '', lane: 'good', to: 's', t: 4.5, t2: 5.5, tone: 'green' }, { msg: '', lane: 'good', to: 's', t: 6, t2: 7, tone: 'green' },
            { note: 'queues stay too short', lane: 'bad', t: 6.2 },
            { note: 'arrivals do not slow down', lane: 'good', t: 8.2 },
          ],
        },
      },
    },
    {
      short: 'One slow call',
      tag: 'problem',
      title: 'One slow call slows the whole page',
      body: [
        'A page needs all seven results. Start all calls together and ignore other overhead. The wait is the <b>maximum</b> response time, not the sum.',
        'In Figure 1-5, six calls take 76–143 ms. Backend 6 takes <b>487 ms</b>, so speeding up any of the other six alone will not make this page faster.',
        'More required calls mean more chances to hit a slow one. If the calls are independent and each is fast with probability p, all seven are fast with probability p⁷.',
      ],
      metrics: { ...shown },
      scene: {
        nodes: {
          user: { kind: 'user', x: 0, y: 6, label: 'End user', sub: 'waits 487 ms' },
          web: { kind: 'app', x: 10, y: 6, label: 'Web app' },
          b6: { kind: 'server', x: 22, y: 1, label: 'Backend 6', sub: '487 ms', state: 'hot' },
          fast: { kind: 'server', x: 22, y: 8, label: 'Other 6 backends', sub: '76–143 ms' },
        },
        links: {
          u: { from: 'user', to: 'web' },
          slow: { from: 'web', to: 'b6', tone: 'red' },
          rest: { from: 'web', to: 'fast' },
        },
        flows: [
          { link: 'u', kind: 'req', bounce: true, rate: 0.5 },
          { link: 'slow', kind: 'slow', rate: 0.5 },
          { link: 'rest', kind: 'req', bounce: true, rate: 0.8 },
        ],
        notes: [{ x: 20, y: 13, w: 14, text: 'The page waits for the slowest call.', tone: 'red' }],
      },
    },
    {
      short: 'In practice',
      tag: 'technique',
      title: 'Computing percentiles in practice',
      body: [
        'To put percentiles on a dashboard, calculate them continuously. For example, keep a rolling window of response times from the last ten minutes. Every minute, compute the median and the other percentiles over that window, and plot them.',
        'The direct way is to keep every response time in the window and sort the list every minute. If that is too expensive, approximations can get a good percentile at low CPU and memory cost: forward decay, t-digest, or HdrHistogram.',
      ],
      callout: { kind: 'warn', text: 'Do not average p99s. Add counts from matching histogram buckets across servers, then find the percentile in the combined distribution.' },
      metrics: { ...shown },
      scene: {
        nodes: {
          m1: { kind: 'server', x: 0, y: 0, label: 'Machine A', sub: 'histogram' },
          m2: { kind: 'server', x: 0, y: 9, label: 'Machine B', sub: 'histogram' },
          sum: { kind: 'chart', x: 12, y: 4.5, label: 'Add histograms', tags: [{ text: 'then read p99', tone: 'green' }] },
          bad: { kind: 'chart', x: 24, y: 4.5, label: 'Average of p99s', state: 'hot', tags: [{ text: 'meaningless', tone: 'red' }] },
        },
        links: { a: { from: 'm1', to: 'sum' }, b: { from: 'm2', to: 'sum' } },
        flows: [{ link: 'a', kind: 'event', rate: 0.7 }, { link: 'b', kind: 'event', rate: 0.7 }],
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: describing performance',
      body: ['Report response time as percentiles, measured on the client, and aggregate by adding histograms. A page that calls several backends waits for the slowest call.'],
      compare: {
        head: ['Metric', 'What it says', 'Limit'],
        rows: [
          ['Mean', 'Sum of the times, divided by how many', 'Does not say how many users waited that long'],
          ['p50 (median)', 'Half of single requests are faster', 'Several requests on a page raise the chance of a slow one'],
          ['p95, p99, p999', 'How bad the outliers are', 'The 99.99th percentile is expensive and easily disturbed'],
        ],
      },
      quiz: {
        q: 'In this 20-request sample, nearest-rank p95 is 800 ms. What does that tell you?',
        options: ['The average request takes 800 ms', 'At least 19 of the 20 requests took 800 ms or less', 'The service is up 95% of the time'],
        answer: 1,
        explain: 'Rank 19 is 800 ms. Only the final request took longer. The mean is 300 ms, and the sample alone tells us nothing about uptime.',
      },
      metrics: { ...shown },
      scene: { groups: sample({ 18: 'p95', 19: 'p99' }, 'Median: 200 ms. Nearest-rank p95: 800 ms.') },
    },
  ],
};

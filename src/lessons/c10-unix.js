// Chapter 10 · Batch processing with Unix tools (pp. 377–385)
const cmd = (x, y, label, sub, extra = {}) => ({ kind: 'app', icon: 'Terminal', x, y, label, sub, ...extra });

export default {
  id: 'c10-unix',
  chapter: 10,
  order: 1,
  title: 'Batch Processing with Unix Tools',
  summary: 'Services, batch jobs and streams; then a five-command log analysis that shows why the Unix philosophy still matters.',
  minutes: 14,
  level: 'beginner',
  pages: '377–385',
  covers: ['Simple log analysis', 'The Unix philosophy'],
  legend: ['req', 'res', 'event'],
  metrics: [
    { id: 'hits', label: 'Top URL hits', icon: 'ChartColumn' },
    { id: 'distinct', label: 'Rows kept (head -n)', icon: 'Hash' },
  ],
  goals: [
    { text: 'Services, batch jobs and stream processors are measured differently', step: 1 },
    { text: 'Read the awk | sort | uniq | sort | head pipeline step by step', step: 3 },
    { text: 'Sorting vs an in-memory hash table: when each wins', step: 5 },
    { text: 'Unix uniform interface and separation of logic from wiring', step: 7 },
    { text: 'Why immutable inputs make experimentation easy', step: 8 },
  ],
  steps: [
    {
      short: 'Three styles',
      tag: 'setup',
      title: 'Services, batch jobs and stream processors',
      body: [
        'One request for <code>/favicon.ico</code> creates three different jobs. Which one has a deadline measured in milliseconds?',
        'The <span class="term">service</span> returns the icon while the browser waits. Track response time and availability. A <span class="term">stream processor</span> can update a live traffic chart as each request arrives. Track how far the chart lags behind.',
        'A nightly <span class="term">batch job</span> reads a fixed set of logs and ranks yesterday’s URLs. Track throughput (records processed per second) and whether the report finishes before morning.',
      ],
      callout: { kind: 'book', text: 'Batch processing is older than programmable computers. Hollerith machines tabulated the 1890 US Census. IBM card sorters of the 1940s and 1950s look uncannily like MapReduce.' },
      scene: {
        nodes: {
          u: { kind: 'user', x: 0, y: 2, label: 'User waits' },
          svc: { kind: 'server', x: 11, y: 2, label: 'Service', sub: 'online', tags: [{ text: 'response time', tone: 'blue' }] },
          in: { kind: 'disk', x: 0, y: 11, label: 'Fixed input', sub: 'bounded' },
          job: { kind: 'batch', x: 11, y: 11, label: 'Batch job', sub: 'offline', tags: [{ text: 'throughput', tone: 'green' }] },
          out: { kind: 'file', x: 22, y: 11, label: 'Output' },
          ev: { kind: 'stream', x: 0, y: 19, label: 'Events', sub: 'as they happen' },
          sp: { kind: 'worker', x: 11, y: 19, label: 'Stream job', sub: 'nearline' },
          o2: { kind: 'file', x: 22, y: 19, label: 'Output' },
        },
        links: { a: { from: 'u', to: 'svc' }, b: { from: 'in', to: 'job' }, c: { from: 'job', to: 'out' }, d: { from: 'ev', to: 'sp' }, e: { from: 'sp', to: 'o2' } },
        flows: [{ link: 'a', kind: 'req', bounce: true, backKind: 'res' }, { link: 'b', kind: 'read', rate: 2 }, { link: 'd', kind: 'event', rate: 1 }],
      },
    },
    {
      short: 'A log line',
      tag: 'setup',
      title: 'One nginx access-log line',
      body: [
        'A web server appends one line each time it serves a request. nginx’s default format is <code>$remote_addr - $remote_user [$time_local] "$request" $status $body_bytes_sent "$http_referer" "$http_user_agent"</code>.',
        'The example records a successful request for <code>/css/typography.css</code> from <code>216.58.210.78</code>. The status is 200 and the response body is 3,377 bytes. A dash in the user field means nginx recorded no authenticated user.',
        'Why is the path field 7? Splitting on whitespace gives the IP, two dashes, two parts of the timestamp, then the method and path. A different log format can silently change the field number. Inspect a sample before counting.',
      ],
      scene: {
        nodes: { web: { kind: 'server', x: 0, y: 5, label: 'nginx' }, log: { kind: 'log', x: 10, y: 5, label: 'access.log', sub: 'append-only' } },
        groups: {
          line: { x: 16, y: 1, label: 'whitespace fields (awk $1, $2, …)', dir: 'col', cw: 16, cells: [
            { t: '$1  216.58.210.78', sub: 'remote_addr' },
            { t: '$4  [27/Feb/2015:17:55:11', sub: 'time_local' },
            { t: '$7  /css/typography.css', tone: 'amber', mark: 'hit', sub: 'requested URL' },
            { t: '$9  200', sub: 'status' },
            { t: '$10 3377', sub: 'bytes sent' },
          ] },
        },
        links: { w: { from: 'web', to: 'log' } },
        flows: [{ link: 'w', kind: 'write', rate: 2 }],
      },
    },
    {
      short: 'Pipeline',
      tag: 'technique',
      title: 'Top 5 pages in one line of shell',
      body: [
        '<code>cat /var/log/nginx/access.log | awk \'{print $7}\' | sort | uniq -c | sort -r -n | head -n 5</code>',
        '<code>awk</code> prints field 7, the requested URL. <code>sort</code> puts copies of the same URL on adjacent lines. <code>uniq -c</code> drops those repeated lines and prints a count for each distinct URL.',
        'The second <code>sort -r -n</code> orders the lines by that count, largest first. <code>head -n 5</code> keeps five lines and discards the rest.',
        'Change the key to <code>$1</code> to count client IPs. To count paths instead of full request targets, strip the query string first: <code>/shop?a=1</code> and <code>/shop?a=2</code> otherwise get separate counts.',
      ],
      callout: { kind: 'tip', text: 'Two sorts, two questions. Which requests belong together? Sort by URL. Which group is biggest? Sort by count. The example ranks /favicon.ico first with 4,189 hits, so check whether static assets belong in your report.' },
      metrics: { hits: 4189, distinct: 5 },
      scene: {
        nodes: {
          c: cmd(0, 5, 'cat'), a: cmd(9, 5, 'awk', '$7'), s1: cmd(18, 5, 'sort'),
          u: cmd(27, 5, 'uniq -c'), s2: cmd(36, 5, 'sort -rn'), h: cmd(36, 15, 'head -5'),
        },
        groups: {
          res: { x: 4, y: 12, label: 'output', dir: 'col', cw: 22, cells: ['4189 /favicon.ico', '3631 /2013/05/24/improving-security…', '2124 /2012/12/05/schema-evolution…', '1369 /', '915 /css/typography.css'] },
        },
        links: { l1: { from: 'c', to: 'a' }, l2: { from: 'a', to: 's1' }, l3: { from: 's1', to: 'u' }, l4: { from: 'u', to: 's2' }, l5: { from: 's2', to: 'h' }, l6: { from: 'h', to: 'res' } },
        flows: [{ link: 'l1', kind: 'event', rate: 2 }, { link: 'l2', kind: 'event', rate: 2 }, { link: 'l3', kind: 'event', rate: 2 }, { link: 'l4', kind: 'event', rate: 1 }, { link: 'l5', kind: 'event', rate: 1 }],
      },
    },
    {
      short: 'Custom program',
      tag: 'technique',
      title: 'The same job as a Ruby script',
      body: [
        'A small Ruby program does the same job. <code>counts</code> is a hash table whose counters start at 0. For each line, <code>line.split[6]</code> is the URL (Ruby arrays are zero-based, so index 6 is field 7).',
        'The script adds 1, sorts by count descending, and prints the top 5. It is less concise than the pipeline, and which you prefer is partly taste.',
        'The important difference is not the syntax. It is the <b>execution flow</b>, and that shows up when the log is large.',
      ],
      scene: {
        nodes: { log: { kind: 'log', x: 0, y: 6, label: 'access.log' }, rb: { kind: 'app', x: 11, y: 6, label: 'Ruby script', sub: 'one process' }, top: { kind: 'chart', x: 32, y: 6, label: 'Top 5' } },
        groups: { h: { x: 17, y: 2, label: 'counts (in memory)', dir: 'col', cw: 11, cells: ['/favicon.ico → 4189', '/2013/05/24/… → 3631', '/ → 1369', '/css/… → 915'] } },
        links: { r: { from: 'log', to: 'rb' }, w: { from: 'rb', to: 'h' }, t: { from: 'h', to: 'top' } },
        flows: [{ link: 'r', kind: 'read', rate: 2 }, { link: 'w', kind: 'write', rate: 2 }],
      },
    },
    {
      short: 'Sort vs hash',
      tag: 'tradeoff',
      title: 'Sorting vs in-memory aggregation',
      body: [
        'A million requests for one URL need just one counter. Add a unique tracking parameter to every request and the same log now needs a million entries.',
        'The hash table’s <span class="term">working set</span> includes the distinct keys, counters and table overhead. If it fits in RAM, count in one pass and rank only the distinct entries.',
        'If it does not fit, GNU <code>sort</code> can sort chunks in memory, write them to temporary files and merge them sequentially. That trades extra disk space and I/O for bounded memory, much like merging SSTables.',
      ],
      scene: {
        nodes: {
          hash: { kind: 'memory', x: 0, y: 2, label: 'Hash table', sub: 'fits in RAM?', tags: [{ text: '≈1 GB ok', tone: 'green' }] },
          big: { kind: 'memory', x: 0, y: 13, label: 'Too many URLs', sub: 'exceeds RAM', state: 'hot', tags: [{ text: 'out of memory', tone: 'red' }] },
          m: { kind: 'worker', icon: 'GitMerge', x: 30, y: 9, label: 'Merge', sub: 'sequential I/O' },
        },
        groups: {
          s1: { x: 12, y: 5, label: 'sorted segment 1', cells: ['/a', '/a', '/c'], tone: 'blue' },
          s2: { x: 12, y: 10, label: 'sorted segment 2', cells: ['/a', '/b', '/c'], tone: 'blue' },
          s3: { x: 12, y: 15, label: 'sorted segment 3', cells: ['/b', '/c', '/d'], tone: 'blue' },
        },
        links: { a: { from: 's1', to: 'm' }, b: { from: 's2', to: 'm' }, c: { from: 's3', to: 'm' } },
        flows: [{ link: 'a', kind: 'read', rate: 1 }, { link: 'b', kind: 'read', rate: 1 }, { link: 'c', kind: 'read', rate: 1 }],
      },
    },
    {
      short: 'Unix philosophy',
      tag: 'insight',
      title: 'Do one thing well, and expect to be composed',
      body: [
        'How would you count requests by country without changing <code>sort</code>? Insert a tool that reads IP addresses and writes one country code per line.',
        '<b>Do one thing well.</b> Let one program translate addresses, another sort, and another count adjacent matches. Keep diagnostics on stderr so they never become bogus country codes.',
        'The Unix philosophy also favors trying an early version, replacing awkward parts and automating repetitive work. Test the translator on a few known addresses before feeding it a day of logs.',
      ],
      scene: {
        nodes: {
          s: cmd(0, 6, 'sort', 'one thing well', { tags: [{ text: 'spills to disk', tone: 'teal' }, { text: 'multi-core', tone: 'teal' }] }),
          u: cmd(12, 6, 'uniq', 'one thing well'),
          x: cmd(24, 6, 'your tool', 'unknown consumer', { tone: 'green' }),
        },
        links: { a: { from: 's', to: 'u', label: 'pipe' }, b: { from: 'u', to: 'x', label: 'pipe' } },
        flows: [{ link: 'a', kind: 'event', rate: 2 }, { link: 'b', kind: 'event', rate: 2 }],
        notes: [{ x: 0, y: 13, w: 30, text: '“Screw in another segment when it becomes necessary to massage data in another way.” — McIlroy' }],
      },
    },
    {
      short: 'Interface/wiring',
      tag: 'technique',
      title: 'A uniform interface, and logic separated from wiring',
      body: [
        'A Unix <span class="term">file descriptor</span> is a handle a program uses for I/O. The same read and write calls work with files, pipes and TCP connections.',
        'A byte stream alone does not specify a record format. These tools agree that a newline ends a record. Field boundaries are a separate convention: <code>awk</code> splits on whitespace by default, so field 7 depends on this log format.',
        '<span class="term">Separation of logic and wiring</span> means the program reads stdin and writes stdout while the shell chooses the endpoints. A pipe buffers a small amount of data in memory. If the reader falls behind, the writer can block.',
        'Multiple inputs are harder to wire this way. A pipe alone does not open a network connection: use a tool such as netcat or have the program open its own socket.',
      ],
      callout: { kind: 'warn', text: 'Few programs compose like this. Even databases with the same data model often make it hard to get data out of one and into the other. The data gets balkanized.' },
      scene: {
        nodes: {
          f: { kind: 'file', x: 0, y: 2, label: 'File' },
          k: { kind: 'network', x: 0, y: 10, label: 'Socket' },
          prog: cmd(14, 6, 'program', 'stdin → stdout', { tone: 'green' }),
          scr: { kind: 'client', x: 28, y: 2, label: 'Terminal' },
          nxt: cmd(28, 10, 'next tool'),
          sh: { kind: 'ops', x: 14, y: 16, label: 'Shell user', sub: 'does the wiring' },
        },
        links: { a: { from: 'f', to: 'prog' }, b: { from: 'k', to: 'prog', dash: true }, c: { from: 'prog', to: 'scr', dash: true }, d: { from: 'prog', to: 'nxt' }, e: { from: 'sh', to: 'prog', dash: true } },
        flows: [{ link: 'a', kind: 'event', rate: 2 }, { link: 'd', kind: 'event', rate: 2 }],
      },
    },
    {
      short: 'Experiment',
      tag: 'insight',
      title: 'Transparency and experimentation',
      body: [
        'Unix commands normally treat their input files as <span class="term">immutable</span>. You can rerun them with different options as often as you like, and the input stays intact.',
        'You can end the pipeline at any stage, pipe into <code>less</code>, and check that the output has the shape you expect. You can also write one stage to a file and use that file as the input of the next stage. Later stages then restart without rerunning the whole pipeline.',
        'Next to a relational query optimizer these tools are blunt. They are still excellent for experimentation.',
        'Their biggest limit is that they run on a single machine. That is where Hadoop comes in.',
      ],
      scene: {
        nodes: {
          in: { kind: 'log', x: 0, y: 6, label: 'access.log', tags: [{ text: 'read-only', tone: 'green' }] },
          a: cmd(11, 6, 'awk'), s: cmd(21, 6, 'sort'),
          tmp: { kind: 'file', x: 21, y: 15, label: 'urls.txt', sub: 'checkpoint' },
          less: { kind: 'client', icon: 'Eye', x: 32, y: 6, label: 'less', sub: 'peek' },
        },
        links: { a1: { from: 'in', to: 'a' }, a2: { from: 'a', to: 's' }, a3: { from: 's', to: 'less' }, a4: { from: 's', to: 'tmp', dash: true } },
        flows: [{ link: 'a1', kind: 'read', rate: 2 }, { link: 'a3', kind: 'event', rate: 1 }],
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: small tools, big pipelines',
      body: ['A chain of simple tools, with immutable input, one byte-stream interface, and wiring done by the shell, analyzes a large log on one machine. The next lesson is the same pattern across thousands of machines. The pipe’s small buffer is not the same thing as writing each stage out to a file.'],
      compare: {
        head: ['', 'Unix pipeline (sort)', 'Custom program (hash)'],
        rows: [
          ['Aggregation', 'Sort, then count adjacent lines', 'Counter per URL in a hash table'],
          ['Memory need', 'Bounded: spills sorted chunks to disk', 'One entry per distinct URL'],
          ['Resource pressure', 'Temporary disk space and I/O', 'RAM for distinct keys'],
          ['Composability', 'Stages must agree on record format', 'Self-contained'],
        ],
      },
      quiz: {
        q: 'Why does the Unix pipeline keep working when the set of distinct URLs no longer fits in memory?',
        options: ['sort sorts chunks in memory, spills them to disk and merges them sequentially', 'uniq -c uses a compressed hash table', 'awk discards most of the URLs'],
        answer: 0,
        explain: 'GNU sort is an external mergesort: it writes sorted segments to disk and merges them, the same principle as SSTables. A hash table needs every distinct key in RAM.',
      },
      scene: {
        nodes: {
          c: cmd(0, 6, 'awk'), s1: cmd(9, 6, 'sort', 'external'), u: cmd(18, 6, 'uniq -c'), s2: cmd(27, 6, 'sort -rn'), h: cmd(36, 6, 'head'),
          d: { kind: 'disk', x: 9, y: 15, label: 'spill files' },
        },
        links: { l1: { from: 'c', to: 's1' }, l2: { from: 's1', to: 'u' }, l3: { from: 'u', to: 's2' }, l4: { from: 's2', to: 'h' }, sp: { from: 's1', to: 'd', heads: 'both', dash: true } },
        flows: [{ link: 'l1', kind: 'event', rate: 2 }, { link: 'l2', kind: 'event', rate: 2 }, { link: 'sp', kind: 'write', rate: 1 }],
      },
    },
  ],
};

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
        'A <span class="term">service</span> (online system) waits for a request and answers as fast as it can; <b>response time</b> and availability matter most.',
        'A <span class="term">batch processing</span> system (offline) takes a large, fixed input, runs a job for minutes to days, and produces output. Nobody waits on it, so jobs are often scheduled (say, daily) and judged by <b>throughput</b>.',
        '<span class="term">Stream processing</span> (near-real-time) sits between them: it consumes inputs like a batch job, but handles events shortly after they happen. That is Chapter 11.',
      ],
      callout: { kind: 'book', text: 'Batch processing is old: Hollerith tabulators in the 1890 US Census, and IBM card sorters in the 1940s–50s look uncannily like MapReduce.' },
      scene: {
        nodes: {
          u: { kind: 'user', x: 0, y: 2, label: 'User waits' },
          svc: { kind: 'server', x: 11, y: 2, label: 'Service', sub: 'online', tags: [{ text: 'response time', tone: 'blue' }] },
          in: { kind: 'disk', x: 0, y: 11, label: 'Fixed input', sub: 'bounded' },
          job: { kind: 'batch', x: 11, y: 11, label: 'Batch job', sub: 'offline', tags: [{ text: 'throughput', tone: 'green' }] },
          out: { kind: 'file', x: 22, y: 11, label: 'Output' },
          ev: { kind: 'stream', x: 0, y: 19, label: 'Events', sub: 'never-ending' },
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
        'A web server appends a line per request. In nginx’s default format the fields are <code>$remote_addr - $remote_user [$time_local] "$request" $status $body_bytes_sent "$http_referer" "$http_user_agent"</code>.',
        'The book’s example: on 27 Feb 2015 at 17:55:11 UTC, client <code>216.58.210.78</code> (not authenticated, so <code>-</code>) fetched <code>/css/typography.css</code>, got status 200 and 3377 bytes, embedded in martin.kleppmann.com, using Chrome 40.',
      ],
      scene: {
        nodes: { web: { kind: 'server', x: 0, y: 5, label: 'nginx' }, log: { kind: 'log', x: 10, y: 5, label: 'access.log', sub: 'append-only' } },
        groups: {
          line: { x: 16, y: 1, label: 'fields of one line (awk numbers them by whitespace)', dir: 'col', cw: 14, cells: [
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
        '<code>cat access.log | awk \'{print $7}\' | sort | uniq -c | sort -r -n | head -n 5</code>',
        '<code>awk</code> keeps field 7 (the URL). <code>sort</code> makes identical URLs adjacent. <code>uniq -c</code> collapses adjacent duplicates and counts them. <code>sort -r -n</code> ranks by count, largest first. <code>head</code> keeps 5.',
        'It chews through gigabytes in seconds and is easy to tweak: <code>\'$7 !~ /\\.css$/ {print $7}\'</code> skips CSS; <code>{print $1}</code> counts client IPs instead.',
      ],
      callout: { kind: 'tip', text: 'Many analyses take minutes with awk, sed, grep, sort, uniq and xargs — and run surprisingly fast.' },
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
        'You could instead write a small program: keep a hash table <code>counts</code> (default 0), take <code>line.split[6]</code> as the URL, increment its counter, then sort by count descending and print the top 5.',
        'It is less concise but readable; preferring one is partly taste. The real difference is not syntax but <b>execution flow</b> — visible once the input is large.',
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
        'The Ruby script’s <span class="term">working set</span> (memory it needs random access to) grows only with the number of <b>distinct</b> URLs: a million hits on one URL still cost one entry. For most small and mid-sized sites, that fits in ~1 GB — fine even on a laptop.',
        'If the working set exceeds memory, sorting wins: sort chunks in memory, write them as segment files, then merge — the same idea as SSTables and LSM-trees. Mergesort’s sequential access suits disks.',
        'GNU <code>sort</code> spills to disk automatically and parallelizes across cores, so the pipeline scales; the bottleneck becomes reading the input from disk.',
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
        'Doug McIlroy (1964) wanted to connect programs “like [a] garden hose”. The 1978 <span class="term">Unix philosophy</span>: (1) make each program do one thing well; (2) expect output to become input to an unknown program — no clutter, no binary formats, no interactive input; (3) try software early, within weeks, and throw away clumsy parts; (4) build tools rather than use unskilled help.',
        'Automation, rapid prototyping, incremental iteration — it sounds like today’s Agile and DevOps. <code>sort</code> is the example: a better sort than most standard libraries, yet nearly useless alone. Its authors resisted adding <code>uniq</code> as a feature.',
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
        '<span class="term">Uniform interface</span>: everything is a file descriptor — an ordered sequence of bytes. Files, pipes, sockets, <code>/dev/audio</code> all plug together. By convention it is ASCII text with <code>\\n</code>-separated records (0x1E, the ASCII record separator, would arguably be better). Field parsing is vaguer: whitespace, tabs, CSV… and <code>{print $7}</code> is not very readable.',
        '<span class="term">Separation of logic and wiring</span>: programs read stdin and write stdout; the shell decides where they connect (loose coupling, late binding, inversion of control). Pipes use a small in-memory buffer, never writing the whole stream to disk. Limits: multiple inputs/outputs are tricky, and you can’t pipe into a network connection.',
      ],
      callout: { kind: 'warn', text: 'Few programs compose like this today: databases with the same data model rarely make it easy to move data between them — data gets balkanized.' },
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
        '<span class="term">Immutable inputs</span>: run commands as often as you like with different options without damaging the input.',
        'End the pipeline anywhere and pipe into <code>less</code> to inspect it. Write one stage’s output to a file and restart later stages without rerunning the whole pipeline.',
        'Blunt next to a query optimizer, but superb for experimentation. The biggest limitation: Unix tools run on <b>one machine</b> — which is where Hadoop comes in.',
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
      body: ['A chain of simple, composable tools — with immutable input, a uniform interface and shell-controlled wiring — handles large log analysis on one machine. Next: the same ideas across thousands of machines.'],
      compare: {
        head: ['', 'Unix pipeline (sort)', 'Custom program (hash)'],
        rows: [
          ['Aggregation', 'Sort, then count adjacent lines', 'Counter per URL in a hash table'],
          ['Memory need', 'Bounded: spills sorted chunks to disk', 'One entry per distinct URL'],
          ['Breaks when', 'Disk read rate is the bottleneck', 'Distinct URLs exceed RAM'],
          ['Composability', 'stdin/stdout, any order', 'Self-contained'],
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

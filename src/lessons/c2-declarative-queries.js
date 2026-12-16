// Chapter 2 · Declarative vs. imperative queries, the web parallel, and MongoDB's MapReduce (pp. 42–48)
export default {
  id: 'c2-declarative-queries',
  chapter: 2,
  order: 3,
  title: 'Declarative Queries: SQL, CSS, and MapReduce',
  summary: 'Why "what you want" beats "how to get it" — from SQL and relational algebra to CSS selectors and MongoDB’s MapReduce.',
  minutes: 13,
  level: 'intermediate',
  pages: '42–48',
  covers: ['Declarative queries on the web', 'MapReduce querying'],
  legend: ['req', 'read'],
  metrics: [
    { id: 'loc', label: 'Lines of code', icon: 'Code' },
    { id: 'rewrites', label: 'Rewrites needed on a DB change', icon: 'RefreshCw' },
  ],
  goals: [
    { text: 'Imperative vs. declarative: looping code vs. relational algebra and SQL', step: 1 },
    { text: 'Why declarative hides engine details and enables optimization', step: 2 },
    { text: 'CSS/XSL vs. manual DOM code: the same idea in a browser', step: 4 },
    { text: 'Why declarative languages parallelize better', step: 5 },
    { text: 'MongoDB’s MapReduce sits between imperative and declarative', step: 6 },
  ],
  steps: [
    {
      short: 'Sharks',
      tag: 'setup',
      title: 'Finding sharks: imperative vs. declarative',
      body: [
        'Many languages are <span class="term">imperative</span>: they tell the computer to perform operations in order. To return only the sharks from a list of animals, you loop, check a condition, and push matches — stepping through line by line.',
        'In <b>relational algebra</b> you instead write <code>σ<sub>family="Sharks"</sub>(animals)</code> — σ is the selection operator. SQL follows that closely: <code>SELECT * FROM animals WHERE family = \'Sharks\'</code>. A <span class="term">declarative</span> query specifies the <i>pattern</i> of the result — conditions, sorting, grouping — not the steps to get there.',
      ],
      metrics: { loc: 9, rewrites: null },
      scene: {
        nodes: {
          imp: { kind: 'app', icon: 'Code', x: 2, y: 6, label: 'Imperative', sub: 'for-loop, if, push()', tone: 'gray', size: 'lg' },
          dec: { kind: 'db', icon: 'Terminal', x: 24, y: 6, label: 'Declarative', sub: 'SELECT … WHERE …', tone: 'blue', size: 'lg' },
        },
        links: { a: { from: 'imp', to: 'dec', label: 'same result', dash: true, heads: 'both' } },
      },
    },
    {
      short: 'Why it wins',
      tag: 'insight',
      title: 'Declarative hides the engine — and lets it improve',
      body: [
        'A declarative language is typically more concise and easier to work with. More importantly, it <b>hides implementation details</b> of the database engine, so the system can improve performance without any change to queries.',
        'Example: if the database reclaims disk space behind the scenes, record order may change. SQL makes no ordering guarantee, so it is fine with that. Imperative code that happens to rely on order could break — and the database can never be sure whether it does. SQL’s more limited functionality gives the optimizer room to work.',
      ],
      callout: { kind: 'book', text: 'The fact that SQL does less gives the database much more room for automatic optimizations.' },
      metrics: { rewrites: 0 },
      good: ['rewrites'],
      scene: {
        nodes: {
          db: { kind: 'db', x: 10, y: 1, label: 'Database engine', state: 'focus' },
          before: { kind: 'disk', x: 0, y: 11, label: 'Storage layout A' },
          after: { kind: 'disk', x: 20, y: 11, label: 'Storage layout B', sub: 'reclaimed space' },
          q: { kind: 'app', x: 34, y: 6, label: 'Same SQL query', sub: 'no rewrite needed', tone: 'blue' },
        },
        links: { a: { from: 'db', to: 'before', dash: true }, b: { from: 'db', to: 'after' }, c: { from: 'q', to: 'db' } },
      },
    },
    {
      short: 'CSS parallel',
      tag: 'case',
      title: 'Declarative queries on the web: CSS and XSL',
      body: [
        'Say a navigation list marks the current page with <code>class="selected"</code>, and you want that page’s title highlighted blue. In <b>CSS</b>: <code>li.selected &gt; p { background-color: blue; }</code> — declaring the pattern "a &lt;p&gt; whose direct parent is a &lt;li&gt; with class selected".',
        '<b>XSL</b> expresses the same with an XPath template matching <code>li[@class=\'selected\']/p</code>. Both CSS and XSL are declarative languages for document styling, just like SQL is for data.',
      ],
      scene: {
        groups: {
          nav: { x: 2, y: 1, label: '<ul> navigation', dir: 'col', cw: 20, tone: 'blue', cells: [{ t: '<li class="selected"><p>Sharks</p></li>', mark: 'hit' }, { t: '<li><p>Whales</p></li>' }] },
        },
        nodes: {
          rule: { kind: 'app', icon: 'Code', x: 28, y: 5, label: 'li.selected > p', sub: 'CSS selector', tone: 'teal' },
        },
        links: { a: { from: 'rule', to: 'nav.0' } },
      },
    },
    {
      short: 'DOM nightmare',
      tag: 'tradeoff',
      title: 'The imperative alternative: manual DOM code',
      body: [
        'Done imperatively with the DOM API, you’d loop over every <code>&lt;li&gt;</code>, check its class, loop over its children, find the <code>&lt;p&gt;</code>, and set a style attribute — longer, harder to read, and broken in two ways: if the <code>selected</code> class is later removed, the blue stays until the page reloads (CSS removes it automatically); and if a faster DOM API appears, you must rewrite the code, whereas browser vendors can speed up CSS/XPath without breaking compatibility.',
      ],
      callout: { kind: 'warn', text: 'The same two failure modes apply to imperative database query APIs like IMS and CODASYL.' },
      metrics: { loc: 12, rewrites: 2 },
      bad: ['loc', 'rewrites'],
      scene: {
        nodes: {
          loop: { kind: 'app', icon: 'RefreshCw', x: 4, y: 6, label: 'getElementsByTagName', sub: 'manual loop + checks', state: 'hot', tone: 'red' },
          bug1: { kind: 'app', icon: 'Bug', x: 22, y: 1, label: 'Stale highlight', sub: 'class removed, style stays' },
          bug2: { kind: 'app', icon: 'Wrench', x: 22, y: 11, label: 'Manual rewrite', sub: 'needed for a new API' },
        },
        links: { a: { from: 'loop', to: 'bug1' }, b: { from: 'loop', to: 'bug2' } },
      },
    },
    {
      short: 'Parallel',
      tag: 'insight',
      title: 'Declarative languages parallelize better',
      body: [
        'CPUs now get faster mainly by adding <b>cores</b>, not clock speed. Imperative code specifies an order of operations and is hard to parallelize across cores or machines.',
        'Declarative languages specify only the <b>pattern of the result</b>, not the algorithm — the database is free to use a parallel implementation if it chooses. This matters a great deal for Chapter 10’s batch processing.',
      ],
      scene: {
        nodes: {
          imp: { kind: 'app', x: 2, y: 6, label: 'Imperative loop', sub: 'one core, in order', tone: 'gray' },
          dec: { kind: 'db', x: 20, y: 1, label: 'SELECT …', sub: 'pattern only', tone: 'blue' },
          c1: { kind: 'cpu', x: 34, y: 1, label: 'core 1', size: 'sm' },
          c2: { kind: 'cpu', x: 34, y: 7, label: 'core 2', size: 'sm' },
          c3: { kind: 'cpu', x: 34, y: 13, label: 'core 3', size: 'sm' },
        },
        links: { a: { from: 'dec', to: 'c1' }, b: { from: 'dec', to: 'c2' }, c: { from: 'dec', to: 'c3' } },
        flows: [{ link: 'a', kind: 'req', rate: 0.6 }, { link: 'b', kind: 'req', rate: 0.6 }, { link: 'c', kind: 'req', rate: 0.6 }],
      },
    },
    {
      short: 'MapReduce',
      tag: 'case',
      title: 'MapReduce querying: counting sharks per month',
      body: [
        '<span class="term">MapReduce</span> is a programming model for bulk processing across many machines, popularized by Google (full detail in Chapter 10). MongoDB and CouchDB support a limited form for read-only queries: it sits <b>between imperative and declarative</b> — the logic is code snippets, called repeatedly by the framework, based on functional <code>map</code> and <code>reduce</code>.',
        'In PostgreSQL: <code>SELECT date_trunc(\'month\', observation_timestamp), sum(num_animals) FROM observations WHERE family = \'Sharks\' GROUP BY 1</code>. MongoDB’s equivalent needs a <code>map</code> function (emits a year-month key and the animal count per matching document) and a <code>reduce</code> function (sums the values per key) — filtering can still be declarative via the <code>query</code> option.',
      ],
      callout: { kind: 'book', text: 'map and reduce must be pure functions: no extra DB queries, no side effects — so the database can run them anywhere, in any order, and retry on failure.' },
      metrics: { loc: 14 },
      bad: ['loc'],
      scene: {
        groups: {
          obs: { x: 0, y: 1, label: 'observations', dir: 'col', cw: 20, tone: 'blue', cells: ['Dec 25 1995 · Sharks · 3', 'Dec 12 1995 · Sharks · 4', 'Jan 2 1996 · Rays · 2'] },
        },
        nodes: {
          map: { kind: 'worker', icon: 'Split', x: 26, y: 2, label: 'map()', sub: 'emit(year-month, count)', tone: 'violet' },
          reduce: { kind: 'worker', icon: 'Merge', x: 26, y: 12, label: 'reduce()', sub: 'sum per key', tone: 'violet' },
        },
        links: { a: { from: 'obs.0', to: 'map' }, b: { from: 'obs.1', to: 'map' }, c: { from: 'map', to: 'reduce' } },
      },
    },
    {
      short: 'Aggregation',
      tag: 'solution',
      title: 'MongoDB added a declarative alternative: the aggregation pipeline',
      body: [
        'Writing two carefully coordinated JavaScript functions is often harder than one query, and a declarative language gives the optimizer more to work with. MongoDB 2.2 added the <span class="term">aggregation pipeline</span>: <code>db.observations.aggregate([{$match:{family:"Sharks"}}, {$group:{_id:{year:…, month:…}, totalAnimals:{$sum:"$numAnimals"}}}])</code>.',
        'Its expressiveness is similar to a subset of SQL, just with JSON syntax instead of SQL’s English-sentence style. <b>The moral:</b> a NoSQL system may find itself reinventing SQL, in disguise.',
      ],
      metrics: { loc: 10 },
      good: ['loc'],
      scene: {
        nodes: {
          m1: { kind: 'worker', x: 2, y: 6, label: '$match', sub: 'family: Sharks', tone: 'teal' },
          m2: { kind: 'worker', x: 16, y: 6, label: '$group', sub: 'by year, month', tone: 'teal' },
          out: { kind: 'table', x: 30, y: 6, label: 'monthlySharkReport', tone: 'blue' },
        },
        links: { a: { from: 'm1', to: 'm2' }, b: { from: 'm2', to: 'out' } },
        flows: [{ link: 'a', kind: 'req', rate: 0.7 }, { link: 'b', kind: 'req', rate: 0.7 }],
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: declarative wins, with one in-between',
      body: [
        'SQL, relational algebra, CSS and XSL all declare <i>what</i> you want; imperative code and manual DOM manipulation specify <i>how</i>, at the cost of fragility and poor parallelism.',
        'MapReduce sits in the middle: code snippets called by the framework, powerful but verbose — which is why MongoDB layered a declarative aggregation pipeline on top, converging back toward SQL-like expressiveness.',
      ],
      compare: {
        head: ['Approach', 'Style', 'Parallelizes?'],
        rows: [
          ['SQL / relational algebra', 'Declarative', 'Yes'],
          ['CSS / XSL', 'Declarative', 'n/a (styling)'],
          ['Imperative loop / DOM code', 'Imperative', 'Hard'],
          ['MongoDB MapReduce', 'In between', 'Yes, but low-level'],
          ['MongoDB aggregation pipeline', 'Declarative', 'Yes'],
        ],
      },
      quiz: {
        q: 'Why are MapReduce’s map and reduce functions required to be pure (no side effects, no extra queries)?',
        options: ['So the database can run them anywhere, in any order, and safely re-run them on failure', 'Because JavaScript cannot call library functions', 'Because MongoDB does not support indexes'],
        answer: 0,
        explain: 'Purity is what lets the processing framework distribute map and reduce calls across machines and retry failed ones without changing the result — the same property that lets declarative query optimizers reorder and parallelize work.',
      },
      scene: {
        nodes: {
          sql: { kind: 'db', x: 2, y: 2, label: 'SQL', tone: 'blue' },
          css: { kind: 'app', x: 2, y: 13, label: 'CSS/XSL', tone: 'teal' },
          mr: { kind: 'worker', x: 20, y: 7, label: 'MapReduce', sub: 'in between', tone: 'violet' },
          agg: { kind: 'db', x: 34, y: 7, label: 'Aggregation pipeline', tone: 'blue' },
        },
        links: { a: { from: 'mr', to: 'agg', label: 'MongoDB adds', dash: true } },
      },
    },
  ],
};

// Chapter 2 · Declarative vs. imperative queries, the web parallel, and MongoDB's MapReduce (pp. 42–48)
export default {
  id: 'c2-declarative-queries',
  chapter: 2,
  order: 3,
  title: 'Declarative Queries: SQL, CSS, and MapReduce',
  summary: 'Why a SQL result can change order, why an old highlight sticks, and how a monthly report can count the wrong thing.',
  minutes: 13,
  level: 'intermediate',
  pages: '42–48',
  covers: ['Declarative queries on the web', 'MapReduce querying'],
  legend: ['req', 'read'],
  metrics: [
    { id: 'loc', label: 'Lines in the example listing', icon: 'Code' },
    { id: 'rewrites', label: 'Code changes in this example', icon: 'RefreshCw' },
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
      title: 'The same sharks, but in a different order',
      body: [
        'You replace a loop with <b>SELECT * FROM animals WHERE family = \'Sharks\'</b>. The same animals come back, but the first one changes. Did the rewrite preserve what the caller needed?',
        'The <span class="term">imperative</span> loop visits the input list in order and appends each match. That procedure also preserves the relative order of the matches.',
        'The <span class="term">declarative</span> SQL query specifies which rows qualify, not how to find them or which one comes first. In relational algebra this filtering operation is called selection (σ). The optimizer can choose a scan or an index.',
      ],
      metrics: { loc: 9, rewrites: null },
      scene: {
        nodes: {
          imp: { kind: 'app', icon: 'Code', x: 2, y: 6, label: 'Imperative', sub: 'getSharks: 9 lines', tone: 'gray', size: 'lg' },
          dec: { kind: 'db', icon: 'Terminal', x: 24, y: 6, label: 'Declarative', sub: 'SELECT … WHERE family', tone: 'blue', size: 'lg' },
        },
        links: { a: { from: 'imp', to: 'dec', label: 'same sharks', dash: true, heads: 'both' } },
      },
    },
    {
      short: 'Why it wins',
      tag: 'insight',
      title: 'The engine can change underneath a query that names no order',
      body: [
        'Reclaiming disk space can move records. A new index can visit them in a different order. Both plans are valid because the query asks only for matching rows.',
        'If the page needs the newest observation first, say so: <b>ORDER BY observed_at DESC, id DESC</b>. Assuming non-null timestamps and unique IDs, the second column breaks ties. Sorting only by time leaves equal-time rows in an unspecified order.',
      ],
      callout: { kind: 'insight', text: 'ORDER BY constrains the result, not the procedure. The engine can use an ordered index or sort the matching rows.' },
      metrics: { rewrites: 0 },
      good: ['rewrites'],
      scene: {
        nodes: {
          db: { kind: 'db', x: 10, y: 1, label: 'Database engine', state: 'focus' },
          before: { kind: 'disk', x: 0, y: 11, label: 'Record order A' },
          after: { kind: 'disk', x: 20, y: 11, label: 'Record order B', sub: 'space reclaimed' },
          q: { kind: 'app', x: 34, y: 6, label: 'Same SQL query', sub: 'no rewrite', tone: 'blue' },
        },
        links: { a: { from: 'db', to: 'before', dash: true }, b: { from: 'db', to: 'after' }, c: { from: 'q', to: 'db' } },
      },
    },
    {
      short: 'CSS parallel',
      tag: 'case',
      title: 'The same split in a browser: CSS and XSL name a pattern',
      body: [
        'The advantages are not limited to databases. Take a website about animals in the ocean. The user is on the sharks page, so the navigation item is marked with class="selected".',
        'You want the title of the selected page — the p element directly inside that li — to have a blue background. CSS declares that pattern: li.selected > p { background-color: blue; }.',
        'The selector means every p element whose direct parent is an li with class selected. The Sharks title matches. The Whales title does not, because its parent li lacks class="selected".',
        'XSL can express the same styling. The XPath li[@class=\'selected\']/p is equivalent to the CSS selector. CSS and XSL are both declarative languages for specifying the styling of a document.',
      ],
      scene: {
        groups: {
          nav: { x: 2, y: 1, label: 'ocean-animals navigation', dir: 'col', cw: 22, tone: 'blue', cells: [{ t: '<li class="selected"><p>Sharks</p></li>', mark: 'hit' }, { t: '<li><p>Whales</p></li>' }] },
        },
        nodes: {
          rule: { kind: 'app', icon: 'Code', x: 28, y: 5, label: 'li.selected > p', sub: 'CSS, and the same XPath', tone: 'teal' },
        },
        links: { a: { from: 'rule', to: 'nav.0' } },
      },
    },
    {
      short: 'Stale style',
      tag: 'tradeoff',
      title: 'Imperative DOM code: twelve lines, and a highlight that sticks',
      body: [
        'The JavaScript loop finds the selected item in the browser’s document tree (DOM) and sets a blue background directly on its title. Switch from Sharks to Whales and run the loop again: it colours Whales but never clears Sharks.',
        'CSS describes which elements should match <b>now</b>. When Sharks loses the class, the browser stops applying that rule. The loop would need to undo its previous change explicitly.',
        'The browser can also improve how it matches a selector. By contrast, switching a hand-written loop to a different DOM lookup API requires changing the loop.',
      ],
      metrics: { loc: 12, rewrites: 1 },
      bad: ['loc', 'rewrites'],
      scene: {
        nodes: {
          loop: { kind: 'app', icon: 'RefreshCw', x: 2, y: 6, label: 'getElementsByTagName', sub: '12 lines, sets a style', state: 'hot', tone: 'red' },
          bug1: { kind: 'app', icon: 'Bug', x: 22, y: 1, label: 'Highlight sticks', sub: 'class gone, blue remains' },
          bug2: { kind: 'app', icon: 'Wrench', x: 22, y: 11, label: 'One rewrite', sub: 'a new DOM API' },
        },
        links: { a: { from: 'loop', to: 'bug1' }, b: { from: 'loop', to: 'bug2' } },
      },
    },
    {
      short: 'Parallel',
      tag: 'insight',
      title: 'A language that names no algorithm can run on many cores',
      body: [
        'Three workers can each filter a different part of the animals table. If the caller needs only the matching rows, the engine can combine the results as workers finish. If the caller requests a global order, the engine must also preserve or restore that order.',
        'Declarative queries allow parallel plans; they do not require them. On a small table, starting workers and combining their results can take longer than one scan.',
      ],
      scene: {
        nodes: {
          imp: { kind: 'app', x: 2, y: 6, label: 'Imperative loop', sub: 'instructions in order', tone: 'gray' },
          dec: { kind: 'db', x: 20, y: 1, label: 'SELECT …', sub: 'pattern of the result', tone: 'blue' },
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
      title: 'MapReduce: code snippets between imperative and declarative',
      body: [
        'Two December observations record 3 sharks and 4 sharks. The report needs <b>7 animals sighted</b>, not 2 observations. It cannot tell whether the same animal appeared twice.',
        'In SQL, filter to Sharks, group by the start of the calendar month with date_trunc(\'month\', observation_timestamp), then use <b>SUM(num_animals)</b>. Grouping by month number alone would merge different years.',
        'With <span class="term">MapReduce</span>, you provide functions; the framework distributes their work. In the historical MongoDB example the filter selects shark documents. For each match, <b>map</b> emits a year-month key and the animal count: (1995-12, 3) and (1995-12, 4).',
        'The framework groups values by key. <b>reduce</b> adds the values in each group. Partial sums can be added again, so splitting a group between workers does not change this total.',
      ],
      callout: { kind: 'warn', text: 'A pure function uses its inputs without extra queries or external side effects. Retrying it cannot write a second audit record. Purity alone does not make partial results safe to combine: averaging two averages gives unequal groups the same weight. Carry a sum and a count instead.' },
      metrics: { loc: 14 },
      bad: ['loc'],
      scene: {
        groups: {
          obs: { x: 0, y: 1, label: 'observations', dir: 'col', cw: 20, tone: 'blue', cells: ['25 Dec 1995 · Sharks · 3', '12 Dec 1995 · Sharks · 4'] },
        },
        nodes: {
          map: { kind: 'worker', icon: 'Split', x: 26, y: 2, label: 'map()', sub: 'emit 1995-12, count', tone: 'violet' },
          reduce: { kind: 'worker', icon: 'Merge', x: 26, y: 12, label: 'reduce()', sub: '1995-12 → 7', tone: 'violet' },
        },
        links: { a: { from: 'obs.0', to: 'map' }, b: { from: 'obs.1', to: 'map' }, c: { from: 'map', to: 'reduce' } },
      },
    },
    {
      short: 'Aggregation',
      tag: 'solution',
      title: 'MongoDB 2.2: a declarative pipeline beside MapReduce',
      body: [
        'MongoDB’s <span class="term">aggregation pipeline</span> expresses the report in two stages. <b>$match</b> keeps shark observations. <b>$group</b> uses year and month together as the key and applies <b>$sum</b> to numAnimals. Use the same time zone in both reports so observations near midnight land in the same month.',
        'Named operations expose the filter and grouping keys to the optimizer. A pair of arbitrary JavaScript functions is harder to analyse.',
        'Distribution is a separate decision. A SQL engine can run a query on many machines with or without MapReduce.',
      ],
      metrics: { loc: 10 },
      good: ['loc'],
      scene: {
        nodes: {
          m1: { kind: 'worker', x: 2, y: 6, label: '$match', sub: 'family: Sharks', tone: 'teal' },
          m2: { kind: 'worker', x: 16, y: 6, label: '$group', sub: 'year, month, $sum', tone: 'teal' },
          out: { kind: 'table', x: 30, y: 6, label: 'monthly totals', tone: 'blue' },
        },
        links: { a: { from: 'm1', to: 'm2' }, b: { from: 'm2', to: 'out' } },
        flows: [{ link: 'a', kind: 'req', rate: 0.7 }, { link: 'b', kind: 'req', rate: 0.7 }],
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: name the pattern, or write the steps',
      body: [
        'SQL and relational algebra declare the pattern of the rows you want. CSS and XSL declare the pattern of the elements to style. Imperative code, including the DOM loop, states the order of operations.',
        'Check which guarantees matter. SQL needs an explicit order for stable results, and the DOM loop needs a way to clear old highlights.',
        'MapReduce sits between the two. The framework calls your map and reduce functions, and purity lets it place those calls anywhere and retry them. You still coordinate two functions.',
        'MongoDB 2.2 added the aggregation pipeline, which declares the shark-count query in a SQL-like way with JSON syntax. JavaScript inside a query is useful for advanced cases, and some SQL databases can be extended with JavaScript functions too. That feature is not unique to MapReduce.',
      ],
      compare: {
        head: ['Approach', 'Style', 'Parallel execution'],
        rows: [
          ['SQL / relational algebra', 'Declarative pattern', 'The engine may parallelize'],
          ['CSS / XSL', 'Declarative pattern', 'The browser applies the rule'],
          ['Loop / DOM code', 'Imperative steps', 'The order is hard to split'],
          ['MongoDB MapReduce', 'Functions the framework calls', 'Partial results must combine correctly'],
          ['Aggregation pipeline', 'Declarative, JSON syntax', 'Optimizer has more room'],
        ],
      },
      quiz: {
        q: 'Why are MapReduce’s map and reduce functions required to be pure (no side effects, no extra queries)?',
        options: ['So a worker can retry a computation without repeating an external action', 'Because JavaScript cannot call library functions', 'Because MongoDB does not support indexes'],
        answer: 0,
        explain: 'A retry can recompute a sum from the same inputs. An audit insert inside map could run twice. Purity protects against that side effect; combining partial results correctly also depends on the reduction itself.',
      },
      scene: {
        nodes: {
          sql: { kind: 'db', x: 2, y: 2, label: 'SQL', tone: 'blue' },
          css: { kind: 'app', x: 2, y: 13, label: 'CSS / XSL', tone: 'teal' },
          mr: { kind: 'worker', x: 20, y: 7, label: 'MapReduce', sub: 'pure functions', tone: 'violet' },
          agg: { kind: 'db', x: 34, y: 7, label: 'Aggregation pipeline', sub: 'MongoDB 2.2', tone: 'blue' },
        },
        links: { a: { from: 'mr', to: 'agg', label: 'declarative alternative', dash: true } },
      },
    },
  ],
};

// Chapter 3 · Data warehousing, star and snowflake schemas (pp. 89–93, Figures 3-8, 3-9)
export default {
  id: 'c3-warehouse',
  chapter: 3,
  order: 5,
  title: 'Data Warehousing, Stars and Snowflakes',
  summary: 'Why analytics moved to a separate database, how ETL feeds it, and the star/snowflake schemas most warehouses are built around.',
  minutes: 12,
  level: 'beginner',
  pages: '89–93',
  covers: ['Data warehousing', 'Stars and snowflakes'],
  legend: ['write', 'read'],
  metrics: [
    { id: 'size', label: 'Example history', icon: 'HardDrive' },
    { id: 'joins', label: 'Joins shown', icon: 'Share2' },
  ],
  goals: [
    { text: 'Why analysts get a separate copy of the data: the data warehouse', step: 1 },
    { text: 'ETL: extract, transform, load (Figure 3-8)', step: 2 },
    { text: 'OLTP and OLAP engines diverge under one SQL interface', step: 3 },
    { text: 'The star schema: a fact table surrounded by dimension tables', step: 4 },
    { text: 'The snowflake schema: normalizing dimensions further', step: 6 },
  ],
  steps: [
    {
      short: 'Many OLTP',
      tag: 'setup',
      title: 'An enterprise has many OLTP systems',
      body: [
        'Which stores ran out of stock during a promotion? You need sales and inventory history, but checkout and inventory run on separate databases.',
        'A historical scan competes with checkout for disk bandwidth and cache space. Even a read-only report can slow down a sale.',
        'Can you move the scan off the checkout system? First decide how fresh the report must be.',
      ],
      metrics: { size: null, joins: null },
      scene: {
        groups: {
          sys: { x: 0, y: 1, dir: 'row', cw: 6.5, label: 'Autonomous OLTP systems', cells: ['Sales DB', 'Inventory DB', 'Geo DB'] },
        },
        nodes: { guard: { kind: 'ops', x: 2, y: 9, label: 'DBAs guard them', icon: 'Shield' } },
      },
    },
    {
      short: 'ETL',
      tag: 'technique',
      title: 'Extract, Transform, Load into a data warehouse (Figure 3-8)',
      body: [
        'A <span class="term">data warehouse</span> is a separate database. Analysts query a copy rather than competing directly with checkout. Extracting that copy can still consume resources on the source.',
        'Getting data in is <span class="term">Extract-Transform-Load</span> (ETL), shown in Figure 3-8. Extract from each OLTP database, either by a periodic dump or by a continuous stream of updates.',
        'Transform: reconcile store IDs and time zones so sales and inventory refer to the same store and business day. Load the results and show the latest complete day on the report.',
      ],
      callout: { kind: 'book', text: 'A nightly load may be enough for yesterday’s report but too stale for a live stock alert. If a direct query is cheap and safe, a separate pipeline may not be worth maintaining.' },
      metrics: { size: null, joins: null },
      scene: {
        groups: {
          oltp: { x: 0, y: 0, dir: 'col', cw: 6.5, label: 'OLTP systems', cells: ['Sales DB', 'Inventory DB', 'Geo DB'] },
        },
        nodes: {
          etl: { kind: 'worker', x: 13, y: 3.5, label: 'ETL', sub: 'extract · transform · load' },
          wh: { kind: 'db', icon: 'ChartColumn', tone: 'teal', x: 24, y: 3.5, label: 'Data warehouse' },
          analyst: { kind: 'ops', x: 33, y: 3.5, label: 'Analyst' },
        },
        links: { a: { from: 'oltp', to: 'etl' }, b: { from: 'etl', to: 'wh' }, c: { from: 'analyst', to: 'wh', label: 'query' } },
        flows: [{ link: 'a', kind: 'write', rate: 0.4 }, { link: 'b', kind: 'write', rate: 0.4 }, { link: 'c', kind: 'read', rate: 0.5 }],
      },
    },
    {
      short: 'Diverging',
      tag: 'insight',
      title: 'OLTP and OLAP engines diverge',
      body: [
        'An index on sale ID can locate one receipt quickly. To total a year of sales, following millions of pointers to scattered rows can cost more than scanning the relevant columns once.',
        'On the surface, a warehouse and a relational OLTP database look similar, because both speak SQL. The internals differ, because the query patterns differ.',
        'Even within one product, the SQL interface can route work to different storage engines. Check the query plan for the access path actually used.',
      ],
      metrics: { size: null, joins: null },
      scene: {
        nodes: {
          sql: { kind: 'app', x: 10, y: 0, label: 'SQL interface' },
          oltp: { kind: 'db', x: 0, y: 9, label: 'OLTP engine', sub: 'transaction processing' },
          olap: { kind: 'db', icon: 'ChartColumn', tone: 'teal', x: 20, y: 9, label: 'OLAP engine', sub: 'analytic queries' },
        },
        links: { a: { from: 'sql', to: 'oltp' }, b: { from: 'sql', to: 'olap' } },
      },
    },
    {
      short: 'Star schema',
      tag: 'solution',
      title: 'The star schema: facts and dimensions (Figure 3-9)',
      body: [
        'OLTP uses many data models. Analytics uses far fewer. Many warehouses follow a <span class="term">star schema</span>, also called dimensional modeling.',
        'Figure 3-9 is a grocery retailer. At the center is a <span class="term">fact table</span>, <code>fact_sales</code>. Each row is one product purchased by a customer at a particular time.',
        'That definition of one row is its <b>grain</b>. A basket with three bananas on one line and one croissant on another has two fact rows, four units and one receipt. Count rows for lines, sum quantity for units, and keep a receipt ID if you need to count baskets.',
        'A big enterprise such as Apple, Walmart, or eBay may have tens of petabytes of transaction history, most of it in fact tables.',
        'Some fact columns are attributes, such as the price paid and the cost from the supplier, so margin can be computed. Other columns are foreign keys to <span class="term">dimension tables</span>. Those dimensions are the who, what, where, when, how, and why of the event.',
        'In Figure 3-9 the dimensions are <code>dim_product</code>, <code>dim_store</code>, <code>dim_customer</code>, <code>dim_date</code>, and <code>dim_promotion</code>. Drawn out, the fact table sits in the middle, and the foreign keys radiate like the rays of a star.',
      ],
      metrics: { size: '10s of PB', joins: 5 },
      scene: {
        nodes: { fact: { kind: 'table', x: 14, y: 7, label: 'fact_sales', sub: 'one event per row', size: 'lg' } },
        groups: {
          prod: { x: 0, y: 0, cells: ['sku', 'description', 'brand'], label: 'dim_product' },
          store: { x: 26, y: 0, cells: ['state', 'city'], label: 'dim_store' },
          date: { x: 13, y: 0, cells: ['weekday', 'holiday?'], label: 'dim_date' },
          promo: { x: 0, y: 13, cells: ['name', 'ad_type'], label: 'dim_promotion' },
          cust: { x: 26, y: 13, cells: ['name', 'date of birth'], label: 'dim_customer' },
        },
        links: {
          a: { from: 'prod', to: 'fact' },
          b: { from: 'store', to: 'fact' },
          e: { from: 'date', to: 'fact' },
          c: { from: 'promo', to: 'fact' },
          d: { from: 'cust', to: 'fact' },
        },
      },
    },
    {
      short: 'Example row',
      tag: 'case',
      title: 'What a fact row and a dimension row look like',
      body: [
        'One <code>fact_sales</code> row in Figure 3-9 is <code>date_key=140102, product_sk=31, store_sk=3, promotion_sk=NULL, customer_sk=NULL, quantity=1, net_price=2.49, discount_price=2.49</code>. The matching <code>dim_product</code> row is <code>product_sk=31</code>, SKU <code>KA9511</code>, description “Fish food”, brand Aquatech, category Pet supplies.',
        'Join on the unique product key, not the brand: several products may share a brand, multiplying a sale in the result. A missing promotion is valid; use a left join to keep unpromoted sales. Date and time are often dimension tables too. <code>dim_date</code> can mark a public holiday, so a query can tell holiday sales from the rest.',
        'Tables in a typical warehouse are very wide. Fact tables often have over 100 columns, sometimes several hundred. Dimension tables can be very wide as well.',
        '<code>dim_store</code> may record services offered, an in-store bakery, square footage, opening date, last remodel, and distance to the nearest highway.',
      ],
      metrics: { size: '10s of PB', joins: 1 },
      scene: {
        groups: {
          fact: { x: 0, y: 0, dir: 'row', cw: 4.2, label: 'fact_sales row (product_sk 31)', cells: ['date 140102', 'product 31', 'store 3', 'promo NULL', 'qty 1', '$2.49'] },
          dim: { x: 0, y: 7, dir: 'row', cw: 4.6, label: 'dim_product row (product_sk 31)', cells: ['KA9511', 'Fish food', 'Aquatech', 'Pet supplies'] },
        },
      },
    },
    {
      short: 'Snowflake',
      tag: 'tradeoff',
      title: 'The snowflake schema: more normalized',
      body: [
        'A <span class="term">snowflake schema</span> breaks dimensions into sub-dimensions. Brand and product category can be their own tables.',
        'Each <code>dim_product</code> row then stores foreign keys, not the brand and category strings.',
        'A brand rename now changes one row, but reporting by brand requires two joins instead of one: sale → product → brand. The star keeps that query simpler.',
      ],
      metrics: { size: '10s of PB', joins: 3 },
      scene: {
        nodes: { fact: { kind: 'table', x: 14, y: 10, label: 'fact_sales', size: 'lg' } },
        groups: {
          prod: { x: 0, y: 2, cells: ['sku', 'brand_fk', 'category_fk'], label: 'dim_product' },
          brand: { x: 0, y: 9, cells: ['name'], label: 'brand' },
          cat: { x: 0, y: 14, cells: ['name'], label: 'category' },
        },
        links: { a: { from: 'prod', to: 'fact' }, b: { from: 'brand', to: 'prod' }, c: { from: 'cat', to: 'prod' } },
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: warehousing, stars and snowflakes',
      body: [
        'A data warehouse is a separate, read-only copy of OLTP data, filled by ETL and optimized for analytic queries. The usual schema is a star: a huge fact table of events, surrounded by dimension tables.',
        'A snowflake normalizes those dimensions further. Analysts usually prefer the star, because it is simpler to work with.',
      ],
      compare: {
        head: ['', 'OLTP source systems', 'Data warehouse'],
        rows: [
          ['Purpose', 'Serve transactions', 'Serve analytic queries'],
          ['Gets data via', 'User input', 'ETL from OLTP systems'],
          ['Typical schema', 'Whatever the app needs', 'Star, or a snowflake'],
          ['Who may scan it', 'DBAs guard the system', 'Analysts query a read-only copy'],
        ],
      },
      quiz: {
        q: 'Why do most warehouses still prefer a star schema over a more normalized snowflake schema?',
        options: ['Star schemas use less disk space', 'Star schemas are simpler for analysts to work with', 'Snowflake schemas cannot represent dates'],
        answer: 1,
        explain: 'A snowflake breaks dimensions into further tables, so it is more normalized. The book prefers the star in this case because it is simpler for analysts to work with.',
      },
      metrics: { size: '10s of PB', joins: 4 },
      scene: {
        nodes: { fact: { kind: 'table', x: 14, y: 8, label: 'fact_sales', size: 'lg' } },
        groups: {
          prod: { x: 0, y: 0, cells: ['sku', 'brand'], label: 'dim_product' },
          store: { x: 28, y: 0, cells: ['city'], label: 'dim_store' },
          date: { x: 0, y: 16, cells: ['weekday', 'holiday?'], label: 'dim_date' },
          cust: { x: 28, y: 16, cells: ['name'], label: 'dim_customer' },
        },
        links: { a: { from: 'prod', to: 'fact' }, b: { from: 'store', to: 'fact' }, c: { from: 'date', to: 'fact' }, d: { from: 'cust', to: 'fact' } },
      },
    },
  ],
};

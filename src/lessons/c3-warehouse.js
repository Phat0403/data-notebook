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
    { id: 'size', label: 'Fact table size', icon: 'HardDrive', unit: 'rows' },
    { id: 'joins', label: 'Dimension joins', icon: 'Share2' },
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
        'A large business runs dozens of transaction-processing systems: a customer website, point-of-sale checkout, inventory, route planning, supplier management, payroll — each complex, each maintained by its own team, operating mostly autonomously.',
        'These OLTP systems need to be <b>highly available</b> with <b>low-latency</b> transactions, since the business depends on them. Database administrators guard them closely and are reluctant to let analysts run expensive, large-scan ad-hoc queries that could hurt concurrent transaction performance.',
      ],
      metrics: { size: 'GB–TB', joins: 0 },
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
        'A <span class="term">data warehouse</span> is a separate, read-only copy of the data from every OLTP system, which analysts can query freely without affecting operations.',
        'Getting data there is <span class="term">ETL</span>: <b>extract</b> it from each OLTP database (periodic dump or continuous update stream), <b>transform</b> it into an analysis-friendly schema and clean it up, then <b>load</b> it into the warehouse.',
      ],
      callout: { kind: 'book', text: 'Data warehouses exist in almost every large enterprise but are rare in small companies — which usually have few OLTP systems and little enough data to query directly or even analyze in a spreadsheet.' },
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
        'On the surface, an OLTP database and a warehouse look alike — both speak SQL. Internally they differ a lot, because they are optimized for very different query patterns.',
        'Most vendors now specialize in one or the other. A few products (Microsoft SQL Server, SAP HANA) support both, but increasingly as two separate storage and query engines behind one SQL interface. Commercial warehouses include Teradata, Vertica, SAP HANA, ParAccel (Amazon Redshift is a hosted ParAccel); open-source SQL-on-Hadoop engines include Hive, Impala, Presto, Drill and others, some influenced by Google’s Dremel.',
      ],
      metrics: { size: null, joins: null },
      scene: {
        nodes: {
          sql: { kind: 'app', x: 10, y: 0, label: 'SQL interface' },
          oltp: { kind: 'db', x: 0, y: 9, label: 'OLTP engine', sub: 'row store, B-tree' },
          olap: { kind: 'db', icon: 'ChartColumn', tone: 'teal', x: 20, y: 9, label: 'OLAP engine', sub: 'column store' },
        },
        links: { a: { from: 'sql', to: 'oltp' }, b: { from: 'sql', to: 'olap' } },
      },
    },
    {
      short: 'Star schema',
      tag: 'solution',
      title: 'The star schema: facts and dimensions (Figure 3-9)',
      body: [
        'Analytic data models vary little in practice: most warehouses use a <span class="term">star schema</span> (dimensional modeling). At the center is a <span class="term">fact table</span>, e.g. <code>fact_sales</code>: each row is an event (a product bought by a customer at a particular time). Facts are captured individually for maximum later flexibility, so fact tables get <b>huge</b> — a big enterprise may have tens of petabytes of history.',
        'Some fact columns are attributes (price, cost); others are foreign keys to <span class="term">dimension tables</span> — the who/what/where/when/how/why of the event: <code>dim_product</code>, <code>dim_store</code>, <code>dim_promotion</code>, <code>dim_customer</code>, <code>dim_date</code>. Visualized, the fact table sits in the middle with dimension foreign keys radiating out like a star — hence the name.',
      ],
      metrics: { size: '10s of PB', joins: 5 },
      scene: {
        nodes: { fact: { kind: 'table', x: 14, y: 8, label: 'fact_sales', sub: 'event per row', size: 'lg' } },
        groups: {
          prod: { x: 0, y: 0, cells: ['sku', 'description', 'brand'], label: 'dim_product' },
          store: { x: 28, y: 0, cells: ['store_sk', 'city'], label: 'dim_store' },
          promo: { x: 0, y: 16, cells: ['name', 'coupon'], label: 'dim_promotion' },
          cust: { x: 28, y: 16, cells: ['name', 'dob'], label: 'dim_customer' },
        },
        links: { a: { from: 'prod', to: 'fact' }, b: { from: 'store', to: 'fact' }, c: { from: 'promo', to: 'fact' }, d: { from: 'cust', to: 'fact' } },
      },
    },
    {
      short: 'Example row',
      tag: 'case',
      title: 'What a fact row and a dimension row look like',
      body: [
        'Example <code>fact_sales</code> row: <code>date_key=140102, product_sk=31, store_sk=3, promotion_sk=19, customer_sk=NULL, quantity=3, net_price=14.99, discount_price=9.99</code>. The <code>dim_product</code> row for SKU 31 might be <code>KA9511, "Fish food", Aquatech, Pet supplies</code>.',
        'Even <b>dates</b> get a dimension table — <code>dim_date</code> can mark public holidays, letting queries split sales into holiday vs. non-holiday. Fact tables are often <b>100+ columns</b> wide; dimension tables too, e.g. <code>dim_store</code> may record services offered, square footage, distance to the nearest highway.',
      ],
      metrics: { size: '10s of PB', joins: 5 },
      scene: {
        groups: {
          fact: { x: 0, y: 0, dir: 'row', cw: 4, label: 'fact_sales row', cells: ['date 140102', 'product 31', 'store 3', 'promo 19', 'qty 3', '$9.99'] },
          dim: { x: 0, y: 7, dir: 'row', cw: 4.6, label: 'dim_product row (sk=31)', cells: ['KA9511', 'Fish food', 'Aquatech', 'Pet supplies'] },
        },
      },
    },
    {
      short: 'Snowflake',
      tag: 'tradeoff',
      title: 'The snowflake schema: more normalized',
      body: [
        'A <span class="term">snowflake schema</span> breaks dimensions down further into sub-dimensions — e.g. separate tables for <code>brand</code> and <code>category</code>, referenced by <code>dim_product</code> via foreign keys instead of storing them as strings.',
        'Snowflake schemas are more <b>normalized</b> than star schemas, but star schemas are often preferred anyway because they are <b>simpler for analysts</b> to write queries against — fewer joins to remember.',
      ],
      metrics: { size: '10s of PB', joins: 3 },
      scene: {
        nodes: { fact: { kind: 'table', x: 14, y: 10, label: 'fact_sales', size: 'lg' } },
        groups: {
          prod: { x: 0, y: 2, cells: ['sku', 'brand_fk', 'category_fk'], label: 'dim_product' },
          brand: { x: 0, y: 9, cells: ['name'], label: 'dim_brand' },
          cat: { x: 0, y: 14, cells: ['name'], label: 'dim_category' },
        },
        links: { a: { from: 'prod', to: 'fact' }, b: { from: 'brand', to: 'prod' }, c: { from: 'cat', to: 'prod' } },
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: warehousing, stars and snowflakes',
      body: ['A data warehouse is a separate, ETL-fed, read-optimized copy of OLTP data, usually organized as a star (or more normalized snowflake) schema around huge fact tables and smaller dimension tables.'],
      compare: {
        head: ['', 'OLTP source systems', 'Data warehouse'],
        rows: [
          ['Purpose', 'Serve transactions', 'Serve analytic queries'],
          ['Gets data via', 'User input', 'ETL from OLTP systems'],
          ['Typical schema', 'Normalized per app', 'Star / snowflake'],
          ['Isolation', 'Must stay available', 'Analysts query freely'],
        ],
      },
      quiz: {
        q: 'Why do most warehouses still prefer a star schema over a more normalized snowflake schema?',
        options: ['Star schemas use less disk space', 'Star schemas are simpler for analysts to query, with fewer joins', 'Snowflake schemas cannot represent dates'],
        answer: 1,
        explain: 'Snowflake schemas normalize dimensions further (more tables, more joins) which is more space-efficient but harder to query; most analysts prefer the simpler star schema.',
      },
      metrics: { size: '10s of PB', joins: 5 },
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

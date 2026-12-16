// Chapter 2 · Relational model vs. document model: NoSQL and the résumé example (pp. 25–31, Figures 2-1, 2-2, Example 2-1)
const row = (x, y, cells, extra = {}) => ({ x, y, cells, ...extra });

// Figure 2-1, condensed: users row + the one-to-many tables keyed by user_id
const usersHead = row(0, 1, ['user_id', 'first_name', 'last_name', 'region_id', 'industry_id'], { label: 'users', tone: 'blue' });
const usersRow = row(0, 2.6, ['251', 'Bill', 'Gates', 'us:91', '131'], { tone: 'paper' });
const positions = row(0, 7, ['251', 'Co-chair', 'Bill & Melinda Gates F…'], { label: 'positions', tone: 'violet' });
const positions2 = row(0, 8.6, ['251', 'Co-founder, Chairman', 'Microsoft'], { tone: 'violet' });
const education = row(0, 13, ['251', 'Harvard University', '1973', '1975'], { label: 'education', tone: 'teal' });
const education2 = row(0, 14.6, ['251', 'Lakeside School, Seattle', 'NULL', 'NULL'], { tone: 'teal' });
const contact = row(0, 19, ['251', 'blog', 'thegatesnotes.com'], { label: 'contact_info', tone: 'amber' });
const contact2 = row(0, 20.6, ['251', 'twitter', 'twitter.com/BillGates'], { tone: 'amber' });
const fig21 = { usersHead, usersRow, positions, positions2, education, education2, contact, contact2 };

export default {
  id: 'c2-relational-document',
  chapter: 2,
  order: 1,
  title: 'Relational vs. Document: The Résumé',
  summary: 'Why SQL dominated for 30 years, why NoSQL appeared, and how a LinkedIn profile looks as tables versus as one JSON document.',
  minutes: 14,
  level: 'beginner',
  pages: '25–31',
  covers: ['The birth of NoSQL', 'The object-relational mismatch'],
  legend: ['req', 'read'],
  metrics: [
    { id: 'queries', label: 'Queries to load a profile', icon: 'Search' },
    { id: 'tables', label: 'Tables touched', icon: 'Table' },
  ],
  goals: [
    { text: 'Data models are layered, each hiding the one below', step: 1 },
    { text: 'Why the relational model outlived every competitor', step: 3 },
    { text: 'The four forces behind NoSQL, and polyglot persistence', step: 4 },
    { text: 'The impedance mismatch between objects and tables', step: 6 },
    { text: 'Three ways to store one-to-many data, and the JSON locality win', step: 8 },
  ],
  steps: [
    {
      short: 'Layers',
      tag: 'setup',
      title: 'Every application stacks one data model on another',
      body: [
        'Data models shape not only how software is written but how we <b>think about the problem</b>. Most applications layer models: the real world is modelled as application objects; those are stored in a general-purpose model (JSON, tables, a graph); the database engineers represent that as bytes; hardware engineers represent bytes as currents, light or magnetic fields.',
        'Each layer hides the complexity below behind a clean <span class="term">data model</span>. Every model also embodies assumptions: some operations are fast, some are awkward, some are not supported at all.',
      ],
      callout: { kind: 'book', text: 'This chapter is about layer 2 — general-purpose models for storing and querying data: relational, document and graph. Chapter 3 is about layer 3, how storage engines implement them.' },
      metrics: { queries: null, tables: null },
      scene: {
        nodes: {
          world: { kind: 'users', x: 0, y: 6, label: 'Real world', sub: 'people, money, sensors' },
          objs: { kind: 'app', x: 12, y: 6, label: 'App objects', sub: 'classes + APIs' },
          model: { kind: 'doc', x: 24, y: 6, label: 'General model', sub: 'JSON · tables · graph', state: 'focus', tags: [{ text: 'this chapter', tone: 'violet' }] },
          bytes: { kind: 'disk', x: 36, y: 6, label: 'Bytes', sub: 'memory · disk · network' },
        },
        links: { a: { from: 'world', to: 'objs' }, b: { from: 'objs', to: 'model' }, c: { from: 'model', to: 'bytes' } },
        notes: [{ x: 26, y: 12, w: 12, text: 'Layer 3 → Chapter 3 (storage engines)', tone: 'gray' }],
      },
    },
    {
      short: 'Relational',
      tag: 'setup',
      title: 'The relational model: relations of unordered tuples',
      body: [
        'The best-known model is SQL’s, based on the <span class="term">relational model</span> Edgar Codd proposed in 1970: data is organised into <b>relations</b> (tables), each an unordered collection of <b>tuples</b> (rows).',
        'Many doubted it could be implemented efficiently, yet by the mid-1980s RDBMSs and SQL were the tool of choice. Their roots were <b>business data processing</b> on 1960s–70s mainframes: transaction processing (sales, bank transactions, airline reservations, stock-keeping) and batch processing (invoicing, payroll, reporting).',
      ],
      callout: { kind: 'insight', text: 'Other databases of the era made developers think about the internal representation of data. The relational model hid that detail behind a cleaner interface.' },
      metrics: { queries: 1, tables: 1 },
      scene: {
        nodes: { mf: { kind: 'server', x: 0, y: 5, label: 'Mainframe', sub: '1960s–70s' } },
        groups: {
          head: row(9, 2, ['account', 'customer', 'balance'], { label: 'relation (table)', tone: 'blue', cw: 6 }),
          r1: row(9, 3.6, ['A-17', 'Ada', '120.00'], { cw: 6, tone: 'paper' }),
          r2: row(9, 5.2, ['A-42', 'Grace', '75.50'], { cw: 6, tone: 'paper' }),
          r3: row(9, 6.8, ['A-93', 'Edgar', '310.25'], { cw: 6, tone: 'paper', note: 'tuples (rows) — no inherent order' }),
        },
        links: { l: { from: 'mf', to: 'r2' } },
        notes: [{ x: 30, y: 2, w: 10, text: 'Codd, 1970 → dominant by mid-1980s', tone: 'amber' }],
      },
    },
    {
      short: 'Challengers',
      tag: 'insight',
      title: 'Every challenger generated hype — none lasted',
      body: [
        'In the 1970s and early 80s the <b>network</b> and <b>hierarchical</b> models were the alternatives; the relational model came to dominate them. <b>Object databases</b> came and went in the late 1980s–early 90s. <b>XML databases</b> appeared in the early 2000s but saw only niche adoption.',
        'Meanwhile relational databases <b>generalised remarkably well</b> beyond business data processing: online publishing, discussion, social networking, e-commerce, games, SaaS — much of the web still runs on them. The dominance has lasted around 25–30 years, an eternity in computing.',
      ],
      scene: {
        timeline: {
          w: 38, span: [1965, 2015], axis: 'year →',
          lanes: [
            { id: 'rel', label: 'Relational / SQL', kind: 'table', tone: 'blue' },
            { id: 'alt', label: 'Challengers', kind: 'db', tone: 'gray' },
          ],
          items: [
            { op: 'Codd paper', lane: 'rel', t: 1970 },
            { bar: 'dominant', lane: 'rel', t: 1985, t2: 2015, tone: 'blue' },
            { bar: 'network / hierarchical', lane: 'alt', t: 1968, t2: 1984, tone: 'gray' },
            { bar: 'object DBs', lane: 'alt', t: 1987, t2: 1994, tone: 'gray' },
            { bar: 'XML DBs', lane: 'alt', t: 2000, t2: 2006, tone: 'gray' },
            { op: 'NoSQL', lane: 'alt', t: 2009, tone: 'orange' },
          ],
        },
      },
    },
    {
      short: 'NoSQL',
      tag: 'problem',
      title: 'The birth of NoSQL',
      body: [
        'In the 2010s <span class="term">NoSQL</span> is the latest attempt to overthrow relational dominance. The name refers to no particular technology: it was a catchy Twitter hashtag for a <b>2009 meetup</b> on open source, distributed, non-relational databases, later re-interpreted as <i>Not Only SQL</i>.',
        'Four driving forces: a need for <b>greater scalability</b> (very large datasets or very high write throughput); a preference for <b>free and open source</b> software; <b>specialised query operations</b> poorly supported by the relational model; and frustration with <b>restrictive relational schemas</b>, wanting a more dynamic, expressive model.',
      ],
      scene: {
        nodes: {
          tag: { kind: 'app', icon: 'Hash', x: 18, y: 8, label: '#NoSQL', sub: '2009 meetup hashtag', tone: 'orange', size: 'lg' },
          scale: { kind: 'server', icon: 'Gauge', x: 2, y: 2, label: 'Scalability', sub: 'big data, high writes' },
          oss: { kind: 'app', icon: 'Heart', x: 34, y: 2, label: 'Open source', sub: 'over commercial DBs' },
          ops: { kind: 'app', icon: 'Search', x: 2, y: 15, label: 'Special queries', sub: 'not relational-friendly' },
          dyn: { kind: 'doc', icon: 'Braces', x: 34, y: 15, label: 'Dynamic schema', sub: 'less restrictive' },
        },
        links: { a: { from: 'scale', to: 'tag' }, b: { from: 'oss', to: 'tag' }, c: { from: 'ops', to: 'tag' }, d: { from: 'dyn', to: 'tag' } },
      },
    },
    {
      short: 'Polyglot',
      tag: 'solution',
      title: 'Polyglot persistence: relational alongside the rest',
      body: [
        'Different applications have different requirements, and the best technology for one use case may differ from the best for another.',
        'So relational databases will most likely keep being used <b>alongside</b> a broad variety of non-relational stores — an idea called <span class="term">polyglot persistence</span>.',
      ],
      scene: {
        nodes: {
          app: { kind: 'app', x: 18, y: 2, label: 'Application' },
          rel: { kind: 'db', x: 4, y: 11, label: 'Relational DB', sub: 'orders, accounts', tone: 'blue' },
          doc: { kind: 'doc', x: 18, y: 11, label: 'Document store', sub: 'profiles' },
          graph: { kind: 'graph', x: 32, y: 11, label: 'Graph store', sub: 'social links' },
        },
        links: { a: { from: 'app', to: 'rel' }, b: { from: 'app', to: 'doc' }, c: { from: 'app', to: 'graph' } },
        flows: [{ link: 'a', kind: 'req', rate: 0.6 }, { link: 'b', kind: 'req', rate: 0.6 }, { link: 'c', kind: 'req', rate: 0.6 }],
      },
    },
    {
      short: 'Mismatch',
      tag: 'problem',
      title: 'The object-relational mismatch',
      body: [
        'Most code is written in object-oriented languages. If data lives in relational tables, an awkward <b>translation layer</b> is needed between objects and tables, rows and columns — the <span class="term">impedance mismatch</span> (a term borrowed from electronics, where mismatched circuit impedances cause signal reflections).',
        '<span class="term">ORM</span> frameworks such as ActiveRecord and Hibernate reduce the boilerplate of that layer, but they <b>cannot completely hide</b> the differences between the two models.',
      ],
      scene: {
        nodes: {
          obj: { kind: 'app', icon: 'Boxes', x: 0, y: 6, label: 'User object', sub: 'nested lists of jobs' },
          orm: { kind: 'worker', icon: 'Cog', x: 14, y: 6, label: 'ORM layer', sub: 'ActiveRecord, Hibernate', state: 'hot' },
        },
        groups: {
          t1: row(26, 1, ['users'], { cw: 7, tone: 'blue' }),
          t2: row(26, 5, ['positions'], { cw: 7, tone: 'violet' }),
          t3: row(26, 9, ['education'], { cw: 7, tone: 'teal' }),
          t4: row(26, 13, ['contact_info'], { cw: 7, tone: 'amber' }),
        },
        links: { a: { from: 'obj', to: 'orm' }, b: { from: 'orm', to: 't1' }, c: { from: 'orm', to: 't2' }, d: { from: 'orm', to: 't3' }, e: { from: 'orm', to: 't4' } },
        flows: [{ link: 'a', kind: 'req', rate: 0.5 }],
      },
    },
    {
      short: 'Résumé tables',
      tag: 'case',
      title: 'Figure 2-1: a LinkedIn profile in a relational schema',
      body: [
        'Bill Gates’ profile has a unique <code>user_id</code> (251). Fields that appear once per user — <code>first_name</code>, <code>last_name</code>, <code>summary</code> — are columns of <code>users</code>.',
        'But people have several jobs, several periods of education and any number of contact details: a <b>one-to-many</b> relationship. The traditional normalised representation (pre SQL:1999) puts <code>positions</code>, <code>education</code> and <code>contact_info</code> in separate tables, each with a foreign key back to <code>users</code>.',
      ],
      metrics: { queries: 4, tables: 4 },
      bad: ['queries'],
      changes: ['+ one row in users', '+ child rows keyed by user_id = 251'],
      scene: {
        groups: fig21,
        links: {
          p: { from: 'positions.0', to: 'usersRow.0', curve: 0.3, dash: true },
          e: { from: 'education.0', to: 'usersRow.0', curve: 0.35, dash: true },
          c: { from: 'contact.0', to: 'usersRow.0', curve: 0.4, dash: true },
        },
        notes: [{ x: 30, y: 8, w: 10, text: 'Dashed = foreign key user_id → users', tone: 'gray' }],
      },
    },
    {
      short: 'Three options',
      tag: 'technique',
      title: 'Three ways to store one-to-many data in SQL',
      body: [
        '<b>1. Separate tables</b> with foreign keys — the normalised form of Figure 2-1.',
        '<b>2. Structured / XML / JSON datatypes</b> (later SQL standards): multi-valued data inside one row, with querying and indexing inside it. Supported to varying degrees by Oracle, IBM DB2, MS SQL Server and PostgreSQL (which also has JSON and array extensions).',
        '<b>3. Encode as a JSON or XML text column</b> and let the application interpret it. You typically <b>cannot query</b> values inside that column with the database.',
      ],
      scene: {
        nodes: {
          o1: { kind: 'table', x: 2, y: 6, label: '1 · Separate tables', sub: 'foreign keys', tone: 'blue' },
          o2: { kind: 'doc', x: 18, y: 6, label: '2 · JSON/XML datatype', sub: 'queryable, indexable', tone: 'green' },
          o3: { kind: 'file', x: 34, y: 6, label: '3 · Text blob column', sub: 'opaque to the DB', tone: 'gray', tags: [{ text: 'no queries inside', tone: 'red' }] },
        },
      },
    },
    {
      short: 'JSON doc',
      tag: 'solution',
      title: 'Example 2-1: the same profile as one JSON document',
      body: [
        'For a mostly <b>self-contained</b> structure like a résumé, a JSON document is quite appropriate. Document databases such as MongoDB, RethinkDB, CouchDB and Espresso support this model; some developers feel it reduces the impedance mismatch.',
        'It has better <span class="term">locality</span>: the relational version needs several queries (one per table by <code>user_id</code>) or a messy multi-way join; in JSON everything is in one place and <b>one query</b> suffices.',
      ],
      callout: { kind: 'warn', text: 'JSON as an encoding has its own problems (Chapter 4), and “no schema” is debated as an advantage — see schema-on-read later in this chapter.' },
      metrics: { queries: 1, tables: 0 },
      good: ['queries'],
      scene: {
        nodes: { app: { kind: 'app', x: 0, y: 9, label: 'Profile page' } },
        groups: {
          doc: { x: 12, y: 1, label: 'user 251 (one document)', dir: 'col', cw: 16, tone: 'green', cells: ['"first_name": "Bill"', '"last_name": "Gates"', '"region_id": "us:91"', '"industry_id": 131', '"positions": [ {…}, {…} ]', '"education": [ {…}, {…} ]', '"contact_info": { blog, twitter }'] },
        },
        links: { q: { from: 'app', to: 'doc', label: 'one query' } },
        flows: [{ link: 'q', kind: 'read', rate: 0.8, bounce: true }],
      },
    },
    {
      short: 'Tree',
      tag: 'insight',
      title: 'Figure 2-2: one-to-many relationships form a tree',
      body: [
        'The one-to-many relationships from a user to positions, education and contact info imply a <b>tree structure</b>, and the JSON representation makes the tree explicit.',
        'Fetching the whole tree at once is exactly what a profile page does — that is where the document model shines.',
      ],
      scene: {
        nodes: {
          user: { kind: 'user', x: 18, y: 1, label: 'user 251', sub: 'first, last, summary', tone: 'green' },
          pos: { kind: 'doc', icon: 'ListTree', x: 6, y: 9, label: 'positions' },
          edu: { kind: 'doc', icon: 'ListTree', x: 30, y: 9, label: 'education' },
          j1: { kind: 'doc', x: 0, y: 17, label: 'job 1', sub: 'title, org', size: 'sm' },
          j2: { kind: 'doc', x: 10, y: 17, label: 'job 2', sub: 'title, org', size: 'sm' },
          e1: { kind: 'doc', x: 26, y: 17, label: 'edu 1', sub: 'school, start, end', size: 'sm' },
          e2: { kind: 'doc', x: 37, y: 17, label: 'edu 2', sub: 'school, start, end', size: 'sm' },
        },
        links: { a: { from: 'user', to: 'pos' }, b: { from: 'user', to: 'edu' }, c: { from: 'pos', to: 'j1' }, d: { from: 'pos', to: 'j2' }, e: { from: 'edu', to: 'e1' }, f: { from: 'edu', to: 'e2' } },
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: tables vs. a document for the résumé',
      body: [
        'Relational databases have dominated for decades and generalised far beyond their business-processing roots. NoSQL arose from scalability, open-source, query and schema-flexibility needs — and will likely coexist with SQL (polyglot persistence).',
        'For self-contained, tree-shaped data like a résumé, a document avoids the impedance mismatch and gives locality; but, as the next lesson shows, things change once data refers to other data.',
      ],
      compare: {
        head: ['', 'Relational (Figure 2-1)', 'Document (Example 2-1)'],
        rows: [
          ['One-to-many data', 'Child tables + foreign keys', 'Nested arrays in the document'],
          ['Load a profile', 'Several queries or a multi-way join', 'One query'],
          ['Mismatch with objects', 'Needs an ORM translation layer', 'Closer to app data structures'],
          ['Query inside', 'Full SQL', 'Depends on DB (blob columns: no)'],
        ],
      },
      metrics: { queries: '1 vs 4', tables: '0 vs 4' },
      quiz: {
        q: 'Why does the JSON résumé have better locality than Figure 2-1?',
        options: ['All of the profile is stored in one place, so one query fetches it', 'JSON is a binary format and smaller on disk', 'Document databases always have more indexes'],
        answer: 0,
        explain: 'In the relational schema the profile is spread across users, positions, education and contact_info, requiring multiple queries or a join. The document keeps the whole tree together.',
      },
      scene: {
        nodes: {
          relFig: { kind: 'table', x: 4, y: 6, label: 'Figure 2-1', sub: '4 tables, joins', tone: 'blue' },
          docFig: { kind: 'doc', x: 30, y: 6, label: 'Example 2-1', sub: '1 document', tone: 'green' },
        },
        links: { s: { from: 'relFig', to: 'docFig', label: 'same résumé', dash: true, heads: 'both' } },
      },
    },
  ],
};

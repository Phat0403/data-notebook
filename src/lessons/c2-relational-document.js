// Chapter 2 · Relational model vs. document model: NoSQL and the résumé example (pp. 25–31, Figures 2-1, 2-2, Example 2-1)
const row = (x, y, cells, extra = {}) => ({ x, y, cells, ...extra });

// Figure 2-1, condensed: users row + the one-to-many tables keyed by user_id.
// regions and industries are many-to-one; the next lesson draws them.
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
  summary: 'Compare two ways to load a résumé: join rows by user ID or fetch a nested document. See why teams mix the two.',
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
    { text: 'Why relational tables spread beyond business applications', step: 3 },
    { text: 'The four forces behind NoSQL, and polyglot persistence', step: 4 },
    { text: 'The impedance mismatch between objects and tables', step: 6 },
    { text: 'Three ways to store one-to-many data and when nesting helps', step: 8 },
  ],
  steps: [
    {
      short: 'Layers',
      tag: 'setup',
      title: 'Does a JSON response need a document database?',
      body: [
        'A profile endpoint returns one person and a list of jobs. Must the database store that exact tree? No. The same response could come from a document, several SQL tables or a graph.',
        'A <span class="term">data model</span> defines how you represent facts and relationships. The API exposes a profile; the database might hold rows linked by user ID. Its storage engine turns those rows into bytes. Each layer can change without exposing every detail to the next.',
        'Try a second request: “Find everyone who worked at Microsoft.” A layout that makes one profile easy to fetch may make this search harder. Compare both requests before choosing.',
      ],
      callout: { kind: 'book', text: 'This chapter is layer 2: general-purpose models for storing and querying data, including relational, document, and graph. Chapter 3 is layer 3, how storage engines implement those models.' },
      metrics: { queries: null, tables: null },
      scene: {
        nodes: {
          world: { kind: 'users', x: 0, y: 6, label: 'Real world', sub: 'people, money, sensors' },
          objs: { kind: 'app', x: 12, y: 6, label: 'App objects', sub: 'structures + APIs' },
          model: { kind: 'doc', x: 24, y: 6, label: 'General model', sub: 'JSON · tables · graph', state: 'focus', tags: [{ text: 'this chapter', tone: 'violet' }] },
          bytes: { kind: 'disk', x: 36, y: 6, label: 'Bytes', sub: 'memory · disk · network' },
        },
        links: { a: { from: 'world', to: 'objs' }, b: { from: 'objs', to: 'model' }, c: { from: 'model', to: 'bytes' } },
        notes: [{ x: 24, y: 12, w: 14, text: 'Bytes are layer 3, covered in Chapter 3', tone: 'gray' }],
      },
    },
    {
      short: 'Relational',
      tag: 'setup',
      title: 'Rows have keys, not guaranteed positions',
      body: [
        'To find Grace’s account, ask for account A-42, not “the second record”. In Edgar Codd’s 1970 <span class="term">relational model</span>, a relation (table) contains tuples (rows) with no inherent order. Ask for a specific order with <b>ORDER BY</b>.',
        'Early business systems handled individual transactions such as reservations and batch jobs such as payroll. By the mid-1980s relational databases and SQL were widely used for both.',
      ],
      callout: { kind: 'insight', text: 'Other databases of that time made developers think about the internal layout of the data. The relational model hid that layout behind a cleaner interface.' },
      metrics: { queries: null, tables: null },
      scene: {
        nodes: { mf: { kind: 'server', x: 0, y: 5, label: 'Mainframe', sub: '1960s–70s' } },
        groups: {
          head: row(9, 2, ['account', 'customer', 'balance'], { label: 'relation (table)', tone: 'blue', cw: 6 }),
          r1: row(9, 3.6, ['A-17', 'Ada', '120.00'], { cw: 6, tone: 'paper' }),
          r2: row(9, 5.2, ['A-42', 'Grace', '75.50'], { cw: 6, tone: 'paper' }),
          r3: row(9, 6.8, ['A-93', 'Edgar', '310.25'], { cw: 6, tone: 'paper', note: 'tuples (rows) — no inherent order' }),
        },
        links: { l: { from: 'mf', to: 'r2' } },
        notes: [{ x: 30, y: 2, w: 10, text: 'Codd, 1970. Usual tool by the mid-1980s.', tone: 'amber' }],
      },
    },
    {
      short: 'Challengers',
      tag: 'insight',
      title: 'Why tables travelled beyond payroll',
      body: [
        'A bank can find accounts by customer; a publisher can find articles by author. Both can use the same operations: select matching rows and join them by key. Neither needs to follow a fixed route through stored records.',
        'Hierarchical and network systems competed with relational databases in the 1970s. Object databases and XML stores followed. They found uses, but none displaced SQL across industries. The timeline shows periods of prominence, not retirement dates.',
      ],
      scene: {
        timeline: {
          w: 38, span: [1965, 2015], axis: 'year →',
          lanes: [
            { id: 'rel', label: 'Relational / SQL', kind: 'table', tone: 'blue' },
            { id: 'alt', label: 'Challengers', kind: 'db', tone: 'gray' },
          ],
          items: [
            { op: 'Codd, 1970', lane: 'rel', t: 1970 },
            { bar: 'dominant from the mid-1980s', lane: 'rel', t: 1985, t2: 2015, tone: 'blue' },
            { bar: 'network, hierarchical', lane: 'alt', t: 1970, t2: 1984, tone: 'gray' },
            { bar: 'object databases', lane: 'alt', t: 1988, t2: 1993, tone: 'gray' },
            { bar: 'XML databases, niche', lane: 'alt', t: 2001, t2: 2008, tone: 'gray' },
            { op: 'NoSQL meetup', lane: 'alt', t: 2009, tone: 'orange' },
          ],
        },
      },
    },
    {
      short: 'NoSQL',
      tag: 'problem',
      title: 'The birth of NoSQL',
      body: [
        'The <span class="term">NoSQL</span> label caught on after a 2009 meetup about open source, distributed, non-relational databases. Later read as <i>Not Only SQL</i>, it groups systems with very different capabilities.',
        'Four forces drove adoption. Some applications needed greater scalability than relational databases easily give: very large datasets, or very high write throughput. Many teams preferred free and open source software over commercial database products.',
        'Some needed specialised query operations the relational model supports poorly. Others were frustrated with restrictive schemas and wanted a more dynamic, expressive model.',
      ],
      scene: {
        nodes: {
          tag: { kind: 'app', icon: 'Hash', x: 18, y: 8, label: '#NoSQL', sub: '2009 meetup hashtag', tone: 'orange', size: 'lg' },
          scale: { kind: 'server', icon: 'Gauge', x: 2, y: 2, label: 'Scalability', sub: 'very large data, high writes' },
          oss: { kind: 'app', icon: 'Heart', x: 34, y: 2, label: 'Open source', sub: 'over commercial products' },
          ops: { kind: 'app', icon: 'Search', x: 2, y: 15, label: 'Special queries', sub: 'poorly supported in SQL' },
          dyn: { kind: 'doc', icon: 'Braces', x: 34, y: 15, label: 'Dynamic model', sub: 'less restrictive schema' },
        },
        links: { a: { from: 'scale', to: 'tag' }, b: { from: 'oss', to: 'tag' }, c: { from: 'ops', to: 'tag' }, d: { from: 'dyn', to: 'tag' } },
      },
    },
    {
      short: 'Polyglot',
      tag: 'solution',
      title: 'Polyglot persistence: relational alongside the rest',
      body: [
        'An app might store orders in SQL, profiles in a document store and social links in a graph. Using different stores for different workloads is called <span class="term">polyglot persistence</span>.',
        'Now ask what deleting an account involves. Each store needs a reliable way to learn about the deletion. A specialised query must be worth that extra coordination.',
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
        'The application expects <b>user.positions</b> to be a list. The database returns rows, each carrying a user ID. Grouping the rows into lists is one example of the <span class="term">impedance mismatch</span> between objects and tables.',
        'An <span class="term">ORM</span> (object-relational mapper) can assemble those objects for you. It still matters whether it fetches jobs for everyone at once or sends another query each time your loop touches a user’s positions.',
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
        'Figure 2-1 is Bill Gates’ LinkedIn profile. The profile has a unique identifier, user_id 251. Fields that appear once per user, such as first_name and last_name, are columns on the users table.',
        'region_id "us:91" and industry_id 131 point at the regions and industries tables. Those are many-to-one links, and the next lesson takes them up.',
        'Most people have had more than one job, several periods of education, and any number of contact details. That is a <b>one-to-many</b> relationship: one user, many child rows. Before SQL:1999, the usual normalised form put positions, education, and contact_info in separate tables, each with a foreign key back to users.',
        'Here we fetch the four tables separately by user ID. One SQL statement could join them instead. But joining all three child lists directly on user ID produces <b>2 jobs × 2 schools × 2 contacts = 8 rows</b> for this one user. Group each list first to avoid repeating every combination.',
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
        notes: [{ x: 30, y: 8, w: 10, text: 'Dashed: user_id points at users.', tone: 'gray' }],
      },
    },
    {
      short: 'Three options',
      tag: 'technique',
      title: 'Three ways to store one-to-many data in SQL',
      body: [
        '<b>1. Separate tables</b> with foreign keys. That is the normalised form in Figure 2-1: positions, education, and contact_info each point back at users.',
        '<b>2. Structured values.</b> Put the list in one row using a supported type such as XML or JSON. Depending on the engine and type, the database can query and index fields inside the list.',
        '<b>3. Plain text.</b> Store an encoded list and let the app parse it. Without parsing support in the database, finding everyone who worked at Microsoft means reading and decoding profiles in the app.',
      ],
      scene: {
        nodes: {
          o1: { kind: 'table', x: 2, y: 6, label: '1 · Separate tables', sub: 'foreign keys', tone: 'blue' },
          o2: { kind: 'doc', x: 18, y: 6, label: '2 · Structured value', sub: 'query nested fields', tone: 'green' },
          o3: { kind: 'file', x: 34, y: 6, label: '3 · Text column', sub: 'app parses the text', tone: 'gray' },
        },
      },
    },
    {
      short: 'JSON doc',
      tag: 'solution',
      title: 'Example 2-1: the same profile as one JSON document',
      body: [
        'Now one document holds the jobs, education and contact details for user 251. Fetch it by ID and the lists already have the shape the page expects.',
        'Storing data close to the other data you read with it improves <span class="term">locality</span>. A single query can still read many disk pages. And the document contains region and industry IDs, not the display names: those still need a lookup.',
      ],
      callout: { kind: 'warn', text: 'Chapter 4 covers problems with JSON as an encoding. A missing schema is often called an advantage. Schema-on-read, later in this chapter, is the careful version of that claim.' },
      metrics: { queries: 1, tables: 0 },
      good: ['queries'],
      scene: {
        nodes: { app: { kind: 'app', x: 0, y: 9, label: 'Profile page' } },
        groups: {
          doc: { x: 12, y: 1, label: 'user 251 (one document)', dir: 'col', cw: 16, tone: 'green', cells: ['"user_id": 251', '"first_name": "Bill"', '"region_id": "us:91"', '"industry_id": 131', '"positions": [ {…}, {…} ]', '"education": [ {…}, {…} ]', '"contact_info": { blog, twitter }'] },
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
        'The one-to-many links from the user to positions, education, and contact info imply a tree. The JSON representation makes that tree explicit. Figure 2-2 draws it.',
        'A profile page reads the whole tree at once. That access pattern is where the document model fits. The relational schema has shredded the same tree across child tables.',
      ],
      scene: {
        nodes: {
          user: { kind: 'user', x: 18, y: 1, label: 'user 251', sub: 'first, last, summary', tone: 'green' },
          pos: { kind: 'doc', icon: 'ListTree', x: 4, y: 8, label: 'positions' },
          contact: { kind: 'doc', icon: 'ListTree', x: 18, y: 8, label: 'contact info' },
          edu: { kind: 'doc', icon: 'ListTree', x: 32, y: 8, label: 'education' },
          j1: { kind: 'doc', x: 0, y: 15, label: 'job 1', sub: 'title, org', size: 'sm' },
          j2: { kind: 'doc', x: 8, y: 15, label: 'job 2', sub: 'title, org', size: 'sm' },
          e1: { kind: 'doc', x: 26, y: 15, label: 'edu 1', sub: 'school, years', size: 'sm' },
          e2: { kind: 'doc', x: 36, y: 15, label: 'edu 2', sub: 'school, years', size: 'sm' },
        },
        links: {
          a: { from: 'user', to: 'pos' }, b: { from: 'user', to: 'contact' }, c: { from: 'user', to: 'edu' },
          d: { from: 'pos', to: 'j1' }, e: { from: 'pos', to: 'j2' }, f: { from: 'edu', to: 'e1' }, g: { from: 'edu', to: 'e2' },
        },
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: tables vs. a document for the résumé',
      body: [
        'For the profile page, fetching one nested tree saves assembly work. For an employer search, an indexed positions table or an index on a nested employer field can avoid scanning profiles.',
        'The comparison counts only the profile tree. Both designs still have to resolve shared IDs to display names.',
      ],
      compare: {
        head: ['', 'Relational (Figure 2-1)', 'Document (Example 2-1)'],
        rows: [
          ['One-to-many data', 'Child tables and foreign keys', 'Nested lists in the document'],
          ['Load the tree', 'Four queries here, or one with joins', 'One document query'],
          ['Build the lists', 'Group rows in SQL, app code or an ORM', 'Already nested'],
          ['Find an employer', 'Query the positions table', 'Query nested fields if supported'],
        ],
      },
      metrics: { queries: '4 vs 1', tables: '4 vs 0' },
      quiz: {
        q: 'Why does the JSON résumé have better locality than Figure 2-1?',
        options: ['The lists usually read together are stored together', 'JSON is a binary format and smaller on disk', 'Document databases always have more indexes'],
        answer: 0,
        explain: 'In the relational schema the profile is spread across users, positions, education, and contact_info. Fetching it takes several queries or a multi-way join. The JSON document keeps that tree in one place, so one query is enough.',
      },
      scene: {
        nodes: {
          relFig: { kind: 'table', x: 4, y: 6, label: 'Figure 2-1', sub: '4 tables for the tree', tone: 'blue' },
          docFig: { kind: 'doc', x: 30, y: 6, label: 'Example 2-1', sub: '1 document', tone: 'green' },
        },
        links: { s: { from: 'relFig', to: 'docFig', label: 'same résumé', dash: true, heads: 'both' } },
      },
    },
  ],
};

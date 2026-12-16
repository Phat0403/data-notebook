// Chapter 2 · Many-to-one/many-to-many, and the IMS/network/relational "great debate" (pp. 31–38, Figures 2-3, 2-4)
export default {
  id: 'c2-relationships-history',
  chapter: 2,
  order: 2,
  title: 'Many-to-Many, and the Great Debate',
  summary: 'Why IDs beat free text, how résumés grow many-to-many links, and the 1970s fight between hierarchical, network and relational models.',
  minutes: 13,
  level: 'intermediate',
  pages: '31–38',
  covers: ['Many-to-one and many-to-many relationships', 'Are document databases repeating history?', 'Relational vs. document databases today'],
  legend: ['read', 'write'],
  metrics: [
    { id: 'joins', label: 'Joins needed', icon: 'Share2' },
    { id: 'paths', label: 'Access paths to remember', icon: 'Route' },
  ],
  goals: [
    { text: 'IDs over free text: why normalization pays off', step: 2 },
    { text: 'Résumés grow many-to-many links over time', step: 3 },
    { text: 'IMS and the hierarchical model: document databases déjà vu', step: 5 },
    { text: 'CODASYL’s network model and manual access paths', step: 6 },
    { text: 'The relational model’s big idea: a general query optimizer', step: 7 },
  ],
  steps: [
    {
      short: 'ID or text?',
      tag: 'setup',
      title: 'region_id: 131, not "Philanthropy"',
      body: [
        'Example 2-1 stored <code>region_id</code> and <code>industry_id</code> as IDs, not plain text. Free-text fields make sense for free typing, but a standardized list (drop-down or autocomplete) gives: consistent spelling, no ambiguity between same-named cities, one place to update a name, localization, and better search (the region list can encode that Seattle is in Washington).',
        'Storing an ID is a question of <b>duplication</b>: the human-meaningful text lives in one place, and anything that refers to it uses an ID meaningful only inside the database.',
      ],
      metrics: { paths: 1 },
      scene: {
        nodes: {
          user: { kind: 'doc', x: 2, y: 6, label: 'user 251', sub: 'industry_id: 131' },
          ind: { kind: 'table', x: 20, y: 6, label: 'industries', sub: 'id 131 → "Philanthropy"', tone: 'blue' },
        },
        links: { a: { from: 'user', to: 'ind', label: 'ID lookup' } },
      },
    },
    {
      short: 'Normalization',
      tag: 'technique',
      title: 'Why normalization pays for itself',
      body: [
        'An ID never needs to change, even if the information it identifies changes (e.g. a city renamed for political reasons). Anything meaningful to humans may need editing — if it is duplicated everywhere, every copy must be updated, which costs extra writes and risks <b>inconsistency</b> (some copies updated, others not).',
        'Removing such duplication is the idea behind <span class="term">normalization</span>. But normalizing needs <b>many-to-one</b> relationships (many people, one region) — and those don’t fit nicely into the document model, where joins are often weak or absent.',
      ],
      callout: { kind: 'book', text: 'If the database has no joins, the application must emulate one with multiple queries — shifting work from database to app code.' },
      metrics: { joins: 1 },
      scene: {
        nodes: {
          u1: { kind: 'doc', x: 0, y: 1, label: 'user A', size: 'sm' },
          u2: { kind: 'doc', x: 0, y: 7, label: 'user B', size: 'sm' },
          u3: { kind: 'doc', x: 0, y: 13, label: 'user C', size: 'sm' },
          reg: { kind: 'table', x: 18, y: 7, label: 'regions', sub: 'one row per region', tone: 'blue', state: 'focus' },
        },
        links: { a: { from: 'u1', to: 'reg', curve: -0.2 }, b: { from: 'u2', to: 'reg' }, c: { from: 'u3', to: 'reg', curve: 0.2 } },
      },
    },
    {
      short: 'Figure 2-3/2-4',
      tag: 'problem',
      title: 'Résumés grow many-to-many links',
      body: [
        'Say <code>organization</code> and <code>school_name</code> become <b>entities</b> with their own pages (Figure 2-3) — now many résumés link to the same company or school. Add <b>recommendations</b>: one user writes a note shown on another’s résumé, with the author’s live name and photo — so the recommendation must <i>reference</i> the author’s profile, not copy it.',
        'Data within a dotted rectangle can still be one document, but references to organizations, schools and other users require <b>joins</b> when queried (Figure 2-4).',
      ],
      metrics: { joins: 3 },
      bad: ['joins'],
      scene: {
        nodes: {
          u251: { kind: 'user', x: 2, y: 2, label: 'user 251', sub: 'positions, education' },
          u467: { kind: 'user', x: 2, y: 15, label: 'user 467', sub: 'positions, education, recs' },
          org: { kind: 'app', x: 20, y: 2, label: 'organization', sub: 'company page', tone: 'violet' },
          sch: { kind: 'app', x: 20, y: 9, label: 'school', sub: 'school page', tone: 'teal' },
          rec: { kind: 'doc', x: 34, y: 15, label: 'recommendation', sub: 'written by 251', tone: 'amber' },
        },
        links: {
          a: { from: 'u251', to: 'org', label: 'job at' }, b: { from: 'u251', to: 'sch', label: 'studied at' },
          c: { from: 'u467', to: 'sch' }, d: { from: 'u467', to: 'org', curve: 0.3 },
          e: { from: 'rec', to: 'u251', dash: true }, f: { from: 'u467', to: 'rec' },
        },
      },
    },
    {
      short: 'IMS',
      tag: 'case',
      title: 'IMS: the 1968 ancestor of the document model',
      body: [
        'The most popular 1970s business database was IBM’s <span class="term">Information Management System (IMS)</span> — first built for the Apollo program, commercially released 1968, and still maintained today on OS/390 mainframes.',
        'IMS used the <span class="term">hierarchical model</span>: all data as a tree of records nested within records — remarkably similar to the JSON tree of Figure 2-2. Like document databases, it handled one-to-many well, but made <b>many-to-many relationships difficult</b> and had no joins; developers had to duplicate data or manually resolve references.',
      ],
      callout: { kind: 'insight', text: 'These 1960s problems are very much the same problems developers hit with document databases today.' },
      scene: {
        nodes: {
          root: { kind: 'doc', x: 18, y: 1, label: 'IMS record', sub: 'tree, nested', tone: 'green' },
          c1: { kind: 'doc', x: 6, y: 9, label: 'child', size: 'sm' },
          c2: { kind: 'doc', x: 18, y: 9, label: 'child', size: 'sm' },
          c3: { kind: 'doc', x: 30, y: 9, label: 'child', size: 'sm' },
        },
        links: { a: { from: 'root', to: 'c1' }, b: { from: 'root', to: 'c2' }, c: { from: 'root', to: 'c3' } },
        notes: [{ x: 4, y: 15, w: 16, text: 'Many-to-many? No joins — duplicate or manually resolve references.', tone: 'red' }],
      },
    },
    {
      short: 'CODASYL',
      tag: 'case',
      title: 'The network model: records with multiple parents',
      body: [
        'Two solutions competed through the 1970s: the <b>relational model</b> (won, became SQL) and the <span class="term">network model</span>, standardized by the CODASYL committee — a generalization of the hierarchical model where a record can have <b>multiple parents</b> (e.g. one "Greater Seattle Area" region record, linked from every user who lives there).',
        'Links were not foreign keys but more like in-memory <b>pointers</b> stored on disk. The only way to reach a record was to follow a chain of links — an <span class="term">access path</span> — and with many-to-many relationships, several different paths could lead to the same record. Even CODASYL committee members compared this to navigating an n-dimensional space.',
      ],
      callout: { kind: 'warn', text: 'A query moved a cursor by iterating lists and following access paths — imperative, like COBOL stepping through records one at a time.' },
      metrics: { paths: 3 },
      bad: ['paths'],
      scene: {
        nodes: {
          region: { kind: 'doc', x: 18, y: 1, label: 'Seattle (region)', tone: 'violet', state: 'focus' },
          u1: { kind: 'user', x: 2, y: 11, label: 'user A', size: 'sm' },
          u2: { kind: 'user', x: 14, y: 11, label: 'user B', size: 'sm' },
          u3: { kind: 'user', x: 26, y: 11, label: 'user C', size: 'sm' },
          cur: { kind: 'worker', icon: 'Route', x: 38, y: 11, label: 'cursor', sub: 'app tracks paths', state: 'hot' },
        },
        links: { a: { from: 'u1', to: 'region' }, b: { from: 'u2', to: 'region' }, c: { from: 'u3', to: 'region' }, d: { from: 'cur', to: 'u3', dash: true } },
      },
    },
    {
      short: 'Relational wins',
      tag: 'solution',
      title: 'The relational model: lay the data out in the open',
      body: [
        'A relation is just a collection of rows — no labyrinthine nested structures, no access paths to follow. Read any rows matching an arbitrary condition; designate key columns; insert a row without worrying about foreign-key relationships elsewhere.',
        'The <span class="term">query optimizer</span> automatically decides join order and which indexes to use — the "access path", but chosen by the database, not hand-coded by the developer. <b>Key insight:</b> build the optimizer once, and every application benefits — versus hand-coding access paths per query.',
      ],
      metrics: { paths: 0 },
      good: ['paths'],
      scene: {
        nodes: {
          dev: { kind: 'user', x: 2, y: 8, label: 'Developer' },
          sql: { kind: 'app', icon: 'Terminal', x: 15, y: 8, label: 'SQL query', sub: '"what", not "how"' },
          opt: { kind: 'worker', icon: 'Cog', x: 28, y: 8, label: 'Query optimizer', sub: 'picks the access path', state: 'focus', tone: 'blue' },
        },
        links: { a: { from: 'dev', to: 'sql' }, b: { from: 'sql', to: 'opt' } },
        flows: [{ link: 'b', kind: 'req', rate: 0.6 }],
      },
    },
    {
      short: 'Today',
      tag: 'tradeoff',
      title: 'Relational and document today: not so different underneath',
      body: [
        'Document databases reverted to the hierarchical model in one respect — nesting records within their parent (Figure 2-1’s child tables, kept inline instead). But for <b>many-to-one and many-to-many</b>, relational and document are not fundamentally different: in both, a related item is referenced by a unique ID — a <b>foreign key</b> in the relational model, a <b>document reference</b> in the document model — resolved at <i>read</i> time via join or follow-up queries.',
        'Document databases, though, have not followed CODASYL down the path of resolving references at <i>write</i> (insert) time.',
      ],
      scene: {
        nodes: {
          relr: { kind: 'table', x: 4, y: 6, label: 'Relational', sub: 'foreign key', tone: 'blue' },
          docr: { kind: 'doc', x: 24, y: 6, label: 'Document', sub: 'document reference', tone: 'green' },
        },
        notes: [{ x: 4, y: 13, w: 24, text: 'Both resolve the reference at read time, by join or follow-up query', tone: 'gray' }],
      },
    },
    {
      short: 'Which is simpler',
      tag: 'tradeoff',
      title: 'Which model leads to simpler application code?',
      body: [
        'If data is document-like (a tree of one-to-many, typically loaded whole), the document model wins: the relational technique of <span class="term">shredding</span> — splitting a document into many tables — can mean cumbersome schemas and complicated code.',
        'But the document model can’t refer directly to a nested item (you must say "the second item in positions for user 251"), and if many-to-many relationships matter, it becomes awkward: denormalizing adds app-side consistency work, and emulated joins move complexity into the app and are usually slower. For highly interconnected data, the document model is awkward, relational is acceptable, and <b>graph models are most natural</b> (next lesson).',
      ],
      compare: {
        head: ['Data shape', 'Best fit'],
        rows: [
          ['Tree, mostly self-contained', 'Document model'],
          ['Some many-to-one / many-to-many', 'Relational model'],
          ['Highly interconnected', 'Graph model'],
        ],
      },
      scene: {
        nodes: {
          tree: { kind: 'doc', x: 2, y: 8, label: 'Document', sub: 'tree-shaped', tone: 'green' },
          rel: { kind: 'table', x: 17, y: 8, label: 'Relational', sub: 'some joins', tone: 'blue' },
          graph: { kind: 'graph', x: 32, y: 8, label: 'Graph', sub: 'highly connected', tone: 'violet' },
        },
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: from IMS to the relational win, and the document rematch',
      body: [
        'IDs beat duplicated text; normalization needs many-to-one relationships. IMS’s hierarchical model and CODASYL’s network model both struggled with many-to-many and relied on brittle access paths. The relational model’s generality — and its query optimizer — won the "great debate" of the 1970s.',
        'Document and relational databases both resolve many-to-many references by ID at read time; the real choice is about data shape, not a rerun of 1970s history.',
      ],
      compare: {
        head: ['Model', 'Many-to-many', 'Access'],
        rows: [
          ['Hierarchical (IMS)', 'Difficult, no joins', 'Tree path only'],
          ['Network (CODASYL)', 'Supported via pointers', 'Manual access path'],
          ['Relational', 'Easy, via joins', 'Query optimizer picks path'],
          ['Document', 'Weak/no joins', 'ID reference, resolved at read'],
        ],
      },
      quiz: {
        q: 'What was the key structural difference between the hierarchical (IMS) and network (CODASYL) models?',
        options: ['In the network model a record could have multiple parents, enabling many-to-many links', 'CODASYL used SQL while IMS used JSON', 'IMS supported joins and CODASYL did not'],
        answer: 0,
        explain: 'IMS trees give every record exactly one parent. CODASYL generalized this so a record could have multiple parents — e.g. one region record linked from many users — supporting many-to-one and many-to-many relationships.',
      },
      scene: {
        timeline: {
          w: 36, span: [1968, 1985], axis: 'year →',
          lanes: [
            { id: 'h', label: 'Hierarchical', kind: 'doc', tone: 'gray' },
            { id: 'n', label: 'Network', kind: 'app', tone: 'orange' },
            { id: 'r', label: 'Relational', kind: 'table', tone: 'blue' },
          ],
          items: [
            { bar: 'IMS released 1968, in use', lane: 'h', t: 1968, t2: 1985, tone: 'gray' },
            { bar: 'CODASYL standardized, fades', lane: 'n', t: 1971, t2: 1983, tone: 'orange' },
            { bar: 'Codd 1970, rises, takes over', lane: 'r', t: 1970, t2: 1985, tone: 'blue' },
          ],
        },
      },
    },
  ],
};

// Chapter 2 · Many-to-one/many-to-many, and the IMS/network/relational "great debate" (pp. 31–38, Figures 2-3, 2-4)
export default {
  id: 'c2-relationships-history',
  chapter: 2,
  order: 2,
  title: 'Many-to-Many, and the Great Debate',
  summary: 'Why IDs beat copied text, how résumés grow many-to-many links, and the 1970s fight between hierarchical, network, and relational models.',
  minutes: 13,
  level: 'intermediate',
  pages: '31–38',
  covers: ['Many-to-one and many-to-many relationships', 'Are document databases repeating history?', 'Relational vs. document databases today'],
  legend: ['read', 'write'],
  metrics: [
    { id: 'joins', label: 'Kinds of reference shown', icon: 'Share2' },
    { id: 'paths', label: 'Access paths to remember', icon: 'Route' },
  ],
  goals: [
    { text: 'IDs over free text: why normalization pays off', step: 2 },
    { text: 'Résumés grow many-to-many links over time', step: 3 },
    { text: 'IMS and the limits of nested records', step: 4 },
    { text: 'CODASYL’s network model and manual access paths', step: 5 },
    { text: 'How a query optimizer chooses an access path', step: 6 },
  ],
  steps: [
    {
      short: 'ID or text?',
      tag: 'setup',
      title: 'If a region changes its name, how many profiles change?',
      body: [
        'A thousand profiles show “Greater Seattle Area”. If each stores the text, a rename means editing a thousand copies. If each stores <b>region_id = us:91</b>, update one region record and leave the profiles alone. Industry 131 works the same way for “Philanthropy”.',
        'A list of distinct regions can also separate cities with the same name, supply translations and connect Seattle to Washington for statewide searches. Those facts come from the list, not the ID itself.',
        'Free text is appropriate when you want the user’s exact words, not the current name of a shared entity.',
      ],
      scene: {
        nodes: {
          user: { kind: 'doc', x: 0, y: 6, label: 'user 251', sub: 'us:91 and 131' },
          reg: { kind: 'table', x: 18, y: 2, label: 'regions', sub: 'us:91 → Greater Seattle Area', tone: 'blue' },
          ind: { kind: 'table', x: 18, y: 11, label: 'industries', sub: '131 → Philanthropy', tone: 'teal' },
        },
        links: { a: { from: 'user', to: 'reg', label: 'region_id' }, b: { from: 'user', to: 'ind', label: 'industry_id' } },
      },
    },
    {
      short: 'Normalization',
      tag: 'technique',
      title: 'One name to maintain, one reference to resolve',
      body: [
        'Read the arrows from profiles to regions. Each profile picks one region; many profiles can pick the same one. That is <b>many-to-one</b>. Starting at the region and listing its profiles gives the reverse view: <b>one-to-many</b>.',
        'Keeping the region’s current name on the region record avoids conflicting copies. This is an example of <span class="term">normalization</span>. A stable ID keeps the link intact when the label changes.',
        'The cost moves to reads. A <b>join</b> pairs each profile with the region whose ID matches. If the store cannot do that join, the app must resolve the IDs.',
      ],
      callout: { kind: 'insight', text: 'A page with 50 profiles need not make 50 extra requests. Fetch the distinct region IDs in one batch or cache a small region list. A cache also needs a way to pick up renames.' },
      metrics: { joins: 1 },
      scene: {
        nodes: {
          u1: { kind: 'doc', x: 0, y: 1, label: 'user A', size: 'sm' },
          u2: { kind: 'doc', x: 0, y: 7, label: 'user B', size: 'sm' },
          u3: { kind: 'doc', x: 0, y: 13, label: 'user C', size: 'sm' },
          reg: { kind: 'table', x: 18, y: 7, label: 'regions', sub: 'one row, many people', tone: 'blue', state: 'focus' },
        },
        links: { a: { from: 'u1', to: 'reg', curve: -0.2 }, b: { from: 'u2', to: 'reg' }, c: { from: 'u3', to: 'reg', curve: 0.2 } },
        notes: [{ x: 18, y: 13, w: 16, text: 'Many people, one region: a many-to-one link', tone: 'gray' }],
      },
    },
    {
      short: 'Figure 2-3/2-4',
      tag: 'problem',
      title: 'Résumés grow many-to-many links',
      body: [
        'A job belongs to one profile and names one employer. But a person can work for several employers, and an employer can hire many people. So <b>person ↔ employer</b> is many-to-many, even though <b>job → employer</b> is many-to-one. The job also holds facts about that relationship, such as the title.',
        'Company and school pages turn plain names into references. Keep the IDs in the résumé and fetch the current logos from the shared records.',
        'In Figure 2-4, user 251 receives a recommendation from user 467. Store the text on 251’s profile with <b>author_id = 467</b>. To display the author’s latest photo, follow that ID to 467. The direction of the lookup is the reverse of “467 recommends 251”.',
      ],
      metrics: { joins: 3 },
      bad: ['joins'],
      scene: {
        nodes: {
          u251: { kind: 'user', x: 2, y: 2, label: 'user 251', sub: 'recipient' },
          u467: { kind: 'user', x: 2, y: 15, label: 'user 467', sub: 'author' },
          org: { kind: 'app', x: 20, y: 2, label: 'organization', sub: 'own page, logo', tone: 'violet' },
          sch: { kind: 'app', x: 20, y: 9, label: 'school', sub: 'own page', tone: 'teal' },
          rec: { kind: 'doc', x: 34, y: 15, label: 'recommendation', sub: 'author_id: 467', tone: 'amber' },
        },
        links: {
          a: { from: 'u251', to: 'org', label: 'job at' }, b: { from: 'u251', to: 'sch', label: 'studied at' },
          c: { from: 'u467', to: 'sch' }, d: { from: 'u467', to: 'org', curve: 0.3 },
          e: { from: 'rec', to: 'u467', dash: true, label: 'author' }, f: { from: 'u251', to: 'rec', curve: -0.35, label: 'received' },
        },
      },
    },
    {
      short: 'IMS',
      tag: 'case',
      title: 'IMS: the hierarchical model, and a document-shaped tree',
      body: [
        'Many-to-many links and joins are routine in relational databases. Document databases reopened the question of how to represent them. The question is older than NoSQL.',
        'IBM built its <span class="term">Information Management System (IMS)</span> to track inventory for the Apollo program. Released commercially in 1968, it became a popular business database in the 1970s.',
        'IMS used the <span class="term">hierarchical model</span>. All data was a tree of records nested inside records, much like the JSON tree in Figure 2-2. Like document databases, it worked well for one-to-many relationships.',
        'Many-to-many relationships were difficult, and it did not support joins. Developers either duplicated (denormalized) data, or resolved references from one record to another by hand.',
      ],
      callout: { kind: 'insight', text: 'The problems of the 1960s are the same problems developers run into with document databases today.' },
      scene: {
        nodes: {
          root: { kind: 'doc', x: 18, y: 1, label: 'IMS record', sub: 'tree of nested records', tone: 'green' },
          c1: { kind: 'doc', x: 6, y: 9, label: 'child', size: 'sm' },
          c2: { kind: 'doc', x: 18, y: 9, label: 'child', size: 'sm' },
          c3: { kind: 'doc', x: 30, y: 9, label: 'child', size: 'sm' },
        },
        links: { a: { from: 'root', to: 'c1' }, b: { from: 'root', to: 'c2' }, c: { from: 'root', to: 'c3' } },
        notes: [{ x: 4, y: 14, w: 28, text: 'Many-to-many: no joins. Duplicate the data, or resolve the reference by hand.', tone: 'red' }],
      },
    },
    {
      short: 'CODASYL',
      tag: 'case',
      title: 'The network model: a record can have several parents',
      body: [
        'In a tree, each non-root record has one parent. The <span class="term">network model</span>, standardised by the CODASYL committee, let three user records point to one shared region. These stored links worked like pointers rather than values to match in a join.',
        'The program moved a cursor from a starting record along a sequence of links called an <span class="term">access path</span>. It had to know which links to follow. In the 1970s, developers debated whether navigation or relational queries offered a better way to handle shared records.',
      ],
      callout: { kind: 'warn', text: 'A path from user to region may be fast. Now ask for all users in a region. Without a suitable path back, you may need a scan or a new path and changes to code that navigates the old layout.' },
      metrics: { paths: 3 },
      bad: ['paths'],
      scene: {
        nodes: {
          region: { kind: 'doc', x: 16, y: 1, label: 'Greater Seattle Area', sub: 'one region record', tone: 'violet', state: 'focus' },
          u1: { kind: 'user', x: 2, y: 11, label: 'user A', size: 'sm' },
          u2: { kind: 'user', x: 14, y: 11, label: 'user B', size: 'sm' },
          u3: { kind: 'user', x: 26, y: 11, label: 'user C', size: 'sm' },
          cur: { kind: 'worker', icon: 'Route', x: 36, y: 11, label: 'cursor', sub: 'follows one path', state: 'hot' },
        },
        links: { a: { from: 'u1', to: 'region' }, b: { from: 'u2', to: 'region' }, c: { from: 'u3', to: 'region' }, d: { from: 'cur', to: 'u3', dash: true } },
        notes: [{ x: 16, y: 6, w: 16, text: 'The region record has many parents: the users.', tone: 'gray' }],
      },
    },
    {
      short: 'Relational wins',
      tag: 'solution',
      title: 'The relational model: lay the data out in the open',
      body: [
        'Ask for users where <b>region_id = “us:91”</b>. The <span class="term">query optimizer</span> chooses an access path: scan rows, use an index, or combine operations with other parts of the query.',
        'Add an index and the same SQL can use it. If almost everyone is in that region, scanning the table may still cost less. The optimizer estimates costs; it does not promise to use each new index.',
        'The database team builds this logic once. Every application can benefit without rewriting its queries to follow a new path.',
      ],
      metrics: { paths: 0 },
      good: ['paths'],
      scene: {
        nodes: {
          dev: { kind: 'user', x: 2, y: 8, label: 'Developer' },
          sql: { kind: 'app', icon: 'Terminal', x: 15, y: 8, label: 'SQL query', sub: 'names the result' },
          opt: { kind: 'worker', icon: 'Cog', x: 28, y: 8, label: 'Query optimizer', sub: 'picks the access path', state: 'focus', tone: 'blue' },
        },
        links: { a: { from: 'dev', to: 'sql' }, b: { from: 'sql', to: 'opt' } },
        flows: [{ link: 'b', kind: 'req', rate: 0.6 }],
        notes: [{ x: 15, y: 13, w: 18, text: 'A new index does not require a new query.', tone: 'gray' }],
      },
    },
    {
      short: 'Today',
      tag: 'tradeoff',
      title: 'Many-to-many today: an ID, resolved when you read',
      body: [
        'Document databases went back to the hierarchical model in one way. One-to-many records, such as positions, education, and contact_info in Figure 2-1, are nested inside the parent record instead of stored in a separate table.',
        'For many-to-one and many-to-many relationships, relational and document databases are not fundamentally different. In both, the related item is referenced by a unique identifier.',
        'The relational model calls that identifier a <b>foreign key</b>. The document model calls it a <b>document reference</b>. The identifier is resolved at read time, by a join or by follow-up queries.',
        'A <b>foreign-key constraint</b> checks that a referenced row exists. It can reject a profile pointing to a missing region, but it does not fetch the region’s name. Conversely, you can join matching values without declaring a constraint.',
        'In CODASYL the join was effectively done at insert time. Document databases have not followed that path.',
      ],
      scene: {
        nodes: {
          relr: { kind: 'table', x: 4, y: 6, label: 'Relational', sub: 'foreign key', tone: 'blue' },
          docr: { kind: 'doc', x: 24, y: 6, label: 'Document', sub: 'document reference', tone: 'green' },
        },
        notes: [{ x: 4, y: 13, w: 28, text: 'Both resolve the ID at read time. CODASYL wired the link at insert time.', tone: 'gray' }],
      },
    },
    {
      short: 'Which is simpler',
      tag: 'tradeoff',
      title: 'Which model leads to simpler application code?',
      body: [
        'If you usually load jobs and education with one profile, embedding them avoids assembling many child rows. Splitting the tree into tables is called <span class="term">shredding</span>. It pays off when the parts need independent queries or updates.',
        'Try linking a comment to “the second job”. Insert a new job at the front and the link points to the wrong one. Give each job a stable ID if you need to refer to it independently, even if it stays nested.',
        'For shared employers, compare a database join with the cost of extra requests or maintaining copied names. For questions about paths of unknown length, a graph query may express the task more directly.',
      ],
      compare: {
        head: ['Data shape', 'Best fit'],
        rows: [
          ['Tree of one-to-many, usually loaded whole', 'Document model'],
          ['Many-to-one or simple many-to-many', 'Relational model'],
          ['Highly interconnected', 'Graph model'],
        ],
      },
      scene: {
        nodes: {
          tree: { kind: 'doc', x: 2, y: 8, label: 'Document', sub: 'one-to-many tree', tone: 'green' },
          rel: { kind: 'table', x: 17, y: 8, label: 'Relational', sub: 'joins are ordinary', tone: 'blue' },
          graph: { kind: 'graph', x: 32, y: 8, label: 'Graph', sub: 'highly connected', tone: 'violet' },
        },
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: IDs, IMS, CODASYL, and the relational optimizer',
      body: [
        'Store an ID when the human-readable text should live in one place. That is normalization, and it needs many-to-one relationships. As features accumulate, résumés also pick up many-to-many references: organizations, schools, and the authors of recommendations.',
        'IMS stored a tree and had no joins, so many-to-many data was duplicated or resolved by hand. CODASYL let a record have several parents, but the programmer followed access paths and rewrote them by hand. The relational model stores rows in the open, and a query optimizer picks the path.',
        'Document databases repeat the hierarchical nesting. They do not repeat CODASYL: a document reference is resolved at read time, like a foreign key. Which model keeps the application code simpler depends on the relationships in the data.',
      ],
      compare: {
        head: ['Model', 'Many-to-many', 'Access'],
        rows: [
          ['Hierarchical (IMS)', 'Difficult, and no joins', 'The tree only'],
          ['Network (CODASYL)', 'Several parents, via pointers', 'A path the programmer follows'],
          ['Relational', 'Joins on keys', 'The query optimizer picks the path'],
          ['Document', 'A document reference', 'Resolved at read time, not at insert'],
        ],
      },
      quiz: {
        q: 'What was the key structural difference between the hierarchical (IMS) and network (CODASYL) models?',
        options: ['In the network model a record could have multiple parents, enabling many-to-many links', 'CODASYL used SQL while IMS used JSON', 'IMS supported joins and CODASYL did not'],
        answer: 0,
        explain: 'A non-root record in a tree has one parent. CODASYL allowed several users to point to the same region record. That sharing avoided copies but left the programmer responsible for navigating the links.',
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
            { bar: 'IMS, released 1968, still maintained', lane: 'h', t: 1968, t2: 1985, tone: 'gray' },
            { bar: 'CODASYL through the 1970s debate', lane: 'n', t: 1970, t2: 1980, tone: 'orange' },
            { bar: 'Codd 1970, then takes over', lane: 'r', t: 1970, t2: 1985, tone: 'blue' },
          ],
        },
      },
    },
  ],
};

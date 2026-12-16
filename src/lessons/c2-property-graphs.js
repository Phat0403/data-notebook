// Chapter 2 · Graph-like data models, property graphs, and Cypher (pp. 48–55, Figure 2-5, Examples 2-2/2-3/2-4)
export default {
  id: 'c2-property-graphs',
  chapter: 2,
  order: 5,
  title: 'Graph Models: Property Graphs and Cypher',
  summary: 'When many-to-many relationships dominate, model data as a graph. Lucy and Alain’s family tree, in the property graph model and in Cypher.',
  minutes: 14,
  level: 'intermediate',
  pages: '48–55',
  covers: ['Property graphs', 'The Cypher query language', 'Graph queries in SQL'],
  legend: ['read', 'write'],
  metrics: [
    { id: 'joins', label: 'Joins needed', icon: 'Share2' },
    { id: 'linesSql', label: 'Query length (lines)', icon: 'Code' },
  ],
  goals: [
    { text: 'When to reach for a graph model: everything potentially related to everything', step: 1 },
    { text: 'The property graph model: vertices and edges with properties', step: 2 },
    { text: 'Figure 2-5: Lucy and Alain, with varying granularity and no fixed schema', step: 3 },
    { text: 'Cypher: creating and pattern-matching a graph declaratively', step: 5 },
    { text: 'Why the same query takes 29 lines of recursive SQL', step: 7 },
  ],
  steps: [
    {
      short: 'When?',
      tag: 'setup',
      title: 'Graph-like data models',
      body: [
        'If data is mostly one-to-many (tree-shaped) or unrelated, use the document model. But when <b>many-to-many relationships are common</b>, modelling data as a graph becomes natural. A graph has <span class="term">vertices</span> (nodes/entities) and <span class="term">edges</span> (relationships/arcs).',
        'Typical examples: <b>social graphs</b> (people, who-knows-whom), <b>the web graph</b> (pages, links), <b>road/rail networks</b> (junctions, roads). Well-known algorithms run on them — shortest path for routing, PageRank for ranking. Facebook keeps one graph with many vertex/edge types (people, locations, events, checkins, comments) for everything at once.',
      ],
      scene: {
        nodes: {
          soc: { kind: 'users', x: 2, y: 1, label: 'Social graph', sub: 'people, friendships', tone: 'violet' },
          web: { kind: 'app', icon: 'Globe', x: 2, y: 11, label: 'Web graph', sub: 'pages, links', tone: 'teal' },
          road: { kind: 'app', icon: 'Map', x: 22, y: 1, label: 'Road network', sub: 'junctions, roads', tone: 'orange' },
          fb: { kind: 'graph', x: 22, y: 11, label: 'Facebook graph', sub: 'many vertex/edge types', tone: 'blue', state: 'focus' },
        },
      },
    },
    {
      short: 'Model',
      tag: 'technique',
      title: 'The property graph model',
      body: [
        'Each <b>vertex</b> has: a unique ID, a set of outgoing edges, a set of incoming edges, and a collection of properties (key-value pairs). Each <b>edge</b> has: a unique ID, a tail vertex, a head vertex, a label naming the relationship, and its own properties.',
        'You can think of it as two relational tables — one for vertices, one for edges — with <code>tail_vertex</code>/<code>head_vertex</code> columns, and indexes on both so you can efficiently traverse a path forwards or backwards (Example 2-2). <b>Any</b> vertex can connect to any other — no schema restricts which kinds associate.',
      ],
      callout: { kind: 'book', text: 'Different edge labels let you store several kinds of information in one graph while keeping a clean data model — and graphs are good for evolvability.' },
      metrics: { linesSql: 13 },
      scene: {
        groups: {
          verts: { x: 0, y: 1, label: 'vertices', dir: 'col', cw: 20, tone: 'blue', cells: ['vertex_id | properties (json)'] },
          edges: { x: 0, y: 9, label: 'edges', dir: 'col', cw: 20, tone: 'violet', cells: ['edge_id | tail | head | label | properties'] },
        },
        notes: [{ x: 24, y: 4, w: 10, text: 'Indexed on tail_vertex and head_vertex → traverse either direction', tone: 'gray' }],
      },
    },
    {
      short: 'Figure 2-5',
      tag: 'case',
      title: 'Figure 2-5: Lucy, Alain, and varying granularity',
      body: [
        'Lucy (born Idaho, USA) and Alain (born Beaune, France) are married and live in London. Locations nest: continent → country → state/région → city, each a <code>WITHIN</code> edge, but the <b>granularity varies</b> — Lucy’s birthplace is known only to the state level, her residence down to the city.',
        'France has <i>départements</i> and <i>régions</i>; the US has counties and states — different regional structures per country, hard to express in one fixed relational schema, but natural for a graph with no imposed shape.',
      ],
      metrics: { joins: 5 },
      scene: {
        nodes: {
          na: { kind: 'app', icon: 'Map', x: 2, y: 1, label: 'North America', size: 'sm' },
          usa: { kind: 'app', x: 2, y: 7, label: 'United States', size: 'sm' },
          idaho: { kind: 'app', x: 2, y: 13, label: 'Idaho (state)', size: 'sm' },
          eu: { kind: 'app', icon: 'Map', x: 22, y: 1, label: 'Europe', size: 'sm' },
          uk: { kind: 'app', x: 22, y: 7, label: 'United Kingdom', size: 'sm' },
          london: { kind: 'app', x: 22, y: 13, label: 'London', sub: 'city', size: 'sm' },
          france: { kind: 'app', x: 36, y: 7, label: 'France', size: 'sm' },
          lucy: { kind: 'user', x: 10, y: 18, label: 'Lucy', tone: 'green' },
          alain: { kind: 'user', x: 30, y: 18, label: 'Alain', tone: 'green' },
        },
        links: {
          a: { from: 'usa', to: 'na', label: 'within' }, b: { from: 'idaho', to: 'usa', label: 'within' },
          c: { from: 'uk', to: 'eu', label: 'within' }, d: { from: 'london', to: 'uk', label: 'within' },
          e: { from: 'france', to: 'eu', label: 'within' },
          f: { from: 'lucy', to: 'idaho', label: 'born_in' }, g: { from: 'lucy', to: 'london', label: 'lives_in' },
          h: { from: 'alain', to: 'france', label: 'born_in' }, i: { from: 'alain', to: 'london', label: 'lives_in' },
          m: { from: 'lucy', to: 'alain', label: 'married', dash: true },
        },
      },
    },
    {
      short: 'Allergies',
      tag: 'insight',
      title: 'Graphs are good for evolvability',
      body: [
        'Say you later want to track food allergies: add a vertex per allergen, an edge from a person to an allergen they’re allergic to, and link allergens to foods that contain them — now you can query what is safe for each person to eat.',
        'As features are added, a graph can be extended without redesigning a schema — one of its biggest practical advantages over a fixed relational layout.',
      ],
      scene: {
        nodes: {
          lucy: { kind: 'user', x: 2, y: 6, label: 'Lucy', tone: 'green' },
          allergy: { kind: 'app', icon: 'TriangleAlert', x: 16, y: 6, label: 'peanuts', sub: 'allergen', tone: 'red' },
          food: { kind: 'app', icon: 'Package', x: 30, y: 6, label: 'satay sauce', sub: 'food' },
        },
        links: { a: { from: 'lucy', to: 'allergy', label: 'allergic_to' }, b: { from: 'food', to: 'allergy', label: 'contains' } },
      },
    },
    {
      short: 'Cypher insert',
      tag: 'technique',
      title: 'Cypher: inserting the graph',
      body: [
        '<span class="term">Cypher</span> is a declarative query language for property graphs, created for Neo4j (named after a character in The Matrix, unrelated to cryptographic ciphers). Example 2-3 creates part of Figure 2-5 with arrow notation: <code>(Idaho) -[:WITHIN]-&gt; (USA) -[:WITHIN]-&gt; (NAmerica)</code> and <code>(Lucy) -[:BORN_IN]-&gt; (Idaho)</code>, giving each vertex a symbolic name and properties in braces.',
      ],
      scene: {
        nodes: {
          idaho: { kind: 'app', x: 2, y: 6, label: 'Idaho', sub: "type: 'state'", tone: 'violet' },
          usa: { kind: 'app', x: 18, y: 6, label: 'USA', sub: "type: 'country'", tone: 'violet' },
          na: { kind: 'app', x: 34, y: 6, label: 'North America', sub: "type: 'continent'", tone: 'violet' },
          lucy: { kind: 'user', x: 2, y: 15, label: 'Lucy', tone: 'green' },
        },
        links: { a: { from: 'idaho', to: 'usa', label: 'WITHIN' }, b: { from: 'usa', to: 'na', label: 'WITHIN' }, c: { from: 'lucy', to: 'idaho', label: 'BORN_IN' } },
      },
    },
    {
      short: 'Cypher query',
      tag: 'solution',
      title: 'Cypher: who emigrated from the US to Europe?',
      body: [
        'Example 2-4: <code>MATCH (person)-[:BORN_IN]-&gt;()-[:WITHIN*0..]-&gt;(us {name:\'United States\'}), (person)-[:LIVES_IN]-&gt;()-[:WITHIN*0..]-&gt;(eu {name:\'Europe\'}) RETURN person.name</code>. <code>:WITHIN*0..</code> means "follow a WITHIN edge, zero or more times" — like the <code>*</code> in a regular expression — handling the <b>variable-length</b> chain from city up to continent.',
        'You never specify <i>how</i> to execute it: the query optimizer might scan people and check their locations, or start from the two Location vertices and work backwards via incoming edges — your choice of execution strategy is the database’s job.',
      ],
      metrics: { joins: 2, linesSql: 4 },
      good: ['linesSql'],
      scene: {
        nodes: {
          person: { kind: 'user', x: 18, y: 1, label: 'person', state: 'focus' },
          us: { kind: 'app', x: 2, y: 13, label: "name: 'United States'", tone: 'blue' },
          eu: { kind: 'app', x: 34, y: 13, label: "name: 'Europe'", tone: 'blue' },
        },
        links: { a: { from: 'person', to: 'us', label: 'BORN_IN → WITHIN*', dash: true }, b: { from: 'person', to: 'eu', label: 'LIVES_IN → WITHIN*', dash: true } },
      },
    },
    {
      short: 'SQL version',
      tag: 'tradeoff',
      title: 'Graph queries in SQL: recursive common table expressions',
      body: [
        'Graph data can live in relational tables (Example 2-2), but querying it needs a <b>variable number of joins, not fixed in advance</b> — you don’t know how many WITHIN edges you’ll have to traverse before reaching the vertex you’re looking for. SQL:1999’s <code>WITH RECURSIVE</code> common table expressions handle variable-length traversal: build an <code>in_usa</code> set by starting from the "United States" vertex and repeatedly following incoming <code>within</code> edges (<code>UNION</code> with the growing set), likewise an <code>in_europe</code> set, then <code>born_in_usa</code> and <code>lives_in_europe</code> sets, and finally join person vertices present in both.',
        'Supported in PostgreSQL, IBM DB2, Oracle and SQL Server — but <b>very clumsy</b> next to Cypher: 29 lines versus 4, for the same query.',
      ],
      callout: { kind: 'book', text: 'If the same query takes 4 lines in one language and 29 in another, that just shows different data models are designed for different use cases.' },
      metrics: { linesSql: 29 },
      bad: ['linesSql'],
      scene: {
        groups: {
          usa: { x: 0, y: 1, label: 'in_usa (recursive)', dir: 'col', cw: 18, tone: 'blue', cells: ['United States', '+ incoming within edges …'] },
          eur: { x: 0, y: 7, label: 'in_europe (recursive)', dir: 'col', cw: 18, tone: 'blue', cells: ['Europe', '+ incoming within edges …'] },
          bu: { x: 20, y: 1, label: 'born_in_usa', dir: 'col', cw: 14, tone: 'violet', cells: ['people via born_in'] },
          le: { x: 20, y: 7, label: 'lives_in_europe', dir: 'col', cw: 14, tone: 'violet', cells: ['people via lives_in'] },
          result: { x: 36, y: 4, label: 'JOIN → result', dir: 'col', cw: 10, tone: 'green', cells: ['Lucy'] },
        },
        links: { a: { from: 'usa', to: 'bu' }, b: { from: 'eur', to: 'le' }, c: { from: 'bu', to: 'result' }, d: { from: 'le', to: 'result' } },
      },
    },
    {
      short: 'Not CODASYL',
      tag: 'insight',
      title: 'Graph databases are not CODASYL reborn',
      body: [
        'They resemble the 1970s network model at first glance, but differ: CODASYL enforced a schema restricting which record types nest in which; graph databases let <b>any vertex link to any other</b>. CODASYL could only be reached via an access path; graph databases let you reference any vertex directly by ID or via a property index.',
        'CODASYL children were an <b>ordered set</b> the database had to maintain; graph databases define no ordering (you only sort at query time). And CODASYL queries were imperative and brittle; graph databases mostly offer declarative languages like Cypher or SPARQL, alongside imperative traversal if you want it.',
      ],
      scene: {
        nodes: {
          codasyl: { kind: 'app', x: 4, y: 6, label: 'CODASYL (1970s)', sub: 'schema, access paths, ordered, imperative', tone: 'gray' },
          graph: { kind: 'graph', x: 24, y: 6, label: 'Graph database', sub: 'no schema, direct ID, unordered, declarative', tone: 'violet' },
        },
        links: { a: { from: 'codasyl', to: 'graph', label: 'not the same', dash: true } },
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: property graphs and their query languages',
      body: [
        'A property graph is vertices and edges, each with properties and a unique ID, with no schema restricting what connects to what — ideal for highly interconnected, evolving data like Lucy and Alain’s family and location graph.',
        'Cypher expresses variable-length traversal concisely with <code>*</code>; the same logic in SQL needs recursive CTEs that are correct but verbose. Next: the triple-store model expresses the same ideas with plain (subject, predicate, object) statements.',
      ],
      compare: {
        head: ['', 'Property graph / Cypher', 'Relational / recursive SQL'],
        rows: [
          ['Schema', 'None — any vertex to any vertex', 'Fixed tables and foreign keys'],
          ['Variable-length path', '*0.. operator', 'WITH RECURSIVE CTE'],
          ['Query length (our example)', '4 lines', '29 lines'],
        ],
      },
      quiz: {
        q: 'Why does querying graph data in SQL need recursive common table expressions?',
        options: ['Because the number of joins (hops through WITHIN edges) isn’t known in advance', 'Because SQL cannot express foreign keys', 'Because relational databases cannot store JSON properties'],
        answer: 0,
        explain: 'A location hierarchy can be an arbitrary number of levels deep, so the number of joins is not fixed in advance. Cypher’s *0.. expresses this directly; SQL needs WITH RECURSIVE to build up the same traversal.',
      },
      scene: {
        nodes: {
          pg: { kind: 'graph', x: 4, y: 6, label: 'Property graph', tone: 'violet' },
          cypher: { kind: 'app', x: 20, y: 1, label: 'Cypher', sub: '4 lines', tone: 'green' },
          sql: { kind: 'db', x: 20, y: 12, label: 'Recursive SQL', sub: '29 lines', tone: 'red' },
        },
        links: { a: { from: 'pg', to: 'cypher' }, b: { from: 'pg', to: 'sql' } },
      },
    },
  ],
};

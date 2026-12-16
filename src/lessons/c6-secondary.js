// Chapter 6 · Partitioning and secondary indexes: document-partitioned vs. term-partitioned (pp. 196–200, Figures 6-4, 6-5)
const carsP0 = {
  x: 0, y: 0, label: 'Partition 0', dir: 'col', cw: 16,
  cells: [
    { t: '191: red Honda, Palo Alto' },
    { t: '214: black Dodge, San Jose' },
    { t: '306: red Ford, Sunnyvale' },
  ],
};
const carsP1 = {
  x: 20, y: 0, label: 'Partition 1', dir: 'col', cw: 16,
  cells: [
    { t: '515: silver Ford, Milpitas' },
    { t: '768: red Volvo, Cupertino' },
    { t: '893: silver Audi, Santa Clara' },
  ],
};

const localIdxP0 = {
  x: 0, y: 7, label: 'Local index (partition 0)', dir: 'col', cw: 16,
  cells: [
    { t: 'color:red → [191, 306]', mark: 'hit' },
    { t: 'color:black → [214]' },
    { t: 'make:Ford → [306]' },
    { t: 'make:Honda → [191]' },
  ],
};
const localIdxP1 = {
  x: 20, y: 7, label: 'Local index (partition 1)', dir: 'col', cw: 16,
  cells: [
    { t: 'color:red → [768]', mark: 'hit' },
    { t: 'color:silver → [515, 893]' },
    { t: 'make:Ford → [515]' },
    { t: 'make:Volvo → [768]' },
  ],
};

const globalIdxA = {
  x: 0, y: 7, label: 'Global index p0: terms a–r', dir: 'col', cw: 20,
  cells: [
    { t: 'color:black → [214]' },
    { t: 'color:red → [191, 306, 768]', mark: 'hit' },
    { t: 'make:Ford → [306, 515]' },
  ],
};
const globalIdxB = {
  x: 24, y: 7, label: 'Global index p1: terms s–z', dir: 'col', cw: 20,
  cells: [
    { t: 'color:silver → [515, 893]' },
    { t: 'make:Honda → [191]' },
    { t: 'make:Volvo → [768]' },
  ],
};

export default {
  id: 'c6-secondary',
  chapter: 6,
  order: 3,
  title: 'Partitioning Secondary Indexes',
  summary: 'A secondary index doesn’t map neatly to partitions: by document (local, scatter/gather) or by term (global, fast reads, slower writes).',
  minutes: 12,
  level: 'intermediate',
  pages: '196–200',
  covers: ['Partitioning secondary indexes by document', 'Partitioning secondary indexes by term'],
  legend: ['req', 'write', 'res'],
  metrics: [
    { id: 'parts', label: 'Partitions queried', icon: 'Boxes' },
    { id: 'writelat', label: 'Write cost', icon: 'Pencil' },
    { id: 'readlat', label: 'Read cost', icon: 'Search' },
  ],
  goals: [
    { text: 'Primary key alone routes trivially; secondary indexes don’t', step: 1 },
    { text: 'Document-partitioned (local) index: Figure 6-4', step: 2 },
    { text: 'Scatter/gather reads and tail-latency amplification', step: 3 },
    { text: 'Term-partitioned (global) index: Figure 6-5', step: 5 },
    { text: 'Global index trade-off: fast reads, slow/async writes', step: 6 },
  ],
  steps: [
    {
      short: 'The problem',
      tag: 'problem',
      title: 'Secondary indexes don’t map neatly to partitions',
      body: [
        'If records are only ever looked up by primary key, routing is easy: the key tells you the partition. A <span class="term">secondary index</span> is different — it finds all records matching a value (“find all red cars”, “find all actions by user 123”), and matching records can be <b>anywhere</b>.',
        'Secondary indexes are standard in relational and document databases, and the whole point of search servers like Solr and Elasticsearch. Two main approaches: <b>document-partitioned</b> and <b>term-partitioned</b> indexing.',
      ],
      metrics: { parts: null, writelat: null, readlat: null },
      scene: {
        nodes: {
          q: { kind: 'client', x: 14, y: 0, label: '"Find red cars"' },
          p0: { kind: 'db', x: 0, y: 10, label: 'Partition 0', sub: '?' },
          p1: { kind: 'db', x: 28, y: 10, label: 'Partition 1', sub: '?' },
        },
        links: { a: { from: 'q', to: 'p0' }, b: { from: 'q', to: 'p1' } },
        flows: [{ link: 'a', kind: 'req' }, { link: 'b', kind: 'req' }],
      },
    },
    {
      short: 'By document',
      tag: 'technique',
      title: 'Document-partitioned (local) index — Figure 6-4',
      body: [
        'Used-car listings are partitioned by document ID (IDs 0–499 → partition 0, etc). Each partition builds a secondary index covering <b>only its own</b> documents: whenever a red car is added, that partition adds it to its own <code>color:red</code> entry.',
        'Writing only ever touches the one partition holding the document — simple and local. This is why it’s also called a <span class="term">local index</span>.',
      ],
      metrics: { parts: 1, writelat: 'low', readlat: null },
      scene: { groups: { a: carsP0, b: carsP1, ia: localIdxP0, ib: localIdxP1 } },
    },
    {
      short: 'Scatter/gather',
      tag: 'problem',
      title: 'Reading a local index needs scatter/gather',
      body: [
        'Red cars appear in <b>both</b> partition 0 and partition 1 — nothing keeps matching values together. A search for "red cars" must be sent to <b>every</b> partition, and results combined: <span class="term">scatter/gather</span>.',
        'Even run in parallel, scatter/gather is prone to <b>tail latency amplification</b> (Chapter 1): the whole query waits on the slowest partition. Still widely used: MongoDB, Riak, Cassandra, Elasticsearch, SolrCloud, VoltDB.',
      ],
      callout: { kind: 'warn', text: 'Hard when a query filters on several secondary indexes at once (e.g. color AND make), since no single partitioning avoids scatter/gather for every combination.' },
      metrics: { parts: 2, writelat: 'low', readlat: 'high' },
      bad: ['readlat'],
      scene: {
        nodes: { q: { kind: 'client', x: 14, y: 0, label: '"red cars"' } },
        groups: { a: { ...carsP0, y: 10 }, b: { ...carsP1, y: 10 } },
        links: { a: { from: 'q', to: 'a' }, b: { from: 'q', to: 'b' } },
        flows: [{ link: 'a', kind: 'req', both: true }, { link: 'b', kind: 'req', both: true }],
      },
    },
    {
      short: 'By term',
      tag: 'technique',
      title: 'Term-partitioned (global) index — Figure 6-5',
      body: [
        'Instead, build a <span class="term">global index</span> that covers data from <b>all</b> partitions — but partition the index itself, separately from the primary data. The thing being searched for (a <span class="term">term</span>, e.g. <code>color:red</code>) decides which index partition it lives in.',
        'Here, terms starting a–r go to index partition 0, s–z to partition 1 (the index can instead be partitioned by a hash of the term, for more even load).',
      ],
      metrics: { parts: null, writelat: null, readlat: null },
      scene: { groups: { a: carsP0, b: carsP1, ia: globalIdxA, ib: globalIdxB } },
    },
    {
      short: 'One read',
      tag: 'solution',
      title: 'Global index: reads hit one partition',
      body: [
        'A search for "red cars" (<code>color:red</code>) now only needs to ask the <b>one</b> index partition responsible for that term — a single request instead of scatter/gather.',
      ],
      metrics: { parts: 1, writelat: null, readlat: 'low' },
      good: ['readlat'],
      scene: {
        nodes: { q: { kind: 'client', x: 22, y: 0, label: '"red cars"' } },
        groups: { ia: globalIdxA, ib: globalIdxB },
        links: { a: { from: 'q', to: 'ia' } },
        flows: [{ link: 'a', kind: 'req', both: true }],
      },
    },
    {
      short: 'Slower writes',
      tag: 'tradeoff',
      title: 'The cost: writes touch several index partitions',
      body: [
        'A single document write can update <b>terms on different partitions</b> (color on p0, make perhaps on p1). Keeping the index perfectly up to date would need a <b>distributed transaction</b> across every affected partition — not supported by all databases (Chapters 7 and 9).',
        'In practice, global secondary index updates are often <b>asynchronous</b>. Amazon DynamoDB documents its global indexes as updated "within a fraction of a second" normally, but with longer delays during infrastructure faults.',
      ],
      callout: { kind: 'warn', text: 'A read shortly after a write may not yet see the change in the index.' },
      metrics: { parts: 2, writelat: 'high', readlat: 'low' },
      bad: ['writelat'],
      scene: {
        nodes: { w: { kind: 'client', x: 22, y: 0, label: 'Write: red Tesla' } },
        groups: { ia: { ...globalIdxA, cells: [{ t: 'color:red → […, NEW]', mark: 'new' }, 'color:black → [214]', 'make:Ford → [306, 515]'] }, ib: { ...globalIdxB, cells: ['color:silver → [515, 893]', { t: 'make:Tesla → [NEW]', mark: 'new' }, 'make:Volvo → [768]'] } },
        links: { a: { from: 'w', to: 'ia' }, b: { from: 'w', to: 'ib' } },
        flows: [{ link: 'a', kind: 'write' }, { link: 'b', kind: 'write' }],
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: local vs. global secondary indexes',
      body: ['Document-partitioned (local) indexes keep writes simple but make reads scatter/gather. Term-partitioned (global) indexes make reads a single request but spread and slow down writes, often async.'],
      compare: {
        head: ['', 'Document-partitioned (local)', 'Term-partitioned (global)'],
        rows: [
          ['Index lives with', 'Same partition as the document', 'Own partitioning, by term'],
          ['Write', 'Touches one partition', 'May touch many partitions'],
          ['Read', 'Scatter/gather over all partitions', 'Single partition'],
          ['Used by', 'MongoDB, Riak, Cassandra, Elasticsearch, SolrCloud, VoltDB', 'DynamoDB, Riak Search, Oracle (optional)'],
        ],
      },
      quiz: {
        q: 'Why are global (term-partitioned) secondary indexes often updated asynchronously?',
        options: ['Keeping them instantly consistent needs a distributed transaction across every affected partition', 'The index format is binary and slow to parse', 'Global indexes are only rebuilt once a day by convention'],
        answer: 0,
        explain: 'A write can affect index entries on several partitions; doing that atomically needs a distributed transaction, which most databases avoid, so updates propagate asynchronously instead.',
      },
      metrics: { parts: 1, writelat: 'high', readlat: 'low' },
      scene: { groups: { ia: globalIdxA, ib: globalIdxB } },
    },
  ],
};

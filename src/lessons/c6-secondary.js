// Chapter 6 · Partitioning and secondary indexes: document-partitioned vs. term-partitioned (pp. 196–200, Figures 6-4, 6-5)
const carsP0 = {
  x: 0, y: 0, label: 'Partition 0 · ids 0–499', dir: 'col', cw: 16,
  cells: [
    { t: '191: red Honda, Palo Alto' },
    { t: '214: black Dodge, San Jose' },
    { t: '306: red Ford, Sunnyvale' },
  ],
};
const carsP1 = {
  x: 20, y: 0, label: 'Partition 1 · ids 500–999', dir: 'col', cw: 16,
  cells: [
    { t: '515: silver Ford, Milpitas' },
    { t: '768: red Volvo, Cupertino', mark: 'hit' },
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

// Figure 6-5: colors a–r vs s–z; makes split between f and h.
const globalIdxA = {
  x: 0, y: 7, label: 'Term partition 0', dir: 'col', cw: 20,
  cells: [
    { t: 'color:black → [214]' },
    { t: 'color:red → [191, 306, 768]', mark: 'hit' },
    { t: 'make:Audi → [893]' },
    { t: 'make:Ford → [306, 515]' },
  ],
};
const globalIdxB = {
  x: 24, y: 7, label: 'Term partition 1', dir: 'col', cw: 18,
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
        'If every lookup uses the primary key, the key decides the partition. A <span class="term">secondary index</span> instead searches for a value: all actions by user 123, or every red car.',
        'Matches can sit in any partition. Relational and document databases rely on these indexes, and so do Solr and Elasticsearch. HBase and Voldemort avoided them as too hard to build; Riak added them because they are useful.',
        'Two approaches: partition the index <b>by document</b>, or partition it <b>by term</b>.',
      ],
      metrics: { parts: null, writelat: null, readlat: null },
      scene: {
        nodes: {
          q: { kind: 'client', x: 14, y: 0, label: 'Find red cars' },
          p0: { kind: 'db', x: 0, y: 10, label: 'Partition 0', sub: '191, 306 are red' },
          p1: { kind: 'db', x: 28, y: 10, label: 'Partition 1', sub: '768 is red' },
        },
        links: { a: { from: 'q', to: 'p0' }, b: { from: 'q', to: 'p1' } },
        flows: [{ link: 'a', kind: 'req' }, { link: 'b', kind: 'req' }],
        notes: [{ x: 6, y: 15, w: 22, text: 'color:red is not a primary key, so both partitions can match.' }],
      },
    },
    {
      short: 'By document',
      tag: 'technique',
      title: 'Document-partitioned (local) index — Figure 6-4',
      body: [
        'Used-car listings are partitioned by document id: 0–499 in partition 0, and 500–999 in partition 1. Each partition indexes <b>only its own</b> documents. Add a red car, and that partition appends the id to its own color:red list.',
        'A write touches only the partition that owns the document id. This is a <span class="term">local index</span>. Document 191 (red Honda) stays in partition 0, and document 768 (red Volvo) stays in partition 1.',
      ],
      metrics: { parts: 1, writelat: 'low', readlat: null },
      scene: { groups: { a: carsP0, b: carsP1, ia: localIdxP0, ib: localIdxP1 } },
    },
    {
      short: 'Scatter/gather',
      tag: 'problem',
      title: 'Reading a local index needs scatter/gather',
      body: [
        'Nothing puts every red car in the same partition. In Figure 6-4, 191 and 306 are red in partition 0, and 768 is red in partition 1. A search must go to <b>every</b> partition and combine the results: <span class="term">scatter/gather</span>.',
        'Asking the partitions in parallel does not remove the cost. The query waits on the slowest one, which amplifies tail latency. MongoDB, Riak, Cassandra, Elasticsearch, SolrCloud, and VoltDB still use this.',
        'Vendors usually recommend partitioning so a secondary-index query hits one partition. That is not always possible, especially with two filters at once, such as color and make.',
      ],
      metrics: { parts: 2, writelat: 'low', readlat: 'high' },
      bad: ['readlat'],
      scene: {
        nodes: { q: { kind: 'client', x: 14, y: 0, label: 'color:red' } },
        groups: { a: { ...carsP0, y: 8 }, b: { ...carsP1, y: 8 } },
        links: { a: { from: 'q', to: 'a.0' }, c: { from: 'q', to: 'a.2' }, b: { from: 'q', to: 'b.1' } },
        flows: [{ link: 'a', kind: 'req', both: true }, { link: 'c', kind: 'req', both: true }, { link: 'b', kind: 'req', both: true }],
        notes: [{ x: 4, y: 15, w: 26, text: '191 and 306 are on partition 0. 768 is on partition 1.' }],
      },
    },
    {
      short: 'By term',
      tag: 'technique',
      title: 'Term-partitioned (global) index — Figure 6-5',
      body: [
        'A <span class="term">global index</span> covers every partition, but it must itself be partitioned or it becomes the bottleneck. The <span class="term">term</span> you search for picks the index partition. Here the term is color:red; in a full-text index the terms are the words in the document.',
        'In Figure 6-5, colors a–r (black, red) are on index partition 0, and colors s–z (silver) are on partition 1. Makes use a different cut, between f and h: Audi and Ford stay on partition 0, Honda and Volvo go to partition 1.',
        'The index can instead be partitioned by a hash of the term, which spreads load more evenly. Partitioning by the term itself still allows range scans, for example on asking price.',
      ],
      metrics: { parts: 1, writelat: 'high', readlat: 'low' },
      scene: {
        groups: { a: carsP0, b: carsP1, ia: globalIdxA, ib: globalIdxB },
        notes: [{ x: 0, y: 15, w: 34, text: 'color:red (a–r) is on partition 0, and it lists 768 from partition 1 too.' }],
      },
    },
    {
      short: 'One read',
      tag: 'solution',
      title: 'Global index: reads hit one partition',
      body: [
        'A search for red cars only needs the index partition that owns the term color:red. That is one request, not a scatter/gather across every document partition.',
        'The entry lists document ids from every primary partition: 191, 306, and 768.',
      ],
      metrics: { parts: 1, writelat: 'high', readlat: 'low' },
      good: ['readlat'],
      scene: {
        nodes: { q: { kind: 'client', x: 8, y: 0, label: 'color:red' } },
        groups: { ia: globalIdxA, ib: globalIdxB },
        links: { a: { from: 'q', to: 'ia.1' } },
        flows: [{ link: 'a', kind: 'req', both: true }],
        notes: [{ x: 16, y: 1, w: 16, text: 'One term, one index partition.' }],
      },
    },
    {
      short: 'Slower writes',
      tag: 'tradeoff',
      title: 'The cost: writes touch several index partitions',
      body: [
        'A write of one document can change several terms, on different partitions and different nodes. A red Tesla sends color:red to partition 0 (colors a–r) and make:Tesla to partition 1 (makes from h on).',
        'Updating the index instantly would need a distributed transaction across every partition that write touches. Not every database supports that (Chapters 7 and 9). In practice these indexes are often <b>asynchronous</b>, so a read just after a write may miss the new document.',
        'DynamoDB says its global secondary indexes normally update within a fraction of a second, and can lag longer if the infrastructure faults. Riak search uses the same idea. Oracle’s data warehouse lets you choose local or global indexes.',
      ],
      callout: { kind: 'warn', text: 'A read shortly after a write may not yet see the change in the index.' },
      metrics: { parts: 2, writelat: 'high', readlat: 'low' },
      bad: ['writelat'],
      scene: {
        nodes: { w: { kind: 'client', x: 16, y: 0, label: 'Write: red Tesla' } },
        groups: {
          ia: { ...globalIdxA, cells: [{ t: 'color:red → […, NEW]', mark: 'new' }, 'color:black → [214]', 'make:Ford → [306, 515]'] },
          ib: { ...globalIdxB, cells: ['color:silver → [515, 893]', { t: 'make:Tesla → [NEW]', mark: 'new' }, 'make:Volvo → [768]'] },
        },
        links: { a: { from: 'w', to: 'ia.0' }, b: { from: 'w', to: 'ib.1' } },
        flows: [{ link: 'a', kind: 'write' }, { link: 'b', kind: 'write' }],
        notes: [{ x: 0, y: 15, w: 32, text: 'color:red → partition 0. make:Tesla (after h) → partition 1.' }],
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: local vs. global secondary indexes',
      body: ['A document-partitioned index updates one partition on write, and a read scatters to every partition. A term-partitioned index reads one partition, and a write can update several partitions, often a moment later.'],
      compare: {
        head: ['', 'Document-partitioned (local)', 'Term-partitioned (global)'],
        rows: [
          ['Index lives with', 'The same partition as the document', 'Its own partitioning, by the term'],
          ['Write', 'Touches one partition', 'May touch many partitions'],
          ['Read', 'Scatter/gather over all partitions', 'The one partition that owns the term'],
          ['Used by', 'MongoDB, Riak, Cassandra, Elasticsearch, SolrCloud, VoltDB', 'DynamoDB, Riak search, Oracle (local or global)'],
        ],
      },
      quiz: {
        q: 'Why are global (term-partitioned) secondary indexes often updated asynchronously?',
        options: ['Keeping them instantly consistent needs a distributed transaction across every affected partition', 'The index format is binary and slow to parse', 'Global indexes are only rebuilt once a day by convention'],
        answer: 0,
        explain: 'One document write can change index entries on several partitions. Doing that atomically needs a distributed transaction, which not every database supports, so the index often catches up afterwards.',
      },
      metrics: { parts: 1, writelat: 'high', readlat: 'low' },
      scene: { groups: { ia: globalIdxA, ib: globalIdxB } },
    },
  ],
};

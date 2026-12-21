// Course map. Chapters mirror the book (DDIA early release, 2016, chapters 1–11).
// `sections` are the book's table-of-contents subsections: every one must be covered by some lesson's
// `covers` list — `npm run check` fails otherwise, so no part of a chapter gets skipped.
// Lessons live in src/lessons/<id>.js and declare `chapter` (book chapter number, or 'U' for use cases)
// and `order` (position inside the chapter). `arrange` turns a lesson list into the ordered course.

export const parts = [
  {
    id: 'foundations',
    n: 'I',
    title: 'Foundations of Data Systems',
    blurb: 'Ideas that apply to every data system, whether it runs on one machine or a thousand.',
    chapters: [
      {
        n: 1, title: 'Reliable, Scalable and Maintainable Applications', pages: '1–24',
        sections: ['Thinking About Data Systems', 'Hardware faults', 'Software errors', 'Human errors', 'How important is reliability?', 'Describing load', 'Describing performance', 'Approaches for coping with load', 'Operability', 'Simplicity', 'Evolvability'],
      },
      {
        n: 2, title: 'Data Models and Query Languages', pages: '25–66',
        sections: ['The birth of NoSQL', 'The object-relational mismatch', 'Many-to-one and many-to-many relationships', 'Are document databases repeating history?', 'Relational vs. document databases today', 'Declarative queries on the web', 'MapReduce querying', 'Property graphs', 'The Cypher query language', 'Graph queries in SQL', 'Triple-stores and SPARQL', 'The foundation: Datalog'],
      },
      {
        n: 3, title: 'Storage and Retrieval', pages: '67–106',
        sections: ['Hash indexes', 'SSTables and LSM-trees', 'B-trees', 'Other indexing structures', 'Keeping everything in memory', 'Transaction Processing or Analytics?', 'Data warehousing', 'Stars and snowflakes', 'Column compression', 'Sort order in column storage', 'Writing to column-oriented storage', 'Data cubes and materialized views'],
      },
      {
        n: 4, title: 'Encoding and Evolution', pages: '107–144',
        sections: ['Language-specific formats', 'JSON, XML and binary variants', 'Thrift and Protocol Buffers', 'Avro', 'The merits of schemas', 'Data flow through databases', 'Data flow through services: REST and RPC', 'Message passing data flow'],
      },
    ],
  },
  {
    id: 'distributed',
    n: 'II',
    title: 'Distributed Data',
    blurb: 'What changes when data lives on many machines: copies, shards, transactions, and the limits of what nodes can know.',
    chapters: [
      {
        n: 5, title: 'Replication', pages: '145–190',
        sections: ['Synchronous vs. asynchronous replication', 'Setting up new followers', 'Handling node outages', 'Implementation of replication logs', 'Reading your own writes', 'Monotonic reads', 'Consistent prefix reads', 'Solutions for replication lag', 'Use cases for multi-leader replication', 'Handling write conflicts', 'Multi-leader replication topologies', 'Writing to the database when a node is down', 'Limitations of quorum consistency', 'Sloppy quorums and hinted handoff', 'Detecting concurrent writes'],
      },
      {
        n: 6, title: 'Partitioning', pages: '191–212',
        sections: ['Partitioning and replication', 'Partitioning by key range', 'Partitioning by hash of key', 'Skewed workloads and relieving hot spots', 'Partitioning secondary indexes by document', 'Partitioning secondary indexes by term', 'Strategies for rebalancing', 'Operations: automatic or manual rebalancing', 'Request routing', 'Parallel query execution'],
      },
      {
        n: 7, title: 'Transactions', pages: '213–264',
        sections: ['The meaning of ACID', 'Single-object and multi-object operations', 'Read committed', 'Snapshot isolation and repeatable read', 'Preventing lost updates', 'Preventing write skew and phantoms', 'Actual serial execution', 'Two-phase locking (2PL)', 'Serializable snapshot isolation (SSI)'],
      },
      {
        n: 8, title: 'The Trouble with Distributed Systems', pages: '265–310',
        sections: ['Faults and Partial Failures', 'Cloud computing and supercomputing', 'Network faults in practice', 'Detecting faults', 'Timeouts and unbounded delays', 'Synchronous vs. asynchronous networks', 'Monotonic vs. time-of-day clocks', 'Clock synchronization and accuracy', 'Relying on synchronized clocks', 'Process pauses', 'The truth is defined by the majority', 'Byzantine faults', 'System model and reality'],
      },
      {
        n: 9, title: 'Consistency and Consensus', pages: '311–376',
        sections: ['Consistency Guarantees', 'What makes a system linearizable?', 'Relying on linearizability', 'Implementing linearizable systems', 'The cost of linearizability', 'Ordering and causality', 'Sequence number ordering', 'Total order broadcast', 'Atomic commit and two-phase commit (2PC)', 'Distributed transactions in practice', 'Fault-tolerant consensus', 'Membership and coordination services'],
      },
    ],
  },
  {
    id: 'derived',
    n: 'III',
    title: 'Derived Data',
    blurb: 'Systems built from several stores and processors, where one dataset is computed from another.',
    chapters: [
      {
        n: 10, title: 'Batch Processing', pages: '377–424',
        sections: ['Simple log analysis', 'The Unix philosophy', 'MapReduce job execution', 'Reduce-side joins and grouping', 'Map-side joins', 'The output of batch workflows', 'Comparing MapReduce to distributed databases', 'Materialization of intermediate state', 'Graphs and iterative processing', 'High-level APIs and languages'],
      },
      {
        n: 11, title: 'Stream Processing', pages: '425–469',
        sections: ['Messaging systems', 'Partitioned logs', 'Keeping systems in sync', 'Change data capture', 'Event sourcing', 'State, streams, and immutability', 'Uses of stream processing', 'Reasoning about time', 'Stream joins', 'Fault tolerance'],
      },
    ],
  },
  {
    id: 'use-cases',
    n: 'IV',
    title: 'Use Cases',
    blurb: 'Whole designs that put the book together: each one is built from ideas you met in the chapters.',
    chapters: [
      { n: 'U', title: 'Applied system designs', pages: '', sections: [] },
    ],
  },
];

export const chapters = parts.flatMap((p) => p.chapters.map((c) => ({ ...c, part: p })));

/** Attach to every chapter its lessons sorted by `order`. Returns the chapters (with `.lessons` ids) and the flat order. */
export function arrange(lessonList) {
  const byChapter = new Map(chapters.map((c) => [c.n, []]));
  for (const l of lessonList) byChapter.get(l.chapter)?.push(l);
  for (const c of chapters) c.lessons = byChapter.get(c.n).sort((a, b) => a.order - b.order).map((l) => l.id);
  for (const p of parts) p.chapters = chapters.filter((c) => c.part === p);
  return chapters.flatMap((c) => c.lessons);
}
export const LEVELS = { beginner: 'Beginner', intermediate: 'Intermediate', advanced: 'Advanced' };
export const TAGS = { setup: 'Setup', problem: 'Problem', technique: 'Technique', solution: 'Solution', tradeoff: 'Trade-off', insight: 'Insight', recap: 'Recap', case: 'Case' };

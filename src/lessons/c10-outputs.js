// Chapter 10 · The output of batch workflows & comparing MapReduce to distributed databases (pp. 398–406)
export default {
  id: 'c10-outputs',
  chapter: 10,
  order: 5,
  title: 'Batch Outputs, and MapReduce vs. Distributed Databases',
  summary: 'What a batch job actually produces (search indexes, read-only key-value stores), the philosophy behind it, and how Hadoop differs from MPP databases.',
  minutes: 14,
  level: 'intermediate',
  pages: '398–406',
  covers: ['The output of batch workflows', 'Comparing MapReduce to distributed databases'],
  legend: ['write', 'read'],
  metrics: [
    { id: 'jobs', label: 'Jobs to build a search index', icon: 'Workflow' },
  ],
  goals: [
    { text: 'Batch output is neither OLTP nor an analytic report', step: 1 },
    { text: 'Search indexes built by a MapReduce workflow', step: 2 },
    { text: 'Key-value stores as read-only batch output, built as files not writes', step: 3 },
    { text: 'The philosophy: immutability makes buggy code recoverable', step: 4 },
    { text: 'Hadoop vs. MPP databases: storage diversity, processing diversity, fault design', step: 6 },
  ],
  steps: [
    {
      short: 'Neither OLTP',
      tag: 'setup',
      title: 'What is a batch job’s output, anyway?',
      body: [
        'OLTP queries look up a few records by key to show a user. Analytic (OLAP) queries scan widely and produce a report: a chart, a top-10 list, a breakdown. Batch processing is closer to analytics — it scans large inputs — but a MapReduce workflow is not the same as an analytic SQL query, and its output is usually not a human-facing report.',
        'Instead, batch jobs typically build something another system will serve: a search index, or a database of precomputed results.',
      ],
      scene: {
        nodes: {
          oltp: { kind: 'db', x: 0, y: 0, label: 'OLTP', sub: 'a few records' },
          olap: { kind: 'chart', x: 14, y: 0, label: 'OLAP report', sub: 'for a human' },
          batch: { kind: 'batch', x: 28, y: 0, label: 'Batch job', sub: 'builds an artifact' },
        },
        links: {},
      },
    },
    {
      short: 'Search index',
      tag: 'case',
      title: 'Case: building a search index',
      body: [
        'Google originally built its search index with a workflow of <b>5–10 MapReduce jobs</b>. A full-text index (recall Lucene’s term dictionary + postings list, Chapter 3) is immutable once built: mappers partition the documents, each reducer builds the index for its partition, and index files land in HDFS.',
        'Since querying by keyword is read-only, these partitions are perfect batch output. To handle updates, either re-run the whole workflow and swap index files wholesale (simple, but wasteful for small changes), or build indexes incrementally the way Lucene merges segment files in the background (covered more in Chapter 11).',
      ],
      metrics: { jobs: 10 },
      scene: {
        nodes: {
          docs: { kind: 'doc', x: 0, y: 5, label: 'Documents', sub: 'partitioned' },
          m: { kind: 'worker', x: 14, y: 0, label: 'Mapper' }, m2: { kind: 'worker', x: 14, y: 11, label: 'Mapper' },
          r1: { kind: 'index', x: 28, y: 0, label: 'Index part A' }, r2: { kind: 'index', x: 28, y: 11, label: 'Index part B' },
        },
        links: { a: { from: 'docs', to: 'm' }, b: { from: 'docs', to: 'm2' }, c: { from: 'm', to: 'r1' }, d: { from: 'm2', to: 'r2' } },
        flows: [{ link: 'a', kind: 'read', rate: 1 }, { link: 'b', kind: 'read', rate: 1 }, { link: 'c', kind: 'write', rate: 1 }, { link: 'd', kind: 'write', rate: 1 }],
      },
    },
    {
      short: 'KV store output',
      tag: 'case',
      title: 'Case: a read-only key-value store, not a live write',
      body: [
        'Machine-learning outputs — spam classifiers, recommendation systems — need to be queried (by user ID, product ID) from a web application separate from Hadoop. Writing to that live database one record at a time from inside mappers/reducers is tempting but a <b>bad idea</b>: per-record network writes are far slower than batch throughput, many parallel tasks can overwhelm the database, and MapReduce’s all-or-nothing output guarantee breaks once a job has external side effects (partial or speculative-execution writes become visible).',
        'The better approach: build a brand-new database <i>as files</i> inside the job, written to HDFS like a search index, then bulk-load those immutable files into read-only servers. <b>Voldemort, Terrapin, ElephantDB, HBase bulk loading</b> all support this. Since the files are read-only, there is no need for a WAL. Voldemort serves old files while new ones copy in, then atomically switches — and can switch back if anything goes wrong.',
      ],
      scene: {
        nodes: {
          job: { kind: 'batch', x: 0, y: 5, label: 'Batch job' },
          files: { kind: 'disk', x: 14, y: 5, label: 'New DB files', sub: 'HDFS, immutable' },
          old: { kind: 'db', x: 30, y: 0, label: 'Old files', sub: 'serving', state: 'dim' },
          svr: { kind: 'server', x: 30, y: 11, label: 'Serving node', sub: 'atomic switch' },
        },
        links: { a: { from: 'job', to: 'files' }, b: { from: 'files', to: 'svr' }, c: { from: 'old', to: 'svr', dash: true } },
        flows: [{ link: 'a', kind: 'write', rate: 1 }, { link: 'b', kind: 'event', rate: 1 }],
      },
    },
    {
      short: 'Philosophy',
      tag: 'insight',
      title: 'Immutable in, replaced out: human fault tolerance',
      body: [
        'Batch output follows the same Unix philosophy as the chapter started with: read input unchanged, fully replace previous output, no other side effects. Consequences: roll back buggy code and simply re-run the job to get correct output again — unlike a live read/write database, where rolling back the code does not undo bad writes already made. This has been called <span class="term">human fault tolerance</span>.',
        'That reversibility lets feature development move faster. A failed task is just retried on the same immutable input. The same input files can feed monitoring jobs that sanity-check output against a previous run. And like Unix, logic (the job) stays separate from wiring (which directories to read/write), letting different teams own different parts.',
      ],
      scene: {
        nodes: {
          bad: { kind: 'batch', x: 0, y: 0, label: 'Buggy run', sub: 'v2', state: 'hot' },
          good: { kind: 'batch', x: 0, y: 11, label: 'Rerun', sub: 'v1 code', state: 'focus' },
          out: { kind: 'file', x: 20, y: 5, label: 'Output dir', sub: 'fully replaced' },
        },
        links: { a: { from: 'bad', to: 'out', broken: true }, b: { from: 'good', to: 'out' } },
        flows: [{ link: 'b', kind: 'write', rate: 1 }],
      },
    },
    {
      short: 'Storage diversity',
      tag: 'tradeoff',
      title: 'Hadoop vs. MPP databases: diversity of storage',
      body: [
        'Databases, Hadoop and operating systems are all, at core, systems for storing and processing data. Hadoop is like a distributed Unix: HDFS is the filesystem, MapReduce a quirky process that always sorts between map and reduce. <span class="term">MPP databases</span> (Gamma, Teradata, Tandem NonStop SQL) pioneered the same parallel-join algorithms over a decade before MapReduce, but focus narrowly on parallel SQL analytics.',
        'MPP databases require careful up-front modeling before import. HDFS stores arbitrary byte sequences — images, sensor data, feature vectors, anything — enabling <b>schema-on-read</b>: dump data fast (the “sushi principle” — raw data is better), and let consumers decide its structure later. This is the basis of the <span class="term">data lake</span> idea, often feeding ETL into an MPP warehouse downstream.',
      ],
      scene: {
        nodes: {
          mpp: { kind: 'db', x: 0, y: 0, label: 'MPP database', sub: 'schema up front' },
          hdfs: { kind: 'disk', x: 18, y: 0, label: 'HDFS', sub: 'schema on read' },
        },
        groups: {
          raw: { x: 18, y: 8, label: 'raw dump', dir: 'col', cw: 14, cells: ['images', 'logs', 'sensor data', 'feature vectors'] },
        },
        links: { a: { from: 'hdfs', to: 'raw' } },
      },
    },
    {
      short: 'Processing + faults',
      tag: 'tradeoff',
      title: 'Processing diversity, and designing for frequent faults',
      body: [
        'SQL is elegant for business intelligence, but machine learning, text relevance ranking, image analysis, need arbitrary code — MapReduce’s big contribution. Having both SQL (Hive) and MapReduce was not even enough: Spark, Flink, and others followed, all sharing one HDFS cluster, alongside HBase (OLTP) and Impala (MPP-style) — no need to copy data between specialized systems.',
        'Fault handling differs too: an MPP database usually aborts and retries the whole query on node failure, fine since queries run seconds to minutes and keep data in memory (hash joins). MapReduce retries at individual-task granularity and writes eagerly to disk — because at Google, low-priority batch tasks on mixed-use clusters face roughly a <b>5% chance per hour</b> of being preempted for a higher-priority process, over 10× the rate of actual hardware failure. A 100-task, 10-minute-each job then has >50% odds some task gets killed before finishing.',
      ],
      scene: {
        nodes: {
          mppj: { kind: 'worker', x: 0, y: 0, label: 'MPP query', sub: 'abort + retry whole' },
          mrj: { kind: 'worker', x: 18, y: 0, label: 'MR task', sub: 'retry just this task' },
          pre: { kind: 'ops', x: 36, y: 0, label: 'Preemption', sub: '~5%/hr @ Google', state: 'hot' },
        },
        links: { a: { from: 'pre', to: 'mrj', dash: true } },
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: outputs, and Hadoop vs. MPP',
      body: ['Batch jobs output immutable artifacts — indexes, read-only stores — never live writes; that discipline gives human fault tolerance. Hadoop trades MPP’s tight schema and in-memory speed for raw storage flexibility, processing diversity, and tolerance of frequent preemption.'],
      compare: {
        head: ['', 'MPP database', 'Hadoop (HDFS + MapReduce)'],
        rows: [
          ['Storage', 'Schema up front', 'Any bytes, schema-on-read'],
          ['Processing', 'SQL only', 'SQL, arbitrary code, many engines'],
          ['On node failure', 'Abort + retry whole query', 'Retry failed task only'],
          ['Memory use', 'Favors in-memory (hash joins)', 'Eager disk writes'],
        ],
      },
      quiz: {
        q: 'Why is writing directly from a reducer to a live production database usually a bad idea?',
        options: ['It breaks MapReduce’s all-or-nothing output guarantee and can overwhelm the database with parallel writes', 'MapReduce cannot open network connections', 'Reducers are not allowed to run user code'],
        answer: 0,
        explain: 'Per-record network writes are slow, many concurrent tasks can overload the database, and external side effects escape the clean “discard failed/partial output” semantics MapReduce otherwise gives you.',
      },
      scene: {
        nodes: {
          job: { kind: 'batch', x: 0, y: 5, label: 'Batch job' },
          files: { kind: 'disk', x: 16, y: 0, label: 'Files out', sub: 'safe', state: 'focus' },
          live: { kind: 'db', x: 16, y: 11, label: 'Live DB write', sub: 'risky', state: 'hot' },
        },
        links: { a: { from: 'job', to: 'files' }, b: { from: 'job', to: 'live', broken: true } },
        flows: [{ link: 'a', kind: 'write', rate: 1 }],
      },
    },
  ],
};

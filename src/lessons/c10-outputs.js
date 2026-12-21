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
    { id: 'jobs', label: 'Index jobs (upper estimate)', icon: 'Workflow' },
  ],
  goals: [
    { text: 'Batch output can be a dataset served by another system', step: 1 },
    { text: 'Search indexes built by a MapReduce workflow', step: 2 },
    { text: 'Key-value stores as read-only batch output, built as files not writes', step: 3 },
    { text: 'The philosophy: immutability makes buggy code recoverable', step: 4 },
    { text: 'Hadoop vs. MPP databases: storage diversity, processing diversity, fault design', step: 6 },
  ],
  steps: [
    {
      short: 'Who reads it?',
      tag: 'setup',
      title: 'What is a batch job’s output, anyway?',
      body: [
        'The home page needs ten recommendations for user 104. Should the web server scan yesterday’s clicks while the user waits?',
        'Build recommendations in a batch job and store the results by user ID. The website now needs one indexed lookup. The scan happens offline, at the cost of serving suggestions that may be a day old.',
        'A batch job can also produce a report. The difference here is the reader: a person can interpret a chart, but a serving system needs a dataset laid out for its queries.',
      ],
      scene: {
        nodes: {
          oltp: { kind: 'db', x: 0, y: 0, label: 'OLTP', sub: 'a few records by key' },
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
        'Documents 7 and 42 both mention “volcano”. An inverted index lets a search server find the term in a dictionary and read its <b>postings list</b> of document IDs instead of scanning every document for each query.',
        'Partition by document and each reducer can build its own index files independently. If documents 7 and 42 land on different shards, each shard has only part of the answer. The search service must query both and combine the results.',
        'Google’s early indexing workflow used five to ten MapReduce jobs. Once built, immutable index files could serve many queries without rerunning those jobs.',
        'If the documents change, one option is to rerun the whole workflow and replace the previous index files wholesale. That is easy to reason about — documents in, indexes out — and it is expensive when only a few documents changed.',
        'The other option is to build the index incrementally. Lucene writes new segment files and merges them in the background. Chapter 11 goes further on that kind of processing.',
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
        'A reducer updates user 104’s recommendations in the live database, then crashes before reporting success. A retry writes again. Even an overwrite that handles duplicates leaves readers seeing a mix of old and new users if the job fails.',
        'The framework can accept output from <b>one successful attempt per task</b> and discard other attempts. That is a guarantee about committed files, not how many times code runs. It cannot retract an external database write. Parallel per-row requests also compete with website traffic.',
        'Instead, build immutable files keyed by user ID in a fresh HDFS directory. Publish only a complete, validated version. Sorting by key already does much of the work of building a lookup index.',
        'In Voldemort, a server keeps reading the old version while copying the new files to local disk. It switches versions atomically and can switch back. That switch is local to the server, not a simultaneous change across every replica.',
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
        'Yesterday’s deployment assigned the same recommendations to every user. Rolling back code stops new bad writes but does not repair data already served.',
        'Keep the last good output so you can switch back immediately. Then rebuild from the original input snapshot using corrected code. Compare coverage and sample several users before promoting the replacement.',
        'This is <span class="term">human fault tolerance</span>: recover from a programming error, not just a crashed worker. Rerunning against a live, changing table would make it harder to isolate the bug.',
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
        'Databases, Hadoop, and operating systems all store data and let you process it. Hadoop is like a distributed Unix: HDFS is the filesystem, and MapReduce is a quirky process that always runs a sort between map and reduce.',
        'The parallel joins in the previous lessons were not new. <span class="term">MPP databases</span> (massively parallel processing) had them more than a decade before the MapReduce paper. Gamma, Teradata, and Tandem NonStop SQL were the pioneers.',
        'They focus on parallel analytic SQL, while MapReduce plus a distributed filesystem is closer to a general-purpose operating system that can run arbitrary programs.',
        'An MPP database wants the data and the queries modeled before import into its own storage format. A file in HDFS is just a sequence of bytes: database records, or images, videos, sensor readings, sparse matrices, feature vectors, or genome sequences. You can dump data in raw form and decide how to read it later.',
        'That is <b>schema-on-read</b>: the consumer interprets the bytes, not the producer. Collecting raw data in one place, and designing the schema afterwards, is sometimes called a <span class="term">data lake</span> or an enterprise data hub.',
        'Keeping the original files lets you correct a parsing bug and reprocess them. The tradeoff is that readers must agree on what the fields mean. A cleanup job can enforce those meanings once and load the resulting tables into a warehouse.',
      ],
      scene: {
        nodes: {
          mpp: { kind: 'db', x: 0, y: 0, label: 'MPP database', sub: 'schema up front' },
          hdfs: { kind: 'disk', x: 18, y: 0, label: 'HDFS', sub: 'schema on read' },
        },
        groups: {
          raw: { x: 18, y: 8, label: 'raw dump', dir: 'col', cw: 14, cells: ['images, videos', 'sensor readings', 'feature vectors', 'genome sequences'] },
        },
        links: { a: { from: 'hdfs', to: 'raw' } },
      },
    },
    {
      short: 'Processing + faults',
      tag: 'tradeoff',
      title: 'Processing diversity, and designing for frequent faults',
      body: [
        'A short dashboard query fails after two seconds. A batch job loses one worker after two hours. Would you restart both from scratch?',
        'In the traditional MPP systems compared here, restarting a short query avoids the overhead of saving intermediate results. MapReduce can retry individual tasks instead, including tasks that must regenerate lost local shuffle files. More disk I/O during normal operation buys less repeated work after failure.',
        'Failures need not mean broken hardware. In the Google cluster described on p. 406, a higher-priority service could reclaim a batch worker’s resources. This is <b>preemption</b>. An hour-long task had about a 5% risk of interruption there.',
        'Assuming independent tasks and constant risk over time, 100 ten-minute tasks give about a 57.5% chance of at least one interruption. That makes task-level recovery useful even on reliable machines.',
        'Storage and execution are separate choices. Hive can run SQL over files also processed by custom batch code. Other engines, such as Impala, can use HDFS without running MapReduce.',
      ],
      scene: {
        nodes: {
          mppj: { kind: 'worker', x: 0, y: 0, label: 'MPP query', sub: 'abort + retry whole' },
          mrj: { kind: 'worker', x: 16, y: 0, label: 'MR task', sub: 'retry just this task' },
          pre: { kind: 'ops', x: 32, y: 0, label: 'Preemption', sub: '5% if it runs an hour', state: 'hot' },
        },
        links: { a: { from: 'pre', to: 'mrj', dash: true } },
        notes: [{ x: 0, y: 8, w: 34, text: '100 tasks × 10 minutes: greater than 50% chance one task is killed.' }],
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: outputs, and Hadoop vs. MPP',
      body: [
        'Batch jobs write immutable artifacts — search indexes, read-only stores built as files — and replace the previous output wholesale. That is what makes a bad run reversible.',
        'Traditional MPP systems optimize short analytical queries. MapReduce trades extra I/O for the ability to retry parts of long jobs.',
      ],
      compare: {
        head: ['', 'MPP database', 'Hadoop (HDFS + MapReduce)'],
        rows: [
          ['Storage', 'Schema and queries modeled up front', 'Any bytes, schema-on-read'],
          ['Processing', 'Parallel analytic SQL', 'Arbitrary code, plus other engines on HDFS'],
          ['On node failure', 'Often restart query', 'Retry affected tasks'],
          ['Memory use', 'Keep data in memory (hash joins)', 'Eager writes to disk'],
        ],
      },
      quiz: {
        q: 'Why is writing directly from a reducer to a live production database usually a bad idea?',
        options: ['It breaks MapReduce’s all-or-nothing output guarantee and can overwhelm the database with parallel writes', 'MapReduce cannot open network connections', 'Reducers are not allowed to run user code'],
        answer: 0,
        explain: 'Parallel writes can crowd out reads. The framework can discard a failed attempt’s files, but cannot undo a database update already visible to users.',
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

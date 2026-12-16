// Chapter 10 · Graphs and iterative processing & high-level APIs (pp. 411–417)
export default {
  id: 'c10-graphs-apis',
  chapter: 10,
  order: 7,
  title: 'Graph Processing, and High-Level APIs',
  summary: 'The Pregel "think like a vertex" model for iterative graph algorithms, then the shift toward declarative, optimized batch APIs.',
  minutes: 14,
  level: 'advanced',
  pages: '411–417',
  covers: ['Graphs and iterative processing', 'High-level APIs and languages'],
  legend: ['event'],
  goals: [
    { text: 'Why plain MapReduce struggles with iterative graph algorithms', step: 1 },
    { text: 'Pregel / bulk synchronous parallel: vertices send messages along edges', step: 2 },
    { text: 'Fault tolerance via checkpointing per iteration', step: 3 },
    { text: 'Parallel execution and why cross-machine chatter dominates graph cost', step: 4 },
    { text: 'High-level APIs: declarative joins, query optimizers, vectorized execution', step: 6 },
  ],
  steps: [
    {
      short: 'Iteration problem',
      tag: 'problem',
      title: 'MapReduce does one pass; graphs need many',
      body: [
        'Algorithms like <span class="term">PageRank</span> (estimating a web page’s importance from what links to it) or a <span class="term">transitive closure</span> (repeatedly follow edges, e.g. “which locations are within North America”) work by propagating information one edge at a time, repeating until no more edges to follow or some metric converges.',
        'Plain MapReduce only makes one pass over its input. The naive fix — an external scheduler re-runs the whole batch job per iteration, checking after each round whether to stop — works, but is wasteful: every iteration re-reads the entire graph and produces an entirely new output, even if only a sliver of it actually changed.',
      ],
      scene: {
        nodes: {
          sched: { kind: 'ops', x: 14, y: 0, label: 'External scheduler' },
          j: { kind: 'batch', x: 14, y: 11, label: 'Batch job', sub: 'rereads whole graph' },
        },
        links: { a: { from: 'sched', to: 'j', label: 'repeat' } },
        flows: [{ link: 'a', kind: 'event', rate: 1 }],
        notes: [{ x: 0, y: 18, w: 34, text: 'Each round rereads everything, even if only a few edges changed since last time.' }],
      },
    },
    {
      short: 'Pregel model',
      tag: 'solution',
      title: 'Pregel: vertices send messages, one round at a time',
      body: [
        'The <span class="term">bulk synchronous parallel (BSP)</span> model — popularized by Google’s Pregel paper, implemented in Apache Giraph, Spark GraphX, Flink Gelly — treats each graph vertex like a mapper that “sends a message” to another vertex, typically along an edge.',
        'Each iteration calls a function once per vertex with all messages sent to it in the previous round — much like a reduce call. Unlike MapReduce, a vertex keeps its own state <b>in memory across iterations</b>, so the function only processes new incoming messages; vertices with nothing to do this round do no work at all.',
        'It resembles the actor model (vertex = actor), except vertex state and messages are made durable and fault-tolerant, and communication proceeds in strict rounds: every message sent in iteration N is guaranteed delivered in iteration N+1 — actors give no such timing guarantee.',
      ],
      scene: {
        nodes: {
          v1: { kind: 'graph', x: 0, y: 0, label: 'Vertex A', sub: 'state kept in RAM' },
          v2: { kind: 'graph', x: 20, y: 0, label: 'Vertex B' },
          v3: { kind: 'graph', x: 10, y: 11, label: 'Vertex C' },
        },
        links: { a: { from: 'v1', to: 'v2', label: 'msg' }, b: { from: 'v2', to: 'v3', label: 'msg' }, c: { from: 'v3', to: 'v1', label: 'msg', curve: 0.2 } },
        flows: [{ link: 'a', kind: 'event', rate: 1 }, { link: 'b', kind: 'event', rate: 1 }, { link: 'c', kind: 'event', rate: 1 }],
      },
    },
    {
      short: 'Checkpoints',
      tag: 'technique',
      title: 'Fault tolerance: checkpoint, then roll back or recover',
      body: [
        'Because vertices communicate only by message, not direct queries, Pregel batches messages and cuts down on waiting — the only wait point is between iterations, since every message of a round must finish copying over the network before the next round starts. Messages are guaranteed processed exactly once at their destination, even though the underlying network can drop, duplicate or delay them.',
        'Fault tolerance comes from periodically <span class="term">checkpointing</span> every vertex’s full state to durable storage at the end of a round. On failure, the simplest recovery rolls the whole computation back to the last checkpoint; if the algorithm is deterministic and messages were logged, only the lost partition needs recomputing — the same idea as dataflow-engine recovery.',
      ],
      scene: {
        nodes: {
          it1: { kind: 'graph', x: 0, y: 0, label: 'Iteration N' },
          ck: { kind: 'disk', x: 14, y: 0, label: 'Checkpoint', sub: 'durable' },
          it2: { kind: 'graph', x: 28, y: 0, label: 'Iteration N+1', state: 'down' },
        },
        links: { a: { from: 'it1', to: 'ck' }, b: { from: 'ck', to: 'it2', dash: true, label: 'restore on failure' } },
        flows: [{ link: 'a', kind: 'write', rate: 1 }],
      },
    },
    {
      short: 'Parallel exec',
      tag: 'tradeoff',
      title: 'Parallel execution: partitioning hurts graphs the most',
      body: [
        'A vertex just sends to a vertex ID — the framework decides which machine runs it and routes messages. “Think like a vertex” lets the framework partition arbitrarily, but finding a partitioning that co-locates chatty vertices is hard; in practice, graphs are usually just hash-partitioned by vertex ID, ignoring the graph’s actual structure.',
        'The result: heavy cross-machine messaging, and intermediate message volume that can exceed the original graph’s size — this overhead is why, if a graph fits in memory on one machine, a single-threaded algorithm often beats a distributed one. If it fits only on one machine’s disks, single-machine tools like <b>GraphChi</b> are a good option; a truly too-big-for-one-machine graph still needs something like Pregel, and efficient parallel graph algorithms remain an active research area.',
      ],
      scene: {
        nodes: {
          m1: { kind: 'server', x: 0, y: 0, label: 'Machine 1', sub: 'hash-partitioned' },
          m2: { kind: 'server', x: 20, y: 0, label: 'Machine 2' },
          m3: { kind: 'server', x: 10, y: 11, label: 'Machine 3' },
        },
        links: { a: { from: 'm1', to: 'm2', curve: -0.2 }, b: { from: 'm2', to: 'm3', curve: -0.2 }, c: { from: 'm3', to: 'm1', curve: -0.2 }, d: { from: 'm1', to: 'm3', curve: 0.2 } },
        flows: [{ link: 'a', kind: 'event', rate: 2 }, { link: 'b', kind: 'event', rate: 2 }, { link: 'c', kind: 'event', rate: 2 }, { link: 'd', kind: 'event', rate: 2 }],
        notes: [{ x: 0, y: 18, w: 34, text: 'Related vertices scattered across machines ⇒ most messages cross the network.' }],
      },
    },
    {
      short: 'Not a DAG',
      tag: 'insight',
      title: 'A naming confusion: dataflow DAGs vs. graph processing',
      body: [
        'Dataflow engines (Spark, Flink, Tez) arrange <i>operators</i> as a directed acyclic graph — but that is a graph of computation steps, where the data itself is ordinary relational-style tuples. Graph <i>processing</i> (Pregel-style) is different: there the data itself has the shape of a graph, with vertices and edges as first-class citizens. Same word, two unrelated ideas.',
      ],
      scene: {
        nodes: {
          dag: { kind: 'worker', x: 0, y: 0, label: 'Operator DAG', sub: 'tuples flow through' },
          gp: { kind: 'graph', x: 20, y: 0, label: 'Graph data', sub: 'vertices + edges' },
        },
        links: {},
      },
    },
    {
      short: 'Declarative',
      tag: 'technique',
      title: 'The move toward declarative, high-level APIs',
      body: [
        'Writing raw map/reduce (or even raw operators) by hand is laborious, so <b>Pig, Hive, Cascading, Crunch</b>, and native APIs in Spark and Flink (inspired by FlumeJava) express a computation with relational-style building blocks: join, group by key, filter, aggregate — implemented underneath using the join algorithms from earlier in the chapter.',
        'Declaring a join rather than hand-picking the algorithm lets a <b>cost-based query optimizer</b> (Hive, Spark, Flink) choose the best join strategy automatically, and even reorder joins to shrink intermediate state — borrowing directly from the query-optimizer ideas of Chapter 2. These high-level APIs also enable interactive, shell-driven exploration, echoing the Unix philosophy’s love of experimentation.',
      ],
      scene: {
        nodes: {
          api: { kind: 'app', x: 0, y: 5, label: 'High-level API', sub: 'declare the join' },
          opt: { kind: 'worker', icon: 'Wrench', x: 16, y: 5, label: 'Query optimizer', sub: 'picks algorithm' },
          algo: { kind: 'worker', x: 30, y: 5, label: 'Sort/hash/merge' },
        },
        links: { a: { from: 'api', to: 'opt' }, b: { from: 'opt', to: 'algo' } },
        flows: [{ link: 'a', kind: 'event', rate: 1 }, { link: 'b', kind: 'event', rate: 1 }],
      },
    },
    {
      short: 'Why not pure SQL',
      tag: 'tradeoff',
      title: 'Still not pure SQL: arbitrary code stays the edge',
      body: [
        'Unlike SQL, MapReduce and its successors are built around <b>callback functions</b>: user code runs per record or per group, free to call into any library — parsing, NLP, image analysis, statistics — drawing on the full package ecosystem (Maven, npm, RubyGems), something database UDFs integrate with far less comfortably.',
        'But declarative features help even outside joins: a trivial filter or field-selection callback has real per-record CPU overhead. Expressed declaratively instead, the optimizer can exploit column-oriented storage (reading only needed columns) and <span class="term">vectorized execution</span> — Hive, Spark DataFrames and Impala iterate over data in a CPU-cache-friendly inner loop, avoiding per-record function calls; Spark generates JVM bytecode, Impala generates native code via LLVM.',
        'The effect: batch engines increasingly match MPP-database performance on the declarative parts while keeping MapReduce’s flexibility to run arbitrary code. Beyond business intelligence, reusable libraries are growing for machine learning (Mahout, MADlib) and spatial/similarity search (k-nearest-neighbors, genome matching) — specialized building blocks for an increasingly wide range of domains.',
      ],
      scene: {
        nodes: {
          udf: { kind: 'worker', x: 0, y: 0, label: 'Callback / UDF', sub: 'arbitrary code' },
          col: { kind: 'table', x: 18, y: 0, label: 'Column store', sub: 'read only needed cols' },
          vec: { kind: 'cpu', x: 34, y: 0, label: 'Vectorized loop', sub: 'cache-friendly' },
        },
        links: { a: { from: 'col', to: 'vec' } },
        flows: [{ link: 'a', kind: 'read', rate: 2 }],
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: graphs, and the rise of declarative batch APIs',
      body: ['Pregel/BSP specializes batch processing for iterative graph algorithms by keeping vertex state across rounds; meanwhile high-level APIs push batch processing toward declarative, optimizer-driven execution, while keeping MapReduce’s openness to arbitrary code.'],
      compare: {
        head: ['', 'MapReduce', 'Pregel / BSP'],
        rows: [
          ['State across iterations', 'None — fresh job each time', 'Kept in memory per vertex'],
          ['Unit of work', 'Whole dataset per job', 'Per-vertex, per-round messages'],
          ['Fault recovery', 'Rerun failed task', 'Checkpoint + rollback/recompute'],
        ],
      },
      quiz: {
        q: 'In the Pregel model, why does a vertex with no incoming messages in a round do no work?',
        options: ['Because the vertex keeps its state in memory across iterations and the function only needs to process new messages', 'Because Pregel skips vertices below a priority threshold', 'Because the graph is always fully materialized before each round'],
        answer: 0,
        explain: 'Unlike MapReduce, which recomputes everything fresh each pass, Pregel vertices retain state between rounds — so a vertex with nothing new to process simply has nothing to do.',
      },
      scene: {
        nodes: {
          g: { kind: 'graph', x: 0, y: 0, label: 'Pregel job', sub: 'stateful vertices' },
          api: { kind: 'app', x: 20, y: 0, label: 'Declarative API', sub: 'optimizer picks join' },
        },
        links: {},
      },
    },
  ],
};

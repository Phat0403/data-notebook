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
    { text: 'Recovering from a periodic graph checkpoint', step: 3 },
    { text: 'Parallel execution and why cross-machine chatter dominates graph cost', step: 4 },
    { text: 'High-level APIs: declarative joins, query optimizers, vectorized execution', step: 6 },
  ],
  steps: [
    {
      short: 'Iteration problem',
      tag: 'problem',
      title: 'MapReduce does one pass; graphs need many',
      body: [
        'A links to B, B links to C, and C links back to A. Which pages can you reach from A? Follow one hop at a time and stop when a round discovers no new pages. Waiting until there are no edges left would never work on this cycle.',
        'Finding every reachable pair is called <span class="term">transitive closure</span>. Other algorithms stop when a score stabilizes. For example, <span class="term">PageRank</span> repeatedly updates a page’s importance using scores from pages that link to it.',
        'You can store the vertices and edges as files in HDFS. Plain MapReduce cannot express “repeat until done”, because it makes a single pass. The usual workaround is an external scheduler: run one batch step, check the stop condition, and if the algorithm is not finished, run another round.',
        'That works, and it is inefficient. MapReduce does not know the algorithm is iterative, so every round reads the entire graph and writes a completely new output, even when only a small part of the graph changed.',
      ],
      scene: {
        nodes: {
          sched: { kind: 'ops', x: 14, y: 0, label: 'External scheduler' },
          j: { kind: 'batch', x: 14, y: 11, label: 'Batch job', sub: 'rereads whole graph' },
        },
        links: { a: { from: 'sched', to: 'j', label: 'repeat' } },
        flows: [{ link: 'a', kind: 'event', rate: 1 }],
        notes: [{ x: 0, y: 18, w: 34, text: 'Each round rereads the whole graph, even if only a few edges changed.' }],
      },
    },
    {
      short: 'Pregel model',
      tag: 'solution',
      title: 'Pregel: vertices send messages, one round at a time',
      body: [
        'In Pregel’s <span class="term">bulk synchronous parallel (BSP)</span> model, a round is a <b>superstep</b>. Each active vertex reads messages from the preceding round, updates its own state and may send messages to other vertex IDs.',
        'For reachability, A sends a message in round 1. B first sees it in round 2 and forwards it. C cannot see it until round 3, even if B and C run on the same machine. The barrier between rounds makes the result independent of which worker ran first.',
        'A vertex retains its state between rounds. It can vote to halt and wake up on a new message. An active vertex can still run with an empty inbox. The computation ends when all vertices are inactive and no messages remain.',
      ],
      scene: {
        nodes: {
          v1: { kind: 'graph', x: 0, y: 0, label: 'Vertex A', sub: 'state kept in RAM' },
          v2: { kind: 'graph', x: 20, y: 0, label: 'Vertex B' },
          v3: { kind: 'graph', x: 10, y: 11, label: 'Vertex C' },
        },
        links: { a: { from: 'v1', to: 'v2', label: 'msg' }, b: { from: 'v2', to: 'v3', label: 'msg' }, c: { from: 'v3', to: 'v1', label: 'msg', curve: 0.2 } },
        flows: [{ link: 'a', kind: 'event', rate: 1 }, { link: 'b', kind: 'event', rate: 1 }, { link: 'c', kind: 'event', rate: 1 }],
        notes: [{ x: 0, y: 16, w: 32, text: 'Messages sent this round are delivered together in the next round.' }],
      },
    },
    {
      short: 'Checkpoints',
      tag: 'technique',
      title: 'Fault tolerance: checkpoint, then roll back or recover',
      body: [
        'Workers can batch messages by destination. Before advancing, they wait at a <b>barrier</b> for all workers to finish and for messages to be ready. A single slow worker can hold up an entire round.',
        'The algorithm sees each message once in the next round. That does not mean the network delivered a packet exactly once, or that vertex code never runs twice.',
        'A periodic <span class="term">checkpoint</span> saves a consistent round boundary, including vertex state and the messages needed to resume. If the last checkpoint followed round 8 and a worker fails in round 11, restore the graph and replay from round 9.',
        'Selective recovery can avoid replaying healthy partitions if computation is deterministic and the messages needed to rebuild the lost partition were logged.',
      ],
      scene: {
        nodes: {
          it1: { kind: 'graph', x: 0, y: 0, label: 'Iteration N' },
          ck: { kind: 'disk', x: 14, y: 0, label: 'Checkpoint', sub: 'full vertex state' },
          it2: { kind: 'graph', x: 28, y: 0, label: 'Iteration N+1', state: 'down' },
        },
        links: { a: { from: 'it1', to: 'ck' }, b: { from: 'ck', to: 'it2', dash: true, label: 'restore on failure' } },
        flows: [{ link: 'a', kind: 'write', rate: 1 }],
      },
    },
    {
      short: 'Parallel exec',
      tag: 'tradeoff',
      title: 'When does communication outweigh parallelism?',
      body: [
        'A vertex sends to a vertex ID. It does not know which machine runs the target. The framework decides which vertex runs where, and it routes the messages.',
        'The programming model looks at one vertex at a time. That is called “think like a vertex”, and it means the framework may partition the graph any way it likes.',
        'The ideal partition would put vertices that talk a lot on the same machine. Finding that partition is hard. In practice the graph is often just partitioned by a hash of the vertex ID, with no attempt to group related vertices.',
        'Suppose each of 1 million edges carries one 20-byte message per round and 80% cross machines. That is 16 MB of network payload per round, or 800 MB in 50 rounds, before protocol overhead. More workers help only if the saved computation outweighs communication and barrier costs.',
        'For that reason, if the graph fits in memory on one computer, a single-machine algorithm — even a single-threaded one — will quite likely beat a distributed batch job. If it is bigger than memory but fits on one machine’s disks, a single-machine framework such as <b>GraphChi</b> is a viable option.',
        'If it does not fit on one machine, a distributed approach such as Pregel is unavoidable. Efficient parallel graph algorithms are still an active research area.',
      ],
      scene: {
        nodes: {
          m1: { kind: 'server', x: 0, y: 0, label: 'Machine 1', sub: 'hash of vertex ID' },
          m2: { kind: 'server', x: 20, y: 0, label: 'Machine 2' },
          m3: { kind: 'server', x: 10, y: 11, label: 'Machine 3' },
        },
        links: { a: { from: 'm1', to: 'm2', curve: -0.2 }, b: { from: 'm2', to: 'm3', curve: -0.2 }, c: { from: 'm3', to: 'm1', curve: -0.2 }, d: { from: 'm1', to: 'm3', curve: 0.2 } },
        flows: [{ link: 'a', kind: 'event', rate: 2 }, { link: 'b', kind: 'event', rate: 2 }, { link: 'c', kind: 'event', rate: 2 }, { link: 'd', kind: 'event', rate: 2 }],
        notes: [{ x: 0, y: 18, w: 34, text: 'Related vertices are scattered, so most messages cross the network.' }],
      },
    },
    {
      short: 'Not a DAG',
      tag: 'insight',
      title: 'A naming confusion: dataflow DAGs vs. graph processing',
      body: [
        'Spark, Flink and Tez arrange the operators of a job as a directed acyclic graph. That graph is the computation. The records flowing through it are ordinary relational tuples.',
        'Graph processing is a different use of the same word. There the data itself is vertices and edges. The operator DAG and the graph-shaped dataset are not the same thing.',
      ],
      scene: {
        nodes: {
          dag: { kind: 'worker', x: 0, y: 0, label: 'Operator DAG', sub: 'tuples flow through' },
          gp: { kind: 'graph', x: 20, y: 0, label: 'Graph data', sub: 'vertices + edges' },
        },
        links: {},
        notes: [{ x: 0, y: 8, w: 34, text: 'Same word. One is the job’s shape. The other is the shape of the records.' }],
      },
    },
    {
      short: 'Declarative',
      tag: 'technique',
      title: 'The move toward declarative, high-level APIs',
      body: [
        'A report joins clicks to products and keeps only active products. Should you shuffle every click or first filter products down to a lookup table small enough to broadcast?',
        'A <b>declarative</b> API describes the result: filter products, join by product ID, count by category. A cost-based optimizer can estimate the filtered size, pick a join algorithm and reorder compatible joins to shrink intermediate data.',
        'Hive, Spark and Flink can make such choices. Inspect the plan and compare estimates with actual row counts: stale statistics can make an oversized broadcast look cheap.',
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
        'Consider a columnar file with a user ID, timestamp and large image. Declaring a date filter and selecting just the ID tells the engine it can skip the image column. A callback that accepts the entire row may hide that fact.',
        '<span class="term">Vectorized execution</span> processes batches of values in tight loops rather than calling user code once per row. Reading fewer columns saves I/O; reducing function calls saves CPU time.',
        'Keep operations declarative where possible, then use a user-defined function for specialized work such as classifying the remaining images. That keeps the flexibility of ordinary libraries without running expensive code on rows you would discard.',
      ],
      scene: {
        nodes: {
          udf: { kind: 'worker', x: 0, y: 0, label: 'Callback', sub: 'arbitrary code' },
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
      body: ['Pregel keeps each vertex’s state in memory and delivers messages in lockstep rounds, so an iterative graph algorithm does not reread the whole graph every pass. High-level APIs let you declare joins and let an optimizer pick the algorithm, while callbacks can still call ordinary libraries.'],
      compare: {
        head: ['', 'MapReduce', 'Pregel / BSP'],
        rows: [
          ['State across iterations', 'None — a fresh job each round', 'Kept in memory per vertex'],
          ['Unit of work', 'The whole dataset each job', 'New messages, per vertex, per round'],
          ['Fault recovery', 'Rerun the failed task', 'Checkpoint, then roll back or recompute'],
        ],
      },
      quiz: {
        q: 'In Pregel, why can a vertex that voted to halt stay idle while its inbox is empty?',
        options: ['Its state persists and a new message can reactivate it', 'Because Pregel skips vertices below a priority threshold', 'Because the graph is always fully materialized before each round'],
        answer: 0,
        explain: 'A halted vertex retains its state and waits for a message. An empty inbox alone does not stop an active vertex from running.',
      },
      scene: {
        nodes: {
          g: { kind: 'graph', x: 0, y: 0, label: 'Pregel vertex', sub: 'state across rounds' },
          api: { kind: 'app', x: 20, y: 0, label: 'Declarative API', sub: 'optimizer picks the join' },
        },
        links: {},
      },
    },
  ],
};

// Chapter 10 · Beyond MapReduce: materialization of intermediate state (pp. 406–411)
export default {
  id: 'c10-dataflow',
  chapter: 10,
  order: 6,
  title: 'Beyond MapReduce: Dataflow Engines',
  summary: 'Why always writing intermediate state to HDFS is wasteful, and how Spark, Tez and Flink replace it with pipelined operators.',
  minutes: 13,
  level: 'intermediate',
  pages: '406–411',
  covers: ['Materialization of intermediate state'],
  legend: ['write', 'event'],
  metrics: [
    { id: 'jobs', label: 'Separate jobs in workflow', icon: 'Workflow' },
  ],
  goals: [
    { text: 'Materialization: eagerly writing intermediate output to HDFS', step: 1 },
    { text: 'Two costs of always materializing: stragglers, redundant mappers', step: 2 },
    { text: 'Dataflow engines: operators connected without forced map/reduce alternation', step: 3 },
    { text: 'Fault tolerance via recomputation instead of durable intermediate files', step: 5 },
    { text: 'Sorting still needs to accumulate state; most else can pipeline', step: 6 },
  ],
  steps: [
    {
      short: 'Materialize',
      tag: 'setup',
      title: 'What materialization means',
      body: [
        '<span class="term">Materialization</span>: eagerly computing a result and writing it out, instead of streaming it straight to whoever needs it next. Every MapReduce job in a workflow materializes its output fully to HDFS before the next job may even start — a workflow of 50–100 jobs (common for recommendation systems) materializes a lot of intermediate state.',
        'Unix pipes, by contrast, never fully materialize: they stream output to input incrementally through a small in-memory buffer.',
      ],
      metrics: { jobs: 100 },
      scene: {
        nodes: {
          j1: { kind: 'batch', x: 0, y: 5, label: 'Job 1' },
          hdfs: { kind: 'disk', x: 14, y: 5, label: 'HDFS', sub: 'fully written' },
          j2: { kind: 'batch', x: 28, y: 5, label: 'Job 2' },
        },
        links: { a: { from: 'j1', to: 'hdfs' }, b: { from: 'hdfs', to: 'j2' } },
        flows: [{ link: 'a', kind: 'write', rate: 1 }, { link: 'b', kind: 'read', rate: 1 }],
      },
    },
    {
      short: 'Two costs',
      tag: 'problem',
      title: 'Stragglers, and redundant mappers',
      body: [
        'Cost 1: a job can start only once <i>every</i> task of the preceding job has finished — so one slow <span class="term">straggler</span> task delays the whole downstream stage, where a Unix pipe would already be streaming.',
        'Cost 2: the next job’s mappers often just read back exactly what the previous reducer wrote, re-preparing it for another round of partition/sort. If the reducer’s output were already partitioned and sorted the right way, those reducers could chain directly, with no mapper stage in between.',
      ],
      scene: {
        nodes: {
          m: { kind: 'worker', x: 0, y: 0, label: 'Fast tasks', state: 'dim' },
          slow: { kind: 'worker', x: 0, y: 9, label: 'Straggler', state: 'hot' },
          next: { kind: 'batch', x: 18, y: 4, label: 'Next job', sub: 'waits for all', state: 'dim' },
        },
        links: { a: { from: 'm', to: 'next' }, b: { from: 'slow', to: 'next' } },
        flows: [{ link: 'b', kind: 'slow', rate: 1 }],
      },
    },
    {
      short: 'Operators',
      tag: 'solution',
      title: 'Dataflow engines: Spark, Tez, Flink',
      body: [
        '<span class="term">Dataflow engines</span> treat an entire workflow as one job rather than independent sub-jobs, generalizing map and reduce into flexible <b>operators</b> that a scheduler can connect in several ways: re-partition and sort (like the MapReduce shuffle), partition without sorting (cheaper for hash joins, where order does not matter), or broadcast one operator’s output to every partition of the next (for broadcast hash joins).',
        'Benefits: sorting runs only where actually needed; mapper-equivalent work folds into the prior operator when it does not change partitioning; the scheduler, seeing the whole dependency graph, can place a consumer on the same machine as its producer; intermediate state can stay in memory or local disk instead of replicated HDFS; operators start as soon as their input is ready, without waiting for a whole preceding stage; and JVM processes can be reused across operators, cutting startup overhead.',
        'Tez is a thin layer on YARN’s shuffle service; Spark and Flink are full frameworks with their own networking, scheduling and APIs.',
      ],
      metrics: { jobs: 1 },
      scene: {
        nodes: {
          o1: { kind: 'worker', x: 0, y: 5, label: 'Operator A' },
          o2: { kind: 'worker', x: 16, y: 0, label: 'Operator B', sub: 'no sort needed' },
          o3: { kind: 'worker', x: 16, y: 11, label: 'Operator C', sub: 'sort needed' },
          o4: { kind: 'worker', x: 32, y: 5, label: 'Operator D' },
        },
        links: { a: { from: 'o1', to: 'o2' }, b: { from: 'o1', to: 'o3' }, c: { from: 'o2', to: 'o4' }, d: { from: 'o3', to: 'o4' } },
        flows: [{ link: 'a', kind: 'event', rate: 1 }, { link: 'c', kind: 'event', rate: 1 }],
      },
    },
    {
      short: 'Shared code',
      tag: 'insight',
      title: 'Same code, pluggable execution engine',
      body: [
        'Because operators generalize map and reduce, workflows written in <b>Pig, Hive or Cascading</b> can move from MapReduce execution to <b>Tez</b> with a configuration change, no code rewrite — the same high-level job description, a faster engine underneath.',
      ],
      scene: {
        nodes: {
          pig: { kind: 'app', x: 0, y: 5, label: 'Pig / Hive script', sub: 'unchanged' },
          mr: { kind: 'batch', x: 18, y: 0, label: 'MapReduce', sub: 'engine A' },
          tez: { kind: 'batch', x: 18, y: 11, label: 'Tez', sub: 'engine B' },
        },
        links: { a: { from: 'pig', to: 'mr', dash: true }, b: { from: 'pig', to: 'tez' } },
      },
    },
    {
      short: 'Fault tolerance',
      tag: 'tradeoff',
      title: 'Recompute instead of reread',
      body: [
        'Writing intermediate state to HDFS gave MapReduce easy fault tolerance: restart a failed task, re-read the same durable input. Dataflow engines usually skip that durable write, so on failure they <b>recompute</b> lost intermediate data from an earlier stage, or from the original HDFS input if needed — Spark tracks data lineage via its <b>RDD</b> abstraction, Flink checkpoints operator state.',
        'This only works cleanly if operators are <span class="term">deterministic</span>: same input, same output every time. Hidden sources of non-determinism — unordered hash-table iteration, random numbers, system clocks, external data — break this, forcing downstream operators to be killed and rerun too, to avoid reconciling contradictory old and new data. If intermediate data is small or very CPU-expensive to recompute, materializing to HDFS can still be the cheaper choice.',
      ],
      scene: {
        nodes: {
          lost: { kind: 'worker', x: 0, y: 0, label: 'Failed node', state: 'down' },
          prior: { kind: 'file', x: 0, y: 11, label: 'Prior stage output', sub: 'still available' },
          recompute: { kind: 'worker', x: 18, y: 5, label: 'Recompute', sub: 'deterministic op' },
        },
        links: { a: { from: 'prior', to: 'recompute' }, b: { from: 'lost', to: 'recompute', dash: true, broken: true } },
        flows: [{ link: 'a', kind: 'read', rate: 1 }],
      },
    },
    {
      short: 'Pipelining limit',
      tag: 'insight',
      title: 'Sorting is the one thing that can’t pipeline',
      body: [
        'Flink is built around <span class="term">pipelined execution</span>: pass output to the next operator incrementally, without waiting for the whole input. But a sort must see its entire input before emitting anything — the very last record might sort first — so any sorting operator must accumulate state at least temporarily. Most other parts of a workflow can still stream through.',
        'A job’s final output still usually lands on HDFS, durable and fully replacing what came before, exactly like MapReduce — the saving is only in the <i>intermediate</i> steps.',
      ],
      scene: {
        nodes: {
          p1: { kind: 'worker', x: 0, y: 0, label: 'Filter', sub: 'pipelines' },
          p2: { kind: 'worker', x: 14, y: 0, label: 'Map', sub: 'pipelines' },
          sort: { kind: 'worker', icon: 'ListTree', x: 28, y: 0, label: 'Sort', sub: 'must buffer all', state: 'hot' },
          out: { kind: 'disk', x: 42, y: 0, label: 'HDFS output' },
        },
        links: { a: { from: 'p1', to: 'p2' }, b: { from: 'p2', to: 'sort' }, c: { from: 'sort', to: 'out' } },
        flows: [{ link: 'a', kind: 'event', rate: 2 }, { link: 'b', kind: 'event', rate: 2 }, { link: 'c', kind: 'write', rate: 1 }],
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: Unix pipes, revisited at cluster scale',
      body: ['MapReduce is like writing every pipeline stage to a temp file; dataflow engines look much more like Unix pipes — but durable HDFS input and output still bookend the whole thing.'],
      compare: {
        head: ['', 'MapReduce', 'Dataflow engine (Spark/Tez/Flink)'],
        rows: [
          ['Intermediate state', 'Always materialized to HDFS', 'In memory / local disk where possible'],
          ['Stage start', 'Waits for whole prior job', 'Starts as input arrives'],
          ['Recovery', 'Reread durable input', 'Recompute from lineage/checkpoint'],
          ['Sorting', 'Always between map and reduce', 'Only where the plan needs it'],
        ],
      },
      quiz: {
        q: 'Why must a sort operator in a pipelined dataflow engine still buffer its entire input?',
        options: ['The record with the lowest key could be the very last one read, so nothing can be emitted until the whole input has arrived', 'Dataflow engines forbid any buffering', 'Sort always runs on a single machine'],
        answer: 0,
        explain: 'Unlike filters or maps, sort cannot know it has seen the smallest key until the input ends — so it is the one operator that cannot stream output incrementally.',
      },
      scene: {
        nodes: {
          mr: { kind: 'batch', x: 0, y: 0, label: 'MapReduce', sub: 'temp files every stage' },
          de: { kind: 'batch', x: 20, y: 0, label: 'Dataflow engine', sub: 'pipelines most stages' },
        },
        links: {},
      },
    },
  ],
};

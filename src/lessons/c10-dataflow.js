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
        'A job produces cleaned clicks. Should you save them if only the next filter needs them? What if three teams use them to build daily reports?',
        '<span class="term">Materialization</span> means computing a result and storing it for later use. A named, durable snapshot lets each team start independently and rerun a report without repeating the cleaning step.',
        'In a chain of 100 MapReduce jobs, even a result used only once normally goes through an HDFS directory. Job 2 waits for job 1 to finish, then reads its files. This is separate from the local shuffle files inside a job.',
        'A Unix pipe passes bytes through a small buffer instead. The pipe does not store the whole stream, although a command such as <code>sort</code> may still use temporary files.',
      ],
      metrics: { jobs: 100 },
      scene: {
        nodes: {
          j1: { kind: 'batch', x: 0, y: 5, label: 'Job 1' },
          hdfs: { kind: 'disk', x: 14, y: 5, label: 'HDFS', sub: 'fully written' },
          j2: { kind: 'batch', x: 28, y: 5, label: 'Job 2', sub: 'starts after job 1' },
        },
        links: { a: { from: 'j1', to: 'hdfs' }, b: { from: 'hdfs', to: 'j2' } },
        flows: [{ link: 'a', kind: 'write', rate: 1 }, { link: 'b', kind: 'read', rate: 1 }],
        notes: [{ x: 0, y: 12, w: 32, text: 'A Unix pipe would stream job 1 into job 2 through a small buffer.' }],
      },
    },
    {
      short: 'Two costs',
      tag: 'problem',
      title: 'Stragglers, and redundant mappers',
      body: [
        'A MapReduce job can start only when every task of the preceding jobs has finished. Processes in a Unix pipeline start together, and the next process reads output as soon as it is produced.',
        'Skew, or uneven load, leaves a few <span class="term">straggler</span> tasks that take much longer than the rest. Waiting for those tasks slows the whole workflow.',
        'Mappers are often redundant. They read back the file a reducer just wrote, only to prepare it for the next round of partitioning and sorting. In many cases that mapper code could have been part of the previous reducer.',
        'If the reducer output was already partitioned and sorted the way mapper output is, reducers could chain directly, with no mapper stage between them.',
      ],
      scene: {
        nodes: {
          m: { kind: 'worker', x: 0, y: 0, label: 'Fast tasks', state: 'dim' },
          slow: { kind: 'worker', x: 0, y: 9, label: 'Straggler', state: 'hot' },
          next: { kind: 'batch', x: 18, y: 4, label: 'Next job', sub: 'waits for all', state: 'dim' },
        },
        links: { a: { from: 'm', to: 'next' }, b: { from: 'slow', to: 'next' } },
        flows: [{ link: 'b', kind: 'slow', rate: 1 }],
        notes: [{ x: 16, y: 12, w: 18, text: 'The next mappers often just reread this file to sort it again.' }],
      },
    },
    {
      short: 'Operators',
      tag: 'solution',
      title: 'Dataflow engines: Spark, Tez, Flink',
      body: [
        'A <span class="term">dataflow engine</span> such as Spark, Tez or Flink can plan several operations as one job. Each operation, such as filtering a row or joining two inputs, is an <b>operator</b>. The important question is what has to move between operators.',
        '<b>Same partition:</b> parse a click, drop bots and extract a user ID on the same worker. A pipeline can pass records directly without writing a file or crossing the network.',
        '<b>Different partition:</b> route matching user IDs to the same worker. A hash join can skip sorting if its lookup table fits. A sort-merge join also needs the inputs in key order. Both may still need a network shuffle.',
        '<b>Broadcast:</b> copy a small lookup table to every worker that needs it. This trades repeated copies of the table for avoiding redistribution of the larger input.',
        'The scheduler can overlap independent work, reuse processes and keep intermediate results in memory or on local disk. An operator that needs a complete partition still has to wait for it.',
      ],
      metrics: { jobs: 1 },
      scene: {
        nodes: {
          src: { kind: 'worker', x: 0, y: 6, label: 'Operator' },
          sm: { kind: 'worker', x: 16, y: 0, label: 'Sort-merge', sub: 'repartition + sort' },
          hj: { kind: 'worker', x: 16, y: 7, label: 'Hash join', sub: 'partition, no sort' },
          bj: { kind: 'worker', x: 16, y: 14, label: 'Broadcast', sub: 'one output, all partitions' },
        },
        links: {
          a: { from: 'src', to: 'sm', label: 'sort' },
          b: { from: 'src', to: 'hj', label: 'no sort' },
          c: { from: 'src', to: 'bj', label: 'copy' },
        },
        flows: [{ link: 'a', kind: 'event', rate: 1 }, { link: 'b', kind: 'event', rate: 1 }, { link: 'c', kind: 'event', rate: 1 }],
      },
    },
    {
      short: 'Shared code',
      tag: 'insight',
      title: 'Same code, pluggable execution engine',
      body: [
        'A Hive query describes the join rather than the shuffle files. In a deployment supporting both MapReduce and Tez, the same query can run on either engine. Compare the execution plans: a faster plan might do the same joins yet write fewer intermediate files.',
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
        'A worker loses partition 7 of the cleaned clicks. If the result was saved in HDFS, read it back. If it existed only on that worker, what is the cheapest way to rebuild it?',
        'Spark tracks <b>lineage</b> for a resilient distributed dataset (RDD): the operators and parent partitions that produced it. Replay from surviving parents or durable inputs. A filter may need only partition 7; a shuffled partition may depend on every upstream partition.',
        'A <b>checkpoint</b> saves state so replay need not go all the way back to the source. Flink can restore operator state from checkpoints. Saving a compact result can be worthwhile after an expensive computation.',
        'Replay must reproduce the result already seen by consumers. If sampling selects different users on retry, discard affected downstream state and recompute it from one consistent sample.',
        'Make operators <span class="term">deterministic</span>: pin reference data and timestamps. A fixed random seed still needs stable input order to assign the same draws to the same records. Sampling by a stable hash of record ID avoids that dependency.',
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
      title: 'A sort cannot emit until it has seen every record',
      body: [
        'Back to the Unix analogy. MapReduce is like writing each command’s output to a temporary file. Dataflow engines look much more like Unix pipes.',
        'Flink in particular is built around <span class="term">pipelined execution</span>: pass an operator’s output onward bit by bit, and start the next operator before the input is complete.',
        'A sort cannot do that. It has to consume its entire input before it can produce any output. The last record might have the lowest key, and that record has to be the first one out.',
        'Any operator that sorts must accumulate state, at least for a while. Many other parts of a workflow can still be pipelined.',
        'When the job finishes, the output has to land somewhere durable so users can find it. That is usually HDFS again.',
        'Inputs stay immutable, and the output completely replaces what was there before, as with MapReduce. The improvement is that you no longer write every intermediate stage to HDFS as well.',
      ],
      scene: {
        nodes: {
          p1: { kind: 'worker', x: 0, y: 0, label: 'Filter', sub: 'pipelines' },
          p2: { kind: 'worker', x: 14, y: 0, label: 'Map', sub: 'pipelines' },
          sort: { kind: 'worker', icon: 'ListTree', x: 28, y: 0, label: 'Sort', sub: 'waits for input end', state: 'hot' },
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
      body: ['Chained MapReduce jobs exchange durable files. Dataflow engines can pipeline some operators, store other results locally and checkpoint selectively. Avoiding an HDFS write does not eliminate the need to move data by key.'],
      compare: {
        head: ['', 'MapReduce', 'Dataflow engine (Spark/Tez/Flink)'],
        rows: [
          ['Between jobs vs. operators', 'HDFS files', 'Memory or local disk where possible'],
          ['Start', 'Waits for input jobs', 'Can overlap upstream work'],
          ['Recovery', 'Reread the durable input', 'Recompute from lineage or a checkpoint'],
          ['Sorting', 'Always between map and reduce', 'Only where the plan needs it'],
        ],
      },
      quiz: {
        q: 'Why can’t a full ascending sort of unordered records emit its first result before input ends?',
        options: ['The record with the lowest key could be the very last one read, so nothing can be emitted until the whole input has arrived', 'Dataflow engines forbid any buffering', 'Sort always runs on a single machine'],
        answer: 0,
        explain: 'Unlike filters or maps, sort cannot know it has seen the smallest key until the input ends — so any operator that sorts has to accumulate its input before it can emit.',
      },
      scene: {
        nodes: {
          j1: { kind: 'batch', x: 0, y: 0, label: 'MapReduce' },
          disk: { kind: 'disk', x: 14, y: 0, label: 'HDFS temp', sub: 'fully written' },
          j2: { kind: 'batch', x: 28, y: 0, label: 'Next job' },
          a: { kind: 'worker', x: 0, y: 10, label: 'Operator' },
          b: { kind: 'worker', x: 14, y: 10, label: 'Next operator', sub: 'small buffer' },
          out: { kind: 'disk', x: 28, y: 10, label: 'Final HDFS', sub: 'still materialized' },
        },
        links: {
          p: { from: 'j1', to: 'disk' }, q: { from: 'disk', to: 'j2' },
          r: { from: 'a', to: 'b' }, s: { from: 'b', to: 'out' },
        },
        flows: [{ link: 'p', kind: 'write', rate: 1 }, { link: 'r', kind: 'event', rate: 2 }, { link: 's', kind: 'write', rate: 1 }],
      },
    },
  ],
};

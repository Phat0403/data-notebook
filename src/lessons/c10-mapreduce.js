// Chapter 10 · MapReduce and distributed filesystems (pp. 385–391)
export default {
  id: 'c10-mapreduce',
  chapter: 10,
  order: 2,
  title: 'MapReduce and Distributed Filesystems',
  summary: 'The Unix pipeline idea, spread across thousands of machines: HDFS for storage, map/shuffle/reduce for execution.',
  minutes: 14,
  level: 'intermediate',
  pages: '385–391',
  covers: ['MapReduce job execution'],
  legend: ['read', 'write', 'repl'],
  metrics: [
    { id: 'mappers', label: 'Map tasks', icon: 'Boxes' },
    { id: 'reducers', label: 'Reduce tasks', icon: 'Boxes' },
  ],
  goals: [
    { text: 'HDFS: shared-nothing, replicated, NameNode tracks blocks', step: 1 },
    { text: 'MapReduce = the log-analysis pipeline, automated and distributed', step: 2 },
    { text: 'Map → partition/sort → shuffle → reduce, step by step', step: 4 },
    { text: 'Putting the computation near the data', step: 5 },
    { text: 'Workflows: chaining jobs via HDFS directories', step: 7 },
  ],
  steps: [
    {
      short: 'HDFS',
      tag: 'setup',
      title: 'HDFS: one big filesystem out of many disks',
      body: [
        '<span class="term">HDFS</span> (Hadoop Distributed FileSystem) is an open-source re-implementation of Google’s GFS. It is <span class="term">shared-nothing</span>: every machine contributes its local disks, and a daemon on each node exposes them over the network. A central <b>NameNode</b> tracks which blocks live on which machines.',
        'Blocks are replicated across machines (or protected with erasure coding, like Reed-Solomon, at lower storage overhead) to survive machine and disk failures — unlike RAID, this goes over a plain datacenter network, not special hardware.',
        'HDFS deployments reach tens of thousands of machines and hundreds of petabytes, because commodity hardware plus open-source software is far cheaper than a dedicated SAN/NAS appliance.',
      ],
      scene: {
        nodes: {
          nn: { kind: 'server', x: 14, y: 0, label: 'NameNode', sub: 'block locations' },
          d1: { kind: 'disk', x: 0, y: 9, label: 'DataNode A' },
          d2: { kind: 'disk', x: 14, y: 9, label: 'DataNode B' },
          d3: { kind: 'disk', x: 28, y: 9, label: 'DataNode C' },
        },
        groups: {
          b: { x: 5, y: 16, label: 'block replicas (×3)', cells: [{ t: 'blk1', tone: 'blue' }, { t: 'blk1', tone: 'blue' }, { t: 'blk1', tone: 'blue' }] },
        },
        links: { a: { from: 'nn', to: 'd1', dash: true }, b2: { from: 'nn', to: 'd2', dash: true }, c: { from: 'nn', to: 'd3', dash: true }, r1: { from: 'd1', to: 'b.0' }, r2: { from: 'd2', to: 'b.1' }, r3: { from: 'd3', to: 'b.2' } },
        flows: [{ link: 'r1', kind: 'repl', rate: 1 }, { link: 'r2', kind: 'repl', rate: 1 }, { link: 'r3', kind: 'repl', rate: 1 }],
      },
    },
    {
      short: 'Recap pipeline',
      tag: 'setup',
      title: 'MapReduce = the log pipeline, generalized',
      body: [
        'MapReduce is a programming framework for processing files on a distributed filesystem. It mirrors the four steps of the log-analysis pipeline: (1) read input files and split into records; (2) extract a key and value per record — <code>awk \'{print $7}\'</code> was exactly this; (3) sort all key-value pairs by key — the first <code>sort</code>; (4) iterate over the sorted list, combining adjacent same-key values — <code>uniq -c</code>.',
        'You write two callbacks: <b>map</b>, called once per input record to emit zero or more key-value pairs; <b>reduce</b>, called once per key with an iterator over all values for that key. The sort step is implicit — the framework always sorts mapper output before handing it to reducers.',
      ],
      metrics: { mappers: 1, reducers: 1 },
      scene: {
        nodes: {
          in: { kind: 'file', x: 0, y: 7, label: 'Input records', sub: '\\n-separated' },
          map: { kind: 'worker', x: 11, y: 2, label: 'map()', sub: 'extract key/value' },
          sort: { kind: 'worker', icon: 'ListTree', x: 22, y: 7, label: 'sort by key', sub: 'implicit' },
          red: { kind: 'worker', x: 33, y: 2, label: 'reduce()', sub: 'per-key iterator' },
          out: { kind: 'file', x: 44, y: 7, label: 'Output records' },
        },
        links: { a: { from: 'in', to: 'map' }, b: { from: 'map', to: 'sort' }, c: { from: 'sort', to: 'red' }, d: { from: 'red', to: 'out' } },
        flows: [{ link: 'a', kind: 'read', rate: 2 }, { link: 'b', kind: 'event', rate: 2 }, { link: 'c', kind: 'event', rate: 1 }, { link: 'd', kind: 'write', rate: 1 }],
      },
    },
    {
      short: 'Figure 10-1',
      tag: 'technique',
      title: 'Three mappers, three reducers',
      body: [
        'Parallelism is based on <span class="term">partitioning</span>: the input is a directory in HDFS, and each file block is a separate partition processed by its own mapper task (m1, m2, m3). Typical input files are hundreds of megabytes.',
        'The number of reduce tasks is configured by the job author — it need not equal the number of mappers. Each mapper hashes each key to decide which reduce partition it belongs to.',
      ],
      metrics: { mappers: 3, reducers: 3 },
      scene: {
        nodes: {
          m1: { kind: 'worker', x: 0, y: 0, label: 'Mapper 1' }, m2: { kind: 'worker', x: 0, y: 7, label: 'Mapper 2' }, m3: { kind: 'worker', x: 0, y: 14, label: 'Mapper 3' },
          r1: { kind: 'worker', x: 28, y: 0, label: 'Reducer 1' }, r2: { kind: 'worker', x: 28, y: 7, label: 'Reducer 2' }, r3: { kind: 'worker', x: 28, y: 14, label: 'Reducer 3' },
        },
        zones: [{ x: -3, y: -3, w: 16, h: 24, label: 'map tasks', tone: 'blue' }, { x: 25, y: -3, w: 16, h: 24, label: 'reduce tasks', tone: 'green' }],
        links: {
          a: { from: 'm1', to: 'r1', curve: -0.15 }, b: { from: 'm1', to: 'r2', curve: -0.05 }, c: { from: 'm1', to: 'r3', curve: 0.15 },
          d: { from: 'm2', to: 'r1', curve: -0.1 }, e: { from: 'm2', to: 'r2' }, f: { from: 'm2', to: 'r3', curve: 0.1 },
          g: { from: 'm3', to: 'r1', curve: -0.15 }, h: { from: 'm3', to: 'r2', curve: -0.05 }, i: { from: 'm3', to: 'r3', curve: 0.15 },
        },
        flows: [{ link: 'a', kind: 'event', rate: 1 }, { link: 'e', kind: 'event', rate: 1 }, { link: 'i', kind: 'event', rate: 1 }],
        notes: [{ x: 0, y: 21, w: 44, text: 'Each mapper partitions its output by reducer, sorts each partition locally, then writes it to local disk.' }],
      },
    },
    {
      short: 'Shuffle',
      tag: 'technique',
      title: 'The shuffle: partition, sort, copy',
      body: [
        'Sorting a dataset too large for one machine happens in stages. Each mapper partitions its output by reducer (hash of key), sorts each partition on local disk — like SSTables — then the scheduler tells reducers to start fetching. Reducers connect to every mapper and download their partition.',
        'This process — partitioning, sorting, and copying mapper output to reducers — is called the <span class="term">shuffle</span> (no randomness involved, despite the name). The reducer then merges the sorted files from each mapper, preserving order, so same-key records from different mappers end up adjacent.',
        'A <span class="term">secondary sort</span> can arrange the reducer to see a specific record first (e.g. a user’s date-of-birth row) before the rest, so the reducer can remember it and apply it to subsequent records — used heavily in joins (next lesson).',
      ],
      scene: {
        nodes: {
          m1: { kind: 'worker', x: 0, y: 0, label: 'Mapper', sub: 'local sorted files' },
          m2: { kind: 'worker', x: 0, y: 8, label: 'Mapper', sub: 'local sorted files' },
          r: { kind: 'worker', x: 24, y: 4, label: 'Reducer', sub: 'merges sorted inputs' },
        },
        groups: { f1: { x: 11, y: 0, label: 'part. for R', cells: ['a→1', 'c→2'], tone: 'orange' }, f2: { x: 11, y: 8, label: 'part. for R', cells: ['b→1', 'c→3'], tone: 'orange' } },
        links: { a: { from: 'm1', to: 'f1' }, b: { from: 'm2', to: 'f2' }, c: { from: 'f1', to: 'r' }, d: { from: 'f2', to: 'r' } },
        flows: [{ link: 'c', kind: 'read', rate: 1 }, { link: 'd', kind: 'read', rate: 1 }],
      },
    },
    {
      short: 'Data locality',
      tag: 'insight',
      title: 'Put the computation near the data',
      body: [
        'The scheduler tries to run each mapper on a machine that already stores a replica of its input block — if that machine has spare RAM and CPU. This avoids copying the input over the network, saving bandwidth and increasing locality.',
        'Application code (e.g. jar files) is usually copied to the machine first, since it rarely lives there already. The map task then streams through its input, calling the mapper once per record.',
      ],
      scene: {
        nodes: {
          d1: { kind: 'disk', x: 0, y: 2, label: 'DataNode', sub: 'has block', state: 'focus' },
          m: { kind: 'worker', x: 0, y: 11, label: 'Map task', sub: 'same machine' },
          net: { kind: 'network', x: 18, y: 6, label: 'network', state: 'dim' },
          d2: { kind: 'disk', x: 32, y: 2, label: 'Other nodes' },
        },
        links: { a: { from: 'd1', to: 'm' }, b: { from: 'd2', to: 'net', dash: true, tone: 'gray' } },
        flows: [{ link: 'a', kind: 'read', rate: 2 }],
        notes: [{ x: 0, y: 18, w: 36, text: 'No network hop needed: the mapper reads straight off local disk.' }],
      },
    },
    {
      short: 'Need 2 sorts',
      tag: 'problem',
      title: 'One job is not enough',
      body: [
        'A single MapReduce job can compute page-view counts per URL, but not the <i>top</i> URLs — ranking needs a second sort, just like the log example’s second <code>sort -rn</code> command.',
        'So real work is almost always a <span class="term">workflow</span> of chained jobs, where job 2’s input directory equals job 1’s output directory.',
      ],
      scene: {
        nodes: {
          j1: { kind: 'batch', x: 0, y: 5, label: 'Job 1', sub: 'counts per URL' },
          d: { kind: 'file', x: 14, y: 5, label: 'HDFS dir', sub: 'intermediate' },
          j2: { kind: 'batch', x: 28, y: 5, label: 'Job 2', sub: 'sort by count' },
        },
        links: { a: { from: 'j1', to: 'd' }, b: { from: 'd', to: 'j2' } },
        flows: [{ link: 'a', kind: 'write', rate: 1 }, { link: 'b', kind: 'read', rate: 1 }],
      },
    },
    {
      short: 'Workflows',
      tag: 'solution',
      title: 'Workflows: chained jobs, wired by directory name',
      body: [
        'Hadoop MapReduce has no built-in notion of a workflow: chaining is done implicitly by directory name — job 1 writes to a named directory, job 2 reads the same name. From the framework’s view they are two unrelated jobs.',
        'A job’s output is valid only once it completes successfully (failed jobs’ partial output is discarded), so a downstream job must wait for every upstream job to finish. <b>Oozie, Azkaban, Luigi, Airflow, Pinball</b> schedule these dependencies.',
        'Recommendation-system workflows commonly chain <b>50–100 MapReduce jobs</b>. Higher-level tools — <b>Pig, Hive, Cascading, Crunch, FlumeJava</b> — build and wire up multi-stage workflows automatically.',
      ],
      scene: {
        nodes: {
          j1: { kind: 'batch', x: 0, y: 0, label: 'Job A' }, j2: { kind: 'batch', x: 14, y: 0, label: 'Job B' }, j3: { kind: 'batch', x: 28, y: 0, label: 'Job C' },
          sch: { kind: 'ops', x: 14, y: 11, label: 'Workflow scheduler', sub: 'Oozie / Airflow / …' },
        },
        links: { a: { from: 'j1', to: 'j2', label: 'dir' }, b: { from: 'j2', to: 'j3', label: 'dir' }, c: { from: 'sch', to: 'j1', dash: true }, d: { from: 'sch', to: 'j2', dash: true }, e: { from: 'sch', to: 'j3', dash: true } },
        flows: [{ link: 'a', kind: 'write', rate: 1 }, { link: 'b', kind: 'write', rate: 1 }],
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: storage and execution for batch at scale',
      body: ['HDFS gives MapReduce a shared, replicated filesystem; MapReduce automates the partition → map → shuffle-sort → reduce pattern you built by hand with Unix pipes, and workflow schedulers chain jobs together.'],
      compare: {
        head: ['', 'Unix pipeline', 'MapReduce'],
        rows: [
          ['Scale', 'One machine', 'Thousands of machines'],
          ['Storage', 'Local files', 'HDFS, replicated blocks'],
          ['Sort step', 'Explicit sort command', 'Implicit, always runs'],
          ['Chaining', 'Pipe, in-memory buffer', 'HDFS directory name + scheduler'],
        ],
      },
      quiz: {
        q: 'Why does the MapReduce scheduler try to run a mapper on a machine that already stores its input block?',
        options: ['To put the computation near the data and avoid copying the block over the network', 'Because mappers cannot run on any other machine', 'To make the shuffle step unnecessary'],
        answer: 0,
        explain: 'This is “putting the computation near the data”: it saves network bandwidth and increases locality, as long as that machine has spare CPU and RAM.',
      },
      scene: {
        nodes: {
          hdfs: { kind: 'disk', x: 0, y: 6, label: 'HDFS', sub: 'replicated blocks' },
          m: { kind: 'worker', x: 14, y: 0, label: 'Map' },
          s: { kind: 'worker', icon: 'ListTree', x: 14, y: 12, label: 'Shuffle+sort' },
          r: { kind: 'worker', x: 28, y: 6, label: 'Reduce' },
          out: { kind: 'disk', x: 42, y: 6, label: 'HDFS output' },
        },
        links: { a: { from: 'hdfs', to: 'm' }, b: { from: 'm', to: 's' }, c: { from: 's', to: 'r' }, d: { from: 'r', to: 'out' } },
        flows: [{ link: 'a', kind: 'read', rate: 2 }, { link: 'd', kind: 'write', rate: 1 }],
      },
    },
  ],
};

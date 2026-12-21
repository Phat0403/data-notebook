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
        'A disk holding yesterday’s log fails halfway through a job. Can a different machine still read the input?',
        '<span class="term">HDFS</span> (Hadoop Distributed FileSystem) pools local disks in a <span class="term">shared-nothing</span> cluster. A client asks the NameNode where a block lives, then reads the bytes from a DataNode. The NameNode does not relay the log.',
        'To survive machine and disk failures, each block is stored on more than one machine. That can be several full copies, or an erasure-coding scheme such as Reed-Solomon codes, which recovers lost data with less storage than full copies.',
        'The idea is similar to RAID. The difference is that reads and replication travel over an ordinary datacenter network, with no special hardware.',
        'Replication costs storage and network bandwidth. With three full replicas, a 128 MB block occupies 384 MB across the cluster before metadata. The mapper still needs to read only one copy.',
      ],
      scene: {
        nodes: {
          nn: { kind: 'server', x: 14, y: 0, label: 'NameNode', sub: 'block locations' },
          d1: { kind: 'disk', x: 0, y: 9, label: 'DataNode A' },
          d2: { kind: 'disk', x: 14, y: 9, label: 'DataNode B' },
          d3: { kind: 'disk', x: 28, y: 9, label: 'DataNode C' },
        },
        groups: {
          b: { x: 5, y: 16, label: 'several copies of one block', cells: [{ t: 'blk', tone: 'blue' }, { t: 'blk', tone: 'blue' }, { t: 'blk', tone: 'blue' }] },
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
        'MapReduce is a framework for processing files on a distributed filesystem. It follows the four steps of the log analysis. Read the input and split it into records — in the log, one record is one line.',
        'Extract a key and a value: <code>awk \'{print $7}\'</code> emits the URL as the key and leaves the value empty. Sort every pair by key, which the first <code>sort</code> did. Then walk that sorted list and combine adjacent values for the same key, which <code>uniq -c</code> did.',
        'You write two callbacks. <b>map</b> runs once per input record and may emit zero or more key-value pairs. <b>reduce</b> is called with a key and an iterator over every value for that key.',
        'In the log example, <code>uniq -c</code> is the reducer.',
        'The sort is implicit. You do not write it, because mapper output is always sorted before the reducer sees it. The book calls that sort arguably the most important part of MapReduce.',
      ],
      metrics: { mappers: 1, reducers: 1 },
      scene: {
        nodes: {
          in: { kind: 'file', x: 0, y: 7, label: 'Input records', sub: '\\n-separated' },
          map: { kind: 'worker', x: 11, y: 2, label: 'map()', sub: 'URL key, empty value' },
          sort: { kind: 'worker', icon: 'ListTree', x: 22, y: 7, label: 'sort by key', sub: 'implicit' },
          red: { kind: 'worker', x: 33, y: 2, label: 'reduce()', sub: 'uniq -c' },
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
        'In Figure 10-1, all three mappers see <code>/favicon.ico</code>. If its key hashes to reducer 2, that reducer must receive all three contributions, not just the output of mapper 2.',
        'Each input split gets a map task. Here the three splits correspond to three HDFS blocks. The job author separately chooses the number of reducers. Hashing routes equal keys together; it does not establish a global order across reducers.',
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
        'Each mapper partitions its output by destination reducer and sorts each partition by key on local disk. Think of each partition as a sorted file, even if the implementation stores several in one file.',
        'As each mapper finishes, reducers can fetch their partitions without waiting for the last mapper. Partitioning, sorting and transferring these records make up the <span class="term">shuffle</span>.',
        'Unlike replicated HDFS input, these local files can disappear with a worker. If reducer 2 still needs a lost partition, the scheduler can rerun its map task against another copy of the input.',
        'The reducer merges those files and keeps the sort order, so records for the same key from different mappers end up adjacent. It then calls your function with the key and an iterator. The group for one key can be larger than memory, and the iterator scans it incrementally.',
        'Output records go to a file on HDFS, usually one copy on the reducer’s disk and replicas on other machines.',
        'A <span class="term">secondary sort</span> can put one kind of record first, such as a user’s date-of-birth row, so the reducer can remember it and apply it to the records that follow. Joins use this heavily.',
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
        'Would you rather send a 2 MB program to a worker or fetch a 128 MB log block from another machine? With spare CPU and RAM on a machine holding the block, the scheduler can move the code and read the data locally.',
        'Locality saves an input transfer, not the shuffle. If the mapper emits nearly every byte to remote reducers, the network can still dominate. Filter unused rows and fields before the shuffle when the result permits it.',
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
        notes: [{ x: 0, y: 18, w: 36, text: 'No network hop for the input: the mapper reads the replica on local disk.' }],
      },
    },
    {
      short: 'Rank by count',
      tag: 'technique',
      title: 'Why counting by URL does not rank the URLs',
      body: [
        'Reducer 1 reports 3,631 requests for one page. Reducer 2 reports 4,189 for the icon. Neither knows the global winner: the first shuffle sorted by URL, not by count.',
        'For the pipeline’s second sort, job 2 reads the counts and sorts by count descending. One final reducer can take the first five, using URL as a tie-breaker.',
        'A full second sort is not essential for just five results. Each reducer can keep its own best five and a final merge can rank those candidates. A URL outside its local top five already has five better rivals.',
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
        'Jobs are commonly chained into a <span class="term">workflow</span>, so the output of one job is the input of the next. Hadoop MapReduce has no workflow object. The chain is a directory name.',
        'Job 1 writes a chosen HDFS directory, and job 2 reads that same name. From the framework’s point of view they are two independent jobs.',
        'A Unix pipe passes bytes through a small in-memory buffer. This chain is different. Each job writes its whole output to a temporary directory, and the next job reads that directory.',
        'An output directory can exist before the job has succeeded. A scheduler such as Airflow should start the next job only after every producer it depends on has committed its output. Otherwise a downstream report could silently omit unfinished partitions.',
        'This wait applies between dependent jobs. Inside one job, reducers can start fetching partitions as individual mappers finish.',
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
      body: [
        'HDFS stores distributed input and output. In a MapReduce job with reducers, the framework sorts each partition before reduction. A map-only job skips that shuffle.',
        'Chaining jobs is a directory name plus a scheduler, not a Unix pipe.',
      ],
      compare: {
        head: ['', 'Unix pipeline', 'MapReduce'],
        rows: [
          ['Scale', 'One machine', 'Thousands of machines'],
          ['Storage', 'Local files', 'HDFS, replicated blocks'],
          ['Sort step', 'Explicit sort command', 'Implicit before reduction'],
          ['Chaining', 'Pipe, small in-memory buffer', 'HDFS directory, next job waits'],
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

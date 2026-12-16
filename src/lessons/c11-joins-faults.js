// Chapter 11 · Stream joins; Fault tolerance (pp. 456–469)
export default {
  id: 'c11-joins-faults',
  chapter: 11,
  order: 6,
  title: 'Stream Joins and Fault Tolerance',
  summary: 'Joining streams by key when new events can appear anytime, and recovering from failure without double-counting side effects.',
  minutes: 15,
  level: 'advanced',
  pages: '456–469',
  covers: ['Stream joins', 'Fault tolerance'],
  legend: ['event', 'write', 'fail'],
  metrics: [
    { id: 'offset', label: 'Checkpoint offset', icon: 'Signal', unit: '' },
    { id: 'dup', label: 'Duplicate side-effects', icon: 'Copy', unit: '' },
  ],
  goals: [
    { text: 'Why joining unbounded streams is harder than batch joins', step: 1 },
    { text: 'Stream-stream, stream-table and table-table joins', step: 2 },
    { text: 'Why join order across streams can be non-deterministic', step: 5 },
    { text: 'Microbatching, checkpointing, and the atomic-commit problem', step: 6 },
    { text: 'Idempotence, and rebuilding state after a crash', step: 8 },
  ],
  steps: [
    {
      short: 'Joins get hard',
      tag: 'setup',
      title: 'Stream joins: new events can appear anytime',
      body: [
        'Chapter 10 joined bounded datasets by key. Stream processing generalizes data pipelines to unbounded data, so the same need for joins carries over — but new events arriving at any time make it harder than a batch join.',
        'The book distinguishes three kinds: <span class="term">stream-stream</span>, <span class="term">stream-table</span>, and <span class="term">table-table</span> joins.',
      ],
      metrics: { offset: null, dup: null },
      scene: {
        nodes: {
          s1: { kind: 'stream', x: 0, y: 1, label: 'Stream A' },
          s2: { kind: 'stream', x: 0, y: 11, label: 'Stream B' },
          j: { kind: 'worker', x: 18, y: 6, label: 'Join operator' },
          out: { kind: 'stream', x: 34, y: 6, label: 'Joined output' },
        },
        links: { a: { from: 's1', to: 'j' }, b: { from: 's2', to: 'j' }, c: { from: 'j', to: 'out' } },
        flows: [{ link: 'a', kind: 'event', rate: 1.2 }, { link: 'b', kind: 'event', rate: 0.6 }, { link: 'c', kind: 'event', rate: 1 }],
      },
    },
    {
      short: 'Stream-stream',
      tag: 'technique',
      title: 'Stream-stream join: click-through rate',
      body: [
        'Example: log a <b>search</b> event (query + results) and a <b>click</b> event, linked by session ID; you need both to compute click-through rate. The click might never come (abandoned search), or might arrive seconds, days, or — due to network delay — even <b>before</b> the search event.',
        'Embedding the search details directly inside the click event is not the same as a join: that only tells you about clicked results, not the searches with no click at all, which you need for accurate rates. So you pick a <span class="term">window join</span> — e.g. join a click with a search at most one hour apart.',
        'To implement it, the processor keeps <b>state</b>: all recent events indexed by session ID in both directions. A new search or click event is added to its index, and the other index is checked for a matching session.',
      ],
      metrics: { offset: 1, dup: 0 },
      scene: {
        timeline: {
          w: 34, span: [0, 10], axis: 'time →',
          lanes: [{ id: 'search', label: 'Search events', kind: 'index' }, { id: 'click', label: 'Click events', kind: 'index', tone: 'teal' }],
          items: [
            { op: 'search (session 42)', lane: 'search', t: 1.8 },
            { op: 'click (session 42)', lane: 'click', t: 6.3 },
            { note: 'joined within 1-hr window', lane: 'click', t: 8.3 },
            { op: 'search (session 9)', lane: 'search', t: 5.6 },
            { note: 'no click → abandoned', lane: 'search', t: 9.4 },
          ],
        },
      },
    },
    {
      short: 'Stream-table',
      tag: 'technique',
      title: 'Stream-table join: enrichment',
      body: [
        'Chapter 10 joined activity events against a user-profile database (Figure 10-2). Doing the same continuously: input is a stream of activity events with a user ID; output is the same events enriched with profile data.',
        'Querying a remote database per event is slow and risks overload. Better: load a <b>local copy</b> of the table into the processor — an in-memory hash table or local-disk index — exactly like the hash joins of Chapter 10’s map-side joins.',
        'Unlike a batch job’s fixed point-in-time snapshot, a long-running stream processor’s local copy must stay current. <span class="term">Change data capture</span> solves this: the processor also subscribes to the profile table’s changelog, and updates its local copy whenever a profile changes.',
      ],
      metrics: { offset: 4, dup: 0 },
      scene: {
        nodes: {
          act: { kind: 'stream', x: 0, y: 1, label: 'Activity events' },
          local: { kind: 'cache', x: 16, y: 6, label: 'Local profile copy', sub: 'kept current via CDC' },
          cdc: { kind: 'log', x: 0, y: 11, label: 'Profile changelog' },
          out: { kind: 'stream', x: 32, y: 6, label: 'Enriched events' },
        },
        links: { a: { from: 'act', to: 'local' }, b: { from: 'cdc', to: 'local' }, c: { from: 'local', to: 'out' } },
        flows: [{ link: 'a', kind: 'event', rate: 1.2 }, { link: 'b', kind: 'event', rate: 0.5 }, { link: 'c', kind: 'event', rate: 1.2 }],
      },
    },
    {
      short: 'Table-table',
      tag: 'technique',
      title: 'Table-table join: materializing the timeline',
      body: [
        'Recall the Twitter timeline cache (Chapter 1): too expensive to merge all followees’ tweets at read time, so instead maintain a per-user “inbox”. Event processing needed: a new tweet is added to every follower’s timeline; a deleted tweet is removed from all of them; a new follow copies recent tweets in; an unfollow removes them.',
        'This is exactly a materialized view for a query that <b>joins two tables</b> — tweets and follows — grouped by follower. The timeline cache is simply that join’s result, kept up to date as either table changes.',
        'Footnote worth keeping: if a stream is the derivative of a table, a join is like a product <code>u·v</code>, and the product rule <code>(u·v)′ = u′v + uv′</code> literally describes this — whenever tweets change, join with current follows; whenever follows change, join with current tweets.',
      ],
      metrics: { offset: 7, dup: 0 },
      scene: {
        nodes: {
          tweets: { kind: 'table', x: 0, y: 1, label: 'tweets (stream)' },
          follows: { kind: 'table', x: 0, y: 11, label: 'follows (stream)' },
          join: { kind: 'worker', x: 18, y: 6, label: 'Materialized join' },
        },
        groups: { tl: { x: 32, y: 1, label: 'Timeline cache', cells: ['u1: T8,T7,T5', 'u2: T8,T6,T5'], dir: 'col', cw: 9, tone: 'teal' } },
        links: { a: { from: 'tweets', to: 'join' }, b: { from: 'follows', to: 'join' }, c: { from: 'join', to: 'tl' } },
        flows: [{ link: 'a', kind: 'event', rate: 1.2 }, { link: 'b', kind: 'event', rate: 0.4 }, { link: 'c', kind: 'write', rate: 0.8 }],
      },
    },
    {
      short: 'Time-dependence',
      tag: 'tradeoff',
      title: 'Time-dependence: what point in time?',
      body: [
        'All three join kinds have the processor maintain state from one input and query it from the other. The <b>order</b> of events maintaining that state matters — follow then unfollow gives a different result than unfollow then follow.',
        'A partitioned log preserves order within one partition, but gives <b>no ordering guarantee across streams or partitions</b>. So: if a profile update and an activity event happen around the same time, which profile version gets joined with which event? If ordering is undetermined, the join is <b>non-deterministic</b> — rerunning the same job on the same input can produce a different result, since interleaving can differ each run. Logging the interleaving helps diagnose this, but is not enough on its own for fault recovery.',
      ],
      callout: { kind: 'warn', text: 'Non-determinism from cross-stream ordering is the seed of the fault-tolerance problem discussed next.' },
      scene: {
        timeline: {
          w: 32, span: [0, 10],
          lanes: [{ id: 'profile', label: 'Profile changelog', kind: 'log' }, { id: 'activity', label: 'Activity stream', kind: 'stream' }],
          items: [
            { op: 'profile updated', lane: 'profile', t: 4 },
            { op: 'activity event (which version?)', lane: 'activity', t: 4.3, tone: 'orange' },
            { note: 'race: order across streams is undetermined', lane: 'activity', t: 6 },
          ],
        },
      },
    },
    {
      short: 'Microbatch & ckpt',
      tag: 'problem',
      title: 'Microbatching and checkpointing',
      body: [
        'Batch frameworks tolerate faults easily: restart a failed task elsewhere, discard its output, and the final result is as if nothing failed — <span class="term">exactly-once semantics</span>. Streams make this harder: you can’t wait for “the job to finish” before exposing output, because a stream never finishes.',
        '<span class="term">Microbatching</span> (Spark Streaming) treats small chunks (around 1 second — smaller means more scheduling overhead, larger means more delay) as miniature batch jobs; it implicitly creates a tumbling window by processing time, so larger windows must explicitly carry state across microbatches.',
        'Apache Flink instead takes periodic rolling <span class="term">checkpoints</span> of operator state to durable storage; on crash, it restarts from the latest checkpoint and discards any output produced since. Both approaches match batch-style exactly-once semantics — <b>as long as the output never leaves the framework</b>.',
      ],
      metrics: { offset: 12, dup: 0 },
      scene: {
        nodes: {
          op: { kind: 'worker', x: 0, y: 6, label: 'Stream operator', state: 'down' },
          ckpt: { kind: 'db', x: 18, y: 6, label: 'Checkpoint store', sub: 'last good state' },
        },
        links: { a: { from: 'ckpt', to: 'op', label: 'restart from here', dash: true } },
        notes: [{ x: 0, y: 11, w: 30, text: 'Output after last checkpoint is discarded and replayed' }],
      },
    },
    {
      short: 'Atomic commit',
      tag: 'problem',
      title: 'Atomic commit revisited',
      body: [
        'Checkpoints alone break once output has a <b>side effect outside the framework</b>: a database write, an email, a message to an external broker. Restarting a failed task after that side effect already landed makes it happen <b>twice</b>.',
        'For true exactly-once behavior, every effect — downstream messages, database writes, state changes, and acknowledging the input offset — must happen <b>atomically together</b>, or none at all. This is the same atomic-commit problem as distributed transactions and two-phase commit (Chapter 9). In more restricted environments it <i>can</i> be implemented efficiently, by writing the transaction commit as one atomic single-object write to a fault-tolerant store — used in Google Cloud Dataflow, with similar plans discussed for Kafka.',
      ],
      metrics: { offset: 12, dup: 1 },
      bad: ['dup'],
      scene: {
        nodes: {
          op: { kind: 'worker', x: 0, y: 6, label: 'Operator', state: 'hot' },
          ext: { kind: 'mail', x: 20, y: 1, label: 'External email', tags: [{ text: 'sent twice', tone: 'red' }] },
          offset: { kind: 'log', x: 20, y: 11, label: 'Input offset' },
        },
        links: { a: { from: 'op', to: 'ext', broken: true }, b: { from: 'op', to: 'offset' } },
        flows: [{ link: 'a', kind: 'fail', rate: 1 }, { link: 'b', kind: 'write', rate: 0.6 }],
      },
    },
    {
      short: 'Idempotence',
      tag: 'solution',
      title: 'Idempotence as a lighter-weight fix',
      body: [
        'An <span class="term">idempotent</span> operation has the same effect no matter how many times it runs: setting a key to a fixed value is idempotent; incrementing a counter is not. A naturally non-idempotent operation can often be made idempotent with extra metadata — e.g. attach each Kafka message’s monotonically increasing offset to a downstream write, so you can tell if that offset was already applied and skip the repeat (Storm’s Trident state uses this idea).',
        'Relying on idempotence assumes: a restarted task replays the <b>same messages in the same order</b> (a log-based broker provides this), processing is <b>deterministic</b>, and <b>no other node</b> concurrently updates the same value. Failing over between processing nodes may need <b>fencing</b> (Chapter 8’s “leader and the lock”) to stop a node that is thought dead but is actually still alive from interfering.',
      ],
      metrics: { offset: 12, dup: 0 },
      good: ['dup'],
      scene: {
        nodes: {
          op: { kind: 'worker', x: 0, y: 6, label: 'Operator', sub: 'offset 12 attached' },
          db: { kind: 'db', x: 20, y: 6, label: 'External store', sub: 'skips if offset ≤ 12 seen' },
        },
        links: { a: { from: 'op', to: 'db', label: 'write(value, offset=12)' } },
        flows: [{ link: 'a', kind: 'write', rate: 0.8, bounce: true, backKind: 'res' }],
      },
    },
    {
      short: 'Rebuilding state',
      tag: 'insight',
      title: 'Rebuilding state after a failure',
      body: [
        'Any stateful operator — windowed counters, averages, histograms, or the join tables above — needs its state recoverable after a crash. Keeping state in a remote, replicated datastore works but a per-message remote query can be slow.',
        'Better: keep state <b>local</b> to the processor and replicate it periodically, so a failed task’s replacement can read the replicated state and resume with no data loss. Flink periodically snapshots operator state to HDFS; Samza and Kafka Streams replicate state changes to a dedicated, log-compacted Kafka topic — essentially CDC applied to the processor’s own state.',
        'Sometimes replication is unnecessary: if state is a short-window aggregation, just replay the input events for that window; if it is a local replica of a database maintained via CDC, rebuild it from the log-compacted change stream instead.',
      ],
      metrics: { offset: 12, dup: 0 },
      scene: {
        nodes: {
          op: { kind: 'worker', x: 0, y: 1, label: 'Operator', sub: 'crashed', state: 'down' },
          repl: { kind: 'log', x: 18, y: 1, label: 'Replicated state topic', sub: 'log-compacted' },
          op2: { kind: 'worker', x: 0, y: 11, label: 'New task', sub: 'rebuilds state' },
        },
        links: { a: { from: 'repl', to: 'op2', label: 'replay' } },
        flows: [{ link: 'a', kind: 'read', rate: 1 }],
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: joining and surviving failure in a stream',
      body: [
        'Three join kinds (stream-stream, stream-table, table-table) all maintain state from one side and query it from the other; cross-stream ordering is undetermined, making naive joins non-deterministic.',
        'Fault tolerance needs more than restart-and-discard: microbatching/checkpointing handle internal state, atomic commit or idempotence handle external side effects, and local, replicated (or rebuildable) state recovers a crashed operator without reprocessing everything from scratch.',
      ],
      compare: {
        head: ['Join type', 'Maintains', 'Queried by'],
        rows: [
          ['Stream-stream', 'Recent events per session, windowed', 'The other event stream'],
          ['Stream-table', 'Local copy of a table (via CDC)', 'Activity events'],
          ['Table-table', 'Both tables as materialized state', 'Changes on either side'],
        ],
      },
      quiz: {
        q: 'Why isn’t checkpointing alone enough for exactly-once semantics once a stream job sends an external email?',
        options: ['Restarting after a crash can resend the email, since the side effect happened outside the framework and can’t be discarded like internal state', 'Checkpoints are too slow for emails', 'Email delivery is always idempotent'],
        answer: 0,
        explain: 'Checkpointing can roll back the processor’s own state, but it cannot un-send an email already delivered to an external system — hence the need for atomic commit or idempotent writes for external effects.',
      },
      metrics: { offset: 12, dup: 0 },
      scene: {
        nodes: {
          s1: { kind: 'stream', x: 0, y: 1, label: 'Stream A' },
          s2: { kind: 'stream', x: 0, y: 11, label: 'Stream B' },
          j: { kind: 'worker', x: 16, y: 6, label: 'Join + checkpoint' },
          db: { kind: 'db', x: 32, y: 6, label: 'External store', sub: 'idempotent write' },
        },
        links: { a: { from: 's1', to: 'j' }, b: { from: 's2', to: 'j' }, c: { from: 'j', to: 'db' } },
        flows: [{ link: 'a', kind: 'event', rate: 1 }, { link: 'b', kind: 'event', rate: 0.6 }, { link: 'c', kind: 'write', rate: 0.8 }],
      },
    },
  ],
};

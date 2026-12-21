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
        'Chapter 10 joined bounded datasets by key, and those joins matter in a data pipeline. Stream processing is the same pipeline run incrementally on unbounded data, so it needs the same joins. New events can show up at any time, which makes a stream join harder than a batch join.',
        'Three kinds show up: a <span class="term">stream-stream</span> join, a <span class="term">stream-table</span> join, and a <span class="term">table-table</span> join.',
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
        'Say the site logs a <b>search</b> (the query and the results returned) and a <b>click</b> on a result. The two events share a session ID. Click-through rate needs both.',
        'The click may never come, if the user abandons the search. If it comes, the gap may be a few seconds, or as long as days or weeks. Network delay can even deliver the click <b>before</b> the search.',
        'Putting the search details inside the click event is not the same as joining. That only records searches where someone clicked. It says nothing about searches with no click, and you need those for an accurate rate. Choose a <span class="term">window join</span>. One example: join a click with a search if they occur at most one hour apart.',
        'The processor has to keep <b>state</b>. For example, every event from the last hour, indexed by session ID. When a search or a click arrives, add it to its index, and look in the other index for an event with the same session ID.',
        'A join only ever matches against state held by its own task, so both input topics need the same partitioning key. Partition searches and clicks by session ID, and a session’s search and its click are always routed to the same partition and the same task. Key either stream by something else — say, a random ID per event — and the two can land on different tasks that never see each other, so matching searches silently go unmatched even though the events both arrived.',
      ],
      metrics: { dup: 0 },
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
        'Chapter 10 joined user-activity events with a database of user profiles (Figure 10-2). The same join can run continuously. The input is a stream of activity events, each with a user ID. The output is that stream enriched with the user’s profile.',
        'The processor can look up the user ID in a remote database on every event. That is likely to be slow, and it can overload the database.',
        'Another approach is a <b>local copy</b> inside the processor, so the lookup needs no network round trip. If the copy is small, an in-memory hash table is enough. Otherwise use an index on local disk. That is the same idea as the hash joins in Chapter 10’s map-side joins.',
        'A batch job reads a point-in-time snapshot. A stream processor runs for a long time, and the profiles change, so the local copy has to stay current. <span class="term">Change data capture</span> does that. The processor subscribes to the profile changelog as well as the activity stream, and updates its local copy when a profile is created or modified.',
      ],
      metrics: { dup: 0 },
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
        'The Twitter home timeline (Chapter 1) is too expensive to build at read time by walking everyone the user follows and merging their recent tweets. Keep a per-user inbox instead, and write tweets into it as they are sent.',
        'When user u sends a tweet, add it to the timeline of everyone following u. When a user deletes a tweet, remove it from those timelines. When u1 starts following u2, add u2’s recent tweets to u1’s timeline. When u1 unfollows u2, remove u2’s tweets from that timeline.',
        'The processor needs a stream of tweet events (send and delete) and a stream of follow events (follow and unfollow). It also keeps the set of followers for each user, so a new tweet knows which timelines to update. That state is a materialized view of a query that <b>joins two tables</b>, tweets and follows, grouped by follower. The timeline cache is that query’s result, updated whenever either table changes.',
        'The chapter’s footnote: if a stream is the derivative of a table, and a join is a product <code>u·v</code>, the product rule <code>(u·v)′ = u′v + uv′</code> is this process. When tweets change, join them with the current follows. When follows change, join them with the current tweets.',
      ],
      metrics: { dup: 0 },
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
        'All three joins keep some state from one input and query it from the other: search and click events, user profiles, or the follower list. The order of the events that maintain that state matters. Follow then unfollow is a different result from unfollow then follow.',
        'Inside one partition of a log, order is preserved. Across different streams or partitions, there is typically no ordering guarantee. If a profile update and an activity event happen around the same time, which profile version is joined?',
        'If that order is undetermined, the join is <b>non-deterministic</b>. Run the same job again and the events may interleave differently, so the result can change. Logging the interleaving helps, but it is not enough when you recover from a fault.',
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
        'A batch framework starts a failed task again on another machine and discards its output. Input files are immutable, each task writes its own file, and output becomes visible only when the task succeeds.',
        'The visible result matches a run where nothing failed. Records may be processed more than once, but the output looks as if each was processed once. That is <span class="term">exactly-once semantics</span>. A stream cannot wait until the job finishes before showing output, because the job never finishes.',
        '<span class="term">Microbatching</span>, used by Spark Streaming, cuts the stream into small blocks and treats each block as a tiny batch. The batch size is typically around 1 second. That is a compromise: smaller batches cost more in scheduling and coordination, and larger batches delay the results. Microbatching also gives you a tumbling window the size of the batch, windowed by processing time, not by event timestamps. A job that needs a larger window has to carry state from one microbatch to the next explicitly.',
        'Apache Flink periodically takes rolling <span class="term">checkpoints</span> of operator state and writes them to durable storage. Barriers in the message stream trigger the checkpoints, like the boundaries between microbatches, but without forcing one window size. If an operator crashes, it restarts from the latest checkpoint and discards output produced between that checkpoint and the crash. Inside the framework, both approaches give the same exactly-once behavior as a batch job. They stop being enough as soon as output leaves the processor.',
      ],
      metrics: { dup: 0 },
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
        'Once output leaves the processor, the framework cannot discard it. A write to a database, a message to an external broker, or an email has already happened. Restarting the failed task makes that side effect happen <b>twice</b>. Microbatching or checkpointing alone does not prevent that.',
        'Exactly-once, when faults happen, means every effect of an event happens if and only if processing succeeds. That includes downstream messages, email and push notifications, database writes, operator state, and moving the input offset forward.',
        'Those things must all happen, or none of them. That is atomic commit, from distributed transactions (Chapter 9).',
        'In a narrower setting it can be done efficiently. Google Cloud Dataflow writes the commit as one object in a fault-tolerant store, and a single-object write is easy to make atomic. There are plans to add the same idea to Apache Kafka.',
      ],
      metrics: { dup: 1 },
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
        'Another way to avoid applying a failed attempt twice is <span class="term">idempotence</span>. An idempotent operation can run any number of times and still have the effect of running once. Setting a key to a fixed value is idempotent. Incrementing a counter is not.',
        'An operation that is not naturally idempotent can often be made so with extra metadata. Every Kafka message has a persistent, increasing offset. Store that offset with the external write, and skip the write if that offset was already applied. Storm’s Trident tracks state the same way.',
        'This assumes a few things. A restart replays the <b>same messages in the same order</b>, which a log-based broker does. Processing is <b>deterministic</b>, and no other node updates the same value at the same time.',
        'Failover may also need <b>fencing</b> (Chapter 8, the leader and the lock), so a node that is thought dead but is still alive cannot keep writing. With those limits, idempotent writes can give exactly-once behavior at a small cost.',
      ],
      metrics: { dup: 0 },
      good: ['dup'],
      scene: {
        nodes: {
          op: { kind: 'worker', x: 0, y: 6, label: 'Operator', sub: 'stores the message offset' },
          db: { kind: 'db', x: 20, y: 6, label: 'External store', sub: 'skip if this offset was written' },
        },
        links: { a: { from: 'op', to: 'db', label: 'value + message offset' } },
        flows: [{ link: 'a', kind: 'write', rate: 0.8, bounce: true, backKind: 'res' }],
      },
    },
    {
      short: 'Rebuilding state',
      tag: 'insight',
      title: 'Rebuilding state after a failure',
      body: [
        'Any operator with state has to recover that state after a failure. Windowed counters, averages, histograms, and the tables used for joins all count.',
        'A remote replicated datastore works, but a remote query on every message is slow. Keep the state <b>local</b> and replicate it periodically. After a failure, the new task reads that replica and resumes without losing data.',
        'Flink periodically snapshots operator state and writes the snapshots to durable storage such as HDFS. Samza and Kafka Streams replicate state changes by sending them to a dedicated Kafka topic with log compaction, in the same style as change data capture.',
        'Sometimes you do not need to replicate the state, because you can rebuild it from the inputs. A short-window aggregation can be fast enough to rebuild by replaying the events in that window. A local copy of a database, maintained by CDC, can be rebuilt from the log-compacted change stream, starting at offset 0.',
      ],
      metrics: { offset: 0, dup: 0 },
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
        'A stream-stream join, a stream-table join, and a table-table join all keep state from one input and query it from the other. Order across streams is not guaranteed, so the same inputs can join differently on a rerun.',
        'Inside the framework, microbatching or checkpointing can discard the partial output of a failed attempt and give the same exactly-once effect as a batch job. Output that has already left the processor, such as an email or an external write, needs an atomic commit or an idempotent write. Local state is recovered from a periodic replica, or rebuilt from the input or from a compacted changelog.',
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
      metrics: { offset: 0, dup: 0 },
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

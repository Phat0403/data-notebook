// Chapter 10 · Reduce-side joins and grouping (pp. 391–396)
export default {
  id: 'c10-reduce-joins',
  chapter: 10,
  order: 3,
  title: 'Reduce-Side Joins and Grouping',
  summary: 'Bring all the data for a key together in one place: sort-merge joins, GROUP BY, sessionization, and skew.',
  minutes: 13,
  level: 'intermediate',
  pages: '391–396',
  covers: ['Reduce-side joins and grouping'],
  legend: ['read', 'event'],
  metrics: [
    { id: 'load', label: 'Records in reducer', icon: 'Gauge' },
  ],
  goals: [
    { text: 'When a scan beats repeated index lookups', step: 1 },
    { text: 'Activity events joined with a user-profile dimension table', step: 2 },
    { text: 'Sort-merge join: mappers key by user ID, reducer merges', step: 3 },
    { text: 'GROUP BY and sessionization use the same pattern', step: 5 },
    { text: 'Handling skew from linchpin objects (celebrities)', step: 6 },
  ],
  steps: [
    {
      short: 'Scan or seek?',
      tag: 'setup',
      title: 'One user lookup or a report on every user?',
      body: [
        'Which pages did user 104 visit? An index on user ID can locate just those events. Which pages are popular in each age group? Now we need events for everyone and a date of birth for each visitor.',
        'Matching rows by equality of a field such as user ID is an <span class="term">equi-join</span>. The plain file inputs here have no lookup index. A <span class="term">full scan</span> reads every record, a reasonable trade when the report needs most of them and workers can read in parallel.',
      ],
      scene: {
        nodes: {
          q: { kind: 'user', x: 0, y: 5, label: 'Point lookup', sub: 'one user' },
          idx: { kind: 'index', x: 12, y: 5, label: 'Index', sub: 'few records', state: 'focus' },
          b: { kind: 'batch', x: 0, y: 13, label: 'Batch job', sub: 'all users' },
          scan: { kind: 'disk', x: 12, y: 13, label: 'Full scan', sub: 'every record', state: 'hot' },
        },
        links: { a: { from: 'q', to: 'idx' }, b: { from: 'b', to: 'scan' } },
        flows: [{ link: 'a', kind: 'read', rate: 1 }, { link: 'b', kind: 'read', rate: 2 }],
      },
    },
    {
      short: 'Activity + users',
      tag: 'setup',
      title: 'Example: clickstream joined with a user table',
      body: [
        'Figure 10-2 is the running example. One input is a log of <span class="term">activity events</span> (clickstream): what a logged-in user did on the site. Each event carries a user ID, not the profile.',
        'The other input is the user database: user ID, email, and date of birth. In a star schema the events are the fact table and the users are a dimension.',
        'An analysis might ask which pages are popular with which age groups. Copying the whole profile into every event would be wasteful, so the events have to be joined to the profile. Querying the user database over the network for every event is possible and usually too slow.',
        'Throughput is capped by the round trip, a local cache depends on how the user IDs are spread, and many parallel queries can overwhelm the database. The job also becomes non-deterministic, because the remote rows can change during the run.',
        'Copy the user database into the same distributed filesystem as the event log. An ETL extract from a backup is one way. You then have two sets of HDFS files, and MapReduce can bring the matching records to one place.',
      ],
      scene: {
        nodes: {
          log: { kind: 'log', x: 0, y: 0, label: 'Activity events', sub: 'user_id + action' },
          db: { kind: 'db', x: 0, y: 11, label: 'Users DB', sub: 'id, email, dob' },
          etl: { kind: 'worker', x: 14, y: 11, label: 'ETL extract' },
          hdfs: { kind: 'disk', x: 28, y: 5, label: 'HDFS', sub: 'both copies' },
        },
        links: { a: { from: 'log', to: 'hdfs' }, b: { from: 'db', to: 'etl' }, c: { from: 'etl', to: 'hdfs' } },
        flows: [{ link: 'a', kind: 'write', rate: 1 }, { link: 'c', kind: 'write', rate: 1 }],
      },
    },
    {
      short: 'Figure 10-3',
      tag: 'technique',
      title: 'Sort-merge join on user ID',
      body: [
        'The map function’s job is to pull a key and a value out of each record. Here the key is the user ID. One set of mappers reads activity events and emits <code>user_id → event</code>.',
        'Another reads the user database and emits <code>user_id → date_of_birth</code>. In Figure 10-3, user 104 loaded <code>/x</code> and <code>/z</code>, and the profile says the date of birth is 1989-01-30.',
        'Partition and group by <code>user_id</code> alone. For the <span class="term">secondary sort</span>, order by <code>(user_id, kind, timestamp)</code>, with profiles before events. If you hash the whole tuple, the profile and its clicks could land on different machines.',
        'The reducer merges the sorted inputs and gets one call for 104. It saves the single profile’s birth date, then emits the URL and age at each visit as it reads /x and /z. There is no per-click database request.',
        'This <span class="term">sort-merge join</span> assumes one profile per user. For an inner join, a group containing only events produces no matches. Never reuse the previous user’s profile.',
      ],
      metrics: { load: 3 },
      scene: {
        nodes: {
          ma: { kind: 'worker', x: 0, y: 0, label: 'Activity mapper', sub: '104 → /x, 104 → /z' },
          mu: { kind: 'worker', x: 0, y: 9, label: 'User mapper', sub: '104 → dob 1989-01-30' },
          r: { kind: 'worker', x: 18, y: 4, label: 'Reducer', sub: 'key 104 meets here' },
        },
        groups: {
          merged: { x: 30, y: 1, label: 'reducer input for 104', dir: 'col', cw: 16, cells: [{ t: 'dob 1989-01-30', tone: 'violet', mark: 'hit', sub: 'secondary sort: first' }, { t: 'url /x', tone: 'amber' }, { t: 'url /z', tone: 'amber' }] },
        },
        links: { a: { from: 'ma', to: 'r' }, b: { from: 'mu', to: 'r' }, c: { from: 'r', to: 'merged' } },
        flows: [{ link: 'a', kind: 'event', rate: 1 }, { link: 'b', kind: 'event', rate: 1 }, { link: 'c', kind: 'write', rate: 1 }],
        notes: [{ x: 0, y: 15, w: 28, text: 'Same key, one reducer. The profile row is sorted ahead of the events.' }],
      },
    },
    {
      short: 'Mappers address',
      tag: 'insight',
      title: 'Mappers “send messages” to reducers',
      body: [
        'A mapper’s key is a destination address. Every key-value pair with that key is delivered to the same reduce call, wherever it runs. The key is an arbitrary string, not an IP address and a port.',
        'The framework does the physical work of getting data onto the right machine. Your code does the application work once the records are there. In typical database code, the fetch sits deep inside the application.',
        'The framework can retry a failed task, so the join code need not reconnect to each mapper. A retry can execute that code again: writing a result file through the framework is safer than calling an external billing API.',
      ],
      scene: {
        nodes: {
          m: { kind: 'worker', x: 0, y: 5, label: 'Mapper', sub: 'emits key=104' },
          net: { kind: 'network', x: 11, y: 5, label: 'framework routes', state: 'dim' },
          r: { kind: 'worker', x: 22, y: 5, label: 'Reduce(104)', sub: 'app logic' },
        },
        links: { a: { from: 'm', to: 'net' }, b: { from: 'net', to: 'r' } },
        flows: [{ link: 'a', kind: 'event', rate: 1 }, { link: 'b', kind: 'event', rate: 1 }],
      },
    },
    {
      short: 'GROUP BY',
      tag: 'technique',
      title: 'GROUP BY and sessionization use the same pattern',
      body: [
        'SQL <code>GROUP BY</code> is the same pattern. Mappers emit the grouping key. Partitioning and sorting bring every record with that key to one reducer.',
        'The reducer then aggregates: <code>COUNT(*)</code>, <code>SUM(field)</code>, or the top k by some ranking. On top of MapReduce, grouping and joining look almost the same.',
        'For <span class="term">sessionization</span>, gather events from different servers by session ID and order them by timestamp. If all you have is user ID, define a boundary such as 30 minutes of inactivity. One user can have several sessions; one reducer can process many users.',
        'The result can answer an A/B test — did the new page lead to more purchases? — or whether a marketing activity was worth doing.',
      ],
      metrics: { load: 4 },
      scene: {
        nodes: {
          e1: { kind: 'log', x: 0, y: 0, label: 'server 1 log' }, e2: { kind: 'log', x: 0, y: 7, label: 'server 2 log' }, e3: { kind: 'log', x: 0, y: 14, label: 'server 3 log' },
          r: { kind: 'worker', x: 18, y: 7, label: 'Reducer', sub: 'group by session' },
        },
        groups: { sess: { x: 30, y: 4, label: 'session: user 104', dir: 'col', cw: 16, cells: ['login', 'view /x', 'view /z', 'logout'] } },
        links: { a: { from: 'e1', to: 'r' }, b: { from: 'e2', to: 'r' }, c: { from: 'e3', to: 'r' }, d: { from: 'r', to: 'sess' } },
        flows: [{ link: 'a', kind: 'event', rate: 1 }, { link: 'b', kind: 'event', rate: 1 }, { link: 'c', kind: 'event', rate: 1 }],
      },
    },
    {
      short: 'Skew',
      tag: 'tradeoff',
      title: 'Handling skew: linchpin objects',
      body: [
        'Bringing every record for one key to one reducer breaks when that key is huge. In a social network most people have at most a few hundred connections, but a celebrity may have many millions of followers. The book calls such a record a <span class="term">linchpin object</span>.',
        'Replies to something they posted, all sent to one reducer, are <span class="term">skew</span>: that reducer has far more records than the others. A job is finished only when every task is finished, so the next job waits for the slow reducer.',
        'For a <b>skew join</b>, send each celebrity reply to exactly one randomly chosen reducer. Copy the celebrity’s profile to every participating reducer. Splitting both inputs independently would lose matches; copying both would duplicate them. Other users keep their usual routing.',
        'For a <b>grouping</b>, spread the replies out and combine partial results in a second job. This works when the partial results can be merged. Add partial counts directly. For an average, carry a sum and count per shard, not just the average.',
      ],
      scene: {
        nodes: {
          hot: { kind: 'log', x: 0, y: 0, label: 'Celebrity replies', sub: 'skewed input', tags: [{ text: 'millions', tone: 'red' }] },
          prof: { kind: 'table', x: 0, y: 10, label: 'Profile row', sub: 'other join input' },
          r1: { kind: 'worker', x: 20, y: 0, label: 'Reducer A' },
          r2: { kind: 'worker', x: 20, y: 6, label: 'Reducer B' },
          r3: { kind: 'worker', x: 20, y: 12, label: 'Reducer C' },
        },
        links: {
          a: { from: 'hot', to: 'r1', label: 'random' },
          b: { from: 'hot', to: 'r2', label: 'random' },
          c: { from: 'hot', to: 'r3', label: 'random' },
          d: { from: 'prof', to: 'r1', label: 'copy' },
          e: { from: 'prof', to: 'r2', label: 'copy' },
          f: { from: 'prof', to: 'r3', label: 'copy' },
        },
        flows: [{ link: 'a', kind: 'event', rate: 1 }, { link: 'b', kind: 'event', rate: 1 }, { link: 'd', kind: 'read', rate: 1 }, { link: 'e', kind: 'read', rate: 1 }, { link: 'f', kind: 'read', rate: 1 }],
        notes: [{ x: 0, y: 16, w: 34, text: 'One destination per reply. One copy of the matching profile at every destination.' }],
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: reduce-side joins bring data together by key',
      body: [
        'Mappers emit a key. The shuffle delivers every record for that key to one reducer, which then runs ordinary single-threaded logic.',
        'A sort-merge join and a GROUP BY are the same mechanism. A linchpin key needs a different routing, or one reducer holds the whole hot group.',
      ],
      compare: {
        head: ['', 'Sort-merge join', 'GROUP BY / sessionization'],
        rows: [
          ['Mapper emits', 'join key → record', 'grouping key → record'],
          ['Reducer sees', 'both sides, user row first', 'all records in one group'],
          ['Breaks when', 'a linchpin key is huge (skew)', 'a linchpin key is huge (skew)'],
          ['Fix', 'random-route + copy other side', 'two-stage partial aggregation'],
        ],
      },
      quiz: {
        q: 'With one profile per user, why can this reducer stream events without buffering them?',
        options: ['Because the secondary sort guarantees the user record arrives before that user’s events, in order', 'Because reducers cache every user record from the whole job', 'Because MapReduce queries the user database directly'],
        answer: 0,
        explain: 'The framework’s sort (with an optional secondary sort) delivers the dimension record first, so the reducer remembers it in a variable while streaming through the matching events — no random-access network calls needed.',
      },
      scene: {
        nodes: {
          ma: { kind: 'worker', x: 0, y: 0, label: 'Events for 104', sub: '/x and /z' },
          mu: { kind: 'worker', x: 0, y: 9, label: 'User 104', sub: 'dob 1989-01-30' },
          r: { kind: 'worker', x: 18, y: 4, label: 'Reducer', sub: 'key 104' },
          out: { kind: 'file', x: 32, y: 4, label: 'url, age' },
        },
        links: { a: { from: 'ma', to: 'r' }, b: { from: 'mu', to: 'r' }, c: { from: 'r', to: 'out' } },
        flows: [{ link: 'a', kind: 'event', rate: 1 }, { link: 'b', kind: 'event', rate: 1 }, { link: 'c', kind: 'write', rate: 1 }],
        notes: [{ x: 0, y: 14, w: 30, text: 'Key 104 meets here. The profile is sorted ahead of the two events.' }],
      },
    },
  ],
};

// Chapter 7 · Preventing lost updates (pp. 233–237)
export default {
  id: 'c7-lost-updates',
  chapter: 7,
  order: 5,
  title: 'Preventing Lost Updates',
  summary: 'Read-modify-write races, and five ways to stop one write from clobbering another.',
  minutes: 13,
  level: 'intermediate',
  pages: '233–237',
  covers: ['Preventing lost updates'],
  legend: ['write', 'read'],
  metrics: [
    { id: 'counter', label: 'Counter', icon: 'Hash' },
    { id: 'lost', label: 'Update lost?', icon: 'TriangleAlert' },
  ],
  goals: [
    { text: 'The lost-update problem: a read-modify-write race (counters, JSON edits, wiki pages)', step: 1 },
    { text: 'Atomic write operations as the simplest fix', step: 2 },
    { text: 'Explicit locking with SELECT … FOR UPDATE', step: 3 },
    { text: 'Automatic detection of lost updates under snapshot isolation', step: 4 },
    { text: 'Compare-and-set, and why it can be unsafe on a stale snapshot', step: 5 },
    { text: 'Lost updates across replicas: commutative ops vs. last-write-wins', step: 6 },
  ],
  steps: [
    {
      short: 'The problem',
      tag: 'problem',
      title: 'Read-modify-write races lose updates',
      body: [
        'The <span class="term">lost update</span> problem: an app reads a value, modifies it, writes it back — a <b>read-modify-write cycle</b>. If two transactions do this concurrently, one modification can be lost because the second write does not include the first (the later write <i>clobbers</i> the earlier one).',
        'Common cases: incrementing a counter or balance; editing part of a JSON document (parse, change, write back whole); two users editing a wiki page, each saving the full page contents over whatever is currently stored.',
      ],
      metrics: { counter: 43, lost: 'yes' },
      bad: ['lost'],
      scene: {
        timeline: {
          w: 36, span: [0, 10], lanes: [{ id: 'a', label: 'Edit by A', kind: 'app', tone: 'blue' }, { id: 'page', label: 'Wiki page', kind: 'doc' }, { id: 'b', label: 'Edit by B', kind: 'app', tone: 'orange' }],
          items: [
            { msg: 'read page v1', lane: 'a', to: 'page', t: 0.3, t2: 1 },
            { msg: 'read page v1', lane: 'b', to: 'page', t: 1.2, t2: 1.9 },
            { op: 'A edits locally', lane: 'a', t: 2.6 }, { op: 'B edits locally', lane: 'b', t: 3.2 },
            { msg: 'write v2 (A’s edit)', lane: 'a', to: 'page', t: 4.4, t2: 5.1 },
            { msg: 'write v2 (B’s edit, clobbers A)', lane: 'b', to: 'page', t: 5.6, t2: 6.3, tone: 'red' },
          ],
        },
      },
    },
    {
      short: 'Atomic ops',
      tag: 'solution',
      title: 'First choice: atomic write operations',
      body: [
        'Many databases offer atomic update operations that skip the read-modify-write cycle entirely, e.g. <code>UPDATE counters SET value = value + 1 WHERE key = \'foo\'</code>. MongoDB has atomic operations for local JSON edits; Redis has atomic data-structure operations.',
        'These are usually implemented with an <b>exclusive lock</b> taken when the object is read, held until the update applies (sometimes called <span class="term">cursor stability</span>), or by forcing all such operations onto a single thread.',
        'Not everything maps cleanly to an atomic op — arbitrary wiki-page text edits, for instance — but when it fits, this is the best option. ORMs make it easy to <i>accidentally</i> write an unsafe read-modify-write cycle instead.',
      ],
      metrics: { counter: 44, lost: 'no' },
      good: ['lost'],
      scene: {
        nodes: {
          a: { kind: 'app', x: 0, y: 2, label: 'Txn A' }, b: { kind: 'app', x: 0, y: 12, label: 'Txn B' },
          db: { kind: 'db', x: 14, y: 7, label: 'counter += 1', tags: [{ text: 'atomic op', tone: 'green' }] },
        },
        links: { a1: { from: 'a', to: 'db' }, b1: { from: 'b', to: 'db' } },
        flows: [{ link: 'a1', kind: 'write' }, { link: 'b1', kind: 'write' }],
      },
    },
    {
      short: 'Explicit locking',
      tag: 'technique',
      title: 'Explicit locking for app-level logic',
      body: [
        'When built-in atomic ops are not enough — e.g. a multiplayer game where several players might move the same figure, and validity depends on game rules the database cannot express — the app can explicitly lock the objects it will update, with <code>SELECT … FOR UPDATE</code>.',
        'This forces a second transaction reading the same row to wait until the first read-modify-write cycle finishes. Getting it right requires carefully threading the lock through the application logic; it’s easy to forget one and reintroduce the race.',
      ],
      metrics: { counter: '—', lost: 'no' },
      good: ['lost'],
      scene: {
        timeline: {
          w: 34, span: [0, 10], lanes: [{ id: 'p1', label: 'Player 1', kind: 'app', tone: 'blue' }, { id: 'figure', label: 'figures row', kind: 'table' }, { id: 'p2', label: 'Player 2', kind: 'app', tone: 'orange' }],
          items: [
            { msg: 'SELECT … FOR UPDATE', lane: 'p1', to: 'figure', t: 0.3, t2: 1.2 },
            { msg: 'SELECT … FOR UPDATE', lane: 'p2', to: 'figure', t: 1.4, t2: 2.2, lost: true, tone: 'amber' },
            { note: 'P2 waits for lock…', lane: 'p2', t: 2.5 },
            { msg: 'UPDATE position=c4', lane: 'p1', to: 'figure', t: 4, t2: 4.8 },
            { op: 'commit (lock released)', lane: 'p1', t: 5.5, tone: 'violet' },
            { msg: 'SELECT … FOR UPDATE', lane: 'p2', to: 'figure', t: 6.2, t2: 7 },
          ],
        },
      },
    },
    {
      short: 'Auto-detect',
      tag: 'solution',
      title: 'Automatic detection of lost updates',
      body: [
        'An alternative: let read-modify-write cycles run in parallel, and have the transaction manager abort and retry a transaction if it detects a lost update occurred. This pairs efficiently with snapshot isolation.',
        'PostgreSQL’s repeatable read, Oracle’s serializable and SQL Server’s snapshot isolation all detect lost updates automatically. <b>MySQL/InnoDB’s repeatable read does not</b> — some authors argue a true “snapshot isolation” implementation must prevent lost updates, so by that definition MySQL doesn’t qualify.',
        'This option is attractive because it needs no special application code — you can’t forget to take a lock you never had to take.',
      ],
      metrics: { counter: 44, lost: 'detected → retry' },
      good: ['lost'],
      scene: {
        timeline: {
          w: 36, span: [0, 10], lanes: [{ id: 'a', label: 'Txn A', kind: 'app', tone: 'blue' }, { id: 'db', label: 'Database', kind: 'db' }, { id: 'b', label: 'Txn B', kind: 'app', tone: 'orange' }],
          items: [
            { msg: 'read value', lane: 'a', to: 'db', t: 0.3, t2: 1 }, { msg: 'read value', lane: 'b', to: 'db', t: 1.2, t2: 1.9 },
            { msg: 'write v2', lane: 'a', to: 'db', t: 3, t2: 3.8 }, { op: 'commit A', lane: 'a', t: 4.3, tone: 'blue' },
            { msg: 'write v2 (conflict!)', lane: 'b', to: 'db', t: 5, t2: 5.8, tone: 'red' },
            { op: 'ABORT B', lane: 'db', t: 6.3, tone: 'red' }, { op: 'retry', lane: 'b', t: 7.4, tone: 'amber' },
          ],
        },
      },
    },
    {
      short: 'Compare-and-set',
      tag: 'technique',
      title: 'Compare-and-set',
      body: [
        'In databases without full transactions, an atomic <span class="term">compare-and-set</span> operation only writes if the current value matches what you last read, e.g. <code>UPDATE wiki_pages SET content = \'new\' WHERE id = 1234 AND content = \'old\'</code>. If the content changed, the write is a no-op and the caller must retry.',
        'Caveat: if the database evaluates the <code>WHERE</code> clause against an old snapshot rather than the latest committed value, compare-and-set may not actually prevent lost updates. <b>Check your database’s semantics before relying on it.</b>',
      ],
      metrics: { counter: '—', lost: 'depends on implementation' },
      scene: {
        nodes: {
          client: { kind: 'app', x: 0, y: 6, label: 'Client' },
          db: { kind: 'db', x: 14, y: 6, label: 'content = "old"?', tags: [{ text: 'match → write', tone: 'green' }, { text: 'mismatch → no-op', tone: 'red' }] },
        },
        links: { a: { from: 'client', to: 'db' } },
        flows: [{ link: 'a', kind: 'write' }],
      },
    },
    {
      short: 'Replication',
      tag: 'tradeoff',
      title: 'Lost updates across replicas',
      body: [
        'Locks and compare-and-set assume a single up-to-date copy of the data. Multi-leader or leaderless replication allows concurrent writes on different nodes replicated asynchronously, so there is no single up-to-date copy — those techniques don’t apply directly.',
        'Instead, such systems often let concurrent writes create conflicting <span class="term">siblings</span>, merged later by app code or special data structures. <b>Commutative atomic operations</b> (increment, add-to-set) work especially well here, since applying them in any order gives the same result — the basis of Riak 2.0 datatypes, which avoid lost updates across replicas this way.',
        'By contrast, <span class="term">last write wins (LWW)</span> — the default conflict resolution in many replicated databases — is prone to silently losing updates.',
      ],
      metrics: { counter: '—', lost: 'LWW: possible · commutative: no' },
      scene: {
        nodes: {
          n1: { kind: 'db', x: 0, y: 2, label: 'Node 1', tags: [{ text: 'increment', tone: 'green' }] },
          n2: { kind: 'db', x: 0, y: 12, label: 'Node 2', tags: [{ text: 'increment', tone: 'green' }] },
          merged: { kind: 'db', x: 16, y: 7, label: 'Merged counter', sub: 'both increments kept', tone: 'teal' },
        },
        links: { a: { from: 'n1', to: 'merged' }, b: { from: 'n2', to: 'merged' } },
        flows: [{ link: 'a', kind: 'repl' }, { link: 'b', kind: 'repl' }],
        notes: [{ x: 26, y: 7, w: 10, text: 'LWW would keep only one increment.', tone: 'red' }],
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: preventing lost updates',
      body: ['Several independent techniques prevent lost updates; pick based on what your database and workload support.'],
      metrics: { counter: 44, lost: 'no' },
      good: ['lost'],
      compare: {
        head: ['Technique', 'Idea', 'Caveat'],
        rows: [
          ['Atomic write op', 'DB applies the read-modify-write itself', 'Not every edit fits this shape'],
          ['Explicit lock (FOR UPDATE)', 'App holds a lock across the cycle', 'Easy to forget somewhere in the code'],
          ['Automatic detection', 'DB aborts on conflict, app retries', 'Not supported everywhere (e.g. MySQL repeatable read)'],
          ['Compare-and-set', 'Write only if unchanged since read', 'Unsafe if WHERE reads a stale snapshot'],
          ['Commutative replication', 'Operations merge regardless of order', 'Needs commutative semantics; LWW does not qualify'],
        ],
      },
      quiz: {
        q: 'Why doesn’t MySQL/InnoDB’s “repeatable read” count as true snapshot isolation by some authors’ definition?',
        options: [
          'It does not support transactions at all',
          'It does not automatically detect and abort lost updates',
          'It uses read locks instead of MVCC',
          'It does not allow read-only transactions',
        ],
        answer: 1,
        explain: 'Some authors argue a database must prevent lost updates to qualify as snapshot isolation. MySQL/InnoDB’s repeatable read does not detect them automatically, unlike PostgreSQL, Oracle or SQL Server.',
      },
      scene: {
        groups: {
          fixes: { x: 0, y: 1, cw: 17, ch: 2.6, dir: 'col', gap: 0.4, label: 'Five ways to prevent lost updates', cells: [
            { t: 'Atomic write op', tone: 'green' },
            { t: 'Explicit lock (FOR UPDATE)', tone: 'green' },
            { t: 'Automatic detection', tone: 'green' },
            { t: 'Compare-and-set', tone: 'amber' },
            { t: 'Commutative replication', tone: 'teal' },
          ] },
        },
      },
    },
  ],
};

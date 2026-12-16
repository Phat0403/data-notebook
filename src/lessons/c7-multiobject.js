// Chapter 7 · Single-object and multi-object operations (pp. 219–224, Figures 7-2, 7-3)
export default {
  id: 'c7-multiobject',
  chapter: 7,
  order: 2,
  title: 'Single-Object vs Multi-Object Operations',
  summary: 'Why grouping writes across several objects matters, and how to handle errors when a transaction aborts.',
  minutes: 12,
  level: 'intermediate',
  pages: '219–224',
  covers: ['Single-object and multi-object operations'],
  legend: ['write', 'read', 'fail'],
  metrics: [
    { id: 'unread', label: 'Unread counter', icon: 'Inbox' },
    { id: 'emails', label: 'Emails in inbox', icon: 'Mail' },
  ],
  goals: [
    { text: 'Multi-object transactions keep denormalized data in sync (the email unread-counter example)', step: 2 },
    { text: 'How relational DBs group operations (BEGIN … COMMIT) vs. key-value stores', step: 4 },
    { text: 'Single-object writes: storage engines give atomicity + isolation per object for free', step: 5 },
    { text: 'When you actually need multi-object transactions: foreign keys, denormalization, secondary indexes', step: 7 },
    { text: 'Handling errors and aborts safely — and the limits of “just retry”', step: 8 },
  ],
  steps: [
    {
      short: 'Recap A & I',
      tag: 'setup',
      title: 'Atomicity and isolation, for several writes at once',
      body: [
        'Recall: <b>atomicity</b> says if an error occurs halfway through a sequence of writes, the transaction aborts and every write made so far is discarded — all or nothing.',
        '<b>Isolation</b> says concurrently running transactions should not interfere: if one transaction makes several writes, another transaction should see either all of them or none, never a partial subset.',
        'Both definitions assume you are modifying <b>several objects</b> (rows, documents, records) at once. That is what makes a <span class="term">multi-object transaction</span>.',
      ],
      metrics: { unread: 0, emails: 0 },
      scene: {
        groups: {
          mails: { x: 0, y: 2, cw: 8, ch: 2.4, label: 'emails table', cells: [{ t: '(empty)', tone: 'gray' }] },
          mbox: { x: 13, y: 2, cw: 8, ch: 2.4, label: 'mailboxes table', cells: [{ t: 'unread = 0', tone: 'gray' }] },
        },
        notes: [{ x: 0, y: 8, w: 21, text: 'Two different objects need to change together.', tone: 'violet' }],
      },
    },
    {
      short: 'Unread counter',
      tag: 'problem',
      title: 'The unread-counter example',
      body: [
        'Counting unread email with <code>SELECT COUNT(*) FROM emails WHERE unread_flag = true</code> gets slow with many emails. So apps denormalize: store the count in a separate <code>unread</code> field on the mailbox.',
        'Now every new message must <b>insert into emails</b> and <b>increment the mailbox counter</b> — two writes that must stay in sync.',
      ],
      scene: {
        nodes: { app: { kind: 'app', x: 0, y: 6, label: 'App: new mail' } },
        groups: {
          mails: { x: 11, y: 2, cw: 10, ch: 2.4, label: 'emails', cells: [{ t: "+ 'Hello' (unread)", tone: 'green', mark: 'new' }] },
          mbox: { x: 11, y: 10, cw: 10, ch: 2.4, label: 'mailboxes', cells: [{ t: 'unread + 1', tone: 'green', mark: 'new' }] },
        },
        links: { a: { from: 'app', to: 'mails.0' }, b: { from: 'app', to: 'mbox.0' } },
        flows: [{ link: 'a', kind: 'write' }, { link: 'b', kind: 'write' }],
      },
    },
    {
      short: 'Isolation gap',
      tag: 'case',
      title: 'Figure 7-2: violating isolation',
      body: [
        'User 1 inserts the email, then updates the counter. If User 2 reads in between, they see the <b>new email but the old counter (0)</b> — an inconsistent, confusing in-between state.',
        'Isolation would have ensured User 2 saw <i>either</i> both the email and the updated counter, <i>or</i> neither.',
      ],
      callout: { kind: 'warn', text: 'The book notes: an incorrect unread counter is not critical. Picture the same pattern with a payment transaction and an account balance instead.' },
      metrics: { unread: 0, emails: 1 },
      bad: ['unread'],
      scene: {
        timeline: {
          w: 44, span: [0, 10],
          lanes: [{ id: 'u1', label: 'User 1', kind: 'app', tone: 'blue' }, { id: 'db', label: 'Database', kind: 'db' }, { id: 'u2', label: 'User 2', kind: 'app', tone: 'orange' }],
          items: [
            { msg: 'insert email', lane: 'u1', to: 'db', t: 0.2, t2: 1 },
            { op: 'ok', lane: 'db', t: 1.4 },
            { msg: 'select inbox', lane: 'u2', to: 'db', t: 2, t2: 2.9 },
            { msg: '“Hello” (unread)', lane: 'db', to: 'u2', t: 3.6, t2: 4.5 },
            { msg: 'update unread+1', lane: 'u1', to: 'db', t: 3.6, t2: 4.4 },
            { op: 'ok', lane: 'db', t: 5 },
            { msg: 'select unread', lane: 'u2', to: 'db', t: 5.9, t2: 6.8 },
            { msg: '0', lane: 'db', to: 'u2', t: 7.4, t2: 8.3, tone: 'red' },
          ],
        },
      },
    },
    {
      short: 'Atomicity gap',
      tag: 'case',
      title: 'Figure 7-3: why atomicity matters here too',
      body: [
        'If an error strikes between the two writes, the mailbox and the counter can go permanently out of sync. In an atomic transaction, a failed counter update rolls back the inserted email too — the database never ends up half-updated.',
      ],
      metrics: { unread: 0, emails: 0 },
      good: ['unread', 'emails'],
      scene: {
        timeline: {
          w: 36, span: [0, 10], lanes: [{ id: 'u1', label: 'User 1', kind: 'app' }, { id: 'db', label: 'Database', kind: 'db' }],
          items: [
            { msg: 'insert email', lane: 'u1', to: 'db', t: 0.5, t2: 1.5 },
            { op: 'ok', lane: 'db', t: 2 },
            { msg: 'update unread+1', lane: 'u1', to: 'db', t: 3, t2: 4, lost: true, tone: 'red' },
            { op: 'error / timeout', lane: 'db', t: 4.3, tone: 'red' },
            { op: 'ROLLBACK insert', lane: 'db', t: 6.5, tone: 'violet' },
          ],
        },
      },
    },
    {
      short: 'Grouping writes',
      tag: 'technique',
      title: 'Which writes belong to the same transaction?',
      body: [
        'Relational databases usually group operations by the client’s <b>TCP connection</b>: everything between <code>BEGIN TRANSACTION</code> and <code>COMMIT</code> on that connection is one transaction.',
        'Many non-relational databases have no such grouping. Even a multi-put API that updates several keys at once may not have transaction semantics — it can succeed for some keys and fail for others, leaving a partially updated database.',
      ],
      callout: { kind: 'tip', text: 'Caveat: if the TCP connection drops, the transaction must abort. If it drops right after COMMIT but before the ack, the client can’t tell if it committed — a transaction manager with its own transaction ID avoids tying this to one connection.' },
      scene: {
        nodes: {
          client: { kind: 'client', x: 0, y: 6, label: 'Client' },
          relDb: { kind: 'db', x: 13, y: 1, label: 'Relational DB', tags: [{ text: 'BEGIN … COMMIT', tone: 'green' }] },
          kvDb: { kind: 'db', x: 13, y: 12, label: 'Key-value store', tags: [{ text: 'multi-put: partial success possible', tone: 'amber' }] },
        },
        links: { a: { from: 'client', to: 'relDb' }, b: { from: 'client', to: 'kvDb' } },
        flows: [{ link: 'a', kind: 'write' }, { link: 'b', kind: 'write' }],
      },
    },
    {
      short: 'Single-object',
      tag: 'solution',
      title: 'Single-object writes are (almost) free',
      body: [
        'Writing one JSON document still raises questions: what if the network dies after 10 kB arrive? What if power fails mid-overwrite, splicing old and new bytes together? Can another reader see a half-written value?',
        'Storage engines almost universally give <b>atomicity and isolation at the single-object level</b>: atomicity via a log for crash recovery, isolation via a lock per object (one writer at a time).',
        'Some add richer single-object atomic operations: an <b>increment</b> (no read-modify-write needed) or <b>compare-and-set</b> (write only if unchanged). These are sometimes marketed as “lightweight transactions” or even “ACID” — misleadingly, since a transaction usually means grouping <i>multiple</i> objects into one unit.',
      ],
      scene: {
        nodes: {
          doc: { kind: 'doc', x: 0, y: 6, label: 'JSON document', sub: '20 kB' },
          lock: { kind: 'lock', x: 11, y: 1, label: 'Per-object lock', sub: 'isolation' },
          log: { kind: 'log', x: 11, y: 12, label: 'Crash log', sub: 'atomicity' },
        },
        links: { a: { from: 'doc', to: 'lock' }, b: { from: 'doc', to: 'log' } },
      },
    },
    {
      short: 'Need multi-object',
      tag: 'insight',
      title: 'When single objects are not enough',
      body: [
        'Many distributed stores dropped multi-object transactions because they are hard across partitions. But applications often need writes to several objects coordinated:',
        'Foreign keys between rows (or edges between graph vertices) must stay valid. Denormalized fields, like the unread counter, must stay in sync. Secondary indexes are separate database objects from the record itself — without isolation, a record can appear in one index but not another.',
        'It is possible to build such apps without transactions, but error handling gets much harder, and the lack of isolation invites concurrency bugs.',
      ],
      scene: {
        groups: {
          record: { x: 0, y: 2, cw: 10, ch: 2.4, label: 'Record', cells: [{ t: 'row + foreign key', tone: 'violet' }] },
          idx1: { x: 12, y: -2, cw: 9, ch: 2.4, label: 'Index A', cells: [{ t: 'updated', tone: 'green', mark: 'hit' }] },
          idx2: { x: 12, y: 6, cw: 9, ch: 2.4, label: 'Index B', cells: [{ t: 'not yet updated', tone: 'red' }] },
        },
        links: { a: { from: 'record.0', to: 'idx1.0' }, b: { from: 'record.0', to: 'idx2.0', dash: true } },
        notes: [{ x: 0, y: 11, w: 21, text: 'Without isolation, a record can show up in one index but not the other.', tone: 'red' }],
      },
    },
    {
      short: 'Handling aborts',
      tag: 'tradeoff',
      title: 'Handling errors and aborts',
      body: [
        'ACID’s philosophy: if a transaction risks violating atomicity, isolation or durability, abandon it entirely rather than let it limp on. Leaderless-replication stores instead work “best effort” — no automatic undo — pushing recovery onto the application.',
        'Retrying an aborted transaction is simple and effective, but imperfect: if the commit actually succeeded and only the acknowledgment was lost, a retry can <b>duplicate</b> the write. Retrying under <b>overload</b> makes things worse — use backoff and a retry limit. Only <i>transient</i> errors (deadlock, isolation violation, timeout) are worth retrying, not permanent ones (constraint violation). And side effects outside the database, like sending an email, are not undone by a rollback.',
      ],
      callout: { kind: 'warn', text: 'ORMs like Rails ActiveRecord and Django don’t retry aborted transactions by default — the exception just bubbles up and the user sees an error, defeating the point of aborts being safe to retry.' },
      scene: {
        timeline: {
          w: 38, span: [0, 10], lanes: [{ id: 'app', label: 'Application', kind: 'app' }, { id: 'db', label: 'Database', kind: 'db' }],
          items: [
            { msg: 'commit', lane: 'app', to: 'db', t: 0.3, t2: 1.1 },
            { op: 'committed', lane: 'db', t: 1.6, tone: 'green' },
            { msg: 'ack', lane: 'db', to: 'app', t: 2, t2: 2.8, lost: true, tone: 'red' },
            { note: 'app thinks it failed…', lane: 'app', t: 3 },
            { msg: 'retry commit', lane: 'app', to: 'db', t: 5, t2: 5.8, tone: 'amber' },
            { op: 'duplicate!', lane: 'db', t: 6.3, tone: 'red' },
          ],
        },
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: single- vs multi-object operations',
      body: ['Single-object atomicity and isolation are essentially free. Multi-object transactions are what you reach for when several things must move together — and retries need care.'],
      compare: {
        head: ['Scope', 'Guarantee', 'Typical mechanism'],
        rows: [
          ['Single object', 'Atomic + isolated per record', 'Crash log + per-object lock'],
          ['Multiple objects', 'All-or-nothing, isolated as a group', 'BEGIN … COMMIT transaction'],
          ['Multi-put (no txn)', 'May partially succeed', 'Application must detect & repair'],
        ],
      },
      quiz: {
        q: 'In the Figure 7-2 example, what exactly goes wrong for User 2?',
        options: [
          'They see the new email but the stale (zero) unread counter',
          'They see the updated counter but not the new email',
          'The insert is silently lost',
          'The counter update deadlocks forever',
        ],
        answer: 0,
        explain: 'User 2 reads mid-transaction: the email insert already happened, but the counter update has not committed yet — a partial, inconsistent view that isolation should have prevented.',
      },
      scene: {
        groups: {
          single: { x: 0, y: 1, cw: 13, ch: 2.6, dir: 'col', gap: 0.4, label: 'Single object', cells: [{ t: 'Crash log → atomic', tone: 'green' }, { t: 'Per-object lock → isolated', tone: 'green' }] },
          multi: { x: 16, y: 1, cw: 15, ch: 2.6, dir: 'col', gap: 0.4, label: 'Multi-object transaction', cells: [{ t: 'BEGIN … COMMIT', tone: 'violet', mark: 'hit' }, { t: 'All-or-nothing, isolated as a group', tone: 'violet' }] },
        },
        notes: [{ x: 0, y: 8, w: 31, text: 'emails + mailboxes: both updates commit together, or neither does.', tone: 'green' }],
      },
    },
  ],
};

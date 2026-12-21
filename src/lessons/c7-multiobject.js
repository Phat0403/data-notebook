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
    { text: 'How relational DBs group operations (BEGIN … COMMIT) vs. key-value stores', step: 5 },
    { text: 'Why protecting a single write does not protect a pair of writes', step: 6 },
    { text: 'When you actually need multi-object transactions: foreign keys, denormalization, secondary indexes', step: 7 },
    { text: 'Handling errors and aborts safely — and the limits of “just retry”', step: 8 },
  ],
  steps: [
    {
      short: 'Recap A & I',
      tag: 'setup',
      title: 'New mail, but the badge says zero. What failed?',
      body: [
        'If delivery failed but the message stayed in the inbox, ask whether the insert and the counter update could roll back together. That is <b>atomicity</b>.',
        'If the badge caught up as soon as delivery finished, ask whether the reader saw an uncommitted insert. That is an <b>isolation</b> question.',
        'A <span class="term">multi-object transaction</span> covers both records. Two individually safe writes do not give the same guarantee.',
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
        'Counting unread email with <code>SELECT COUNT(*) FROM emails WHERE recipient_id = 2 AND unread_flag = true</code> gets slow with many emails. So apps denormalize: store the count in a separate <code>unread</code> field on the mailbox.',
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
        'Read committed hides the uncommitted email. To keep two separate queries consistent even if delivery commits between them, run both in one snapshot.',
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
            { msg: 'new email', lane: 'db', to: 'u2', t: 3.2, t2: 4.0 },
            { msg: 'unread + 1', lane: 'u1', to: 'db', t: 7.6, t2: 8.4 },
            { op: 'commit', lane: 'db', t: 9.0 },
            { msg: 'select unread', lane: 'u2', to: 'db', t: 4.6, t2: 5.4 },
            { msg: 'still 0', lane: 'db', to: 'u2', t: 6.0, t2: 6.8, tone: 'red' },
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
            { msg: 'unread + 1', lane: 'u1', to: 'db', t: 3.2, t2: 4.0, tone: 'red' },
            { op: 'error', lane: 'db', t: 5.2, tone: 'red' },
            { op: 'undo insert', lane: 'db', t: 7.6, tone: 'violet' },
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
      callout: { kind: 'tip', text: 'In a connection-bound transaction, losing the session before sending COMMIT normally leads to rollback. Once COMMIT is in flight, losing the reply leaves the outcome unknown. Use a stable request ID to reconcile it.' },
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
      title: 'What does one atomic document write protect?',
      body: [
        'Writing one JSON document still raises questions: what if the network dies after 10 kB arrive? What if power fails mid-overwrite, splicing old and new bytes together? Can another reader see a half-written value?',
        'Storage engines almost universally give <b>atomicity and isolation at the single-object level</b>: atomicity via a log for crash recovery, isolation via a lock per object (one writer at a time).',
        'Some add richer single-object atomic operations: an <b>increment</b> (no client-side read needed) or <b>compare-and-set</b> (write only if unchanged). These are sometimes marketed as “lightweight transactions” or even “ACID” — misleadingly, since a transaction usually means grouping <i>multiple</i> objects into one unit.',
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
        '<b>Confirmed abort:</b> for a deadlock or serialization failure, retry the whole transaction, including the reads. Limit attempts and back off under load. Fix invalid input rather than repeating it.',
        '<b>Unknown outcome:</b> a timeout after sending COMMIT does not mean rollback. Record a unique delivery ID and its result in the same transaction as the message and counter. Reuse that ID on retry so only one attempt can commit the change.',
      ],
      callout: { kind: 'warn', text: 'Rollback cannot unsend an email. Keep external effects out of the retry loop; for reliable delivery, record work to send in the transaction and deduplicate it downstream.' },
      scene: {
        timeline: {
          w: 38, span: [0, 10], lanes: [{ id: 'app', label: 'Application', kind: 'app' }, { id: 'db', label: 'Database', kind: 'db' }],
          items: [
            { msg: 'commit', lane: 'app', to: 'db', t: 0.2, t2: 0.9 },
            { op: 'ok', lane: 'db', t: 1.8, tone: 'green' },
            { msg: 'ack', lane: 'db', to: 'app', t: 2.2, t2: 3.0, lost: true, tone: 'red' },
            { note: 'no ack', lane: 'app', t: 3.6 },
            { msg: 'repeat delivery', lane: 'app', to: 'db', t: 5.4, t2: 6.2, tone: 'amber' },
            { op: 'duplicate', lane: 'db', t: 7.6, tone: 'red' },
          ],
        },
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: single- vs multi-object operations',
      body: ['Single-object atomicity and isolation come with the storage engine. Multi-object transactions are what you use when several objects must change together. Retries still need care.'],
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

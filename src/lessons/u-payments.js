// Use case · Moving money exactly once
export default {
  id: 'u-payments',
  chapter: 'U',
  order: 5,
  title: 'Moving Money Exactly Once',
  summary: 'A transfer must never double-charge or vanish — across retries, crashes and two services that cannot share a transaction.',
  minutes: 14,
  level: 'advanced',
  pages: '',
  builds: [7, 8, 9, 11],
  legend: ['req', 'res', 'write', 'event', 'fail'],
  metrics: [
    { id: 'charged', label: 'Times charged', icon: 'CreditCard' },
    { id: 'balanced', label: 'Ledger balances', icon: 'Scale' },
  ],
  goals: [
    { text: 'Atomic debit + credit inside one database (Ch 7)', step: 1 },
    { text: 'Timeouts make outcomes unknown (Ch 8)', step: 2 },
    { text: 'Idempotency keys make retries safe (Ch 11)', step: 4 },
    { text: 'Why not 2PC across services (Ch 9)', step: 5 },
    { text: 'An event log + idempotent consumers instead (Ch 11)', step: 6 },
  ],
  steps: [
    {
      short: 'Atomic',
      tag: 'case',
      title: 'Inside one database: a transaction',
      body: [
        'Alice sends Bob 50. Debit Alice, credit Bob — both or neither. In one database that is a single ACID transaction: <span class="term">atomicity</span> means a crash halfway leaves no partial effect, and the database aborts and discards the debit.',
        'Store the transfer as ledger rows (−50 Alice, +50 Bob) rather than updating balances in place, so the history is auditable and the sum is always zero.',
      ],
      metrics: { charged: 1, balanced: 'yes' },
      good: ['balanced'],
      scene: {
        zones: [{ x: 8, y: -2, w: 22, h: 16, label: 'One transaction', tone: 'violet' }],
        nodes: { api: { kind: 'app', x: 0, y: 5, label: 'Payments API' } },
        groups: { ledger: { x: 11, y: 3, dir: 'col', cw: 8, label: 'ledger', cells: [{ t: 'Alice −50', tone: 'red' }, { t: 'Bob +50', tone: 'green' }, { t: 'sum = 0', tone: 'paper' }] } },
        links: { a: { from: 'api', to: 'ledger' } },
        flows: [{ link: 'a', kind: 'write', rate: 0.6 }],
      },
    },
    {
      short: 'Timeout',
      tag: 'problem',
      title: 'The client times out. Did it work?',
      body: [
        'The mobile app sends “transfer 50” and the response never arrives. Chapter 8: with an unreliable network you <b>cannot tell</b> whether the request was lost, the server crashed before committing, or the commit succeeded and the response was lost.',
        'The user taps “retry”.',
      ],
      metrics: { charged: '1 or 2?', balanced: '?' },
      bad: ['charged'],
      scene: {
        timeline: {
          w: 36, span: [0, 10],
          lanes: [{ id: 'app', label: 'Mobile app', kind: 'phone' }, { id: 'api', label: 'Payments API', kind: 'app' }],
          items: [
            { msg: 'transfer 50', lane: 'app', to: 'api', t: 0.5, t2: 2, tone: 'violet' },
            { op: 'commit ✓', lane: 'api', t: 3, tone: 'green' },
            { msg: 'ok', lane: 'api', to: 'app', t: 3.6, t2: 5.6, lost: true, tone: 'green' },
            { bar: 'waiting… timeout', lane: 'app', t: 2, t2: 7, tone: 'amber' },
            { msg: 'transfer 50 (retry)', lane: 'app', to: 'api', t: 7.5, t2: 9, tone: 'red' },
          ],
        },
      },
    },
    {
      short: 'Double',
      tag: 'problem',
      title: 'Naïve retry = double charge',
      body: [
        'The retry is a new request to the server, so it commits a <b>second</b> transfer. Transactions protect atomicity within one attempt, not across client retries.',
      ],
      metrics: { charged: 2, balanced: 'yes, but wrong' },
      bad: ['charged'],
      scene: {
        groups: { ledger: { x: 0, y: 2, dir: 'col', cw: 10, label: 'ledger', cells: [{ t: 'Alice −50 · Bob +50' }, { t: 'Alice −50 · Bob +50', tone: 'red', mark: 'new' }] } },
        nodes: { alice: { kind: 'user', x: 20, y: 3, label: 'Alice', state: 'hot', tags: [{ text: 'charged twice', tone: 'red' }] } },
      },
    },
    {
      short: 'Idempotent',
      tag: 'solution',
      title: 'Idempotency key: retries become no-ops',
      body: [
        'The app generates a unique <span class="term">idempotency key</span> per transfer (a UUID) and sends it with every attempt. The API inserts the key into a table with a <b>unique constraint</b> in the same transaction as the ledger rows.',
        'A retry hits the constraint; the API returns the stored result instead of moving money again. Now the operation is <span class="term">idempotent</span>: doing it twice has the effect of doing it once.',
      ],
      changes: ['+ Client-generated transfer id', '+ UNIQUE(transfer_id) in same txn'],
      metrics: { charged: 1, balanced: 'yes' },
      good: ['charged', 'balanced'],
      scene: {
        timeline: {
          w: 36, span: [0, 10],
          lanes: [{ id: 'app', label: 'Mobile app', kind: 'phone' }, { id: 'api', label: 'Payments API', kind: 'app' }, { id: 'db', label: 'Database', kind: 'db' }],
          items: [
            { msg: 'id=7f3, 50', lane: 'app', to: 'api', t: 0.5, t2: 1.5, tone: 'violet' },
            { msg: 'insert 7f3 + ledger', lane: 'api', to: 'db', t: 1.8, t2: 3, tone: 'orange' },
            { msg: 'ok', lane: 'api', to: 'app', t: 3.4, t2: 5, lost: true, tone: 'green' },
            { msg: 'id=7f3, 50 (retry)', lane: 'app', to: 'api', t: 6, t2: 7, tone: 'violet' },
            { msg: '7f3 exists', lane: 'db', to: 'api', t: 7.3, t2: 8.3, tone: 'amber' },
            { msg: 'ok (same result)', lane: 'api', to: 'app', t: 8.5, t2: 9.8, tone: 'green' },
          ],
        },
      },
    },
    {
      short: 'Two services',
      tag: 'tradeoff',
      title: 'Now two services: wallet and card processor',
      body: [
        'A top-up debits a card at an external processor and credits the internal wallet database. There is no shared transaction. You could use <span class="term">two-phase commit</span> (Chapter 9) — but the external processor won’t join your XA transaction, and if the coordinator crashes while participants are <b>in doubt</b>, they hold locks until it recovers.',
      ],
      metrics: { charged: '?', balanced: '?' },
      scene: {
        nodes: {
          co: { kind: 'coord', x: 12, y: 0, label: '2PC coordinator', state: 'down', tags: [{ text: 'crashed', tone: 'red' }] },
          w: { kind: 'db', x: 0, y: 10, label: 'Wallet DB', tags: [{ text: 'in doubt, locks held', tone: 'amber' }] },
          p: { kind: 'server', icon: 'CreditCard', x: 24, y: 10, label: 'Card processor', sub: 'external, no XA' },
        },
        links: { a: { from: 'co', to: 'w', dash: true }, b: { from: 'co', to: 'p', broken: true } },
      },
    },
    {
      short: 'Event log',
      tag: 'solution',
      title: 'Record the intent once, apply it idempotently',
      body: [
        'Instead: write one <b>event</b> — “top-up 7f3 requested” — to a durable, ordered log in a single local transaction. Separate consumers act on it: one calls the processor (passing 7f3 as its idempotency key), one credits the wallet when “card charged 7f3” arrives.',
        'Consumers may crash and re-read events; each step dedupes on 7f3, so effects happen <b>exactly once</b> even though delivery is at-least-once.',
      ],
      changes: ['- 2PC', '+ Event log as source of truth', '+ Idempotent consumers keyed by 7f3'],
      metrics: { charged: 1, balanced: 'eventually' },
      good: ['charged'],
      scene: {
        nodes: {
          api: { kind: 'app', x: 0, y: 7, label: 'Payments API' },
          log: { kind: 'log', x: 11, y: 7, label: 'Event log' },
          pc: { kind: 'worker', x: 22, y: 1, label: 'Charge consumer' },
          wc: { kind: 'worker', x: 22, y: 13, label: 'Wallet consumer' },
          proc: { kind: 'server', icon: 'CreditCard', x: 33, y: 1, label: 'Card processor' },
          wdb: { kind: 'db', x: 33, y: 13, label: 'Wallet DB' },
        },
        links: { a: { from: 'api', to: 'log', label: 'requested' }, b: { from: 'log', to: 'pc' }, c: { from: 'pc', to: 'proc', label: 'key 7f3' }, d: { from: 'pc', to: 'log', curve: 0.25, label: 'charged', dash: true }, e: { from: 'log', to: 'wc' }, f: { from: 'wc', to: 'wdb' } },
        flows: [{ link: 'a', kind: 'event', rate: 0.6 }, { link: 'b', kind: 'event', rate: 0.6 }, { link: 'c', kind: 'req', bounce: true, rate: 0.6 }, { link: 'e', kind: 'event', rate: 0.6 }, { link: 'f', kind: 'write', rate: 0.6 }],
      },
    },
    {
      short: 'Audit',
      tag: 'insight',
      title: 'Bonus: the log is the audit trail',
      body: [
        'Because events are immutable (Chapter 11’s event sourcing), balances are <b>derived</b> by replaying them. A bug in balance calculation is fixed by correcting the code and recomputing — no data was overwritten.',
        'Corrections are new compensating events (“refund 7f3”), never edits — exactly how accountants keep ledgers.',
      ],
      metrics: { charged: 1, balanced: 'yes' },
      good: ['balanced'],
      scene: {
        groups: { ev: { x: 0, y: 2, label: 'events (append-only)', cw: 6.5, cells: [{ t: 'requested 7f3', tone: 'blue' }, { t: 'charged 7f3', tone: 'orange' }, { t: 'credited 7f3', tone: 'green' }, { t: 'refund 7f3', tone: 'amber', mark: 'new' }] } },
        nodes: { bal: { kind: 'table', x: 14, y: 11, label: 'Balance view', sub: 'replayed from events' } },
        links: { a: { from: 'ev', to: 'bal' } },
        flows: [{ link: 'a', kind: 'event', rate: 0.8 }],
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: exactly-once effects',
      body: ['You cannot get exactly-once delivery over a network, but you can get exactly-once effects: at-least-once delivery plus idempotent processing.'],
      compare: {
        head: ['Risk', 'Defence', 'From'],
        rows: [
          ['Crash mid-transfer', 'Single ACID transaction', 'Ch 7'],
          ['Unknown outcome after timeout', 'Retry with idempotency key', 'Ch 8, 11'],
          ['No shared transaction across services', 'Event log + idempotent consumers', 'Ch 9, 11'],
          ['Wrong balances from a bug', 'Immutable events, recompute views', 'Ch 11'],
        ],
      },
      quiz: {
        q: 'After a timeout, why is it unsafe to simply resend the transfer without an idempotency key?',
        options: ['The server may have committed the first attempt and only the response was lost', 'Networks never lose requests', 'Transactions forbid retries'],
        answer: 0,
        explain: 'A timeout means “unknown”, not “failed”. Without a key the server can’t tell the retry from a new transfer and may move the money twice.',
      },
      metrics: { charged: 1, balanced: 'yes' },
      good: ['charged', 'balanced'],
      scene: {
        nodes: { api: { kind: 'app', x: 0, y: 7, label: 'API' }, log: { kind: 'log', x: 11, y: 7, label: 'Event log' }, pc: { kind: 'worker', x: 22, y: 1, label: 'Charge' }, wc: { kind: 'worker', x: 22, y: 13, label: 'Wallet' } },
        links: { a: { from: 'api', to: 'log' }, b: { from: 'log', to: 'pc' }, e: { from: 'log', to: 'wc' } },
        flows: [{ link: 'a', kind: 'event', rate: 0.6 }, { link: 'b', kind: 'event', rate: 0.6 }, { link: 'e', kind: 'event', rate: 0.6 }],
      },
    },
  ],
};

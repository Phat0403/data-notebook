// Chapter 11 · Event sourcing; State, streams, and immutability (pp. 442–448, Figure 11-6)
export default {
  id: 'c11-event-sourcing',
  chapter: 11,
  order: 4,
  title: 'Event Sourcing and Immutable State',
  summary: 'Build applications on an append-only event log, and derive mutable state from it, the way accountants have always kept books.',
  minutes: 14,
  level: 'intermediate',
  pages: '442–448',
  covers: ['Event sourcing', 'State, streams, and immutability'],
  legend: ['event', 'write', 'read'],
  metrics: [
    { id: 'events', label: 'Events logged', icon: 'ScrollText', unit: '' },
    { id: 'views', label: 'Derived views', icon: 'Table', unit: '' },
  ],
  goals: [
    { text: 'Event sourcing vs. CDC: same idea, different abstraction level', step: 1 },
    { text: 'Deriving current state from the full event log', step: 2 },
    { text: 'Commands become events only after validation', step: 3 },
    { text: 'State is the integral of events; the changelog is the derivative', step: 4 },
    { text: 'Deriving several read views, and the limits of immutability', step: 7 },
  ],
  steps: [
    {
      short: 'CDC vs. ES',
      tag: 'setup',
      title: 'Event sourcing: the same idea, one level up',
      body: [
        '<span class="term">Event sourcing</span>, from the Domain-Driven Design community, also stores a log of change events — but at a different level of abstraction than CDC.',
        'In CDC, the application mutates the database freely, and the change log is extracted underneath it at a low level (e.g. parsing the replication log), so the app need not know CDC is happening. In event sourcing, the application is explicitly built around an <b>append-only event log</b>: updates and deletes are discouraged or forbidden, and events are designed to mirror things that happened at the application level.',
        'The event log resembles the chronicle data model and the fact table of a star schema (Chapter 3). Specialized stores like Event Store exist, but any conventional database or log-based broker can support this style.',
      ],
      metrics: { events: null, views: null },
      scene: {
        nodes: {
          cdcApp: { kind: 'app', x: 0, y: 1, label: 'App (mutable DB)' },
          cdcDb: { kind: 'db', x: 0, y: 9, label: 'Database' },
          esApp: { kind: 'app', x: 22, y: 1, label: 'App (event-sourced)' },
          esLog: { kind: 'log', x: 22, y: 9, label: 'Event log', sub: 'append-only' },
        },
        links: { a: { from: 'cdcApp', to: 'cdcDb' }, b: { from: 'esApp', to: 'esLog' } },
        flows: [{ link: 'a', kind: 'write', rate: 1 }, { link: 'b', kind: 'event', rate: 1 }],
        notes: [{ x: 0, y: 14, w: 20, text: 'Log extracted underneath the app, invisibly' }, { x: 22, y: 14, w: 16, text: 'App writes events on purpose' }],
      },
    },
    {
      short: 'Deriving state',
      tag: 'technique',
      title: 'Deriving current state from the event log',
      body: [
        'An event log alone is not useful to show a user: shoppers expect to see their <b>current</b> cart contents, not an append-only list of every add and remove they ever did. Applications must transform the event log into read-oriented state, using logic that is <b>deterministic</b> so replaying the same log always derives the same state.',
        'Log compaction behaves differently here than with CDC. A CDC update event carries the <b>whole new record</b>, so the latest event per key is enough — compaction can discard the rest. An event-sourcing event instead expresses a user’s <b>intent</b>, and later events generally do not override earlier ones, so you need the <b>full history</b> to reconstruct final state; compaction in the CDC sense does not apply.',
        'To avoid reprocessing everything on every read, applications typically store <b>snapshots</b> of derived state — purely a performance optimization, since the log is assumed to be reprocessable from scratch whenever needed (true for all but the very largest systems).',
      ],
      metrics: { events: 6, views: 1 },
      scene: {
        groups: { log: { x: 0, y: 1, label: 'Event log (cart)', cells: ['add:shoes', 'add:hat', 'remove:hat', 'add:bag', { t: 'add:scarf', mark: 'new' }], cw: 4, tone: 'orange' } },
        nodes: { derive: { kind: 'worker', x: 2, y: 10, label: 'Deterministic fold' }, state: { kind: 'table', x: 18, y: 10, label: 'Cart now', sub: 'shoes, bag, scarf' } },
        links: { a: { from: 'log', to: 'derive' }, b: { from: 'derive', to: 'state' } },
        flows: [{ link: 'a', kind: 'read', rate: 1 }, { link: 'b', kind: 'write', rate: 0.6 }],
      },
    },
    {
      short: 'Commands/events',
      tag: 'technique',
      title: 'Commands vs. events',
      body: [
        'Event sourcing sharply distinguishes a <span class="term">command</span> from an <span class="term">event</span>. A request first arrives as a command, which may still fail — e.g. a username or a theater seat is already taken. The application validates it first.',
        'Once validation succeeds, the command becomes an <b>event</b>: durable, immutable, a fact from that point on — even a later cancellation is just another event appended afterward. A consumer of the event stream may never reject an event, because by the time it sees one, it is already an immutable, possibly-already-seen part of the log, so validation must happen <b>synchronously, before</b> an event is produced.',
        'Alternatively, split a request into a <b>tentative reservation</b> event followed by a <b>confirmation</b> event once validated asynchronously (recall total order broadcast from Chapter 9).',
      ],
      scene: {
        nodes: {
          user: { kind: 'user', x: 0, y: 6, label: 'User', sub: 'reserve seat 12A' },
          val: { kind: 'worker', x: 14, y: 6, label: 'Validate', sub: 'seat free?' },
          log: { kind: 'log', x: 28, y: 6, label: 'Event log' },
        },
        groups: { ev: { x: 28, y: 11, label: 'Events', cells: ['SeatReserved(12A, u42)'], cw: 6, tone: 'orange' } },
        links: { a: { from: 'user', to: 'val' }, b: { from: 'val', to: 'log' }, c: { from: 'log', to: 'ev' } },
        flows: [{ link: 'a', kind: 'req', rate: 1 }, { link: 'b', kind: 'event', rate: 1 }],
      },
    },
    {
      short: 'State = ∫ events',
      tag: 'insight',
      title: 'State is the integral; the changelog is the derivative',
      body: [
        'Mutable state and an immutable append-only log are two sides of one coin: your current seat availability is the result of the reservations processed; your account balance is the result of credits and debits; a response-time graph aggregates every individual request.',
        'As Pat Helland puts it, <i>“the truth is the log; the database is a cache of a subset of the log.”</i> If mathematically inclined: application state is what you get by <b>integrating</b> an event stream over time, and the changelog is what you get by <b>differentiating</b> the state by time (Figure 11-6) — though, unlike calculus, a second derivative of state is not meaningful.',
      ],
      callout: { kind: 'insight', text: 'If you store the changelog durably, that alone makes the state reproducible — consider the log the system of record and derive everything else from it.' },
      metrics: { events: 10, views: 2 },
      scene: {
        groups: { diff: { x: 0, y: 2, label: 'Changelog (differentiate state)', cells: ['+1', '-1', '+1', '+1', '-1'], cw: 2.4, tone: 'orange' } },
        nodes: { bal: { kind: 'chart', x: 0, y: 10, label: 'Account balance', sub: 'integral over time' } },
        links: { a: { from: 'diff', to: 'bal', label: 'integrate →' } },
      },
    },
    {
      short: 'Ledgers',
      tag: 'case',
      title: 'Immutability is old: the accountant’s ledger',
      body: [
        'Accountants have used append-only ledgers for centuries: every transaction is recorded; the balance sheet and P&L are <b>derived</b> by adding them up. A mistake is never erased — a compensating transaction is added instead, and the original wrong entry stays forever for audit purposes. Any already-published figures get corrected in the next period. This is entirely normal accounting practice.',
        'The same benefit applies beyond finance: if buggy code destructively overwrites data, recovery is hard. An append-only log of immutable events makes it much easier to see what happened and to recover.',
        'Immutable events also capture more than current state: a shopper adding then removing an item cancels out for order fulfillment, but the fact that they <b>considered</b> it is still valuable for analytics — information a database that deletes removed items would simply lose.',
      ],
      scene: {
        groups: { ledger: { x: 0, y: 2, label: 'Ledger', cells: ['+100', '-40', { t: '-999 (mistake)', tone: 'red' }, { t: '+999 (correction)', tone: 'green' }, '-20'], cw: 5.5, tone: 'orange' } },
        nodes: { bs: { kind: 'table', x: 4, y: 10, label: 'Balance sheet', sub: 'derived, never edits ledger' } },
        links: { a: { from: 'ledger', to: 'bs' } },
      },
    },
    {
      short: 'Several views',
      tag: 'technique',
      title: 'Deriving several views from one log (CQRS)',
      body: [
        'Separating the immutable event log from mutable, read-oriented state lets you derive <b>several different</b> representations from the same log, just like several consumers of one stream. Adding a feature that needs data shaped differently means building a new read view from the log and running it alongside existing ones — often easier than migrating an existing schema. Retire the old view by simply shutting it down.',
        'This idea is called <span class="term">command query responsibility segregation (CQRS)</span>: writing and reading no longer need the same data form, so debates about normalization vs. denormalization matter less — it’s fine to denormalize a read view, because the translation process keeps it up to date.',
        'Twitter’s home-timeline cache (Chapter 1) is exactly this: a highly denormalized read-optimized view, kept in sync by the fan-out service whenever a tweet or follow relationship changes.',
      ],
      metrics: { events: 10, views: 3 },
      scene: {
        nodes: { log: { kind: 'log', x: 0, y: 6, label: 'Event log' } },
        groups: { views: { x: 16, y: 0, label: 'Read views', cells: ['Timeline cache', 'Search index', 'Analytics table'], dir: 'col', tone: 'teal' } },
        links: { a: { from: 'log', to: 'views.0' }, b: { from: 'log', to: 'views.1' }, c: { from: 'log', to: 'views.2' } },
        flows: [{ link: 'a', kind: 'event', rate: 1 }, { link: 'b', kind: 'event', rate: 1 }, { link: 'c', kind: 'event', rate: 1 }],
      },
    },
    {
      short: 'Concurrency & limits',
      tag: 'tradeoff',
      title: 'Concurrency control, and the limits of immutability',
      body: [
        'The downside: consumers of the log are usually asynchronous, so a user may write an event, then read a derived view, and not see their own write yet (recall “reading your own writes”, Chapter 5). One fix is updating the read view <b>synchronously</b> with the append, inside one atomic transaction.',
        'On the upside, deriving state from one log simplifies concurrency control: if an event is a self-contained description of one user action, the only required write is appending to the log — easy to make atomic — removing the need for most multi-object transactions. If the log and the state are partitioned the same way, a single-threaded consumer needs no concurrency control at all; the log itself defines the serial order (Chapter 7’s actual serial execution).',
        'Immutability has a limit: privacy regulation or an accidental data leak can require truly deleting data, not just appending a “deleted” event. Datomic calls this <b>excision</b>, Fossil calls it <b>shunning</b> — but it is hard, since copies can live in storage engines, SSD remapped blocks, and immutable backups. Deletion is more “harder to retrieve” than “impossible to retrieve”.',
      ],
      scene: {
        nodes: {
          user: { kind: 'user', x: 0, y: 6, label: 'User' },
          log: { kind: 'log', x: 14, y: 6, label: 'Event log' },
          view: { kind: 'table', x: 28, y: 6, label: 'Read view', sub: 'stale for a moment', state: 'dim' },
        },
        links: { a: { from: 'user', to: 'log' }, b: { from: 'log', to: 'view', dash: true } },
        flows: [{ link: 'a', kind: 'event', rate: 1 }],
        notes: [{ x: 10, y: 11, w: 20, text: 'Asynchronous consumer → user may not see their own write yet' }],
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: events as the system of record',
      body: [
        'Event sourcing stores application-level intent as an immutable, append-only log; mutable state is always derived and can be rebuilt from scratch or re-derived into several views (CQRS).',
        'Validate commands before they become events, since events can never be rejected afterward. Immutability mirrors accounting ledgers and simplifies concurrency control, at the cost of asynchronous read-your-writes and the real difficulty of truly deleting data.',
      ],
      compare: {
        head: ['', 'Change data capture', 'Event sourcing'],
        rows: [
          ['Level', 'Low-level DB mutations', 'Application-level intent'],
          ['Compaction', 'Latest value per key suffices', 'Needs full history (usually)'],
          ['App awareness', 'App need not know', 'App is built around the log'],
        ],
      },
      quiz: {
        q: 'Why can log compaction discard old events in CDC but usually not in event sourcing?',
        options: ['A CDC update event carries the full new record per key, while an event-sourcing event expresses intent and does not override prior events', 'Event sourcing never uses compaction tools', 'CDC events are bigger so they compact better'],
        answer: 0,
        explain: 'Because a CDC change event is the latest full value for a key, older ones are redundant. An event-sourcing event (e.g. “added to cart”) only makes sense alongside the events before it, so you generally need the whole history.',
      },
      metrics: { events: 10, views: 3 },
      scene: {
        nodes: { cmd: { kind: 'user', x: 0, y: 6, label: 'Command' }, log: { kind: 'log', x: 14, y: 6, label: 'Event (fact)' } },
        groups: { views: { x: 28, y: 1, label: 'Views', cells: ['Current state', 'Audit trail'], dir: 'col', tone: 'teal' } },
        links: { a: { from: 'cmd', to: 'log' }, b: { from: 'log', to: 'views.0' }, c: { from: 'log', to: 'views.1' } },
        flows: [{ link: 'a', kind: 'event', rate: 1 }, { link: 'b', kind: 'event', rate: 1 }, { link: 'c', kind: 'event', rate: 1 }],
      },
    },
  ],
};

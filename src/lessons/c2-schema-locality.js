// Chapter 2 · Schema-on-read vs schema-on-write, data locality, and convergence (pp. 38–41)
export default {
  id: 'c2-schema-locality',
  chapter: 2,
  order: 4,
  title: 'Schema Flexibility and Locality',
  summary: 'Decide which fields to validate on write, how to read older profiles, and when storing fields together saves work.',
  minutes: 11,
  level: 'intermediate',
  pages: '38–41',
  covers: ['The object-relational mismatch', 'Relational vs. document databases today'],
  legend: ['write', 'read'],
  metrics: [
    { id: 'migration', label: 'Rows touched by a full backfill', icon: 'Database' },
    { id: 'docsize', label: 'Fields in the document', icon: 'HardDrive', unit: ' fields' },
  ],
  goals: [
    { text: 'Schema-on-read vs. schema-on-write, and the static/dynamic typing analogy', step: 1 },
    { text: 'Changing a field: application code vs. ALTER TABLE', step: 2 },
    { text: 'When schema-on-read helps: mixed records and partner data', step: 3 },
    { text: 'Data locality: fetch the whole document in one place, at a cost', step: 4 },
    { text: 'Relational and document databases are converging', step: 5 },
  ],
  steps: [
    {
      short: 'Two schools',
      tag: 'setup',
      title: 'Who catches a profile with a missing name?',
      body: [
        'An importer sends a profile with an ID but no name. Does the database reject it now, or does the page discover the missing field when it tries to render a greeting?',
        'With <span class="term">schema-on-write</span>, the database checks declared rules before accepting the data. A required, non-null name catches this error. A nullable text column does not: declaring a type alone does not require a value.',
        'With <span class="term">schema-on-read</span>, readers interpret the stored fields and handle missing or unexpected values. “Schemaless” is misleading: the greeting code still assumes a shape.',
        'The distinction is about enforcement, not JSON versus SQL. A document validator can require a name. A SQL table can enforce the profile ID while leaving the contents of a JSON field to its readers.',
      ],
      scene: {
        nodes: {
          write: { kind: 'db', x: 4, y: 6, label: 'Schema-on-write', sub: 'explicit, checked on write', tone: 'blue' },
          read: { kind: 'doc', x: 24, y: 6, label: 'Schema-on-read', sub: 'implicit, interpreted on read', tone: 'green' },
        },
        notes: [{ x: 4, y: 13, w: 28, text: 'Like static types versus dynamic types. Neither side wins in general.', tone: 'gray' }],
      },
    },
    {
      short: 'Add a field',
      tag: 'case',
      title: 'Add a first name without breaking existing profiles',
      body: [
        'Older profiles have only <b>name</b>. To personalise greetings, add an optional <b>first_name</b>. In SQL, <b>ALTER TABLE users ADD COLUMN first_name text</b> allows the new value without supplying it for existing users.',
        'Deploy readers that prefer a supplied first name but can still display the full name. Then enable writers to supply the new field. The same fallback works with old JSON documents. Reading a fallback does not change stored data.',
        'A <b>backfill</b> writes values into existing records. Adding a nullable column may change only metadata; an UPDATE of every row does work proportional to the table size. Whether ALTER itself copies data or waits for a lock depends on the engine, version and operation.',
      ],
      callout: { kind: 'warn', text: 'Splitting a full name at the first space illustrates a migration, not a reliable way to infer a given name. Ask the user or keep the original display name.' },
      metrics: { migration: '100% of rows' },
      scene: {
        nodes: {
          doc: { kind: 'doc', x: 2, y: 6, label: 'Read fallback', sub: 'use name if first_name is absent', tone: 'green' },
          ddl: { kind: 'db', x: 22, y: 1, label: 'Add a column', sub: 'may be metadata only', tone: 'blue' },
          update: { kind: 'db', x: 22, y: 11, label: 'Full backfill', sub: 'UPDATE every row', tone: 'red' },
        },
        notes: [{ x: 2, y: 13, w: 16, text: 'Changing the schema and filling old rows are separate operations.', tone: 'gray' }],
      },
    },
    {
      short: 'When it helps',
      tag: 'insight',
      title: 'Schema-on-read helps when records do not share one shape',
      body: [
        'Schema-on-read is advantageous when the items in a collection are <b>heterogeneous</b>: they do not all have the same structure. One case is many types of object, where a table for each type is not practical. Another is data whose structure is set by external systems you do not control, and which may change at any time.',
        'For example, keep changing partner fields in a raw payload but validate the event ID and source on arrival. Readers can interpret new fields later. If every reader requires the same amount and currency, checking them once at ingestion avoids repeating the same checks in every report.',
      ],
      scene: {
        groups: {
          mixed: { x: 2, y: 1, label: 'one collection, many shapes', dir: 'col', cw: 22, tone: 'green', cells: [{ t: '{type: "invoice", …}' }, { t: '{type: "sensor_reading", …}' }, { t: '{type: "social_post", …}' }] },
        },
        notes: [{ x: 2, y: 12, w: 24, text: 'Three kinds of object. A table for each one may not be practical.', tone: 'gray' }],
      },
    },
    {
      short: 'Locality',
      tag: 'tradeoff',
      title: 'One document fetch can still read too much',
      body: [
        'A profile page needs the name, jobs, education and contact details. A search result needs just the name. Should both read the same bytes?',
        'If the engine stores the profile as one encoded value, keeping those fields together gives the page <span class="term">locality</span>: it can avoid separate lookups for each list. That value may still span several disk pages.',
        'For search, returning only the name saves network traffic but the engine may still load the whole document. A <b>covering index</b> contains everything the query needs and can let the engine skip the document.',
        'If growing the value forces a rewrite, appending one item can copy the whole history. Keep small lists that are usually read together inside the profile. Store an unbounded activity log separately. Measure bytes read and written, not just query count.',
      ],
      callout: { kind: 'book', text: 'Grouping related data for locality is not only a document idea. Spanner can interleave a table’s rows inside a parent table. Oracle does this with multi-table index cluster tables. The column-family idea in Bigtable, used by Cassandra and HBase, serves a similar purpose.' },
      metrics: { docsize: 4 },
      scene: {
        nodes: { app: { kind: 'app', x: 0, y: 7, label: 'Render page' } },
        groups: {
          doc: { x: 14, y: 1, label: 'one continuous document', dir: 'col', cw: 14, tone: 'green', cells: ['name', 'positions', 'education', 'contact_info'] },
        },
        links: { r: { from: 'app', to: 'doc', label: 'one fetch' } },
        flows: [{ link: 'r', kind: 'read', rate: 0.8 }],
        notes: [{ x: 14, y: 12, w: 18, text: 'Good for a whole page. A name-only search may read unused fields.', tone: 'red' }],
      },
    },
    {
      short: 'Converging',
      tag: 'recap',
      title: 'Recap: the two models are growing similar features',
      body: [
        'A SQL row can combine an enforced user ID, a reference to a region and a JSON list of jobs. Some document stores can join collections. Choose the feature that fits each relationship rather than assuming the product label decides.',
        'Check where the join runs. A driver that resolves references may hide extra requests. A server-side join can avoid those round trips. Neither choice tells you which fields the database validates or which bytes it reads.',
      ],
      metrics: { migration: null },
      compare: {
        head: ['', 'Schema-on-write', 'Schema-on-read'],
        rows: [
          ['Enforcement', 'The database rejects writes that do not fit', 'The reading code assumes a structure'],
          ['Changing a field', 'Change the declared rules; backfill if needed', 'Readers handle both shapes during rollout'],
          ['Best for', 'Records that share one structure', 'Many shapes, or a structure you do not control'],
        ],
      },
      quiz: {
        q: 'A new nullable column has no default. Why might the rollout still be slow even if adding it was instant?',
        options: ['Filling it for every existing user requires touching every row', 'A nullable column automatically rejects all old rows', 'The database must resolve every foreign key on each profile read'],
        answer: 0,
        explain: 'The schema change permits a new value. A backfill actually writes it. If readers can handle missing values, you can schedule that work separately or leave old records unchanged.',
      },
      scene: {
        nodes: {
          rel: { kind: 'db', x: 4, y: 6, label: 'Relational', sub: 'XML, and JSON in some', tone: 'blue' },
          doc: { kind: 'doc', x: 24, y: 6, label: 'Document', sub: 'joins in some engines', tone: 'green' },
        },
        links: { a: { from: 'rel', to: 'doc', label: 'more alike', dash: true, heads: 'both' } },
        notes: [{ x: 4, y: 13, w: 28, text: 'Codd’s nonsimple domains: a nested relation inside a row.', tone: 'gray' }],
      },
    },
  ],
};

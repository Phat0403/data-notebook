// Chapter 4 · Encoding and Evolution — Avro: tag-free schema, writer's vs reader's schema, resolution, dynamic schemas, code generation (pp. 118–124, Figures 4-5, 4-6)

const avroSchema = {
  x: 0, y: 1, label: 'Avro IDL: record Person', dir: 'col', cw: 24, tone: 'teal',
  cells: ['string userName', 'union { null, long } favoriteNumber = null', 'array<string> interests'],
};

export default {
  id: 'c4-avro',
  chapter: 4,
  order: 4,
  title: 'Avro: No Tags, Just a Schema',
  summary: 'Avro drops tag numbers entirely — the writer’s and reader’s schemas only need to be compatible, matched up by field name at read time.',
  minutes: 14,
  level: 'intermediate',
  pages: '118–124',
  covers: ['Avro'],
  legend: ['write', 'read'],
  metrics: [
    { id: 'bytes', label: 'Record size, best so far', icon: 'Binary', unit: 'B' },
    { id: 'fields', label: 'Schema fields', icon: 'ListTree' },
  ],
  goals: [
    { text: 'Avro drops field tags, shrinking Example 4-1 to 32 bytes', step: 1 },
    { text: 'The writer’s schema vs. the reader’s schema', step: 3 },
    { text: 'How schema resolution matches fields by name', step: 4 },
    { text: 'The 3 ways a reader learns the writer’s schema', step: 6 },
    { text: 'Why dynamically generated schemas favor Avro over Thrift/Protobuf', step: 7 },
  ],
  steps: [
    {
      short: 'No tags',
      tag: 'setup',
      title: 'Avro: a schema with no tag numbers at all',
      body: [
        '<span class="term">Apache Avro</span> started in 2009 inside Hadoop, when Thrift turned out not to fit Hadoop’s needs. It has two schema notations: <b>Avro IDL</b>, meant for humans, and an equivalent JSON form, meant for machines.',
        'Look closely at the IDL for Example 4-1’s record: unlike Thrift or Protobuf, there are no numbers 1, 2, 3 anywhere. The writer’s schema above has 3 fields, the same 3 we’ve encoded before — Protocol Buffers’ 33 bytes is still the record to beat.',
      ],
      metrics: { bytes: 33, fields: 3 },
      scene: { groups: { av: avroSchema } },
    },
    {
      short: 'Just 32 bytes',
      tag: 'case',
      title: 'The most compact encoding yet: 32 bytes',
      body: [
        'Encoded with this schema, Example 4-1 takes just <b>32 bytes</b> — smaller than Protobuf’s 33. The byte stream has <i>no</i> field markers or type tags whatsoever: just the values, concatenated in schema order. A string is a length prefix plus UTF-8 bytes; an integer is a variable-length encoding like Thrift CompactProtocol’s.',
        'To parse it, you walk the schema’s fields in order and use the schema to know each value’s type. There is nothing in the bytes to tell you a value is a string rather than, say, an integer.',
      ],
      metrics: { bytes: 32, fields: 3 },
      good: ['bytes'],
      scene: {
        groups: {
          av: {
            x: 0, y: 0, label: 'Avro breakdown', dir: 'col', cw: 24, tone: 'amber',
            cells: [
              '0c → len 6 → "Martin"',
              '02 → union branch 1 (long, not null)',
              'f2 14 → varint = 1337',
              '04 → 2 array items follow',
              '16 → len 11 → "daydreaming"',
              '0e → len 7 → "hacking"',
              '00 → end of array',
            ],
          },
        },
        notes: [{ x: 0, y: 12, w: 26, text: 'Decoding only works if the reader walks the fields in exactly the schema’s order.', tone: 'amber' }],
      },
    },
    {
      short: 'Two schemas',
      tag: 'insight',
      title: 'The writer’s schema and the reader’s schema',
      body: [
        'When an application <b>encodes</b> data, it uses whatever schema version it has compiled in — the <span class="term">writer’s schema</span>. When another application later <b>decodes</b> that data, it is relying on its own version — the <span class="term">reader’s schema</span>.',
        'The key idea: these two schemas <b>don’t need to be identical</b>, only compatible. Avro resolves the difference at decode time by comparing the two schemas side by side.',
      ],
      metrics: { bytes: 32, fields: 3 },
      scene: {
        nodes: {
          w: { kind: 'app', x: 0, y: 5, label: 'Writer', sub: 'writer’s schema' },
          bytes: { kind: 'file', x: 16, y: 5, label: '32 bytes', sub: 'no field info' },
          r: { kind: 'app', x: 32, y: 5, label: 'Reader', sub: 'reader’s schema', tone: 'green' },
        },
        links: { a: { from: 'w', to: 'bytes' }, b: { from: 'bytes', to: 'r' } },
        flows: [{ link: 'a', kind: 'write', rate: 0.7 }, { link: 'b', kind: 'read', rate: 0.7 }],
      },
    },
    {
      short: 'Resolution',
      tag: 'technique',
      title: 'Schema resolution: matched up by name',
      body: [
        'Fields are matched by <b>name</b>, not position or tag, so the two schemas can even list fields in a different order. A field present only in the writer’s schema is <b>ignored</b>. A field present only in the reader’s schema is filled in with the <b>default value</b> declared in that schema (Figure 4-6 in the book).',
      ],
      metrics: { bytes: 32, fields: 4 },
      scene: {
        groups: {
          writer: { x: 0, y: 1, label: 'writer’s schema', dir: 'col', cw: 18, tone: 'blue', cells: ['userName: string', 'favoriteNumber: union{null,long}', 'interests: array<string>'] },
          reader: { x: 22, y: 1, label: 'reader’s schema', dir: 'col', cw: 18, tone: 'green', cells: ['userName: string', 'favoriteNumber: union{null,int}', { t: 'photoURL: string', mark: 'new', sub: 'filled with default' }, 'interests: array<string>'] },
        },
        notes: [{ x: 0, y: 11, w: 40, text: '“interests” matches by name even though it sits in a different position in each schema.', tone: 'teal' }],
      },
    },
    {
      short: 'Evolution rules',
      tag: 'technique',
      title: 'Compatibility rule: only add/remove fields with defaults',
      body: [
        'Backward and forward compatibility both reduce to one rule: you may add or remove a field only if it has a <b>default value</b>. Add a defaulted field, and old readers of new data just get the default. Remove a defaulted field, and new readers of old data also get the default.',
        'Avro has no built-in “nullable” — to allow <code>null</code> you must declare a <b>union type</b>, e.g. <code>union { null, long, string }</code>, and <code>null</code> can only be a default if it’s one of the union’s branches. That is more verbose than “everything nullable”, but it is explicit about what can be null. Renaming a field is possible via <b>aliases</b> in the reader’s schema — backward compatible, but not forward compatible — and adding a union branch is likewise backward but not forward compatible.',
      ],
      metrics: { bytes: 32, fields: 4 },
      scene: {
        groups: {
          add: { x: 0, y: 1, label: 'add field with default', dir: 'col', cw: 20, tone: 'green', cells: ['old writer → new reader: default fills gap ✓', 'new writer → old reader: field ignored ✓'] },
          rm: { x: 22, y: 1, label: 'remove field with default', dir: 'col', cw: 20, tone: 'amber', cells: ['old writer → new reader: field ignored ✓', 'new writer → old reader: default fills gap ✓'] },
        },
      },
    },
    {
      short: 'Who has it?',
      tag: 'problem',
      title: 'But how does the reader know the writer’s schema?',
      body: [
        'We can’t ship the whole schema with every tiny record — it would dwarf the 32 bytes of actual data. Avro handles this differently depending on context:',
        '<b>Large file of many records</b> (its original Hadoop use case): write the schema <i>once</i>, at the start of an Avro <span class="term">object container file</span>. <b>Database with individually written records</b>: store a version number in each record, and keep a schema registry keyed by version (this is how LinkedIn’s Espresso works). <b>Network connection</b>: negotiate the schema once at connection setup, then reuse it for the connection’s lifetime (the Avro RPC protocol does this).',
      ],
      metrics: { bytes: 32, fields: 4 },
      scene: {
        nodes: {
          f: { kind: 'file', x: 0, y: 1, label: 'object container file', sub: 'schema once, up front' },
          db: { kind: 'db', x: 15, y: 1, label: 'database row', sub: 'version number + registry' },
          net: { kind: 'network', x: 30, y: 1, label: 'RPC connection', sub: 'negotiated once' },
        },
      },
    },
    {
      short: 'Dynamic schemas',
      tag: 'technique',
      title: 'Friendlier to dynamically generated schemas',
      body: [
        'Because Avro’s schema has no tag numbers, it is far easier to <b>generate automatically</b>. Example: dump a relational table to Avro by turning each column into a field — the field name <i>is</i> the column name, no manual numbering required. If the table later gains or loses a column, you just regenerate the schema and export again; readers match the new writer’s schema to their own reader’s schema by name.',
        'With Thrift or Protobuf, someone would have to <b>hand-assign tag numbers</b> to each column every time the table schema changes, carefully avoiding tags used before — a manual, error-prone step that was never a design goal for either format.',
      ],
      metrics: { bytes: 32, fields: 4 },
      scene: {
        nodes: {
          table: { kind: 'table', x: 0, y: 4, label: 'orders table', sub: 'id, total, +coupon' },
          gen: { kind: 'worker', x: 15, y: 4, label: 'schema generator' },
          avro: { kind: 'file', x: 30, y: 4, label: 'Avro schema', sub: 'field names only', tone: 'green' },
        },
        links: { a: { from: 'table', to: 'gen' }, b: { from: 'gen', to: 'avro' } },
        flows: [{ link: 'b', kind: 'write', rate: 0.7 }],
      },
    },
    {
      short: 'Code or not',
      tag: 'tradeoff',
      title: 'Code generation is optional, not required',
      body: [
        'Thrift and Protobuf lean on code generation: useful in statically typed languages (Java, C++, C#) for efficient structures, compile-time type checking and IDE autocomplete. In dynamically typed languages (JavaScript, Ruby, Python) that benefit mostly disappears, and generation is often seen as an unwanted build step — especially awkward for a dynamically <i>generated</i> schema.',
        'Avro supports codegen for static languages but works perfectly well without it: an object container file is <b>self-describing</b> — open it like a JSON file and read the data straight away. That is especially handy for dynamically typed tools like Apache Pig, which can analyze Avro files without any schema setup at all.',
      ],
      metrics: { bytes: 32, fields: 4 },
      scene: {
        nodes: {
          java: { kind: 'app', x: 0, y: 4, label: 'Java', sub: 'codegen → classes' },
          pig: { kind: 'worker', x: 20, y: 4, label: 'Apache Pig', sub: 'reads directly, no codegen', tone: 'green' },
        },
        groups: { f: { x: 0, y: 10, label: 'object container file', cells: ['schema', 'record', 'record', '…'], tone: 'teal' } },
        links: { a: { from: 'f', to: 'java' }, b: { from: 'f', to: 'pig' } },
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: compatibility by name, not number',
      body: [
        'Avro trades tag numbers for schema resolution by field name, achieving the most compact of the encodings seen so far and a natural fit for schemas generated from other schemas (like database tables).',
      ],
      compare: {
        head: ['', 'Thrift / Protobuf', 'Avro'],
        rows: [
          ['Field identified by', 'tag number', 'name, at resolution time'],
          ['Add/remove rule', 'new tag; optional/default', 'default value required'],
          ['Dynamically generated schema', 'manual tag bookkeeping', 'automatic, matched by name'],
          ['Example 4-1 size', '33 B (Protobuf)', '32 B'],
        ],
      },
      quiz: {
        q: 'A writer’s schema has fields in order [interests, userName, favoriteNumber]; the reader’s schema has [userName, favoriteNumber, interests]. What happens when the reader decodes a record?',
        options: ['Avro matches fields by name, so it decodes correctly despite the different order', 'Decoding fails because Avro requires identical field order', 'The reader silently gets userName and interests swapped'],
        answer: 0,
        explain: 'Avro’s schema resolution compares writer and reader schemas by field name, not position, so differently ordered fields still decode correctly.',
      },
      metrics: { bytes: 32, fields: 4 },
      scene: { groups: { av: avroSchema } },
    },
  ],
};

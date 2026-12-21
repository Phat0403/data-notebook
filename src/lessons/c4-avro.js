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
        'How can a decoder find the second field if there are no field tags? <span class="term">Apache Avro</span> uses the writer’s schema as a map of the bytes.',
        'The diagram shows a three-field record. Avro IDL is a human-readable notation; the JSON schema describes the same layout for tools. Unlike Thrift and Protobuf, Avro does not require assigning a number to each field.',
      ],
      metrics: { bytes: 33, fields: 3 },
      scene: { groups: { av: avroSchema } },
    },
    {
      short: 'Just 32 bytes',
      tag: 'case',
      title: 'The most compact encoding yet: 32 bytes',
      body: [
        'With this schema, Example 4-1 is <b>32 bytes</b>. That is one byte smaller than Protobuf. The bytes have no field markers and no type tags. The values are written one after another, in schema order.',
        'A string is a length prefix plus UTF-8 bytes. An integer uses the same variable-length encoding as Thrift CompactProtocol. To parse the bytes, you walk the schema’s fields in order and take each type from the schema. Nothing in the bytes says that a value is a string rather than an integer.',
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
        notes: [{ x: 0, y: 12, w: 26, text: 'No field names in the bytes. You need the writer’s schema to know what each value is.', tone: 'amber' }],
      },
    },
    {
      short: 'Two schemas',
      tag: 'insight',
      title: 'The writer’s schema and the reader’s schema',
      body: [
        'When an application <b>encodes</b> data, it uses the schema it was built with. That is the <span class="term">writer’s schema</span>. When another application <b>decodes</b> the data, it expects its own schema. That is the <span class="term">reader’s schema</span>.',
        'The two schemas do not have to be the same. They only have to be compatible. At read time, Avro looks at them side by side and translates the writer’s data into the reader’s schema.',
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
        'Decode in the <b>writer’s order</b>, then match fields to the reader by <b>name</b>. Reordering fields in the reader does not rearrange the bytes.',
        'In Figure 4-6, the reader ignores <code>photoURL</code>. It needs <code>userID</code>, which the writer lacks, so the reader must supply a default.',
        'Check the types too. The early-release figure shows a writer’s <code>long</code> facing a reader’s <code>int</code>. Avro cannot narrow that branch, even if the value is small. A <code>null</code> branch shared by both schemas can still match.',
      ],
      metrics: { bytes: 32, fields: 4 },
      scene: {
        groups: {
          writer: { x: 0, y: 1, label: 'writer’s schema', dir: 'col', cw: 18, tone: 'blue', cells: ['string userName', 'union {null, long} favoriteNumber', 'array<string> interests', { t: 'string photoURL', sub: 'reader has no match: ignored' }] },
          reader: { x: 22, y: 1, label: 'reader’s schema', dir: 'col', cw: 18, tone: 'green', cells: [{ t: 'long userID (needs default)', mark: 'new' }, { t: 'union {null, int} favoriteNumber', tone: 'red' }, 'string userName', 'array<string> interests'] },
        },
        notes: [{ x: 0, y: 12, w: 40, text: 'Names match across positions. A long value cannot be read as int.', tone: 'teal' }],
      },
    },
    {
      short: 'Evolution rules',
      tag: 'technique',
      title: 'Compatibility rule: only add/remove fields with defaults',
      body: [
        'For compatibility <b>in both directions</b>, give a new field a default. An old reader ignores the new field (forward compatibility). A new reader uses its default when reading old records (backward compatibility).',
        'Remove a field and the roles reverse. An old reader needs its own default if the new writer omits the field. A default fills a missing field during reading; it does not make the writer free to skip encoding a field in its schema.',
        'A nullable field can use a union of null and another type. Under the rules in this edition, put null first for a null default. A new reader can use an alias for an old field name; old readers cannot anticipate that rename.',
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
        'Attaching a full schema to every 32-byte record would often cost more than the data itself. Where the reader finds it depends on the context.',
        'A large file of many records, Avro’s original Hadoop use, writes that schema once at the start of an <span class="term">object container file</span>. A database row can carry a version number instead, and the database keeps each version of the schema. Espresso does this. The version can be a counter or a hash of the schema.',
        'On a two-way network connection the two processes negotiate the schema at setup and keep it for the life of the connection. Avro RPC works that way.',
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
        'Avro’s schema has no tag numbers, so it is easier to <b>generate</b>. Dump a relational table by turning each column into a field. The field name is the column name. You do not assign numbers by hand.',
        'If the table later gains or loses a column, generate the schema again and export again. Readers match the new writer’s schema to their own schema by field name.',
        'With Thrift or Protobuf, field tags would likely be assigned <b>by hand</b> each time a column is added or removed. A generator could do it only if it never reused an old tag. Dynamic schemas were a design goal for Avro, not for those two.',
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
        'Thrift and Protobuf rely on generated code. In Java, C++, and C# that gives you efficient structures, compile-time checks, and autocomplete. JavaScript, Ruby, and Python have no compile-time checker to satisfy. Generating code is often an unwanted build step, especially when the schema itself was generated.',
        'Avro can generate code for static languages. It also works with none. An object container file includes the writer’s schema, so it is <b>self-describing</b>. You open it the way you open JSON. Apache Pig can analyze those files without a separate schema setup.',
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

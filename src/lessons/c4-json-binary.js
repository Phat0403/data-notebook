// Chapter 4 · Encoding and Evolution — JSON, XML, CSV and their binary variants; Example 4-1 in MessagePack (pp. 109–112, Figure 4-1)

const exampleRecord = {
  x: 0, y: 1, label: 'Example 4-1', dir: 'col', cw: 15, tone: 'green',
  cells: ['userName: "Martin"', 'favoriteNumber: 1337', 'interests: ["daydreaming","hacking"]'],
};

export default {
  id: 'c4-json-binary',
  chapter: 4,
  order: 2,
  title: 'JSON, XML, CSV — and Shrinking Them',
  summary: 'Standardized textual formats are convenient but loose with types; binary variants like MessagePack trim bytes without fixing the underlying looseness.',
  minutes: 12,
  level: 'beginner',
  pages: '109–112',
  covers: ['JSON, XML and binary variants'],
  legend: ['write'],
  metrics: [
    { id: 'size', label: 'Example 4-1 encoded', icon: 'Binary', unit: 'B' },
  ],
  goals: [
    { text: 'Why JSON/XML/CSV won over language-specific formats', step: 1 },
    { text: 'The number-precision trap (Twitter’s 64-bit tweet IDs)', step: 2 },
    { text: 'Binary strings, optional schemas, and CSV’s vagueness', step: 3 },
    { text: 'Why these formats persist anyway for cross-org data exchange', step: 4 },
    { text: 'Binary JSON/XML variants, and MessagePack byte-by-byte', step: 6 },
  ],
  steps: [
    {
      short: 'Standardize',
      tag: 'setup',
      title: 'Moving to standardized, cross-language encodings',
      body: [
        'A Python service exports orders for a browser and a spreadsheet. Both can read text. Does that mean they will agree on the same order ID?',
        '<span class="term">JSON</span> and <span class="term">XML</span> can express nested structures. <span class="term">CSV</span> suits rows and columns. All three still need agreement about the meaning of each field.',
      ],
      metrics: { size: 81 },
      scene: {
        nodes: {
          java: { kind: 'app', x: 0, y: 4, label: 'Java app' },
          py: { kind: 'app', x: 0, y: 12, label: 'Python app' },
          hub: { kind: 'doc', x: 16, y: 8, label: 'JSON / XML / CSV', sub: 'language-independent', tone: 'green' },
          go: { kind: 'app', x: 32, y: 4, label: 'Go service' },
          rb: { kind: 'app', x: 32, y: 12, label: 'Ruby script' },
        },
        links: { a: { from: 'java', to: 'hub' }, b: { from: 'py', to: 'hub' }, c: { from: 'hub', to: 'go' }, d: { from: 'hub', to: 'rb' } },
        flows: [{ link: 'a', kind: 'write', rate: 0.6 }, { link: 'c', kind: 'write', rate: 0.6 }],
      },
    },
    {
      short: 'Number trap',
      tag: 'problem',
      title: 'Numbers are ambiguous',
      body: [
        'XML and CSV need a convention or schema to distinguish digits from a number. JSON distinguishes strings from numbers, but does not specify how precisely a reader must store a number.',
        'JavaScript’s standard JSON parser represents numbers as double-precision <code>Number</code> values. Above 2⁵³, not every integer is representable. For example, 9007199254740993 rounds to 9007199254740992.',
        'For an opaque ID, send the digits as text. Converting an already rounded number to a string or BigInt cannot recover the missing digit.',
      ],
      callout: { kind: 'book', text: 'The Twitter API in Chapter 4 sent the ID as both a number and a decimal string. The string preserves the original digits.' },
      metrics: { size: 81 },
      scene: {
        groups: {
          tweet: { x: 0, y: 2, label: 'Twitter API response', dir: 'col', cw: 22, tone: 'blue', cells: ['"id": a 64-bit integer above 2⁵³', { t: '"id_str": the same digits as text', mark: 'new', sub: 'exact value for JavaScript' }] },
        },
        nodes: { js: { kind: 'app', x: 25, y: 5, label: 'JS client', sub: 'double-precision', state: 'hot' } },
        links: { r: { from: 'tweet', to: 'js' } },
      },
    },
    {
      short: 'More gaps',
      tag: 'problem',
      title: 'Binary strings, optional schemas, vague CSV',
      body: [
        'JSON and XML handle Unicode text well. They have <b>no binary string</b> type. People encode those bytes as Base64 text. A schema then has to say that the text is Base64. It works, but it is a hack.',
        'XML and JSON have optional schema languages. Those languages are powerful and hard. Many JSON tools skip them. <span class="term">CSV</span> has no schema. The application decides what each row and column means. Escaping for a comma or a newline inside a value is specified, but not every parser gets it right.',
      ],
      metrics: { size: 81 },
      scene: {
        groups: {
          csv: { x: 0, y: 2, label: 'orders.csv', cells: ['id,name,note', '1,Ann,"hi, there"', '2,Bo,plain'], tone: 'orange' },
        },
        nodes: {
          q: { kind: 'bug', x: 24, y: 5, label: 'Comma inside a field?', sub: 'parser-dependent', tone: 'red' },
        },
        links: { l: { from: 'csv', to: 'q' } },
      },
    },
    {
      short: 'Good enough',
      tag: 'insight',
      title: 'Flawed, but good enough to stay popular',
      body: [
        'JSON, XML, and CSV are still good enough for a lot of work. They are especially common when one organization sends data to another. People only have to agree on the format. Agreeing at all is the hard part.',
      ],
      metrics: { size: 81 },
      scene: {
        zones: [{ x: 0, y: 0, w: 16, h: 14, label: 'Org A' }, { x: 20, y: 0, w: 16, h: 14, label: 'Org B' }],
        nodes: {
          a: { kind: 'server', x: 6, y: 6, label: 'Billing system' },
          b: { kind: 'server', x: 26, y: 6, label: 'Partner system' },
        },
        links: { x: { from: 'a', to: 'b', label: 'agreed format' } },
        flows: [{ link: 'x', kind: 'write', rate: 0.6 }],
      },
    },
    {
      short: 'Go binary',
      tag: 'technique',
      title: 'For internal use, trade readability for size',
      body: [
        'Inside one organization you are freer to pick a format. It can be more compact or faster to parse. On a small dataset the gain is tiny. At terabytes, the format matters.',
        'That produced many binary encodings for JSON: <span class="term">MessagePack</span>, BSON, BJSON, UBJSON, BISON, and Smile. XML has WBXML and Fast Infoset. None is as widely used as textual JSON or XML.',
        'Some of them add types, such as a real integer or a binary string. They still use the JSON or XML data model. With no schema, they still write every field name into the record.',
      ],
      metrics: { size: 81 },
      scene: {
        groups: { rec: exampleRecord },
        nodes: {
          mp: { kind: 'worker', x: 24, y: 1, label: 'MessagePack', size: 'sm' },
          bson: { kind: 'worker', x: 24, y: 6, label: 'BSON / Smile / …', size: 'sm' },
          wbxml: { kind: 'worker', x: 24, y: 11, label: 'WBXML', size: 'sm' },
        },
        links: { a: { from: 'rec', to: 'mp' }, b: { from: 'rec', to: 'bson' }, c: { from: 'rec', to: 'wbxml' } },
      },
    },
    {
      short: 'Byte by byte',
      tag: 'case',
      title: 'MessagePack, byte by byte',
      body: [
        'MessagePack encodes Example 4-1 like this. The byte <code>0x83</code> means an object with 3 fields. The top nibble is the object type. The bottom nibble is the count. <code>0xa8</code> means a string of length 8, and the next 8 bytes are <code>userName</code>.',
        'The length says where the string ends. There is no end marker and no escaping. The rest of the record is the same idea: a type and a length, then the raw bytes.',
      ],
      metrics: { size: 66 },
      good: ['size'],
      scene: {
        groups: {
          mp: {
            x: 0, y: 0, label: 'MessagePack breakdown', dir: 'col', tone: 'amber',
            cells: [
              '83 → object, 3 fields',
              'a8 → string len 8: "userName"',
              'a6 → string len 6: "Martin"',
              'ae → string len 14: "favoriteNumber"',
              'cd 05 39 → uint16 = 1337',
              'a9 → string len 9: "interests"',
              '92 → array, 2 items',
              'ab → string len 11: "daydreaming"',
              'a7 → string len 7: "hacking"',
            ],
          },
        },
      },
    },
    {
      short: 'Barely smaller',
      tag: 'tradeoff',
      title: 'Only a modest win — for now',
      body: [
        'MessagePack is <b>66 bytes</b>. Textual JSON for the same record, with whitespace removed, is <b>81 bytes</b>. The other binary JSON formats are similar. It is not clear that the small saving is worth losing a format a person can read. A faster parse may come with it.',
        'Field names are still written out in full, so these formats can only shrink so far. Later lessons use a schema instead. The same record then fits in 32 bytes.',
      ],
      metrics: { size: 66 },
      scene: {
        groups: {
          cmp: {
            x: 0, y: 2, label: 'Same record, different encodings', dir: 'col', cw: 16,
            cells: [
              { t: 'Textual JSON — 81 B', tone: 'gray' },
              { t: 'MessagePack — 66 B', tone: 'amber' },
              { t: 'Schema-based binary — 32 B', mark: 'ghost', sub: 'coming up next' },
            ],
          },
        },
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: convenient, but loose',
      body: [
        'JSON, XML, and CSV are widely supported. They are good enough to send data between organizations. They are vague about numbers and binary data, and uneven about schemas. MessagePack saves a few bytes. It still writes the field names, so it does not fix those gaps.',
      ],
      compare: {
        head: ['Format', 'Schema', 'Binary strings', 'Size (Example 4-1)'],
        rows: [
          ['Textual JSON', 'optional, complex', 'Base64 hack', '81 B'],
          ['CSV', 'none', 'no', '— (row/column only)'],
          ['MessagePack', 'none (field names inline)', 'some binary-JSON variants add them', '66 B'],
        ],
      },
      quiz: {
        q: 'Why does MessagePack still have to include the string "favoriteNumber" in the encoded bytes?',
        options: ['Because it has no schema to say what each field is called', 'Because MessagePack only supports strings, not numbers', 'Because JSON requires alphabetical field ordering'],
        answer: 0,
        explain: 'MessagePack (like other binary-JSON variants) keeps the JSON data model unchanged and doesn’t prescribe a schema, so field names must be written into every record.',
      },
      metrics: { size: 66 },
      scene: {
        groups: { rec: exampleRecord },
        nodes: { mp: { kind: 'worker', x: 24, y: 4, label: 'MessagePack', sub: '66 bytes', tone: 'amber' } },
        links: { a: { from: 'rec', to: 'mp' } },
        flows: [{ link: 'a', kind: 'write', rate: 0.6 }],
      },
    },
  ],
};

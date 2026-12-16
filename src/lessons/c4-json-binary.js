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
        'JSON and <span class="term">XML</span> are the obvious contenders once you want more than one programming language to read your data. JSON’s popularity rides on built-in browser support (it is a subset of JavaScript) and its relative simplicity versus XML, which is often criticised as verbose and overly complex.',
        '<span class="term">CSV</span> is another popular, less powerful, language-independent format. All three are textual, and thus somewhat human-readable — though their syntax is a popular topic of debate.',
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
        'XML and CSV cannot distinguish a number from a string that happens to look like one, except via an external schema. JSON distinguishes strings from numbers, but not integers from floats, and specifies no precision.',
        'Integers above <b>2⁵³</b> cannot be represented exactly in an IEEE 754 double — the type JavaScript uses for all numbers. <span class="term">Twitter</span>’s 64-bit tweet IDs exceed that, so its API sends each ID <i>twice</i>: once as a JSON number, once as a decimal string, purely to dodge JavaScript’s rounding.',
      ],
      callout: { kind: 'book', text: 'A 64-bit tweet ID parsed as a JS double silently loses precision — the string duplicate is the workaround.' },
      metrics: { size: 81 },
      scene: {
        groups: {
          tweet: { x: 0, y: 2, label: 'Twitter API response', dir: 'col', cw: 20, tone: 'blue', cells: ['"id": 905832463, …', { t: '"id_str": "905832463…"', mark: 'new', sub: 'escape hatch for JS' }] },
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
        'JSON and XML handle Unicode text well but have <b>no binary string</b> type. People work around this by Base64-encoding binary data as text — a schema then has to say “interpret this as Base64”. It works, but it is hacky.',
        'Both XML and JSON have optional schema languages, powerful but complex; many JSON tools skip schemas entirely. <span class="term">CSV</span> has no schema at all — row/column meaning is up to the application, and its escaping rules (what if a value contains a comma or newline?) are formally specified but not always correctly implemented.',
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
        'Despite these flaws, JSON, XML and CSV are good enough for many purposes — especially as <b>data interchange formats</b> between organizations. When people just need to agree on a format, the difficulty of getting different organizations to agree on <i>anything</i> outweighs most other concerns.',
      ],
      metrics: { size: 81 },
      scene: {
        zones: [{ x: 0, y: 0, w: 16, h: 14, label: 'Org A' }, { x: 20, y: 0, w: 16, h: 14, label: 'Org B' }],
        nodes: {
          a: { kind: 'server', x: 6, y: 6, label: 'Billing system' },
          b: { kind: 'server', x: 26, y: 6, label: 'Partner system' },
        },
        links: { x: { from: 'a', to: 'b', label: 'agreed JSON schema' } },
        flows: [{ link: 'x', kind: 'write', rate: 0.6 }],
      },
    },
    {
      short: 'Go binary',
      tag: 'technique',
      title: 'For internal use, trade readability for size',
      body: [
        'Inside one organization there is less pressure to use a lowest-common-denominator format: you can pick something more compact or faster to parse. The gain is negligible on small data, but matters once you reach terabytes.',
        'This spawned a profusion of binary encodings for JSON — <span class="term">MessagePack</span>, BSON, BJSON, UBJSON, BISON, Smile — and for XML (WBXML, Fast Infoset). None reached the adoption of plain JSON/XML. They add datatypes (e.g. integer vs. float, binary strings) but keep the same data model and, crucially, still have to embed every field name, since there is no schema.',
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
        'Encoding Example 4-1 with MessagePack: <code>0x83</code> says “object, 3 fields” (top nibble 0x8 = object, bottom nibble 3 = count). <code>0xa8</code> says “string, length 8”, followed by the 8 ASCII bytes of <code>userName</code>. No escaping and no end marker are needed — the length prefix already tells the parser where the string ends.',
        'The rest follows the same pattern: a type+length marker, then raw bytes.',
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
        'The MessagePack encoding is <b>66 bytes</b>, barely less than the <b>81 bytes</b> of textual JSON with whitespace stripped. All the “binary JSON” variants are similar in this regard. It’s not clear whether that small space saving (and perhaps a parsing speedup) is worth losing human-readability.',
        'Because field names must still be spelled out in full, there is a ceiling on how much these formats can shrink. The next lessons show formats that break that ceiling by using a schema instead — down to just 32 bytes for the same record.',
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
        'JSON, XML and CSV are widely supported and good enough for cross-organization data interchange, but ambiguous about numbers and binary data, and inconsistent about schemas. Binary variants like MessagePack shave some bytes without fixing those gaps, because they still must embed field names.',
      ],
      compare: {
        head: ['Format', 'Schema', 'Binary strings', 'Size (Example 4-1)'],
        rows: [
          ['Textual JSON', 'optional, complex', 'Base64 hack', '81 B'],
          ['CSV', 'none', 'no', '— (row/column only)'],
          ['MessagePack', 'none (field names inline)', 'native', '66 B'],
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

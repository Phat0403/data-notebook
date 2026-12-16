// Chapter 4 · Encoding and Evolution — Thrift (BinaryProtocol, CompactProtocol) and Protocol Buffers; field tags, schema evolution, datatypes (pp. 112–118, Figures 4-2..4-4)

const thriftSchema = {
  x: 0, y: 1, label: 'Thrift IDL: struct Person', dir: 'col', cw: 20, tone: 'violet',
  cells: ['1: required string userName', '2: optional i64 favoriteNumber', '3: optional list<string> interests'],
};
const protoSchema = {
  x: 22, y: 1, label: 'Protobuf: message Person', dir: 'col', cw: 20, tone: 'teal',
  cells: ['required string user_name = 1', 'optional int64 favorite_number = 2', 'repeated string interests = 3'],
};

export default {
  id: 'c4-thrift-protobuf',
  chapter: 4,
  order: 3,
  title: 'Thrift and Protocol Buffers: Schemas and Tags',
  summary: 'Thrift and Protobuf trade field names for numeric tags and a schema, shrinking the same record to a third of its MessagePack size — and tags are what let schemas evolve safely.',
  minutes: 14,
  level: 'intermediate',
  pages: '112–118',
  covers: ['Thrift and Protocol Buffers'],
  legend: ['write'],
  metrics: [
    { id: 'bytes', label: 'Encoded size', icon: 'Binary', unit: 'B' },
    { id: 'tags', label: 'Field tags used', icon: 'Hash' },
  ],
  goals: [
    { text: 'Thrift and Protocol Buffers both require a schema + code generation', step: 1 },
    { text: 'BinaryProtocol vs. CompactProtocol vs. Protobuf byte sizes', step: 4 },
    { text: 'Field tags are what the encoding actually stores — not names', step: 5 },
    { text: 'Adding/removing fields safely: optional, default values, never reuse a tag', step: 6 },
    { text: 'Changing a datatype, and Protobuf’s repeated vs. Thrift’s list', step: 7 },
  ],
  steps: [
    {
      short: 'Two libraries',
      tag: 'setup',
      title: 'Same idea, two lineages',
      body: [
        '<span class="term">Apache Thrift</span> (Facebook) and <span class="term">Protocol Buffers</span> (Google) are binary encoding libraries built on the same principle; both went open source in 2007–08. Both <b>require a schema</b> for anything they encode, and both ship a code generator that turns a schema into classes in your target language.',
        'Their schema languages read almost the same for Example 4-1’s record.',
      ],
      metrics: { bytes: null, tags: null },
      scene: { groups: { th: thriftSchema, pb: protoSchema } },
    },
    {
      short: 'BinaryProtocol',
      tag: 'case',
      title: 'Thrift BinaryProtocol: 59 bytes',
      body: [
        'Confusingly, Thrift has two binary formats. BinaryProtocol encodes each field as a <b>type byte</b>, a <b>field tag</b> (the schema’s 1, 2, 3), and the value — with a length prefix for strings and lists, and a zero byte to mark the end of the struct.',
        'The crucial difference from MessagePack: there are no field <i>names</i> in the bytes at all, only numeric tags.',
      ],
      metrics: { bytes: 59, tags: 3 },
      scene: {
        groups: {
          bp: {
            x: 0, y: 0, label: 'Thrift BinaryProtocol breakdown', dir: 'col', cw: 24, tone: 'orange',
            cells: [
              '0b, tag=1 (type 11 string), len 6 → "Martin"',
              '0a, tag=2 (type 10 i64) → 1337',
              '0f, tag=3 (type 15 list), item type 11, 2 items',
              'len 11 → "daydreaming"',
              'len 7 → "hacking"',
              '00 → end of struct',
            ],
          },
        },
      },
    },
    {
      short: 'CompactProtocol',
      tag: 'case',
      title: 'Thrift CompactProtocol: 34 bytes',
      body: [
        'CompactProtocol is semantically identical but packs the field <b>type and tag into a single byte</b>, and uses <span class="term">variable-length integers</span>: the top bit of each byte says “more bytes follow”. So numbers from −64 to 63 fit in 1 byte, −8192 to 8191 in 2 bytes, and so on — 1337 needs only 2 bytes instead of BinaryProtocol’s fixed 8.',
      ],
      metrics: { bytes: 34, tags: 3 },
      scene: {
        groups: {
          cp: {
            x: 0, y: 0, label: 'Thrift CompactProtocol breakdown', dir: 'col', cw: 24, tone: 'orange',
            cells: [
              '18 → type 8 (string) | tag 1, len 6 → "Martin"',
              '16 f2 14 → type 6 (i64) | tag+=1, varint = 1337',
              '19 → type 9 (list) | tag+=1, item type 8, 2 items',
              '0b → len 11 → "daydreaming"',
              '07 → len 7 → "hacking"',
              '00 → end of struct',
            ],
          },
        },
        notes: [{ x: 0, y: 11, w: 26, text: 'Bit packing + varints: same meaning as BinaryProtocol in 34 bytes instead of 59.', tone: 'orange' }],
      },
    },
    {
      short: 'Protobuf',
      tag: 'case',
      title: 'Protocol Buffers: 33 bytes',
      body: [
        'Protocol Buffers has only one binary format. It bit-packs slightly differently from CompactProtocol but is otherwise very similar — same record, <b>33 bytes</b>.',
        'One subtlety: marking a field <code>required</code> vs. <code>optional</code> makes <i>no difference</i> to the bytes — the binary data never records whether a field was required. <code>required</code> only adds a runtime check that fails if the field is missing, which helps catch bugs.',
      ],
      metrics: { bytes: 33, tags: 3 },
      scene: {
        groups: {
          pbb: {
            x: 0, y: 0, label: 'Protocol Buffers breakdown', dir: 'col', cw: 24, tone: 'orange',
            cells: [
              '0a → tag 1, type 2 (string), len 6 → "Martin"',
              '10 b9 0a → tag 2, type 0 (varint) = 1337',
              '1a → tag 3, type 2 (string), len 11 → "daydreaming"',
              '1a → tag 3, type 2 (string), len 7 → "hacking"',
            ],
          },
        },
        notes: [{ x: 0, y: 6, w: 26, text: 'No list/array type: a repeated field just repeats the same tag — here, tag 3 appears twice.', tone: 'teal' }],
      },
    },
    {
      short: 'Tags, not names',
      tag: 'insight',
      title: 'Field tags are the real meaning',
      body: [
        'An encoded record is just the concatenation of its fields. Each field carries its <span class="term">tag number</span> (1, 2, 3 above) and a datatype annotation; a value that isn’t set is simply omitted. The datatype tells the parser how many bytes to skip for a field it doesn’t recognize.',
        'So: you can freely <b>rename</b> a field in the schema — the bytes never mention names — but you can <b>never change its tag</b>, because that would invalidate every record already written with the old tag.',
      ],
      metrics: { bytes: 33, tags: 3 },
      scene: {
        groups: {
          rec: { x: 0, y: 1, label: 'on the wire', dir: 'row', cw: 10, tone: 'violet', cells: ['tag 1: "Martin"', 'tag 2: 1337', 'tag 3: [...]'] },
        },
        nodes: {
          s1: { kind: 'app', x: 2, y: 9, label: 'schema v1', sub: 'userName' },
          s2: { kind: 'app', x: 16, y: 9, label: 'schema v2', sub: 'full_name', tone: 'green' },
        },
        links: { a: { from: 's1', to: 'rec.0', label: 'tag 1 unchanged' }, b: { from: 's2', to: 'rec.0', curve: 0.3 } },
      },
    },
    {
      short: 'Add / remove',
      tag: 'technique',
      title: 'Adding and removing fields safely',
      body: [
        'Add a field with a <b>new, unused tag number</b>. Old code reading data from new code just skips the unknown tag using its datatype — <span class="term">forward compatible</span>. New code reading data from old code sees the field missing — fine, <i>unless</i> you made it required, in which case the check fails. So every field added after initial deployment must be <b>optional</b> (or have a default).',
        'Removing a field mirrors this with the concerns reversed: you may only remove an <code>optional</code> field, and must <b>never reuse its tag number</b> — old data may still carry it, and new code must keep ignoring that tag.',
      ],
      metrics: { bytes: null, tags: 4 },
      scene: {
        groups: {
          v1: { x: 0, y: 1, label: 'v1 record', dir: 'col', cw: 16, tone: 'violet', cells: ['tag 1: userName', 'tag 2: favoriteNumber', 'tag 3: interests'] },
          v2: { x: 20, y: 1, label: 'v2 record', dir: 'col', cw: 16, tone: 'green', cells: ['tag 1: userName', 'tag 2: favoriteNumber', 'tag 3: interests', { t: 'tag 4: email (optional)', mark: 'new' }] },
        },
        notes: [{ x: 0, y: 8, w: 18, text: 'Tag 4 must be optional/default, or old writers would fail the required check.', tone: 'green' }],
      },
    },
    {
      short: 'Datatypes',
      tag: 'tradeoff',
      title: 'Changing a datatype — and repeated vs. list',
      body: [
        'Widening e.g. a 32-bit int to 64-bit: new code reading old data is fine (parser zero-fills); old code reading new data risks <b>truncation</b> if the value no longer fits in 32 bits.',
        'Protobuf has no array type — instead a <code>repeated</code> marker, encoded as the same tag appearing multiple times. That makes it safe to turn a single-valued <code>optional</code> field into <code>repeated</code>: new code reading old data sees a 0-or-1-element list; old code reading new data just sees the <i>last</i> element. Thrift has a dedicated, nested-list-capable <code>list</code> type instead — convenient, but it does not support that same single ↔ multi evolution.',
      ],
      metrics: { bytes: null, tags: 3 },
      scene: {
        nodes: {
          old32: { kind: 'app', x: 0, y: 4, label: 'old reader', sub: 'int32 field' },
          new64: { kind: 'app', x: 20, y: 4, label: 'new writer', sub: 'int64 field', tone: 'green' },
        },
        groups: {
          big: { x: 8, y: 10, label: 'value too big for 32 bits', cells: [{ t: 'truncated!', mark: 'dead', tone: 'red' }], tone: 'red' },
        },
        links: { r: { from: 'new64', to: 'old32', label: 'reads' }, t: { from: 'old32', to: 'big' } },
        flows: [{ link: 'r', kind: 'read', rate: 0.7 }],
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: tags beat names',
      body: [
        'Thrift and Protobuf both drop field names from the wire and rely on numeric tags plus a shared schema — far more compact than MessagePack. Evolution rules follow directly from how tags work: rename freely, never reuse or repurpose a tag, add/remove only optional fields.',
      ],
      compare: {
        head: ['Encoding', 'Size (Example 4-1)', 'Field identified by'],
        rows: [
          ['MessagePack (ch. 4 earlier)', '66 B', 'field name string'],
          ['Thrift BinaryProtocol', '59 B', 'tag number'],
          ['Thrift CompactProtocol', '34 B', 'tag number (packed + varint)'],
          ['Protocol Buffers', '33 B', 'tag number (packed + varint)'],
        ],
      },
      quiz: {
        q: 'You remove an optional field with tag 4 from a Protobuf schema. Is it safe to later reuse tag 4 for a brand-new field?',
        options: ['No — old data may still contain tag 4 meaning the old field, so new code would misread it', 'Yes, as long as the new field has the same datatype', 'Yes, tags are only scoped to a single file version'],
        answer: 0,
        explain: 'Tag numbers are the only thing identifying a field in the encoded bytes. Reusing a retired tag means old records’ data gets reinterpreted under the new field’s meaning.',
      },
      metrics: { bytes: 33, tags: 3 },
      scene: { groups: { th: thriftSchema, pb: protoSchema } },
    },
  ],
};

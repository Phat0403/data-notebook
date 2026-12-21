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
  summary: 'Thrift and Protobuf trade field names for numeric tags and a schema. The same record drops from MessagePack’s 66 bytes to 33, and those tags are what let the schema evolve.',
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
        '<span class="term">Apache Thrift</span> came from Facebook. <span class="term">Protocol Buffers</span> came from Google. They are binary encodings built on the same idea, and both went open source in 2007–08.',
        'Both <b>require a schema</b> for anything they encode. Both generate classes from that schema in the languages you use.',
        'For Example 4-1, the two schema languages read almost the same.',
      ],
      metrics: { bytes: null, tags: null },
      scene: { groups: { th: thriftSchema, pb: protoSchema } },
    },
    {
      short: 'BinaryProtocol',
      tag: 'case',
      title: 'Thrift BinaryProtocol: 59 bytes',
      body: [
        'Thrift has two binary formats, which is easy to mix up. BinaryProtocol writes a <b>type byte</b>, then a <b>field tag</b> (1, 2, or 3), then the value. Strings and lists start with a length. A zero byte ends the struct.',
        'The big difference from MessagePack is that the bytes contain no field <i>names</i>. They contain only the numeric tags.',
      ],
      metrics: { bytes: 59, tags: 3 },
      scene: {
        groups: {
          bp: {
            x: 0, y: 0, label: 'Thrift BinaryProtocol breakdown', dir: 'col', cw: 24, tone: 'orange',
            cells: [
              '0b = type 11 (string), tag 1, len 6 → "Martin"',
              '0a = type 10 (i64), tag 2 → 1337, fixed 8 bytes',
              '0f = type 15 (list), tag 3, item type 11, 2 items',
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
        'CompactProtocol means the same thing as BinaryProtocol. It packs the field type and the tag into one byte. Integers are <span class="term">variable-length</span>. The top bit of each byte says that more bytes follow. Values from −64 to 63 fit in one byte. Values from −8192 to 8191 fit in two. 1337 takes two bytes here, and eight bytes in BinaryProtocol.',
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
        'Protocol Buffers has only one binary format. It packs bits a little differently from CompactProtocol. Otherwise it is the same idea. This record is <b>33 bytes</b>.',
        'Marking a field <code>required</code> or <code>optional</code> does not change the bytes. The bytes do not say that the field was required. <code>required</code> only adds a check at runtime. The check fails if the field is missing. That helps catch bugs.',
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
        notes: [{ x: 0, y: 11, w: 26, text: 'No list type. Tag 3 is written once per interests string.', tone: 'teal' }],
      },
    },
    {
      short: 'Tags, not names',
      tag: 'insight',
      title: 'Field tags are the real meaning',
      body: [
        'Suppose a profile written last year contains tag 1. The binary record does not spell out <code>userName</code>. The receiving schema maps that tag to the field. Wire type information tells the decoder how to skip an unknown field.',
        'Rename the field in code and keep tag 1: the binary mapping still works. Move it to tag 5 and old records no longer populate the intended field. Reusing 1 for a different meaning is worse: old data can look valid but mean the wrong thing.',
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
        'Add a field with a <b>new tag number</b> that nobody has used. Old code skips a tag it does not know. The datatype says how many bytes to skip. That is <span class="term">forward compatible</span>: old code reads data that new code wrote.',
        'New code finds the new field missing in old data. That is fine unless the field is required. The check then fails, because old code never wrote it. So a field added after the first deployment must be <b>optional</b>, or it must have a default. That keeps <span class="term">backward compatibility</span>: new code can read old data.',
        'Removing a field reverses those two concerns. You may remove only an <code>optional</code> field. You must <b>never reuse its tag</b>. Old data may still contain it, and new code must keep ignoring that tag.',
      ],
      metrics: { bytes: null, tags: 4 },
      scene: {
        groups: {
          v1: { x: 0, y: 1, label: 'v1 record', dir: 'col', cw: 16, tone: 'violet', cells: ['tag 1: userName', 'tag 2: favoriteNumber', 'tag 3: interests'] },
          v2: { x: 20, y: 1, label: 'v2 record', dir: 'col', cw: 16, tone: 'green', cells: ['tag 1: userName', 'tag 2: favoriteNumber', 'tag 3: interests', { t: 'tag 4: email (optional)', mark: 'new' }] },
        },
        notes: [{ x: 0, y: 10, w: 22, text: 'Tag 4 must be optional or have a default. A required check fails when new code reads old data.', tone: 'green' }],
      },
    },
    {
      short: 'Datatypes',
      tag: 'tradeoff',
      title: 'Changing a datatype — and repeated vs. list',
      body: [
        'In Protobuf, <code>int32</code> and <code>int64</code> share the varint wire type. A new 64-bit reader can handle old values. An old 32-bit reader can truncate a new value such as 5,000,000,000. Keep writes in range until all readers upgrade.',
        'For the non-packed string example, Protobuf can repeat the same tag. A new repeated-field reader sees zero or one values in an old record. An old singular reader sees only the last of several new strings. Parsing succeeds, but information can be lost.',
        'Do not generalize this to every field type. Thrift encodes a list as a separate type; a scalar and a list are not interchangeable.',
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
        'For Example 4-1, MessagePack uses 66 bytes. Replacing names with numeric tags helps Protobuf fit the record in 33 bytes and Thrift CompactProtocol in 34. These sizes depend on the record.',
        'You may rename a field. You may not change its tag or reuse a retired one. A field added after the first deployment must be optional or have a default, and you can remove only an optional field.',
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

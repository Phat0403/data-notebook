// Chapter 4 · Encoding and Evolution — evolvability, compatibility, rolling upgrades, language-specific formats (pp. 107–110)

const person = (x, y, extra = {}) => ({
  x, y, label: 'in-memory Person', dir: 'col', cw: 9, tone: 'blue',
  cells: ['userName → ptr', 'favoriteNumber: 1337', 'interests → ptr'], ...extra,
});

export default {
  id: 'c4-compat',
  chapter: 4,
  order: 1,
  title: 'Old and New Code, Side by Side',
  summary: 'Code changes gradually, so old and new formats are in use together. You need compatibility in both directions. Language-specific encodings do not give you that.',
  minutes: 11,
  level: 'beginner',
  pages: '107–110',
  covers: ['Language-specific formats'],
  legend: ['write', 'read', 'fail'],
  metrics: [
    { id: 'v1', label: 'Nodes on v1', icon: 'Server' },
    { id: 'v2', label: 'Nodes on v2', icon: 'Server' },
  ],
  goals: [
    { text: 'A feature change usually changes the data, and the code cannot all change at once', step: 1 },
    { text: 'Servers roll out a few nodes at a time, and clients update when the user decides', step: 2 },
    { text: 'Newer code reading old data, versus older code reading new data', step: 3 },
    { text: 'Turn in-memory objects into bytes, and turn those bytes back into objects', step: 5 },
    { text: 'Java Serializable, pickle, and Marshal lock you in, and they skip compatibility', step: 7 },
  ],
  steps: [
    {
      short: 'Change',
      tag: 'setup',
      title: 'Applications change, and their data changes with them',
      body: [
        'Your team adds a profile photo. New records have a <code>photoURL</code>, but millions of existing profiles do not. How can the app display both?',
        'A relational migration can add a nullable column. With <b>schema-on-read</b>, the reader handles different record shapes. Either way, someone must define what a missing photo means. That ability to adapt is <span class="term">evolvability</span>.',
      ],
      metrics: { v1: 3, v2: 0 },
      scene: {
        nodes: {
          app1: { kind: 'app', x: 0, y: 4, label: 'App v1', sub: 'writes 3 fields' },
          app2: { kind: 'app', x: 22, y: 4, label: 'App v2', sub: 'adds photoURL', tags: [{ text: 'new field', tone: 'green' }] },
        },
        groups: {
          rec1: { x: 6, y: 11, label: 'record (v1)', cells: ['userName', 'favoriteNumber', 'interests'], tone: 'blue' },
          rec2: { x: 6, y: 16, label: 'record (v2)', cells: ['userName', 'favoriteNumber', 'interests', { t: 'photoURL', mark: 'new', tone: 'green' }], tone: 'blue' },
        },
        links: { up: { from: 'app1', to: 'app2', label: 'new release', dash: true } },
      },
    },
    {
      short: 'Rolling upgrade',
      tag: 'problem',
      title: 'Code changes cannot happen instantaneously',
      body: [
        'Roll out v2 on a few servers, check errors, then update the rest. A <span class="term">rolling upgrade</span> can avoid downtime only if v1 and v2 can work together during the transition.',
        'A mobile client might stay on v1 for months. Finishing the server rollout does not mean every reader understands the new format.',
      ],
      callout: { kind: 'insight', text: 'Old and new code can be running at the same time. Old and new data formats can be in use at the same time.' },
      metrics: { v1: 2, v2: 1 },
      scene: {
        timeline: {
          w: 36, span: [0, 10], axis: 'deployment time →',
          lanes: [
            { id: 'n1', label: 'node 1', kind: 'server' },
            { id: 'n2', label: 'node 2', kind: 'server' },
            { id: 'n3', label: 'node 3', kind: 'server' },
            { id: 'ph', label: 'phone app', kind: 'phone' },
          ],
          items: [
            { bar: 'v1', lane: 'n1', t: 0, t2: 2 }, { bar: 'v2', lane: 'n1', t: 2, t2: 10, tone: 'green' },
            { bar: 'v1', lane: 'n2', t: 0, t2: 5 }, { bar: 'v2', lane: 'n2', t: 5, t2: 10, tone: 'green' },
            { bar: 'v1', lane: 'n3', t: 0, t2: 8 }, { bar: 'v2', lane: 'n3', t: 8, t2: 10, tone: 'green' },
            { bar: 'v1 — user never updates', lane: 'ph', t: 0, t2: 10 },
            { mark: 'mixed versions', t: 3.5 },
          ],
        },
      },
    },
    {
      short: 'Both directions',
      tag: 'technique',
      title: 'Compatibility in both directions',
      body: [
        '<span class="term">Backward compatibility</span>: a new reader understands old data. Can v2 show a v1 profile that has no photo?',
        '<span class="term">Forward compatibility</span>: an old reader understands new data. Can v1 still show the name when v2 adds a photo?',
        'Identify the writer and reader before naming the direction. A single rolling upgrade may need both.',
      ],
      metrics: { v1: 2, v2: 1 },
      scene: {
        nodes: {
          old: { kind: 'app', x: 0, y: 4, label: 'Old code', sub: 'v1' },
          neu: { kind: 'app', x: 30, y: 4, label: 'New code', sub: 'v2', tone: 'green' },
          dOld: { kind: 'doc', x: 10, y: 13, label: 'old data' },
          dNew: { kind: 'doc', x: 20, y: 13, label: 'new data', tone: 'green' },
        },
        links: {
          wo: { from: 'old', to: 'dOld' }, rn: { from: 'dOld', to: 'neu', label: 'backward', curve: 0.2 },
          wn: { from: 'neu', to: 'dNew' }, ro: { from: 'dNew', to: 'old', label: 'forward', curve: -0.2 },
        },
        flows: [{ link: 'rn', kind: 'read', rate: 1 }, { link: 'ro', kind: 'read', rate: 1 }],
      },
    },
    {
      short: 'Forward is hard',
      tag: 'insight',
      title: 'Forward compatibility is the trickier one',
      body: [
        'Backward compatibility is usually easy. You wrote the new code, so you know the old format. You can handle it on purpose. You can even keep the old code that reads it.',
        'Forward compatibility is harder. Old code has to ignore additions it has never seen. It must not crash on them.',
      ],
      metrics: { v1: 1, v2: 1 },
      scene: {
        nodes: {
          old: { kind: 'app', x: 0, y: 5, label: 'Old code', sub: 'knows 3 fields', state: 'focus' },
          neu: { kind: 'app', x: 30, y: 5, label: 'New code', tone: 'green' },
        },
        groups: {
          rec: { x: 7, y: 12, label: 'written by new code', cells: ['userName', 'favoriteNumber', 'interests', { t: 'photoURL', mark: 'ghost', tone: 'green', sub: 'must be ignored' }], tone: 'blue' },
        },
        links: { w: { from: 'neu', to: 'rec' }, r: { from: 'rec', to: 'old' } },
        flows: [{ link: 'w', kind: 'write', rate: 0.8 }, { link: 'r', kind: 'read', rate: 0.8 }],
      },
    },
    {
      short: 'Two forms',
      tag: 'technique',
      title: 'Objects in memory, bytes on the wire',
      body: [
        'In memory, data sits in objects, structs, lists, hash tables, and trees. Those structures are built for the CPU, and they are full of <b>pointers</b>. A pointer means nothing to another process.',
        'A file or a network send has to be a self-contained <b>sequence of bytes</b>. Memory into bytes is <span class="term">encoding</span> (also called serialization or marshalling). Bytes back into memory is <span class="term">decoding</span> (also called parsing, deserialization, or unmarshalling).',
      ],
      callout: { kind: 'book', text: 'This book says encoding, not serialization. Serialization also means something else for transactions (Chapter 7). Encoding is not encryption.' },
      metrics: { v1: null, v2: null },
      scene: {
        groups: {
          mem: person(0, 2),
          wire: { x: 20, y: 10, label: 'bytes on disk / network', cells: ['7b', '22', '75', '73', '65', '72', '…'], tone: 'gray' },
        },
        nodes: {
          enc: { kind: 'worker', x: 14, y: 4, label: 'encode', size: 'sm' },
          dec: { kind: 'worker', x: 14, y: 14, label: 'decode', size: 'sm' },
        },
        links: { a: { from: 'mem', to: 'enc' }, b: { from: 'enc', to: 'wire' }, c: { from: 'wire', to: 'dec' }, d: { from: 'dec', to: 'mem' } },
        flows: [{ link: 'b', kind: 'write', rate: 0.8 }, { link: 'c', kind: 'read', rate: 0.8 }],
      },
    },
    {
      short: 'Built-in formats',
      tag: 'technique',
      title: 'Language-specific formats are tempting',
      body: [
        'Many languages can encode their own objects. Java has <code>java.io.Serializable</code>. Ruby has <code>Marshal</code>. Python has <code>pickle</code>. Kryo is a third-party encoder for Java.',
        'They are convenient. You can save an in-memory object and restore it with almost no extra code.',
      ],
      metrics: { v1: null, v2: null },
      scene: {
        groups: { mem: person(0, 2) },
        nodes: {
          java: { kind: 'app', x: 18, y: 1, label: 'Serializable', sub: 'Java' },
          ruby: { kind: 'app', x: 18, y: 8, label: 'Marshal', sub: 'Ruby' },
          py: { kind: 'app', x: 18, y: 15, label: 'pickle', sub: 'Python' },
          blob: { kind: 'file', x: 30, y: 8, label: 'opaque bytes' },
        },
        links: { a: { from: 'java', to: 'blob' }, b: { from: 'ruby', to: 'blob' }, c: { from: 'py', to: 'blob' }, m: { from: 'mem', to: 'ruby' } },
        flows: [{ link: 'b', kind: 'write', rate: 0.8 }],
      },
    },
    {
      short: 'Deep problems',
      tag: 'problem',
      title: 'Four deep problems with built-in encodings',
      body: [
        '<b>Language lock-in.</b> Another language can barely read the bytes. You stay tied to your current language for a long time. You also have a hard time joining systems at other organizations.',
        '<b>Security.</b> Decoding has to be able to create arbitrary classes. If an attacker can make you decode their bytes, they can often run their code on your machine.',
        '<b>Versioning and efficiency are afterthoughts.</b> Forward and backward compatibility get neglected. Java’s built-in serialization is known for being slow and for bloated output.',
      ],
      callout: { kind: 'warn', text: 'Use your language’s built-in encoding only for very short-lived data.' },
      metrics: { v1: null, v2: null },
      scene: {
        nodes: {
          att: { kind: 'user', x: 0, y: 5, label: 'Attacker', tone: 'red' },
          srv: { kind: 'server', x: 14, y: 5, label: 'Java service', sub: 'readObject()', state: 'hot' },
          py: { kind: 'app', x: 30, y: 5, label: 'Python reader', state: 'down' },
        },
        links: { a: { from: 'att', to: 'srv', label: 'crafted bytes', tone: 'red' }, b: { from: 'srv', to: 'py', broken: true } },
        flows: [{ link: 'a', kind: 'fail', rate: 1 }],
        notes: [
          { x: 8, y: 11, w: 10, text: 'instantiates arbitrary classes → runs attacker’s code', tone: 'red' },
          { x: 24, y: 11, w: 10, text: 'cannot decode Java’s format at all', tone: 'amber' },
        ],
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: plan for coexistence',
      body: [
        'A rolling upgrade, and clients that update late, leave several versions of code and data live at once. The encoding has to be backward compatible and forward compatible. A language-specific format does not give you that.',
      ],
      compare: {
        head: ['', 'Who reads', 'Who wrote', 'Difficulty'],
        rows: [
          ['Backward compatibility', 'New code', 'Old code', 'Easy: new code knows old format'],
          ['Forward compatibility', 'Old code', 'New code', 'Harder: must ignore unknown additions'],
          ['Language-specific format', 'Same language only', '—', 'Insecure, unversioned, often slow'],
        ],
      },
      quiz: {
        q: 'During a rolling upgrade, a node still on v1 reads a record written by a v2 node. What property is needed?',
        options: ['Backward compatibility', 'Forward compatibility', 'Location transparency'],
        answer: 1,
        explain: 'Old code reading data written by newer code is forward compatibility — it must ignore fields it does not know.',
      },
      metrics: { v1: 1, v2: 2 },
      scene: {
        nodes: {
          n1: { kind: 'server', x: 0, y: 4, label: 'node 1', sub: 'v2', tone: 'green' },
          n2: { kind: 'server', x: 12, y: 4, label: 'node 2', sub: 'v2', tone: 'green' },
          n3: { kind: 'server', x: 24, y: 4, label: 'node 3', sub: 'v1' },
          db: { kind: 'db', x: 12, y: 14, label: 'shared data', sub: 'v1 + v2 records' },
        },
        links: { a: { from: 'n1', to: 'db' }, b: { from: 'n2', to: 'db' }, c: { from: 'db', to: 'n3' } },
        flows: [{ link: 'a', kind: 'write', rate: 0.7 }, { link: 'c', kind: 'read', rate: 0.9 }],
      },
    },
  ],
};

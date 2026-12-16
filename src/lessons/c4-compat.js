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
  summary: 'Code changes gradually, so old and new data formats coexist. That demands compatibility in both directions — and rules out language-specific encodings.',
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
    { text: 'Why data formats change, and why code cannot change all at once', step: 1 },
    { text: 'Rolling upgrades and slow client updates', step: 2 },
    { text: 'Backward vs. forward compatibility', step: 3 },
    { text: 'Encoding (serialization) vs. decoding', step: 5 },
    { text: 'Why Java Serializable, pickle and Marshal are a trap', step: 7 },
  ],
  steps: [
    {
      short: 'Change',
      tag: 'setup',
      title: 'Applications change, and their data changes with them',
      body: [
        'Features get added, requirements become clearer, the business shifts. Chapter 1 called the ability to adapt <span class="term">evolvability</span>. Usually a feature change also changes the <b>data</b>: a new field, a new record type, a new presentation.',
        'Relational databases assume one schema at a time (changed by migrations such as <code>ALTER</code>). Schema-on-read (“schemaless”) databases enforce none, so old and new formats can sit side by side.',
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
        'Server side, you often do a <span class="term">rolling upgrade</span> (staged rollout): deploy the new version to a few nodes at a time, check it runs smoothly, then continue. No downtime, so you can release more often.',
        'Client side, you are at the mercy of the user, who may not install the update for a long time.',
      ],
      callout: { kind: 'insight', text: 'Result: old and new versions of the <b>code</b>, and old and new <b>data formats</b>, may all coexist in the system at the same time.' },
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
        '<span class="term">Backward compatibility</span>: newer code can read data that was written by older code.',
        '<span class="term">Forward compatibility</span>: older code can read data that was written by newer code.',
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
        'Backward compatibility is normally easy: as author of the new code you <b>know</b> the old format and can handle it explicitly — if necessary by keeping the old reading code around.',
        'Forward compatibility requires <b>old</b> code to cope with additions it has never heard of — it must ignore them rather than crash.',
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
        'In memory, data lives in objects, structs, lists, hash tables and trees, optimized for the CPU and full of <b>pointers</b>. To write a file or send data over the network you need a self-contained <b>sequence of bytes</b> — a pointer means nothing to another process.',
        'Memory → bytes is <span class="term">encoding</span> (serialization, marshalling); bytes → memory is <span class="term">decoding</span> (parsing, deserialization, unmarshalling).',
      ],
      callout: { kind: 'book', text: 'The book says “encoding” because <i>serialization</i> also means something completely different for transactions (Chapter 7). Encoding has nothing to do with encryption.' },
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
        'Many languages ship an encoder for their own objects: Java <code>java.io.Serializable</code>, Ruby <code>Marshal</code>, Python <code>pickle</code>, plus third-party libraries such as Kryo for Java.',
        'They are very convenient: save and restore in-memory objects with almost no extra code.',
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
        '<b>Language lock-in</b>: reading the data from another language is very hard, so you commit to your current language for a long time and cannot easily integrate with other organizations.',
        '<b>Security</b>: decoding must be able to instantiate arbitrary classes. If an attacker can make you decode arbitrary bytes, they can often achieve <b>remote code execution</b>.',
        '<b>Versioning</b> and <b>efficiency</b> are afterthoughts: forward/backward compatibility is neglected, and Java’s built-in serialization is notorious for bad performance and bloated output.',
      ],
      callout: { kind: 'warn', text: 'Use your language’s built-in encoding only for very transient purposes.' },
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
        'Rolling upgrades and lagging clients mean several versions of code and data are live at once. Encodings must therefore be backward <i>and</i> forward compatible — something language-specific formats do not give you.',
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

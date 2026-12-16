// Chapter 2 · Triple-stores, SPARQL, and Datalog — chapter summary (pp. 55–66, Examples 2-6 to 2-11, Figure 2-6)
export default {
  id: 'c2-triples-datalog',
  chapter: 2,
  order: 6,
  title: 'Triple-Stores, SPARQL, and Datalog',
  summary: 'The same graph as subject-predicate-object triples, queried with SPARQL, and the older Datalog foundation that builds rules from rules.',
  minutes: 14,
  level: 'advanced',
  pages: '55–66',
  covers: ['Triple-stores and SPARQL', 'The foundation: Datalog'],
  legend: ['read'],
  metrics: [
    { id: 'rules', label: 'Datalog rules in play', icon: 'ListChecks' },
    { id: 'facts', label: 'Facts shown', icon: 'Database' },
  ],
  goals: [
    { text: 'The triple-store model: (subject, predicate, object)', step: 1 },
    { text: 'Turtle syntax, and why RDF uses URIs as predicates', step: 2 },
    { text: 'SPARQL: even more concise than Cypher for the same query', step: 4 },
    { text: 'Datalog: build derived predicates with rules, one small step at a time', step: 6 },
    { text: 'Figure 2-6: deriving "Idaho is in North America" by repeated rule application', step: 7 },
  ],
  steps: [
    {
      short: 'Triples',
      tag: 'setup',
      title: 'The triple-store model',
      body: [
        'A <span class="term">triple-store</span> holds all information as three-part statements: <code>(subject, predicate, object)</code> — e.g. <code>(Jim, likes, bananas)</code>. It is mostly equivalent to the property graph model, in different words.',
        'The subject is a vertex. The object is either a <b>primitive value</b> (then predicate+object act like a property: <code>(lucy, age, 33)</code> is like vertex <code>lucy</code> with <code>{age: 33}</code>), or <b>another vertex</b> (then the predicate is an edge label: in <code>(lucy, marriedTo, alain)</code>, both are vertices and <code>marriedTo</code> labels the edge).',
      ],
      metrics: { facts: 1, rules: 0 },
      scene: {
        nodes: {
          lucy: { kind: 'user', x: 2, y: 6, label: 'lucy', tone: 'green' },
          alain: { kind: 'user', x: 22, y: 6, label: 'alain', tone: 'green' },
        },
        links: { a: { from: 'lucy', to: 'alain', label: 'marriedTo' } },
        notes: [{ x: 2, y: 13, w: 18, text: '(lucy, age, 33) → property, no edge needed', tone: 'gray' }],
      },
    },
    {
      short: 'Turtle',
      tag: 'technique',
      title: 'Turtle: human-readable triples',
      body: [
        'Example 2-7 writes part of Figure 2-5 as <b>Turtle</b> (a subset of Notation3): <code>_:lucy a :Person; :name "Lucy"; :bornIn _:idaho.</code> Semicolons let you state several things about the same subject without repeating it, keeping the format readable. The same data can be written much more verbosely as RDF/XML.',
        'RDF predicates are usually full <b>URIs</b> like <code>&lt;http://my-company.com/namespace#within&gt;</code>, not just the word "within" — so two organisations’ data can merge without their <code>within</code> predicates colliding, since each is namespaced to a different URL. The URL need not even resolve to anything; it is just a namespace, and you declare a short prefix once at the top of the file.',
      ],
      metrics: { facts: 2 },
      scene: {
        groups: {
          turtle: { x: 2, y: 1, label: 'Turtle (concise)', dir: 'col', cw: 26, tone: 'blue', cells: ['_:lucy a :Person; :name "Lucy"; :bornIn _:idaho.', '_:idaho a :Location; :name "Idaho"; :within _:usa.'] },
        },
      },
    },
    {
      short: 'Semantic web',
      tag: 'insight',
      title: 'The semantic web — and triples without it',
      body: [
        'RDF was meant as a consistent format for websites to publish machine-readable data too, combinable into a web-wide "database of everything" — the <span class="term">semantic web</span>. It was over-hyped in the early 2000s and has not materialised, which made many people cynical about the acronym-heavy standards around it.',
        'But the triple-store data model stands on its own: <b>Datomic</b>, for instance, is a triple-store with no connection to the semantic web. Triples can be a good internal data model for an application regardless of RDF publishing ambitions.',
      ],
      scene: {
        nodes: {
          rdf: { kind: 'app', icon: 'Globe', x: 10, y: 2, label: 'RDF / semantic web', sub: 'over-hyped, 2000s', tone: 'gray' },
          datomic: { kind: 'db', x: 10, y: 12, label: 'Datomic', sub: 'triple-store, no RDF link', tone: 'blue' },
        },
      },
    },
    {
      short: 'SPARQL',
      tag: 'solution',
      title: 'SPARQL: even terser than Cypher',
      body: [
        '<span class="term">SPARQL</span> (SPARQL Protocol and RDF Query Language) queries RDF triple-stores, and predates Cypher — Cypher’s pattern matching borrows from it. The same "emigrated from the US to Europe" query: <code>SELECT ?personName WHERE { ?person :name ?personName. ?person :bornIn / :within* / :name "United States". ?person :livesIn / :within* / :name "Europe". }</code>.',
        'Variables start with <code>?</code>; <code>:bornIn / :within*</code> reads like Cypher’s <code>-[:BORN_IN]-&gt;()-[:WITHIN*0..]-&gt;</code>. Because RDF doesn’t distinguish properties from edges — both are just predicates — the same syntax matches a property: <code>?usa :name "United States".</code> binds <code>usa</code> to any vertex with that name.',
      ],
      metrics: { rules: null },
      scene: {
        nodes: {
          person: { kind: 'user', x: 18, y: 1, label: '?person', state: 'focus' },
          us: { kind: 'app', x: 2, y: 13, label: '"United States"', tone: 'blue' },
          eu: { kind: 'app', x: 34, y: 13, label: '"Europe"', tone: 'blue' },
        },
        links: { a: { from: 'person', to: 'us', label: ':bornIn / :within*' }, b: { from: 'person', to: 'eu', label: ':livesIn / :within*' } },
      },
    },
    {
      short: 'Datalog intro',
      tag: 'technique',
      title: 'Datalog: the much older foundation',
      body: [
        '<span class="term">Datalog</span> was studied extensively by academics in the 1980s, well before SPARQL or Cypher, and underlies them conceptually. It is used today as Datomic’s query language, and Cascalog applies it to querying large Hadoop datasets. There’s renewed interest in Datalog-style declarative languages as a possible answer to <b>parallel programming</b>: more cores per CPU, more CPUs per machine, more machines per cluster.',
        'Datalog’s data model resembles triples generalized a bit: instead of <code>(subject, predicate, object)</code>, a fact is written <code>predicate(subject, object)</code> — e.g. <code>within(idaho, usa).</code> and <code>born_in(lucy, idaho).</code>',
      ],
      scene: {
        groups: {
          facts: { x: 2, y: 1, label: 'Datalog facts', dir: 'col', cw: 22, tone: 'blue', cells: ["name(usa, 'United States').", 'within(usa, namerica).', "name(idaho, 'Idaho').", 'within(idaho, usa).', "name(lucy, 'Lucy').", 'born_in(lucy, idaho).'] },
        },
      },
    },
    {
      short: 'Rules',
      tag: 'technique',
      title: 'Building derived predicates, rule by rule',
      body: [
        'Cypher and SPARQL jump straight to a SELECT-style query; Datalog takes small steps, defining new predicates as <b>rules</b> referencing other rules or facts, like functions calling functions. Example 2-11: <code>within_recursive(Location, Name) :- name(Location, Name).</code> (rule 1) and <code>within_recursive(Location, Name) :- within(Location, Via), within_recursive(Via, Name).</code> (rule 2, recursive).',
        'Uppercase words are <b>variables</b>. A rule applies when the system finds a match for everything on the right of <code>:-</code>; then it is as if the left-hand side was added to the database, variables replaced by their matched values.',
      ],
      metrics: { rules: 3 },
      scene: {
        groups: {
          rules: { x: 2, y: 1, label: 'rules', dir: 'col', cw: 30, tone: 'violet', cells: ['Rule 1: within_recursive(Loc, Name) :- name(Loc, Name).', 'Rule 2: within_recursive(Loc, Name) :- within(Loc, Via), within_recursive(Via, Name).', 'Rule 3: migrated(Name, Born, Living) :- … (uses rule 2 twice)'] },
        },
      },
    },
    {
      short: 'Figure 2-6',
      tag: 'case',
      title: 'Figure 2-6: deriving that Idaho is in North America',
      body: [
        'Step by step: (1) <code>name(namerica, \'North America\')</code> exists, so rule 1 fires → <code>within_recursive(namerica, \'North America\')</code>. (2) <code>within(usa, namerica)</code> exists and that fact was just derived, so rule 2 fires → <code>within_recursive(usa, \'North America\')</code>. (3) <code>within(idaho, usa)</code> exists, plus the previous derivation, so rule 2 fires again → <code>within_recursive(idaho, \'North America\')</code>.',
        'Repeated application of rules 1 and 2 lets <code>within_recursive</code> answer "every location name containing X" for <i>any</i> location — this is the recursive machinery Cypher’s <code>*0..</code> and SPARQL’s <code>:within*</code> hide behind simpler syntax.',
      ],
      metrics: { rules: 3, facts: 3 },
      scene: {
        groups: {
          r0: { x: 0, y: 1, label: 'after rule 1', dir: 'col', cw: 16, tone: 'gray', cells: ['namerica → North America'] },
          r1: { x: 18, y: 1, label: 'after rule 2 (×1)', dir: 'col', cw: 16, tone: 'violet', cells: ['namerica → North America', 'usa → North America'] },
          r2: { x: 36, y: 1, label: 'after rule 2 (×2)', dir: 'col', cw: 16, tone: 'green', cells: ['namerica → North America', 'usa → North America', 'idaho → North America'] },
        },
        links: { a: { from: 'r0', to: 'r1' }, b: { from: 'r1', to: 'r2' } },
      },
    },
    {
      short: 'migrated()',
      tag: 'solution',
      title: 'Rule 3: asking who migrated',
      body: [
        'With <code>within_recursive</code> in place, rule 3 finds people born in one location and living in another, resolving each through the recursive predicate: <code>migrated(Name, BornIn, LivingIn) :- name(Person, Name), born_in(Person, BornLoc), within_recursive(BornLoc, BornIn), lives_in(Person, LivingLoc), within_recursive(LivingLoc, LivingIn).</code>',
        'Querying <code>?- migrated(Who, \'United States\', \'Europe\').</code> asks the system to find every value <code>Who</code> can take — giving <code>Who = Lucy</code>, the same answer as the Cypher and SPARQL queries. <b>Trade-off:</b> Datalog is less convenient for one-off queries, but rules compose and are reused across queries, which helps as data complexity grows.',
      ],
      scene: {
        nodes: {
          q: { kind: 'app', icon: 'Terminal', x: 4, y: 6, label: '?- migrated(Who, …)', tone: 'orange' },
          lucy: { kind: 'user', x: 24, y: 6, label: 'Who = Lucy', tone: 'green', state: 'focus' },
        },
        links: { a: { from: 'q', to: 'lucy', label: 'derived answer' } },
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: three declarative graph languages, and the chapter',
      body: [
        'Cypher, SPARQL and Datalog all answer "who emigrated from the US to Europe" — Cypher and SPARQL in roughly 4 lines of pattern matching, Datalog by composing small, reusable rules. All three beat the 29-line recursive SQL version, at the cost of learning a new mental model.',
        '<b>Chapter 2, in full:</b> data started as one tree (hierarchical), which struggled with many-to-many, so the relational model took over; some applications don’t fit relational either, giving rise to document databases (self-contained data) and graph databases (everything potentially related to everything). All three models — document, relational, graph — are widely used today, each strong in its own domain; emulating one in terms of another is usually awkward.',
      ],
      compare: {
        head: ['Language', 'Data model', 'Style'],
        rows: [
          ['Cypher', 'Property graph', 'Pattern match with *0..'],
          ['SPARQL', 'RDF triples', 'Pattern match with /within*'],
          ['Datalog', 'Generalized triples (predicates)', 'Composable rules, recursive'],
        ],
      },
      quiz: {
        q: 'In Datalog, what does it mean when a rule "applies"?',
        options: ['The system found a match for every predicate on the right of :-, so the left-hand side is added as if it were a new fact', 'The query optimizer picked that rule as the fastest access path', 'The rule deletes any conflicting facts already in the database'],
        answer: 0,
        explain: 'A rule like "within_recursive(Loc, Name) :- within(Loc, Via), within_recursive(Via, Name)" fires whenever matching facts exist for both right-hand predicates, generating a new derived fact with variables bound to the match.',
      },
      scene: {
        nodes: {
          hier: { kind: 'doc', x: 0, y: 1, label: 'Hierarchical', sub: '1960s: IMS', tone: 'gray', size: 'sm' },
          rel: { kind: 'table', x: 14, y: 1, label: 'Relational', sub: 'won the 70s debate', tone: 'blue', size: 'sm' },
          doc: { kind: 'doc', x: 0, y: 12, label: 'Document', sub: 'self-contained data', tone: 'green', size: 'sm' },
          graph: { kind: 'graph', x: 14, y: 12, label: 'Graph', sub: 'everything related', tone: 'violet', size: 'sm' },
        },
        links: { a: { from: 'hier', to: 'rel', label: '1970s' }, b: { from: 'rel', to: 'doc', label: '2000s NoSQL', dash: true }, c: { from: 'rel', to: 'graph', label: '2000s NoSQL', dash: true } },
      },
    },
  ],
};

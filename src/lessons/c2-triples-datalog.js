// Chapter 2 · Triple-stores, SPARQL, and Datalog — chapter summary (pp. 55–66, Examples 2-6 to 2-11, Figure 2-6)
export default {
  id: 'c2-triples-datalog',
  chapter: 2,
  order: 6,
  title: 'Triple-Stores, SPARQL, and Datalog',
  summary: 'Tell a place ID from a name, follow a SPARQL path to its final value, and derive new facts with reusable Datalog rules.',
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
    { text: 'SPARQL: follow a path from a person to a location name', step: 4 },
    { text: 'Datalog: build derived predicates with rules, one small step at a time', step: 6 },
    { text: 'Figure 2-6: deriving "Idaho is in North America" by repeated rule application', step: 7 },
  ],
  steps: [
    {
      short: 'Triples',
      tag: 'setup',
      title: 'Can you follow “Idaho” to the United States?',
      body: [
        'Lucy’s birthplace could be the text “Idaho” or a link to the Idaho vertex. Only the link lets a query continue directly to the state’s containing country. A name is a value, not an identity.',
        'A <span class="term">triple-store</span> records facts as <b>(subject, predicate, object)</b>. Read the predicate as a verb. The subject is the vertex the fact describes.',
        'In (lucy, age, 33), the object is a literal value, like a property. In (lucy, marriedTo, alain), the object is another vertex. The triple describes a directed link from Lucy to Alain. Unlike a property graph edge, a basic triple has no separate edge ID or property bag.',
      ],
      metrics: { facts: 1 },
      scene: {
        nodes: {
          lucy: { kind: 'user', x: 2, y: 6, label: 'lucy', tone: 'green' },
          alain: { kind: 'user', x: 22, y: 6, label: 'alain', tone: 'green' },
        },
        links: { a: { from: 'lucy', to: 'alain', label: 'marriedTo' } },
        notes: [{ x: 2, y: 13, w: 20, text: '(lucy, age, 33) is a property. No second vertex.', tone: 'gray' }],
      },
    },
    {
      short: 'Turtle',
      tag: 'technique',
      title: 'Turtle writes the triples so a person can read them',
      body: [
        '<b>Turtle</b> is a text format for Resource Description Framework (RDF) triples. A semicolon keeps the same subject; <b>a</b> means “has type”. The two lines shown encode three facts about Lucy and four about Idaho.',
        'The blank node label <b>_:idaho</b> links facts within this file. An identical label in a separate file does not automatically identify the same place. Use a shared identifier when different publishers must agree on a vertex.',
        'The prefix declaration maps <b>:within</b> to the URI <b>urn:example:within</b>. Two publishers can both write “within” yet mean different predicates if the expanded identifiers differ. A URI identifies a term; the query need not download anything.',
        'RDF/XML is another encoding of the same facts. Changing the encoding does not change which vertices are linked.',
      ],
      metrics: { facts: 7 },
      scene: {
        groups: {
          turtle: { x: 1, y: 1, label: 'Turtle: a prefix and seven facts', dir: 'col', cw: 32, tone: 'blue', cells: ['@prefix : <urn:example:> .', '_:lucy a :Person; :name "Lucy"; :bornIn _:idaho.', '_:idaho a :Location; :name "Idaho"; :type "state"; :within _:usa.'] },
        },
      },
    },
    {
      short: 'Semantic web',
      tag: 'insight',
      title: 'Triples can stay inside one application',
      body: [
        'The <span class="term">semantic web</span> proposed publishing machine-readable facts alongside web pages. Two catalogues that share identifiers and agree on predicate meanings can combine their facts about the same place.',
        'A private application can use triples without publishing any data. Datomic illustrates a related approach: each fact includes an entity, attribute and value plus two fields that track the transaction and whether the fact was added or retracted.',
      ],
      scene: {
        nodes: {
          rdf: { kind: 'app', icon: 'Globe', x: 4, y: 3, label: 'RDF / semantic web', sub: 'share facts across publishers', tone: 'gray' },
          datomic: { kind: 'db', x: 4, y: 12, label: 'Datomic', sub: '5-tuples, not a semantic-web project', tone: 'blue' },
        },
        notes: [{ x: 22, y: 8, w: 14, text: 'Triples can still be an application’s own model.', tone: 'gray' }],
      },
    },
    {
      short: 'SPARQL',
      tag: 'solution',
      title: 'SPARQL: the last step reaches a name, not a place',
      body: [
        '<span class="term">SPARQL</span> is a query language for triple-stores that use the RDF data model. The name is SPARQL Protocol and RDF Query Language, pronounced "sparkle". It predates Cypher.',
        'Cypher’s pattern matching is borrowed from SPARQL, so the two look similar. SPARQL is still a different language, on triples, not on property-graph edges.',
        'The same query — people who moved from the United States to Europe — is even more concise in SPARQL than the four-line Cypher query. SELECT ?personName WHERE the person has a :name, a :bornIn / :within* path to the name "United States", and a :livesIn / :within* path to the name "Europe".',
        'Variables start with ?. The two path expressions are equivalent to Cypher’s (person) -[:BORN_IN]-> () -[:WITHIN*0..]-> (location) and the same shape for :livesIn.',
        'RDF does not distinguish properties from edges. Both are predicates. The same syntax matches a property.',
        '?usa :name "United States" binds usa to any vertex whose name property is that string. In Cypher the same check is a property inside braces, (usa {name:\'United States\'}). SPARQL remains useful inside an application even if the semantic web never happens.',
      ],
      scene: {
        nodes: {
          person: { kind: 'user', x: 18, y: 1, label: '?person', state: 'focus' },
          us: { kind: 'app', x: 2, y: 12, label: '"United States"', tone: 'blue' },
          eu: { kind: 'app', x: 32, y: 12, label: '"Europe"', tone: 'blue' },
        },
        links: {
          a: { from: 'person', to: 'us', label: ':bornIn / :within* / :name' },
          b: { from: 'person', to: 'eu', label: ':livesIn / :within* / :name' },
        },
      },
    },
    {
      short: 'Datalog intro',
      tag: 'technique',
      title: 'Datalog writes a fact as predicate(subject, object)',
      body: [
        'In <span class="term">Datalog</span>, a predicate names a relation. Write the triple (idaho, within, usa) as <b>within(idaho, usa).</b> The argument order matters: the US contains Idaho, not the reverse.',
        'The diagram uses Prolog-style syntax. Lowercase <b>idaho</b> identifies a place; quoted <b>\'Idaho\'</b> is its display name. Uppercase words without quotes will serve as variables in rules.',
        'Predicates can have more than two arguments. That lets us express a person’s name, birth region and home region in a single derived fact. Datomic and Cascalog use different syntax for the same general approach.',
      ],
      metrics: { facts: 7 },
      scene: {
        groups: {
          facts: { x: 1, y: 1, label: 'Datalog facts (subset of Example 2-10)', dir: 'col', cw: 32, tone: 'blue', cells: ["name(namerica, 'North America').", "name(usa, 'United States').", 'within(usa, namerica).', "name(idaho, 'Idaho').", 'within(idaho, usa).', "name(lucy, 'Lucy').", 'born_in(lucy, idaho).'] },
        },
      },
    },
    {
      short: 'Rules',
      tag: 'technique',
      title: 'Rules add derived predicates, one small step at a time',
      body: [
        'Cypher and SPARQL start with something like SELECT. Datalog takes a small step at a time. You define rules that tell the database about new predicates.',
        'Those predicates are not triples stored in the database. They are derived from data or from other rules.',
        'Rules can refer to other rules, the way functions call functions, including recursively. Complex queries are built a small piece at a time.',
        'Example 2-11 defines three rules for the same emigration question. Rule 1: within_recursive(Location, Name) :- name(Location, Name). Rule 2: within_recursive(Location, Name) :- within(Location, Via), within_recursive(Via, Name).',
        'Rule 3 defines migrated(Name, BornIn, LivingIn) from a person’s name, born_in, lives_in, and two uses of within_recursive. Words that start with an uppercase letter are variables.',
        'A rule applies if the system can find a match for all predicates on the right-hand side of :-. When the rule applies, it is as though the left-hand side was added to the database, with variables replaced by the values they matched. name(Location, Name) matches name(namerica, \'North America\') with Location = namerica and Name = \'North America\'.',
      ],
      metrics: { rules: 3 },
      scene: {
        groups: {
          rules: { x: 1, y: 1, label: 'Example 2-11', dir: 'col', cw: 36, tone: 'violet', cells: ['within_recursive(L, N) :- name(L, N).', 'within_recursive(L, N) :- within(L, V), within_recursive(V, N).', 'migrated(N, B, H) :- name(P, N), born_in(P, X),', 'within_recursive(X, B), lives_in(P, Y), within_recursive(Y, H).'] },
        },
      },
    },
    {
      short: 'Figure 2-6',
      tag: 'case',
      title: 'Figure 2-6: Idaho ends up inside North America',
      body: [
        'Focus on just the three places in this diagram. Rule 1 actually matches every name, even Lucy’s. The word Location is a variable, not a type check. Add a type condition if you need to exclude people.',
        'After it runs, within_recursive holds namerica → "North America", usa → "United States", and idaho → "Idaho". That is the first column of Figure 2-6.',
        'Rule 2 walks one within fact into a within_recursive fact already derived. within(usa, namerica) plus namerica → "North America" yields usa → "North America".',
        'within(idaho, usa) plus usa → "United States" yields idaho → "United States". That is the middle column: one pass of rule 2.',
        'A second pass of rule 2 uses the fact just derived. within(idaho, usa) plus usa → "North America" yields idaho → "North America". The last column of the figure has six rows.',
        'Another round adds nothing new for these places. This stopping point is a <b>fixed point</b>: rules may still match, but every resulting fact is already known.',
      ],
      metrics: { rules: 2, facts: 6 },
      scene: {
        groups: {
          r0: { x: 0, y: 1, label: 'after rule 1', dir: 'col', cw: 14, tone: 'gray', cells: ['namerica → North America', 'usa → United States', 'idaho → Idaho'] },
          r1: { x: 16, y: 1, label: 'rule 2, once', dir: 'col', cw: 14, tone: 'violet', cells: ['namerica → North America', 'usa → North America', 'usa → United States', 'idaho → United States', 'idaho → Idaho'] },
          r2: { x: 32, y: 1, label: 'rule 2, twice', dir: 'col', cw: 14, tone: 'green', cells: ['namerica → North America', 'usa → North America', 'idaho → North America', 'usa → United States', 'idaho → United States', 'idaho → Idaho'] },
        },
        links: { a: { from: 'r0', to: 'r1' }, b: { from: 'r1', to: 'r2' } },
      },
    },
    {
      short: 'migrated()',
      tag: 'solution',
      title: 'Rule 3 asks who migrated, and the rules can be reused',
      body: [
        'The seven sample facts alone cannot answer a question about residence: none says where Lucy lives. Use the full graph, including lives_in(lucy, london) and London’s path to Europe.',
        'In <b>?- migrated(Who, \'United States\', \'Europe\').</b> the two regions are fixed and Who is unknown. The same person must satisfy both conditions. Idaho supplies the birth match and London the home match, so Who = \'Lucy\'.',
        'The rule name does not require a move, a date or even different regions. Reuse it with other regions for birthplace and residence reports; add a dated event if the question is when someone moved.',
      ],
      scene: {
        nodes: {
          q: { kind: 'app', icon: 'Terminal', x: 2, y: 6, label: '?- migrated(Who, …)', sub: 'United States, Europe', tone: 'orange' },
          lucy: { kind: 'user', x: 24, y: 6, label: "Who = 'Lucy'", tone: 'green', state: 'focus' },
        },
        links: { a: { from: 'q', to: 'lucy', label: 'derived fact' } },
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: three graph languages, and three data models',
      body: [
        'The three languages all find Lucy. Cypher describes a path between vertices. SPARQL can extend that path to a literal name. Datalog separates reusable containment rules from the question about a person.',
        'For a new feature, sketch the facts and the hardest query. Does it load a tree, combine records by known keys, or follow links to an unknown depth? Documents, tables and graphs each make one of those jobs particularly direct.',
        'The models can coexist. You might store a profile in a JSON column, join on a region ID and use a recursive SQL query to follow its ancestors. Specify which facts the database enforces and which the reader must interpret.',
      ],
      compare: {
        head: ['Language', 'Data model', 'How the path is written'],
        rows: [
          ['Cypher', 'Property graph (vertices, labelled edges)', 'MATCH and *0..'],
          ['SPARQL', 'RDF triples (subject, predicate, object)', 'A path of predicates and within*'],
          ['Datalog', 'Predicates, a bit more general than triples', 'Rules that derive new predicates'],
        ],
      },
      quiz: {
        q: 'In Datalog, what does it mean when a rule "applies"?',
        options: ['One consistent assignment of variables satisfies every condition on the right of :-, so the fact on the left follows', 'The query optimizer picked that rule as the fastest access path', 'The rule deletes any conflicting facts already in the database'],
        answer: 0,
        explain: 'A rule applies when every predicate on the right of :- has a match. The left-hand side is then treated as if it had been added to the database, with the variables replaced by the matched values. That is how within_recursive(idaho, \'North America\') gets derived. The rule does not delete facts, and it is not an access path chosen by a relational optimizer.',
      },
      scene: {
        nodes: {
          hier: { kind: 'doc', x: 0, y: 1, label: 'Hierarchical', sub: 'one tree, weak many-to-many', tone: 'gray', size: 'sm' },
          rel: { kind: 'table', x: 16, y: 1, label: 'Relational', sub: 'rows, joins, optimizer', tone: 'blue', size: 'sm' },
          doc: { kind: 'doc', x: 0, y: 11, label: 'Document', sub: 'self-contained trees', tone: 'green', size: 'sm' },
          graph: { kind: 'graph', x: 16, y: 11, label: 'Graph', sub: 'potentially all related', tone: 'violet', size: 'sm' },
        },
        links: {
          a: { from: 'hier', to: 'rel', label: 'many-to-many was hard' },
          b: { from: 'rel', to: 'doc', label: 'NoSQL: documents', dash: true },
          c: { from: 'rel', to: 'graph', label: 'NoSQL: graphs', dash: true },
        },
        notes: [{ x: 16, y: 7, w: 18, text: 'Emulating one model inside another is often awkward.', tone: 'gray' }],
      },
    },
  ],
};

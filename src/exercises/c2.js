// Practice · Chapter 2 — Data Models and Query Languages (pp. 25–66)
// Facts come from the book; numbers you calculate with are either the book's or stated in the prompt.

// A simplified Figure 2-5, as an edge list. Several graph exercises share it.
const fig25 = {
  head: ['Tail vertex', 'Edge label', 'Head vertex'],
  rows: [
    ['Lucy', 'BORN_IN', 'Idaho'],
    ['Lucy', 'LIVES_IN', 'London'],
    ['Alain', 'BORN_IN', 'Beaune'],
    ['Alain', 'LIVES_IN', 'London'],
    ['Idaho', 'WITHIN', 'United States'],
    ['United States', 'WITHIN', 'North America'],
    ['London', 'WITHIN', 'England'],
    ['England', 'WITHIN', 'United Kingdom'],
    ['United Kingdom', 'WITHIN', 'Europe'],
    ['Beaune', 'WITHIN', 'Côte-d’Or'],
    ['Côte-d’Or', 'WITHIN', 'Burgundy'],
    ['Burgundy', 'WITHIN', 'France'],
    ['France', 'WITHIN', 'Europe'],
  ],
};

export default {
  chapter: 2,
  intro: 'Relational, document and graph models: pick a model for an access pattern, normalise with IDs, and predict what SQL, MapReduce, Cypher, SPARQL and Datalog queries return.',
  exercises: [
    {
      id: 'nosql-driving-forces',
      type: 'multi',
      level: 'beginner',
      sections: ['The birth of NoSQL'],
      title: 'Why did NoSQL happen?',
      prompt: 'The <b>NoSQL</b> label spread through a 2009 meetup on open source, distributed, non-relational databases. Which pressures helped drive adoption?',
      options: [
        'A need for greater scalability than relational databases easily give: very large datasets or very high write throughput.',
        'A widespread preference for free and open source software over commercial database products.',
        'Relational databases had failed to generalise beyond business data processing, so web apps couldn’t run on them.',
        'Specialised query operations that the relational model supports poorly.',
        'Frustration with restrictive relational schemas, and a wish for a more dynamic, expressive data model.',
        'Nobody had yet shown that the relational model could be implemented efficiently.',
      ],
      answers: [0, 1, 3, 4],
      hint: 'Two options describe the opposite of what history shows.',
      explain: [
        'The four forces are scalability, open source, specialised queries and schema flexibility.',
        'Relational databases <b>did</b> generalise remarkably well: online publishing, social networking, e-commerce, games and SaaS still largely run on them. People doubted in the 1970s that the relational model could be implemented efficiently, but by the mid-1980s RDBMSs were the tool of choice. That doubt was settled long before NoSQL.',
        'The book expects relational databases to keep being used alongside non-relational stores. This is called <b>polyglot persistence</b>.',
      ],
      ref: { lesson: 'c2-relational-document', step: 4 },
    },
    {
      id: 'one-to-many-in-sql',
      type: 'match',
      level: 'intermediate',
      sections: ['The object-relational mismatch'],
      title: 'Three ways to store a résumé’s jobs in SQL',
      prompt: [
        'A LinkedIn-style profile has one user but many positions, education entries and contact details. These are <b>one-to-many</b> relationships. The book gives three ways to store them in a relational database: separate tables with a foreign key back to <code>users</code> (the normalised Figure 2-1), a structured or XML datatype that keeps the multi-valued data inside the row (PostgreSQL also has JSON extensions), or JSON/XML encoded as plain text in a column.',
        'Pick the option that fits each situation.',
      ],
      pairs: [
        ['Your database supports only flat rows and has no JSON or XML functions. You must query past employers in SQL.', 'Separate tables'],
        ['You want positions inside each user row, with native database support for queries and indexes on nested fields.', 'Structured value (e.g. JSON)'],
        ['You want the whole list in one column of the user’s row. Your database has no XML or JSON datatype, and only the application ever looks inside the list.', 'JSON text column'],
        ['You want the classic pre-SQL:1999 normalised schema, with <code>user_id</code> as a foreign key in each child table.', 'Separate tables'],
      ],
      hint: 'Ask whether the database must be able to see inside the multi-valued data.',
      explain: [
        'A child table makes employer searches straightforward, but readers must assemble a profile from rows. This is one part of the <b>impedance mismatch</b> between objects and tables.',
        'Native structured types can support field queries and indexes. Encoding the same structure as text does not provide those features on a system with no parser.',
      ],
      ref: { lesson: 'c2-relational-document', step: 8 },
    },
    {
      id: 'ids-not-text',
      type: 'multi',
      level: 'beginner',
      sections: ['Many-to-one and many-to-many relationships'],
      title: 'Why store region_id instead of “Greater Seattle Area”?',
      prompt: 'In Example 2-1 the résumé stores <code>region_id: "us:91"</code> and <code>industry_id: 131</code>, not free-text strings. Users pick from a standardised list. Which of these are real benefits of that choice?',
      options: [
        'Consistent style and spelling across all profiles.',
        'No ambiguity when several cities share the same name.',
        'A rename touches one place, because the human-readable name is stored only once.',
        'Reading a profile no longer needs a join or lookup to show the region name.',
        'Localisation: the list can be translated into the viewer’s language.',
        'Better search: the region list can encode that Seattle is in Washington.',
      ],
      answers: [0, 1, 2, 4, 5],
      hint: 'One option describes a cost of IDs, not a benefit.',
      explain: [
        'A stable region ID can survive a rename. Storing the current name once on the region record avoids conflicting copies across profiles. That is an example of <b>normalisation</b>. Translations and geographic search also need the corresponding data in the region list.',
        'Many profiles point to one region. Displaying its name still requires a lookup: a database join, a batched request or a cache lookup. An ID alone does not provide the text.',
      ],
      ref: { lesson: 'c2-relationships-history', step: 1 },
    },
    {
      id: 'stale-recommendation',
      type: 'choice',
      level: 'intermediate',
      sections: ['Many-to-one and many-to-many relationships'],
      title: 'The recommendation with an old photo',
      prompt: [
        'Your résumé site lets one user write a recommendation that appears on another user’s profile, with the author’s name and photo. Profiles are stored as documents. To avoid joins, the team <b>copied</b> the author’s name and photo URL into each recommendation inside the recipient’s document.',
        'Priya has written 300 recommendations. Her new photo has a new URL. The old URL still serves the old photo, and no job refreshes the copies. What do visitors see on those 300 profiles?',
      ],
      options: [
        'Her new photo. The database notices that the copies came from her profile and updates them.',
        'Her old photo, until the application finds and rewrites every copy itself. If it misses some, the profiles disagree.',
        'An error, because a document database refuses to store data copied from another document.',
        'Her new photo, because a document store resolves references at write time, as CODASYL did.',
      ],
      answer: 1,
      hint: 'Who keeps denormalised copies in sync?',
      explain: [
        'Copying data (denormalising) makes the <b>application</b> responsible for updating every copy. That means extra writes, and if any are missed, the copies become inconsistent. The book’s fix is for the recommendation to <b>reference</b> the author’s profile by ID. Then the page shows live data, at the cost of a join or follow-up query when reading.',
        'Document databases have <b>not</b> followed CODASYL in resolving references at write time. Like relational databases, they resolve references by ID when reading.',
      ],
      ref: { lesson: 'c2-relationships-history', step: 3 },
    },
    {
      id: 'ims-codasyl-relational',
      type: 'match',
      level: 'intermediate',
      sections: ['Are document databases repeating history?'],
      title: 'Hierarchical, network or relational?',
      prompt: 'In the 1970s three data models competed: the <b>hierarchical</b> model (IBM’s IMS), the <b>network</b> model (standardised by the CODASYL committee) and the <b>relational</b> model. Match each description to its model.',
      pairs: [
        ['All data is a tree of records nested within records. Many-to-many relationships are hard and there are no joins.', 'Hierarchical (IMS)'],
        ['First built for the Apollo space program and released commercially in 1968.', 'Hierarchical (IMS)'],
        ['A record can have several parents, and links work like pointers stored on disk.', 'Network (CODASYL)'],
        ['Several different access paths can lead to the same record, and the programmer has to keep track of all of them.', 'Network (CODASYL)'],
        ['A query optimizer decides join order and which indexes to use.', 'Relational'],
        ['An insert need not wire up access paths. A declared foreign-key constraint can still reject an unknown parent ID.', 'Relational'],
      ],
      hint: 'Separate how records are connected from who chooses the route to them.',
      explain: [
        'IMS’s tree is very like a JSON document. It handled one-to-many well, but developers had to duplicate data or resolve references by hand for many-to-many.',
        'CODASYL generalised the tree so that one record (say, the “Greater Seattle Area” region) could have many parents. Programmers had to keep the access paths in their heads, and committee members compared this to navigating an n-dimensional data space.',
        'The relational model laid data out in the open as tables of rows. The access path still exists, but the <b>query optimizer</b> picks it automatically.',
      ],
      ref: { lesson: 'c2-relationships-history', step: 5 },
    },
    {
      id: 'new-query-new-index',
      type: 'choice',
      level: 'advanced',
      sections: ['Are document databases repeating history?'],
      title: 'A new feature needs a new way into the data',
      prompt: [
        'Product wants a new page: “all members in a given region, by industry”. Nothing in the app reads data that way yet.',
        'Team A runs a 1970s-style network (CODASYL) database. Team B runs a relational database and adds a new index on <code>(region_id, industry_id)</code>. What does each team have to do?',
      ],
      options: [
        'Both must rewrite their existing queries so that they go through the new path or index.',
        'Team A must program the navigation and may need a new path. Team B can write the new query without naming the index or rewriting existing queries.',
        'Team A only adds an index. Team B must rewrite every query to name the new index.',
        'Neither team can do it without migrating to a document database.',
      ],
      answer: 1,
      hint: 'Who chooses the access path in each model: the developer or the database?',
      explain: [
        'With the hierarchical and network models, if you had no path to the data you wanted, you were in a difficult situation. You could change the access paths, but then you had to rewrite a lot of hand-written query code.',
        'The SQL optimizer considers the new index but might still choose a scan. Creating an index changes the available plans, not what rows a query requests.',
      ],
      ref: { lesson: 'c2-relationships-history', step: 6 },
    },
    {
      id: 'model-for-access-pattern',
      type: 'match',
      level: 'intermediate',
      sections: ['Relational vs. document databases today', 'Property graphs'],
      title: 'Choose a data model for each access pattern',
      prompt: 'For each workload, pick the data model the book says fits most naturally: <b>document</b> (a self-contained tree, usually loaded whole), <b>relational</b> (many-to-one and many-to-many data joined in many ways) or <b>graph</b> (anything may be related to anything).',
      pairs: [
        ['A résumé page that always loads one person’s jobs, education and contact details together.', 'Document'],
        ['An analytics archive retrieves whole, self-contained event payloads with different nested fields for each source.', 'Document'],
        ['Invoices that refer to customers and products, reported on by customer, by product and by month.', 'Relational'],
        ['A social network: people, check-ins, events and comments, with queries like “friends of friends who attended this event”.', 'Graph'],
        ['Places nested city → region → country → continent, with different levels per country, queried “everything inside Europe”.', 'Graph'],
      ],
      hint: 'How tree-shaped is the data, and how many-to-many are the links?',
      explain: [
        'A document keeps a self-contained tree together. Independent events with varying shapes can also fit, though rows may work equally well for uniform event data.',
        'Invoices need several views of the same customer and product relationships. Keys and joins make those views straightforward. Copying current names into every invoice shifts the cost to updates. A name frozen at the time of sale is a different fact and can belong on the invoice.',
        'For highly interconnected data, and for structures with varying granularity like Figure 2-5’s locations, graph models are the most natural.',
      ],
      ref: { lesson: 'c2-relationships-history', step: 8 },
    },
    {
      id: 'document-model-limits',
      type: 'multi',
      level: 'advanced',
      sections: ['Relational vs. document databases today'],
      title: 'Where the document model really hurts',
      prompt: 'Profiles contain arrays of jobs with no job IDs. The store has no joins and rewrites each growing document as a whole. Which limitations follow in this setup?',
      options: [
        'A link to “the second job for user 251” may silently change its target when the list is reordered.',
        'Join support is often weak, so many-to-one references end up resolved by extra queries in application code.',
        'They can’t represent one-to-many relationships, so a résumé needs several collections.',
        'Appending a job can copy all the existing jobs as well as the new one.',
        'For many-to-one links they use a fundamentally different mechanism from relational foreign keys, so a document reference can’t be resolved at read time.',
      ],
      answers: [0, 1, 3],
      hint: 'Two options get the similarities wrong.',
      explain: [
        'One-to-many is where documents <b>shine</b>: a résumé’s positions nest inside the profile, giving locality and one-query reads.',
        'For many-to-one and many-to-many, the two models are not fundamentally different. A <b>foreign key</b> and a <b>document reference</b> are both unique IDs resolved at read time, by a join or a follow-up query.',
        'Stable job IDs would fix the fragile positional link. Support for joins and the cost of updates depend on the engine, not on JSON syntax.',
      ],
      ref: { lesson: 'c2-relationships-history', step: 8 },
    },
    {
      id: 'schema-read-or-write',
      type: 'match',
      level: 'intermediate',
      sections: ['Relational vs. document databases today'],
      title: 'Schema-on-read or schema-on-write?',
      prompt: 'Classify the particular fields described, not the entire database. With <b>schema-on-write</b>, the database checks declared rules as data is written. With <b>schema-on-read</b>, readers interpret fields whose shape the database has not enforced. Which approach does each example use?',
      pairs: [
        ['App code: <code>if (user.name &amp;&amp; !user.first_name) user.first_name = user.name.split(" ")[0]</code>', 'Schema-on-read'],
        ['<code>ALTER TABLE users ADD COLUMN first_name text; UPDATE users SET first_name = split_part(name, \' \', 1);</code>', 'Schema-on-write'],
        ['You keep partner events unchanged. A report decides how to interpret each version of the payload when it opens it.', 'Schema-on-read'],
        ['An archive stores dozens of object types. Each viewer checks the object’s fields before displaying it.', 'Schema-on-read'],
        ['A document validator rejects an invoice without a numeric total before storing it.', 'Schema-on-write'],
      ],
      hint: 'The split mirrors dynamic vs. static type-checking in programming languages.',
      explain: [
        'Schema-on-read helps with <b>heterogeneous</b> data: many types, or a structure dictated by an external system you don’t control. When all records share one structure, an enforced schema is a useful way to document and guarantee it.',
        'Adding a column and filling old rows are separate operations. The first may be metadata-only; the second touches every affected row. The SQL example declares a type, not a requirement that every name be supplied. In real profiles the first word is not always the given name.',
      ],
      ref: { lesson: 'c2-schema-locality', step: 2 },
    },
    {
      id: 'growing-document-writes',
      type: 'number',
      level: 'advanced',
      sections: ['Relational vs. document databases today'],
      title: 'The cost of a document that keeps growing',
      prompt: [
        'A blog post starts at <b>20 KB</b>. Each comment adds exactly <b>1 KB</b>. Assume this engine rewrites the <b>whole document</b> on each append. Ignore indexes, logs and metadata.',
        'The post receives <b>100 comments</b>, one at a time. How many kilobytes does the database write in total for those 100 updates? (Count each rewrite at the document’s new size.)',
      ],
      answer: 7050,
      unit: 'KB',
      hint: 'The first rewrite is 21 KB and the last is 120 KB. Add them all up.',
      explain: [
        'Rewrite k writes 20 + k KB. The sum from k = 1 to 100 is 100 × 20 + (1 + 2 + … + 100) = 2,000 + 5,050 = <b>7,050 KB</b>. Storing each comment as its own row or document would write about 100 KB.',
        'You wrote 100 KB of new comments, but this layout recopies old data on every append. Storing comments separately reduces that cost at the price of another lookup when a page needs them.',
      ],
      ref: { lesson: 'c2-schema-locality', step: 4 },
    },
    {
      id: 'css-vs-dom',
      type: 'choice',
      level: 'intermediate',
      sections: ['Declarative queries on the web'],
      title: 'The highlight that wouldn’t go away',
      prompt: [
        'A navigation list marks the current page with <code>class="selected"</code>, and its title should have a blue background. Version A uses CSS:',
        '<code>li.selected &gt; p { background-color: blue; }</code>',
        'Version B uses JavaScript DOM code that loops over every <code>&lt;li&gt;</code>, finds the one with class <code>selected</code>, and sets <code>style="background-color: blue"</code> on its <code>&lt;p&gt;</code>. Later, without a page reload, the app removes <code>selected</code> from the “Sharks” item and re-runs version B. What do users see?',
      ],
      options: [
        'Both versions remove the blue from “Sharks”, because re-running B recomputes everything.',
        'With CSS the blue disappears at once. With the DOM code, “Sharks” stays blue until the page reloads, even though the code was re-run.',
        'With CSS “Sharks” stays blue until reload. The DOM code removes the blue immediately.',
        'Neither changes, because styles are only applied when the page first loads.',
      ],
      answer: 1,
      hint: 'Version B only ever adds a style attribute.',
      explain: [
        'CSS is <b>declarative</b>. It describes which elements should be blue, and the browser keeps that true as the document changes. The imperative code just set an attribute. Re-running it finds no selected item and never removes the old style.',
        'The imperative version has a second problem: to use a newer, faster API you must rewrite it, whereas browser vendors can speed up CSS and XPath without breaking compatibility. In the same way, SQL lets a database improve its engine without any change to queries.',
      ],
      ref: { lesson: 'c2-declarative-queries', step: 4 },
    },
    {
      id: 'shark-mapreduce-total',
      type: 'number',
      level: 'intermediate',
      sections: ['MapReduce querying'],
      title: 'Run the shark report by hand',
      prompt: [
        'The book’s MongoDB MapReduce query counts sharks per month. The <code>map</code> function is called once for every document matching <code>query</code> and emits a key such as <code>"1995-12"</code> with the document’s <code>numAnimals</code>. The <code>reduce</code> function sums all values that share a key. Assume the server runs on GMT.',
        'The <code>observations</code> collection contains the documents below. What value does <code>monthlySharkReport</code> hold for the key <code>"1995-12"</code>?',
      ],
      code: `db.observations.mapReduce(
  function map() {
    var year  = this.observationTimestamp.getFullYear();
    var month = this.observationTimestamp.getMonth() + 1;
    emit(year + "-" + month, this.numAnimals);
  },
  function reduce(key, values) {
    return Array.sum(values);
  },
  {
    query: { family: "Sharks" },
    out: "monthlySharkReport"
  }
);`,
      data: {
        head: ['observationTimestamp', 'family', 'species', 'numAnimals'],
        rows: [
          ['Mon, 25 Dec 1995 12:34:56 GMT', 'Sharks', 'Carcharodon carcharias', '3'],
          ['Tue, 12 Dec 1995 16:17:18 GMT', 'Sharks', 'Carcharias taurus', '4'],
          ['Fri, 15 Dec 1995 11:00:00 GMT', 'Delphinidae', 'Tursiops truncatus', '12'],
          ['Sat, 30 Dec 1995 09:00:00 GMT', 'Sharks', 'Carcharodon carcharias', '5'],
          ['Tue, 2 Jan 1996 10:00:00 GMT', 'Sharks', 'Carcharias taurus', '2'],
        ],
      },
      answer: 12,
      unit: 'animals',
      hint: 'First apply the query filter, then group by year-month.',
      explain: [
        'The dolphin document fails the declarative filter <code>{ family: "Sharks" }</code>, so <code>map</code> never sees it. <code>map</code> emits <code>("1995-12", 3)</code>, <code>("1995-12", 4)</code>, <code>("1995-12", 5)</code> and <code>("1996-1", 2)</code>. Then <code>reduce("1995-12", [3, 4, 5])</code> returns <b>12</b>. If you got 24, you counted the dolphins.',
        'The January key is <code>"1996-1"</code>, not <code>"1996-01"</code>, because the code just concatenates the month number. The PostgreSQL version is one declarative query: <code>SELECT date_trunc(\'month\', observation_timestamp) AS observation_month, sum(num_animals) AS total_animals FROM observations WHERE family = \'Sharks\' GROUP BY observation_month;</code>',
      ],
      ref: { lesson: 'c2-declarative-queries', step: 6 },
    },
    {
      id: 'mapreduce-pure-functions',
      type: 'choice',
      level: 'advanced',
      sections: ['MapReduce querying'],
      title: 'Which map function is allowed?',
      prompt: 'A colleague proposes four changes to the shark report’s <code>map</code> function. MongoDB requires <code>map</code> and <code>reduce</code> to be <b>pure functions</b>. Which change is allowed?',
      options: [
        'For each shark, query the <code>species</code> collection to look up its conservation status, and emit that as part of the key.',
        'Insert a row into an <code>audit</code> collection for every document processed.',
        'Parse the <code>species</code> string, take the genus (the first word), and emit <code>year + "-" + month + "/" + genus</code> as the key.',
        'Increment a counter stored in another collection, so the dashboard can show progress.',
      ],
      answer: 2,
      hint: 'Pure: use only the input you were given, and no side effects.',
      explain: [
        'Pure functions use only their inputs and have no external side effects. A retried map task could write an audit record or increment a counter twice. A database lookup might also see a different version on retry.',
        'Within those rules map and reduce are still powerful: they can parse strings, call library functions and do calculations. A usability problem is that you must write two carefully coordinated functions, which is why MongoDB 2.2 added the declarative <b>aggregation pipeline</b>.',
      ],
      ref: { lesson: 'c2-declarative-queries', step: 6 },
    },
    {
      id: 'graph-not-codasyl',
      type: 'multi',
      level: 'advanced',
      sections: ['Property graphs'],
      title: 'Isn’t a graph database just CODASYL again?',
      prompt: 'A reviewer says a <b>property graph</b> is just the 1970s network model with a new name. In the flexible graph model described here, without extra application constraints, which differences from CODASYL matter?',
      options: [
        'Any vertex can have an edge to any other vertex. No schema restricts which kinds of record can be linked.',
        'You can look up a vertex directly by its unique ID or through an index on a property, without following an access path.',
        'Vertices and edges are not ordered. You sort only when you run a query.',
        'Graph databases mostly offer declarative query languages such as Cypher and SPARQL.',
        'Graph databases resolve every reference when it is written, just as CODASYL did, so reads need no traversal.',
      ],
      answers: [0, 1, 2, 3],
      hint: 'One option claims graph databases copied CODASYL’s behaviour.',
      explain: [
        'CODASYL had a schema that said which record type could be nested inside which. Records could only be reached by following an access path. Children were an <b>ordered set</b> that the database had to maintain, and queries were imperative and broke easily when the schema changed.',
        'The graph model allows direct vertex lookup and declarative traversal. A stored edge does not answer a path query by itself. Cypher’s <code>:WITHIN*0..</code> asks for zero or more steps over that relationship.',
      ],
      ref: { lesson: 'c2-property-graphs', step: 8 },
    },
    {
      id: 'cypher-born-and-living-in-europe',
      type: 'choice',
      level: 'intermediate',
      sections: ['The Cypher query language', 'Property graphs'],
      title: 'Read a Cypher query',
      prompt: [
        'The table lists the edges of a simplified Figure 2-5. Every vertex has a <code>name</code> property equal to the name shown, and every place (not Lucy or Alain) has the label <code>Location</code>. <code>:WITHIN*0..</code> means “follow a WITHIN edge zero or more times”.',
        'Which names does this query return?',
      ],
      data: fig25,
      code: `MATCH
  (person) -[:BORN_IN]->  () -[:WITHIN*0..]-> (a:Location {name:'Europe'}),
  (person) -[:LIVES_IN]-> () -[:WITHIN*0..]-> (b:Location {name:'Europe'})
RETURN person.name`,
      options: ['Lucy', 'Alain', 'Lucy and Alain', 'Nobody, because Beaune is not directly within Europe'],
      answer: 1,
      hint: 'Walk up from each birthplace until you reach a continent.',
      explain: [
        'Alain: Beaune → Côte-d’Or → Burgundy → France → Europe (4 WITHIN hops), and London → England → United Kingdom → Europe (3 hops). Both patterns match. Lucy lives in Europe, but Idaho → United States → North America never reaches Europe.',
        '<code>*0..</code> allows any number of hops, so the query handles chains of different lengths. The query never says <i>how</i> to run it: the optimizer may start from people or work backwards from the Europe vertex.',
      ],
      ref: { lesson: 'c2-property-graphs', step: 6 },
    },
    {
      id: 'cypher-zero-or-more',
      type: 'choice',
      level: 'advanced',
      sections: ['The Cypher query language'],
      title: 'Zero hops matter',
      prompt: [
        'Every place in the table has the label <code>Location</code> and every vertex has its displayed name. Add <b>Sam</b> with edges <code>Sam -BORN_IN-&gt; United States</code> and <code>Sam -LIVES_IN-&gt; Europe</code>. Only the country and continent are known.',
        'The query for people born in the US and living in Europe uses <code>:WITHIN*0..</code>. A colleague changes both paths to <code>:WITHIN*1..</code>, “one or more times”. Which names does the edited query return?',
      ],
      data: fig25,
      code: `MATCH
  (person) -[:BORN_IN]->  () -[:WITHIN*1..]-> (us:Location {name:'United States'}),
  (person) -[:LIVES_IN]-> () -[:WITHIN*1..]-> (eu:Location {name:'Europe'})
RETURN person.name`,
      options: ['Lucy and Sam', 'Lucy', 'Sam', 'Nobody'],
      answer: 1,
      hint: 'How many WITHIN hops lie between Sam’s birthplace and the vertex named “United States”?',
      explain: [
        'Lucy still matches: Idaho → United States is 1 hop, and London → Europe is 3 hops. Sam was born in the vertex named “United States” itself, which is <b>zero</b> hops, so <code>*1..</code> rejects him. The original <code>*0..</code> query returns both Lucy and Sam.',
        'If the colleague had used a single <code>-[:WITHIN]-&gt;</code> (exactly one hop), even Lucy would drop out, because London is three hops from Europe. Variable-length patterns are what let one query cope with locations recorded at different levels of detail.',
      ],
      ref: { lesson: 'c2-property-graphs', step: 6 },
    },
    {
      id: 'recursive-cte-in-europe',
      type: 'number',
      level: 'intermediate',
      sections: ['Graph queries in SQL'],
      title: 'How big does in_europe get?',
      prompt: [
        'The book stores the graph in two relational tables, <code>vertices</code> and <code>edges</code>, and answers the same question with a recursive common table expression. Each vertex’s <code>properties</code> hold its <code>name</code> as shown in the table. Each edge row has a <code>tail_vertex</code>, a <code>head_vertex</code> and a lowercase <code>label</code> (<code>within</code>, <code>born_in</code> or <code>lives_in</code>). Part of the query builds the set <code>in_europe</code>:',
        'Run it by hand over the edge table. How many vertex IDs end up in <code>in_europe</code>?',
      ],
      data: fig25,
      code: `WITH RECURSIVE
  -- in_europe is the set of vertex IDs of all locations within Europe
  in_europe(vertex_id) AS (
      SELECT vertex_id FROM vertices WHERE properties->>'name' = 'Europe'
    UNION
      SELECT edges.tail_vertex FROM edges
        JOIN in_europe ON edges.head_vertex = in_europe.vertex_id
        WHERE edges.label = 'within'
  )
SELECT vertex_id FROM in_europe;`,
      answer: 8,
      unit: 'vertices',
      hint: 'Start with Europe itself, then keep adding the tail of every within edge that points into the set.',
      explain: [
        'Base case: {Europe}. Then the UNION keeps adding tails of incoming within edges: United Kingdom and France, then England and Burgundy, then London and Côte-d’Or, and finally Beaune. That gives Europe, United Kingdom, England, London, France, Burgundy, Côte-d’Or, Beaune: <b>8</b>. People are not added, because their edges are labelled born_in and lives_in.',
        'A fixed join chain would cap the depth. Here <code>UNION</code> keeps only distinct vertex IDs, so an additional route to the same location would not add a second copy.',
      ],
      ref: { lesson: 'c2-property-graphs', step: 7 },
    },
    {
      id: 'triples-property-or-edge',
      type: 'match',
      level: 'beginner',
      sections: ['Triple-stores and SPARQL'],
      title: 'Is this triple a property or an edge?',
      prompt: 'A <b>triple-store</b> stores everything as <code>(subject, predicate, object)</code>. The subject is always a vertex. If the object is a primitive value, the triple acts like a <b>property</b> of the vertex. If the object is another vertex, the predicate is the label of an <b>edge</b>. Classify each triple.',
      pairs: [
        ['<code>(lucy, age, 33)</code>', 'Property'],
        ['<code>(lucy, marriedTo, alain)</code>', 'Edge'],
        ['<code>_:idaho :name "Idaho".</code>', 'Property'],
        ['<code>_:lucy :bornIn _:idaho.</code>', 'Edge'],
        ['<code>_:usa :within _:namerica.</code>', 'Edge'],
      ],
      hint: 'Quoted strings and numbers are primitive values. <code>_:name</code> is a vertex.',
      explain: [
        '<code>(lucy, age, 33)</code> is like vertex <code>lucy</code> with property <code>{age: 33}</code>. In <code>(lucy, marriedTo, alain)</code> both ends are vertices, so <code>marriedTo</code> labels an edge. The triple-store model is mostly equivalent to the property graph model, in different words.',
        'Because RDF doesn’t distinguish properties from edges (both are just predicates), SPARQL can match either with the same syntax.',
      ],
      ref: { lesson: 'c2-triples-datalog', step: 1 },
    },
    {
      id: 'sparql-read',
      type: 'choice',
      level: 'intermediate',
      sections: ['Triple-stores and SPARQL'],
      title: 'Read a SPARQL query',
      prompt: 'The same Figure 2-5 data is now stored as RDF triples, with predicates <code>:bornIn</code>, <code>:livesIn</code>, <code>:within</code> and <code>:name</code>. Every vertex has a <code>:name</code> triple with the name shown in the table. In SPARQL, variables start with <code>?</code>, <code>/</code> chains predicates into a path, and <code>:within*</code> follows <code>:within</code> zero or more times. Which person names does this query return?',
      data: fig25,
      code: `PREFIX : <urn:example:>
SELECT ?personName WHERE {
  ?person :name ?personName.
  ?person :bornIn  / :within* / :name "France".
  ?person :livesIn / :within* / :name "United Kingdom".
}`,
      options: [
        'Lucy',
        'Alain',
        'Lucy and Alain, since both live in London',
        'Nobody, because neither person has a direct :bornIn edge to France',
      ],
      answer: 1,
      hint: 'Check both the birthplace path and the home path for each person.',
      explain: [
        'Alain: Beaune → Côte-d’Or → Burgundy → France, and London → England → United Kingdom. Lucy matches the second pattern but not the first. <code>:within*</code> handles any path length, including zero, so no direct edge is needed.',
        '<code>:bornIn / :within*</code> reads like Cypher’s <code>-[:BORN_IN]-&gt;()-[:WITHIN*0..]-&gt;</code>. SPARQL is older than Cypher, and Cypher’s pattern matching borrows from it.',
      ],
      ref: { lesson: 'c2-triples-datalog', step: 4 },
    },
    {
      id: 'datalog-derivation-order',
      type: 'order',
      level: 'advanced',
      sections: ['The foundation: Datalog'],
      title: 'Derive that Beaune is in Europe',
      prompt: [
        'Datalog stores facts as <code>predicate(subject, object)</code>, for example <code>within(beaune, cotedor).</code> and <code>name(europe, \'Europe\').</code> Uppercase words in rules are variables. Example 2-11 defines:',
        '<code>within_recursive(Location, Name) :- name(Location, Name).</code> (rule 1)<br><code>within_recursive(Location, Name) :- within(Location, Via), within_recursive(Via, Name).</code> (rule 2)',
        'Using the WITHIN edges in the table (Beaune → Côte-d’Or → Burgundy → France → Europe), put the derivations in the order the rules can produce them, as in Figure 2-6.',
      ],
      data: fig25,
      items: [
        'Rule 1 on name(europe, \'Europe\') → within_recursive(europe, \'Europe\')',
        'Rule 2 on within(france, europe) → within_recursive(france, \'Europe\')',
        'Rule 2 on within(burgundy, france) → within_recursive(burgundy, \'Europe\')',
        'Rule 2 on within(cotedor, burgundy) → within_recursive(cotedor, \'Europe\')',
        'Rule 2 on within(beaune, cotedor) → within_recursive(beaune, \'Europe\')',
      ],
      hint: 'Rule 2 needs <code>within_recursive(Via, Name)</code> to exist already, so derivations grow outward from the named location.',
      explain: [
        'Rule 2 can only fire once there is a fact <code>within_recursive(Via, \'Europe\')</code> for the next location up. So the chain starts with rule 1 at Europe and works down one WITHIN edge at a time, exactly like Figure 2-6’s Idaho → North America example.',
        'This is the recursive machinery that Cypher’s <code>*0..</code> and SPARQL’s <code>:within*</code> hide behind shorter syntax.',
      ],
      ref: { lesson: 'c2-triples-datalog', step: 7 },
    },
    {
      id: 'datalog-migrated-query',
      type: 'choice',
      level: 'advanced',
      sections: ['The foundation: Datalog'],
      title: 'Who “migrated” within Europe?',
      prompt: 'Rule 3 builds on <code>within_recursive</code> (rules 1 and 2 from Example 2-11). The table’s edges are stored as Datalog facts such as <code>born_in(alain, beaune).</code>, <code>lives_in(alain, london).</code> and <code>within(london, england).</code>, and every vertex has a fact such as <code>name(europe, \'Europe\').</code> Over this data, what does the query at the bottom return?',
      data: fig25,
      code: `migrated(Name, BornIn, LivingIn) :- name(Person, Name),
                                    born_in(Person, BornLoc),
                                    within_recursive(BornLoc, BornIn),
                                    lives_in(Person, LivingLoc),
                                    within_recursive(LivingLoc, LivingIn).

?- migrated(Who, 'Europe', 'Europe').`,
      options: [
        'No results: the rule only matches people who moved to a different region.',
        'Who = Alain',
        'Who = Lucy',
        'Who = Lucy and Who = Alain',
      ],
      answer: 1,
      hint: 'Ignore what the name “migrated” suggests. Read the right-hand side of the rule.',
      explain: [
        'The rule just checks that the birthplace is somewhere inside <code>BornIn</code> and the home is somewhere inside <code>LivingIn</code>. Nothing requires them to differ. Beaune and London are both within Europe, so <code>Who = Alain</code>. Lucy’s birthplace, Idaho, is within North America, not Europe.',
        'The book’s query <code>?- migrated(Who, \'United States\', \'Europe\').</code> gives <code>Who = Lucy</code>, the same answer as the Cypher and SPARQL versions. Datalog is less convenient for one-off queries, but its rules compose and can be reused across queries.',
      ],
      ref: { lesson: 'c2-triples-datalog', step: 8 },
    },
    {
      id: 'recipe-app-data-model',
      type: 'design',
      level: 'advanced',
      sections: ['Relational vs. document databases today', 'Many-to-one and many-to-many relationships', 'Property graphs'],
      title: 'Choose data models for a recipe app',
      prompt: [
        'You are designing storage for a recipe app with <b>3 million users</b> and <b>400,000 recipes</b>. A recipe has on average <b>12 ingredient lines</b> (quantity plus ingredient) and 8 steps, and the recipe page, always shown whole, gets <b>6,000 reads/s</b>.',
        'There are <b>1,500 distinct ingredients</b>. Their names get corrected and translated into 5 languages. Users record allergies, and a key feature is “show me recipes that are safe for me”: person → allergen → ingredients that contain it → recipes that use them. Some recipes are imported from partner sites whose formats differ and change without notice.',
        'Choose a data model (or models) for each part. Justify each choice by its access pattern, say how you handle many-to-one references and schemas, and name the trade-offs.',
      ],
      hint: 'Separate the self-contained tree (a recipe) from the shared entities that many recipes point at.',
      model: [
        '<b>Recipe pages.</b> Store the steps and ingredient lines together as a bounded JSON value. One lookup fetches that tree, not the translated ingredient names. At 6,000 reads/s, measure the cost of those lookups too. Keep unbounded reviews separate to avoid repeatedly growing the recipe.',
        '<b>Ingredients normalised by ID.</b> The 400,000 × 12 = 4.8 million lines point to only 1,500 ingredients. Store quantity and <code>ingredient_id</code> on each line, and one name per ingredient and language in a shared table. A correction changes one translation rather than every recipe using it. Join or batch the lookups for a page; refresh any cached labels after corrections.',
        '<b>Find conflicts, then exclude them.</b> Join person → allergen ← ingredient ← recipe on IDs to get recipes with a known conflict. Exclude a recipe if <b>any</b> line matches, not just when every line matches. Keep unverified imports out of recommendations: missing links do not prove safety. Fixed-depth joins suffice here; use recursive SQL or a variable-length graph path for nested allergen groups.',
        '<b>Schemas.</b> Use schema-on-write for core recipes and ingredients, which all share one structure the database should guarantee. Use schema-on-read for raw partner imports, because an external system dictates their format. Normalise them into the core shape when you ingest them.',
        '<b>Trade-offs.</b> A single database with JSON columns and joins can serve both page reads and conflict checks. To look up recipes by ingredient, index the ingredient IDs or maintain a recipe–ingredient table in the same transaction. A separate graph store offers other traversal options but introduces a risk that the conflict check sees stale links.',
      ],
      rubric: [
        'Stores each recipe as a self-contained document (or JSON column) and justifies it by whole-page reads and locality.',
        'Normalises ingredients by ID, citing many-to-one (about 4.8 M lines → 1,500 ingredients) and the rename/translation cost of duplicated text.',
        'Traces the many-to-many conflict path, excludes any recipe with a match, and distinguishes unknown ingredients from verified data.',
        'Uses schema-on-read for partner imports and an enforced schema for core data, with a reason for each.',
        'Names the hybrid vs. polyglot trade-off and keeps growing data out of the recipe document.',
      ],
      ref: { lesson: 'c2-relationships-history', step: 8 },
    },
    {
      id: 'ticket-join-inflation',
      type: 'choice',
      level: 'intermediate',
      sections: ['The object-relational mismatch'],
      title: 'Why does the support dashboard report six hours?',
      prompt: [
        'Ticket 42 has exactly two work entries, both for one hour, and three tags. Each entry and tag has its own unique ID. The query reports six hours instead of two.',
        'The dashboard needs one row per ticket with total hours and all tag names. Which fix also works when several entries have the same duration?',
      ],
      code: `SELECT t.id, SUM(w.hours), array_agg(g.name)
FROM tickets t
JOIN work_entries w ON w.ticket_id = t.id
JOIN tags g ON g.ticket_id = t.id
WHERE t.id = 42
GROUP BY t.id;`,
      options: [
        'Replace SUM(w.hours) with SUM(DISTINCT w.hours).',
        'Use LEFT JOIN for both child tables and keep the same aggregates.',
        'Aggregate hours and tag names separately by ticket_id, then join each summary to the ticket.',
        'Add DISTINCT immediately after SELECT to remove duplicate result rows.',
      ],
      answer: 2,
      hint: 'Write down the pairs of work-entry ID and tag ID that reach SUM.',
      explain: [
        'Each work entry joins to three tags, so six pairs reach the aggregates. Grouping each child table first gives one hours total and one tag list per ticket. Joining those results does not multiply either list.',
        'DISTINCT on hours would count the two legitimate one-hour entries only once. DISTINCT on the final result runs after the damage, and outer joins still produce every matching pair.',
      ],
      ref: { lesson: 'c2-relational-document', step: 7 },
    },
    {
      id: 'device-loan-directions',
      type: 'match',
      level: 'beginner',
      sections: ['Many-to-one and many-to-many relationships'],
      title: 'Which way does the loan relationship run?',
      prompt: 'A lab records one loan per checkout. Each loan names exactly one engineer and one device. An engineer can borrow many devices. Over time, many engineers can borrow the same device, but it can be on loan to at most one engineer at a time. Classify each relationship <b>from left to right</b> by what the rules allow.',
      pairs: [
        ['Loan → engineer who checked out the device', 'Many-to-one'],
        ['Engineer → loans in that engineer’s history', 'One-to-many'],
        ['Engineer → devices borrowed over the entire history', 'Many-to-many'],
        ['Device → loans recorded for that device over time', 'One-to-many'],
        ['Device currently on loan → current borrower', 'Many-to-one'],
      ],
      hint: 'For each row, ask whether a single item on either side can have several partners. Notice the time window.',
      explain: [
        'A loan links one engineer and one device, but either can appear on many loans. Looking through those loans across time gives a many-to-many relationship between engineers and devices.',
        'A current checkout is different: several devices can be with one engineer, but no checked-out device can be with two engineers at once. Reversing the arrow or ignoring the time window changes the answer.',
      ],
      ref: { lesson: 'c2-relationships-history', step: 3 },
    },
    {
      id: 'webhook-validation-boundary',
      type: 'multi',
      level: 'intermediate',
      sections: ['Relational vs. document databases today'],
      title: 'The webhook was accepted. Is the amount valid?',
      prompt: [
        'A table requires a unique non-null event ID and a non-null payload of native JSON type. There are no other checks. All three payloads below are valid JSON and have new IDs.',
        'The billing reader accepts only a numeric <code>cents</code> field. It sends missing or nonnumeric values to review without converting them. Which statements are true?',
      ],
      data: {
        head: ['Event ID', 'Payload'],
        rows: [['A', '{"cents": 850}'], ['B', '{"cents": "850"}'], ['C', '{"amount": 850}']],
      },
      options: [
        'The database can accept all three events.',
        'The JSON type alone forces cents to have the same type in every payload.',
        'The billing reader accepts A and sends B and C to review.',
        'An exact replay of A as a new insert with the same event ID violates the uniqueness rule.',
        'Because the reader checks cents, the database must also reject C before storing it.',
      ],
      answers: [0, 2, 3],
      hint: 'Separate the rules the table checks from the assumptions made by the billing reader.',
      explain: [
        'The database checks JSON syntax and the declared ID and nullability rules. None of those rules specifies a field named cents. A repeated ID fails even if its payload is unchanged.',
        'The billing reader enforces a different contract: a JSON string is not a number, and amount is not cents. One table can enforce some structure on write and leave other structure to readers.',
      ],
      ref: { lesson: 'c2-schema-locality', step: 1 },
    },
    {
      id: 'catalogue-projection-bytes',
      type: 'number',
      level: 'intermediate',
      sections: ['Relational vs. document databases today'],
      title: 'The response got smaller. Did the disk read less?',
      prompt: [
        'A catalogue search returns 40 different products. Plan A fetches each entire 64 KiB document from storage and returns only its title and price. Plan B reads exactly five 8 KiB index pages containing all required fields and never fetches a document.',
        'Assume a cold cache, no compression, no other reads and no page reuse. The client receives the same result in both plans. How many <b>KiB of storage reads</b> does Plan B save per search?',
      ],
      answer: 2520,
      unit: 'KiB',
      hint: 'Count the storage units each plan actually touches. Leave the size of the HTTP response out of it.',
      explain: [
        'Plan A reads 40 × 64 = 2,560 KiB. The covering index in Plan B supplies both fields in 5 × 8 = 40 KiB. The saving is 2,560 − 40 = <b>2,520 KiB</b>.',
        'A projection limits returned fields, not necessarily bytes read from storage. The saving comes from skipping the full documents, not from shortening a response that was already small.',
      ],
      ref: { lesson: 'c2-schema-locality', step: 4 },
    },
    {
      id: 'uneven-reducer-batches',
      type: 'choice',
      level: 'advanced',
      sections: ['MapReduce querying'],
      title: 'The latency average changes when the job is split',
      prompt: 'A report needs the arithmetic mean of all request latencies for one endpoint. One worker sees 10 ms and 20 ms. Another sees 90 ms. Every request is counted exactly once, and all arithmetic is exact. The framework can merge partial results in any grouping. Which strategy remains correct for any nonempty batch sizes?',
      options: [
        'Emit (sum, count), add corresponding fields at every merge and divide once at the end.',
        'Emit a mean from each worker and take the arithmetic mean of those means.',
        'Add worker means and divide by the total number of requests.',
        'Add worker sums and divide by the number of workers.',
      ],
      answer: 0,
      hint: 'Compare the weight of the 90 ms request in a single pass with its weight after a split.',
      explain: [
        'Merge (30, 2) and (90, 1) to get (120, 3). The final mean is <b>40 ms</b>. Addition preserves both totals through any grouping.',
        'Averaging 15 and 90 gives 52.5 ms because it weights the two workers equally, not the three requests. A pure reducer can still be wrong if its partial results lose information.',
      ],
      ref: { lesson: 'c2-declarative-queries', step: 6 },
    },
    {
      id: 'duplicate-incident-paths',
      type: 'choice',
      level: 'advanced',
      sections: ['Property graphs', 'The Cypher query language'],
      title: 'Why did the outage page list Checkout three times?',
      prompt: [
        'Each service has a unique ID. S1 and S2 are different services, both named Checkout. There is one database vertex D. The table lists every directed DEPENDS_ON edge, with no duplicates.',
        'The query below returns three rows named Checkout. The pager needs one entry per affected service, even if two services share a display name. Which replacement for RETURN fixes it?',
      ],
      data: {
        head: ['Tail', 'Head'],
        rows: [['S1', 'D'], ['S1', 'Cache'], ['Cache', 'D'], ['S2', 'D']],
      },
      code: `MATCH (s:Service)-[:DEPENDS_ON*1..]->(d:Database {id: 'D'})
WHERE s.id IN ['S1', 'S2']
RETURN s.name`,
      options: [
        'RETURN DISTINCT s.name',
        'RETURN s.id, s.name',
        'RETURN DISTINCT d.id, s.name',
        'RETURN DISTINCT s.id, s.name',
      ],
      answer: 3,
      hint: 'Write down the starting service ID for each matching path before projecting any names.',
      explain: [
        'S1 reaches D directly and through Cache. S2 reaches D directly. The path matches therefore start at S1, S1 and S2. DISTINCT on service ID and name collapses the two S1 rows but keeps S2.',
        'Returning the ID without DISTINCT still gives three rows. Deduplicating by name alone, even with the constant database ID, merges two real services into one.',
      ],
      ref: { lesson: 'c2-property-graphs', step: 6 },
    },
    {
      id: 'rdf-text-dead-end',
      type: 'multi',
      level: 'intermediate',
      sections: ['Triple-stores and SPARQL'],
      title: 'A depot disappears from a region report',
      prompt: 'Two importers represent depots differently. The first table column below contains subjects, and quoted objects are text literals. All other terms are identifiers in the same namespace. There are no other triples or inference rules. Which statements about the query are correct?',
      data: {
        head: ['Subject', 'Predicate', 'Object'],
        rows: [
          [':east', ':locatedIn', ':port'],
          [':west', ':locatedIn', '"Port"'],
          [':port', ':name', '"Port"'],
          [':port', ':within', ':coast'],
          [':coast', ':name', '"Coast"'],
        ],
      },
      code: `PREFIX : <urn:depots:>
SELECT ?depot WHERE {
  ?depot :locatedIn / :within* / :name "Coast" .
}`,
      options: [
        'Both depots match because the text "Port" equals the name of :port.',
        'Only :east matches in the supplied data.',
        'Replacing the object "Port" on the :west triple with :port makes both match.',
        'Removing the final / :name while retaining "Coast" as the target still matches :east.',
      ],
      answers: [1, 2],
      hint: 'For each depot, identify the exact object reached after the first step. Which triples can start there?',
      explain: [
        'East reaches :port, then :coast, then the literal "Coast". West reaches the literal "Port". No triple starts at that literal, and the query never looks up a vertex by matching its display name.',
        'Linking West to :port repairs the path. The final :name step matters independently: :coast is an identifier, not the string "Coast". Zero WITHIN hops do not make either required step optional.',
      ],
      ref: { lesson: 'c2-triples-datalog', step: 4 },
    },
    {
      id: 'nested-team-approvers',
      type: 'design',
      level: 'advanced',
      sections: ['The foundation: Datalog', 'Graph queries in SQL'],
      title: 'Find every approver without paging anyone twice',
      prompt: [
        'A release tool records <code>member(person, team)</code> and <code>child(team, parent)</code>. A person can join several teams, and a team can have several parents. A release for a team notifies its direct members and everyone in its descendant teams, once per person ID. There is no depth limit. Bad imports can introduce cycles.',
        'For a release by <b>platform</b>, design reusable Datalog rules or a recursive SQL query. Show the direction of traversal, the starting facts, how to terminate on cycles, and exactly which person IDs the example notifies. Explain how to avoid merging two users with the same display name.',
      ],
      code: `member(p1, platform).  member(p2, web).
member(p2, mobile).    member(p3, tools).
member(p4, company).
child(web, platform).  child(mobile, platform).
child(tools, web).     child(web, tools).
child(platform, company).`,
      hint: 'Trace direct members separately from inherited members. Decide what counts as a new result if the same team is reached twice.',
      model: [
        '<b>Use sets of ID pairs.</b> Define <code>approver(P, T) :- member(P, T).</code> and <code>approver(P, T) :- child(C, T), approver(P, C).</code> Query <code>approver(P, platform)</code>. The first rule includes direct members without requiring a child edge.',
        '<b>Follow the right direction.</b> Membership propagates from child C to parent T. Equivalently, start at platform and look for child edges whose second argument is the current team. Do not descend from platform to its parent company.',
        '<b>Stop on repeated facts.</b> Only add a previously unseen (person ID, team ID) pair. The finite set of people and teams bounds the possible pairs, even when web and tools point to each other. Stop when a round adds nothing. In SQL, use UNION on team IDs in the recursive step, without a changing depth column, then join members and select distinct person IDs.',
        '<b>Notify after collecting the set.</b> p1 qualifies directly, p2 through web and mobile, and p3 through tools and web. p4 only belongs to the parent company. The result is <b>{p1, p2, p3}</b>. Look up names after deduplication so namesakes remain separate.',
      ],
      rubric: [
        'Includes direct members even if the target team has no children.',
        'Gives a recursive rule or join with the child and parent arguments in the correct positions.',
        'Uses a finite set of IDs or ID pairs and explains why the web–tools cycle stops adding results.',
        'Derives p1, p2 and p3, excludes p4 and explains both paths to p2.',
        'Deduplicates by person ID before notification, not by path or display name.',
      ],
      ref: { lesson: 'c2-triples-datalog', step: 7 },
    },
  ],
};

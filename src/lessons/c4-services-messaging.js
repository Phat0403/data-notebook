// Chapter 4 · Encoding and Evolution — REST and RPC services, RPC's fundamental problems, current directions, versioning, and message-passing (brokers, actor frameworks) (pp. 127–135)

export default {
  id: 'c4-services-messaging',
  chapter: 4,
  order: 6,
  title: 'Services and Messages: REST, RPC, Brokers, Actors',
  summary: 'Four ways encoded data crosses a network boundary — REST/SOAP services, RPC’s uneasy pretense of a local call, message brokers, and distributed actors — and what each means for compatibility.',
  minutes: 16,
  level: 'intermediate',
  pages: '127–135',
  covers: ['Data flow through services: REST and RPC', 'Message passing data flow'],
  legend: ['req', 'res', 'event', 'fail'],
  metrics: [
    { id: 'differences', label: 'Ways RPC ≠ local call', icon: 'TriangleAlert' },
  ],
  goals: [
    { text: 'Clients, servers, and services; REST vs. SOAP philosophies', step: 2 },
    { text: 'Why RPC’s “make it look like a local call” goal is fundamentally flawed', step: 4 },
    { text: 'Modern RPC: futures, streams, service discovery — and why REST still wins public APIs', step: 5 },
    { text: 'RPC compatibility rules, and the lack of a standard API versioning scheme', step: 6 },
    { text: 'Message brokers: buffering, redelivery, fan-out, decoupling', step: 8 },
    { text: 'Distributed actor frameworks and their rolling-upgrade pitfalls', step: 9 },
  ],
  steps: [
    {
      short: 'Client / server',
      tag: 'setup',
      title: 'Services: the client/server arrangement',
      body: [
        'Processes that talk over a network most commonly split into <b>clients</b> and <b>servers</b>: servers expose an API — a <span class="term">service</span> — and clients connect and make requests. The web works this way: browsers GET pages and POST data to web servers. Native apps and JavaScript (via Ajax/<code>XMLHttpRequest</code>) are clients too, usually getting back data (often JSON) rather than HTML.',
        'A server can itself be a client of another service — this decomposition into many small, independently deployable services is <span class="term">service-oriented architecture</span> (SOA), rebranded today as <b>microservices</b>. The whole point is independent deployability, which needs exactly the compatibility we’ve been discussing.',
      ],
      metrics: { differences: null },
      scene: {
        nodes: {
          phone: { kind: 'phone', x: 0, y: 5, label: 'Mobile client' },
          web: { kind: 'client', x: 0, y: 13, label: 'Browser (Ajax)' },
          svcA: { kind: 'server', x: 18, y: 9, label: 'Service A' },
          svcB: { kind: 'server', x: 34, y: 4, label: 'Service B' },
          svcC: { kind: 'server', x: 34, y: 14, label: 'Service C' },
        },
        links: { a: { from: 'phone', to: 'svcA' }, b: { from: 'web', to: 'svcA' }, c: { from: 'svcA', to: 'svcB' }, d: { from: 'svcA', to: 'svcC' } },
        flows: [{ link: 'a', kind: 'req', rate: 0.8 }, { link: 'c', kind: 'req', rate: 0.8 }],
      },
    },
    {
      short: 'REST vs SOAP',
      tag: 'tradeoff',
      title: 'Two philosophies for web services',
      body: [
        '<span class="term">REST</span> is not a protocol but a design philosophy built on HTTP: resources identified by URLs, HTTP itself handles caching, auth and content negotiation; an API following these principles is “RESTful”.',
        '<span class="term">SOAP</span> is an XML-based protocol that mostly avoids HTTP’s own features, wrapped in the sprawling WS-* standard family and described by WSDL — enabling code generation but not human-readable, and leaning hard on vendor tooling. Despite being “standardized”, different vendors’ SOAP implementations often fail to interoperate. REST has been gaining ground, especially for cross-organization integration and microservices.',
      ],
      metrics: { differences: null },
      scene: {
        nodes: {
          rest: { kind: 'server', x: 0, y: 4, label: 'RESTful API', sub: 'HTTP + JSON, URLs', tone: 'green' },
          soap: { kind: 'server', x: 20, y: 4, label: 'SOAP service', sub: 'WSDL + WS-*', tone: 'gray' },
          curl: { kind: 'client', x: 0, y: 13, label: 'curl / browser' },
          tool: { kind: 'worker', x: 20, y: 13, label: 'vendor tooling required', state: 'dim' },
        },
        links: { a: { from: 'curl', to: 'rest' }, b: { from: 'tool', to: 'soap' } },
        flows: [{ link: 'a', kind: 'req', rate: 0.8 }],
      },
    },
    {
      short: 'Not a local call',
      tag: 'problem',
      title: 'RPC’s goal: a network call that looks local',
      body: [
        '<span class="term">Remote Procedure Call</span> (RPC, since the 1970s) tries to make a network request look like a plain function call — <span class="term">location transparency</span>. Older examples (Java RMI/EJB, Microsoft’s DCOM, CORBA) chased this hard, and CORBA in particular is excessively complex with no real forward/backward compatibility story.',
        'The idea is seductive but flawed, because a network call differs from a local one in fundamental ways.',
      ],
      metrics: { differences: null },
      scene: {
        nodes: {
          caller: { kind: 'app', x: 0, y: 5, label: 'Caller code', sub: 'looks like foo()' },
          stub: { kind: 'worker', x: 16, y: 5, label: 'RPC stub', sub: 'hides the network', state: 'focus' },
          remote: { kind: 'server', x: 32, y: 5, label: 'Remote service' },
        },
        links: { a: { from: 'caller', to: 'stub' }, b: { from: 'stub', to: 'remote', dash: true } },
        flows: [{ link: 'b', kind: 'req', rate: 0.6 }],
      },
    },
    {
      short: 'Six differences',
      tag: 'problem',
      title: 'Six ways a network call is not a function call',
      body: [
        'A local call is predictable and under your control; a <b>network request can be lost</b>, or the remote machine slow or down — entirely outside your control. A local call returns, throws, or never returns; a network call adds a fourth outcome, a <b>timeout</b>, leaving you not knowing whether it actually happened.',
        'Retrying a timed-out request risks <b>double execution</b> unless you build in deduplication. Local calls take roughly constant time; network latency is <b>wildly variable</b>. You can pass pointers locally; over the network, every argument must be <b>encoded</b> into bytes. And client/server may use <b>different languages</b>, forcing the RPC framework to translate datatypes (recall JavaScript’s >2⁵³ number problem).',
      ],
      callout: { kind: 'insight', text: 'Conclusion: don’t try to make a remote service look too much like a local object — it is a fundamentally different thing. Part of REST’s appeal is that it never hides that it’s a network protocol.' },
      metrics: { differences: 6 },
      scene: {
        groups: {
          diffs: {
            x: 0, y: 1, label: 'Local call vs. network call', dir: 'col', cw: 30, tone: 'red',
            cells: [
              'predictable  →  may be lost / slow / down',
              'return, throw, or hang  →  + silent timeout',
              'exactly-once  →  retry risks double execution',
              'constant latency  →  wildly variable latency',
              'pass a pointer  →  must encode to bytes',
              'same language  →  cross-language type mismatch',
            ],
          },
        },
      },
    },
    {
      short: 'Modern RPC',
      tag: 'technique',
      title: 'Current RPC frameworks are more honest about this',
      body: [
        'RPC hasn’t gone away: Thrift and Avro ship RPC support, <span class="term">gRPC</span> runs RPC over Protocol Buffers, Finagle builds on Thrift, Rest.li uses JSON over HTTP. The newer generation leans into the difference rather than hiding it — Finagle and Rest.li use <b>futures/promises</b> for async, fallible calls and easy fan-out to several services in parallel; gRPC supports <b>streams</b>, a series of requests/responses over time, not just one-shot calls. Some also offer <span class="term">service discovery</span> (finding a service’s current IP/port).',
        'A custom binary RPC protocol can beat generic JSON-over-REST on performance, but REST’s real strength is everything around it: you can poke it with a browser or <code>curl</code>, no codegen needed, and it has a huge tooling ecosystem (caches, proxies, firewalls, monitoring). That is why REST dominates <b>public</b> APIs, while RPC frameworks mostly serve calls <b>within</b> one organization’s datacenter.',
      ],
      metrics: { differences: 6 },
      scene: {
        nodes: {
          a: { kind: 'server', x: 0, y: 4, label: 'Service A' },
          b: { kind: 'server', x: 18, y: 0, label: 'Service B' },
          c: { kind: 'server', x: 18, y: 9, label: 'Service C' },
          disc: { kind: 'index', x: 34, y: 4, label: 'Service discovery' },
        },
        links: { x: { from: 'a', to: 'b' }, y: { from: 'a', to: 'c' }, z: { from: 'a', to: 'disc', dash: true } },
        flows: [{ link: 'x', kind: 'req', rate: 0.8 }, { link: 'y', kind: 'req', rate: 0.8 }],
      },
    },
    {
      short: 'Only one direction',
      tag: 'technique',
      title: 'RPC evolution: a simplifying assumption',
      body: [
        'For RPC, you can usually assume <b>servers upgrade before clients</b> — so you only strictly need <b>backward compatibility on requests</b> (server reads old-client requests) and <b>forward compatibility on responses</b> (old client reads new-server responses). Each framework inherits its compatibility rules from its encoding: Thrift, gRPC/Protobuf and Avro RPC follow their own schema-evolution rules; SOAP’s XML Schemas evolve too, but with subtle pitfalls; RESTful JSON APIs usually treat adding optional request params or new response fields as compatible changes.',
        'Cross-organization RPC is harder still — the provider can’t force clients to upgrade, so compatibility may need to be maintained indefinitely, or multiple API versions run side by side. There is no agreed standard for <b>API versioning</b>: common tactics are a version number in the URL or the <code>Accept</code> header, or storing a client’s chosen version server-side against its API key.',
      ],
      metrics: { differences: 6 },
      scene: {
        nodes: {
          oldc: { kind: 'client', x: 0, y: 5, label: 'Old client', sub: 'lags behind' },
          news: { kind: 'server', x: 18, y: 5, label: 'New server', tone: 'green' },
        },
        links: { req: { from: 'oldc', to: 'news', label: 'backward compat' }, res: { from: 'news', to: 'oldc', label: 'forward compat', curve: 0.3 } },
        flows: [{ link: 'req', kind: 'req', rate: 0.8 }, { link: 'res', kind: 'res', rate: 0.8 }],
      },
    },
    {
      short: 'Via a broker',
      tag: 'setup',
      title: 'Message passing: between RPC and databases',
      body: [
        '<span class="term">Asynchronous message passing</span> sits between RPC and databases: like RPC, a message reaches another process with low latency; like a database, it doesn’t go over a direct connection but through an intermediary — a <span class="term">message broker</span> (a.k.a. message queue, message-oriented middleware) — that stores the message temporarily.',
        'Unlike RPC, this is usually <b>one-way</b>: the sender publishes a message and moves on without waiting for a reply (a reply, if any, typically travels on a separate channel). That is what makes it asynchronous.',
      ],
      metrics: { differences: 6 },
      scene: {
        nodes: {
          sender: { kind: 'app', x: 0, y: 5, label: 'Sender' },
          broker: { kind: 'queue', x: 18, y: 5, label: 'Message broker' },
          recv: { kind: 'app', x: 34, y: 5, label: 'Recipient' },
        },
        links: { a: { from: 'sender', to: 'broker' }, b: { from: 'broker', to: 'recv' } },
        flows: [{ link: 'a', kind: 'event', rate: 0.8 }, { link: 'b', kind: 'event', rate: 0.8, back: false }],
      },
    },
    {
      short: 'Why a broker',
      tag: 'technique',
      title: 'What a broker buys you over direct RPC',
      body: [
        'A broker <b>buffers</b> messages if the recipient is slow or unavailable, improving reliability. It <b>redelivers</b> messages to a process that crashed, preventing loss. The sender never needs the recipient’s IP/port — handy when VMs come and go in the cloud. One message can <b>fan out</b> to several recipients. And it <b>decouples</b> sender from recipient: the sender just publishes and doesn’t care who, if anyone, is listening.',
        'Historically dominated by commercial middleware (TIBCO, IBM WebSphere, webMethods); today open-source brokers like RabbitMQ, ActiveMQ, NATS and Apache Kafka are popular (Chapter 11 compares them). One process sends to a named <b>queue or topic</b>; the broker delivers to one or more consumers. Many producers and many consumers can share a topic, and a consumer can chain messages onward to another topic, or back to a reply queue for a request/response-like flow.',
      ],
      metrics: { differences: 6 },
      scene: {
        groups: {
          perks: {
            x: 0, y: 1, label: 'Broker advantages over direct RPC', dir: 'col', cw: 24, tone: 'orange',
            cells: ['buffer while recipient is down/overloaded', 'redeliver after a crash — no lost messages', 'sender doesn’t need recipient’s address', 'fan-out to many consumers', 'sender and recipient fully decoupled'],
          },
        },
      },
    },
    {
      short: 'Any encoding',
      tag: 'technique',
      title: 'Brokers don’t enforce a data model',
      body: [
        'A message is just bytes plus some metadata — brokers don’t care whether it’s JSON, Avro, Protobuf or anything else. If that encoding is itself backward and forward compatible, publishers and consumers can be deployed independently, in any order, with full flexibility.',
        'If a consumer re-publishes a message onward to another topic, it must take the same care discussed for databases: <b>preserve fields it doesn’t understand</b>, rather than silently dropping them when it re-encodes (the Figure 4-7 problem, one hop further down the chain).',
      ],
      metrics: { differences: 6 },
      scene: {
        nodes: {
          p1: { kind: 'app', x: 0, y: 4, label: 'Producer' },
          t1: { kind: 'queue', x: 15, y: 4, label: 'Topic A' },
          mid: { kind: 'worker', x: 30, y: 4, label: 'Consumer', sub: 're-publishes' },
          t2: { kind: 'queue', x: 45, y: 4, label: 'Topic B', tone: 'teal' },
        },
        links: { a: { from: 'p1', to: 't1' }, b: { from: 't1', to: 'mid' }, c: { from: 'mid', to: 't2' } },
        flows: [{ link: 'a', kind: 'event', rate: 0.8 }, { link: 'c', kind: 'event', rate: 0.8 }],
      },
    },
    {
      short: 'Actors',
      tag: 'case',
      title: 'Distributed actor frameworks',
      body: [
        'The <span class="term">actor model</span> is a concurrency model within a single process: instead of juggling threads, locks and race conditions, logic lives in <b>actors</b> that talk only via asynchronous messages, processing one message at a time (delivery is not guaranteed — messages can be lost). <b>Distributed</b> actor frameworks stretch this same model across multiple nodes, transparently encoding a message to bytes when sender and recipient land on different nodes.',
        'Because the model already assumes messages can be lost even locally, location transparency fits it better than it fits RPC — but rolling upgrades still demand forward/backward compatible encoding, since messages cross between old- and new-version nodes.',
      ],
      metrics: { differences: 6 },
      scene: {
        nodes: {
          a1: { kind: 'worker', x: 0, y: 4, label: 'Actor A', sub: 'node 1' },
          a2: { kind: 'worker', x: 16, y: 4, label: 'Actor B', sub: 'node 1' },
          a3: { kind: 'worker', x: 32, y: 4, label: 'Actor C', sub: 'node 2', tone: 'green' },
        },
        links: { a: { from: 'a1', to: 'a2' }, b: { from: 'a2', to: 'a3', dash: true } },
        flows: [{ link: 'a', kind: 'event', rate: 0.8 }, { link: 'b', kind: 'event', rate: 0.8 }],
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: four data-flow modes, one underlying concern',
      body: [
        'REST/SOAP services, RPC, message brokers and distributed actors all move encoded bytes between processes that may be running different code versions — which is exactly why this whole chapter’s compatibility rules matter everywhere, not just inside one database.',
      ],
      compare: {
        head: ['Mode', 'Coupling', 'Rolling-upgrade story'],
        rows: [
          ['REST', 'direct, synchronous', 'optional request params / new response fields are safe'],
          ['RPC (gRPC, Thrift, Avro)', 'direct, synchronous', 'inherits the underlying encoding’s rules'],
          ['Message broker', 'decoupled via queue/topic', 'needs back/forward-compatible message encoding'],
          ['Distributed actors', 'decoupled, message-only', 'Akka: swap in Protobuf; Orleans/Erlang: plan carefully'],
        ],
      },
      quiz: {
        q: 'Akka defaults to Java’s built-in serialization for actor messages. What is the consequence for rolling upgrades?',
        options: ['No forward/backward compatibility by default, unless you swap in something like Protocol Buffers', 'Rolling upgrades work automatically because actors already tolerate lost messages', 'It only matters for actors on the same node'],
        answer: 0,
        explain: 'Java’s built-in serialization provides no compatibility guarantees across versions, so Akka’s rolling upgrades need a different serializer, such as Protocol Buffers, to be safe.',
      },
      metrics: { differences: 6 },
      scene: {
        nodes: {
          rest: { kind: 'server', x: 0, y: 1, label: 'REST', tone: 'green' },
          rpc: { kind: 'server', x: 12, y: 1, label: 'RPC' },
          broker: { kind: 'queue', x: 24, y: 1, label: 'Broker', tone: 'orange' },
          actor: { kind: 'worker', x: 36, y: 1, label: 'Actors' },
        },
      },
    },
  ],
};

// Chapter 4 · Encoding and Evolution — REST and RPC services, RPC's fundamental problems, current directions, versioning, and message-passing (brokers, actor frameworks) (pp. 127–135)

export default {
  id: 'c4-services-messaging',
  chapter: 4,
  order: 6,
  title: 'Services and Messages: REST, RPC, Brokers, Actors',
  summary: 'Two of the three data-flow modes: services (REST and RPC) and asynchronous message passing (brokers and actors), and what each needs for compatibility.',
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
        'Processes on a network usually split into <b>clients</b> and <b>servers</b>. A server exposes an API. That API is a <span class="term">service</span>. Clients connect and make requests. The web works this way. Browsers GET pages and POST data.',
        'A native app is a client too. So is JavaScript in the browser, using Ajax and <code>XMLHttpRequest</code>. Those clients usually get data such as JSON, not HTML. A server can also be a client of another service.',
        'Splitting one application into small services that each deploy on their own is <span class="term">service-oriented architecture</span> (SOA). The newer name is <b>microservices</b>. That only works if old and new versions can still read each other’s data.',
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
        '<span class="term">REST</span> is not a protocol. It is a way of using HTTP. Resources have URLs. HTTP itself does caching, authentication, and content type. An API built this way is called RESTful.',
        '<span class="term">SOAP</span> is an XML protocol. It mostly ignores HTTP’s own features. It sits in the large WS-* family, and WSDL describes the API. WSDL can generate code, but people cannot read it easily, so you depend on vendor tools. Different vendors’ SOAP stacks often fail to talk to each other. REST has been gaining ground for calls between organizations, and for microservices.',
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
        'A <span class="term">remote procedure call</span> (RPC) has been around since the 1970s. It tries to make a network request look like a function call in the same process. That goal is called <span class="term">location transparency</span>. Java RMI and Enterprise JavaBeans only work in Java. DCOM only works on Microsoft platforms. CORBA is very complex, and it does not give you backward or forward compatibility.',
        'The idea looks convenient. It is flawed, because a network call is not a local call.',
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
        'Imagine calling <code>charge(orderId)</code>. A timeout could mean the request never arrived, the server is slow or the charge succeeded and the reply was lost. Unlike a local return value, the timeout tells you nothing definitive about the outcome.',
        'A retry can charge twice. Assign one key per intended charge and have the server remember the result. Repeating the request then has the same effect as one attempt (<span class="term">idempotence</span>).',
        'Remote calls also have variable delay. Arguments must be encoded, not passed as memory pointers. Different languages can interpret a number differently, as with a 64-bit ID in JSON.',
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
              'a retry does not repeat the call  →  a retry can run the action twice',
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
        'RPC is still in use. Thrift and Avro include it. <span class="term">gRPC</span> is RPC on Protocol Buffers. Finagle uses Thrift. Rest.li uses JSON over HTTP. Newer frameworks do not pretend the call is local. Finagle and Rest.li use <b>futures</b> (promises) for work that is asynchronous and can fail. Futures also make it easier to call several services at once. gRPC supports <b>streams</b>: a series of requests and responses, not one of each. Some also offer <span class="term">service discovery</span>, so a client can find the current IP address and port.',
        'A custom binary RPC protocol can be faster than JSON over REST. REST is easier to try. A browser or <code>curl</code> is enough, and you do not generate code. The tools around it are many: caches, proxies, firewalls, and monitoring. REST seems to be the main style for <b>public</b> APIs. RPC is mainly for calls inside one organization, usually in one datacenter.',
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
      short: 'Servers first',
      tag: 'technique',
      title: 'RPC evolution: a simplifying assumption',
      body: [
        'It is reasonable to assume <b>servers are updated first</b>, and clients second. A request then needs <b>backward compatibility</b>: the new server reads what an old client wrote. A response needs <b>forward compatibility</b>: the old client reads what the new server wrote.',
        'Those rules come from the encoding. Thrift, gRPC (Protocol Buffers), and Avro RPC follow their own schema rules. SOAP uses XML Schema, which can evolve, with some pitfalls. REST responses are usually JSON with no formal schema. An optional request parameter, or a new field on a response, is usually treated as compatible.',
        'Across organizations the provider cannot force an upgrade, so compatibility may have to last indefinitely. A breaking change often means running more than one API version at once. There is no agreed way to name the version. Common choices are a number in the URL, a number in the HTTP Accept header, or the client’s chosen version stored on the server against its API key.',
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
        '<span class="term">Asynchronous message passing</span> sits between RPC and databases. Like RPC, a message reaches another process quickly. Like a database, it does not use a direct connection. It goes through a <span class="term">message broker</span> (also called a message queue, or message-oriented middleware). The broker holds the message for a short time.',
        'Unlike RPC, this is usually <b>one-way</b>. The sender publishes and does not wait. A reply, if there is one, usually goes on a separate channel. That is what makes it asynchronous.',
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
        'If the email worker is down, a durable broker can buffer signup events. A replacement worker can receive an unacknowledged message again. If the original worker sent the email before crashing, that retry could send it twice.',
        'The producer addresses a named queue or topic rather than a machine. Multiple subscribers can react independently. Check the broker’s retention and acknowledgment settings before relying on recovery.',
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
        'A message is bytes plus some metadata. The broker does not care if those bytes are JSON, Avro, or Protobuf. If the encoding is backward compatible and forward compatible, you can deploy publishers and consumers independently. Either side can move first.',
        'If a consumer republishes a message to another topic, it must <b>keep fields it does not understand</b>. Dropping them on the way through is the Figure 4-7 loss, one hop further along.',
      ],
      metrics: { differences: 6 },
      scene: {
        nodes: {
          p1: { kind: 'app', x: 0, y: 4, label: 'Producer' },
          t1: { kind: 'queue', x: 12, y: 4, label: 'Topic A' },
          mid: { kind: 'worker', x: 22, y: 4, label: 'Consumer', sub: 're-publishes' },
          t2: { kind: 'queue', x: 33, y: 4, label: 'Topic B', tone: 'teal' },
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
        'An <span class="term">actor</span> handles one asynchronous message at a time, so it does not deal with threads, locks, or deadlocks. Delivery is not guaranteed: in some error cases the message is lost. A distributed framework uses the same messages across nodes, and encodes them to bytes only when the recipient is on another node.',
        'Location transparency fits better here than in RPC, because a local message can already be lost. A rolling upgrade still needs both directions: a new-version node may send to an old-version node, and the other way around.',
        'In the versions described in the 2016 text, Akka used Java serialization by default. That has no forward or backward compatibility, unless you replace it with something like Protocol Buffers. The Orleans default described there did not support rolling upgrades. You start a new cluster, move the traffic, and shut the old cluster down, unless you install a custom serializer. Erlang OTP can rolling-upgrade, but changing a record schema is hard and has to be planned. Maps, added in R17 in 2014, may make that easier later.',
      ],
      metrics: { differences: 6 },
      scene: {
        nodes: {
          a1: { kind: 'worker', x: 0, y: 4, label: 'Actor A', sub: 'new version' },
          a2: { kind: 'worker', x: 16, y: 4, label: 'Actor B', sub: 'same node' },
          a3: { kind: 'worker', x: 32, y: 4, label: 'Actor C', sub: 'old version' },
        },
        links: { a: { from: 'a1', to: 'a2' }, b: { from: 'a2', to: 'a3', dash: true } },
        flows: [{ link: 'a', kind: 'event', rate: 0.8 }, { link: 'b', kind: 'event', rate: 0.8 }],
        notes: [{ x: 0, y: 11, w: 34, text: 'Both ways: new nodes send to old nodes, and old nodes send to new ones.', tone: 'amber' }],
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: services and message passing',
      body: [
        'The book’s three modes are databases, services, and asynchronous message passing. In a service, the client encodes a request. The server decodes it and encodes a response. The client decodes that response. With a broker or with actors, the sender encodes a message and the recipient decodes it.',
        'Databases need both directions. Old and new processes read and write the same rows. Services can update servers first. Requests are then backward compatible, and responses are forward compatible. Brokers and actors need both directions too. Each side can be deployed in either order.',
      ],
      compare: {
        head: ['Mode', 'Coupling', 'Rolling-upgrade story'],
        rows: [
          ['REST', 'direct, synchronous', 'usually safe: optional request params, new response fields'],
          ['RPC (gRPC, Thrift, Avro)', 'direct, synchronous', 'inherits the underlying encoding’s rules'],
          ['Message broker', 'decoupled via queue/topic', 'needs backward and forward compatible encoding'],
          ['Distributed actors', 'decoupled, message-only', 'Akka: Java serialization unless you plug in Protobuf. Orleans: new cluster. Erlang: plan record changes'],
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
          actor: { kind: 'worker', x: 32, y: 1, label: 'Actors' },
        },
      },
    },
  ],
};

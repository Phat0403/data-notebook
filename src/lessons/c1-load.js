// Chapter 1 · Scalability: Describing load — Twitter home timelines (pp. 8–11, Figures 1-2, 1-3)
const poster = { kind: 'user', x: 0, y: 6, label: 'User posts tweet' };
const reader = { kind: 'users', x: 34, y: 6, label: 'Followers read', sub: 'home timeline' };

const followsTables = {
  tweets: { x: 9, y: 0, label: 'tweets', cells: ['id', 'sender_id', 'text', 'timestamp'], tone: 'blue' },
  follows: { x: 9, y: 6, label: 'follows', cells: ['follower_id', 'followee_id'], tone: 'blue' },
  users: { x: 9, y: 12, label: 'users', cells: ['id', 'screen_name', 'profile_image'], tone: 'blue' },
};

const box = (x, y, label, cells, extra = {}) => ({ x, y, label, cells, ...extra });

export default {
  id: 'c1-load',
  chapter: 1,
  order: 3,
  title: 'Scalability: Describing Load (Twitter Fan-out)',
  summary: 'Before asking “does it scale?”, describe the load with numbers. Twitter shows why the right numbers matter.',
  minutes: 12,
  level: 'beginner',
  pages: '8–11',
  covers: ['Describing load'],
  legend: ['write', 'read'],
  metrics: [
    { id: 'post', label: 'Post tweet', icon: 'Pencil', unit: '/s' },
    { id: 'home', label: 'Home timeline reads', icon: 'Eye', unit: '/s' },
    { id: 'cachew', label: 'Timeline writes', icon: 'Copy', unit: '/s' },
  ],
  goals: [
    { text: 'Scalability is a question, not a label', step: 1 },
    { text: 'Load parameters: describe load with a few numbers', step: 2 },
    { text: 'Approach 1: merge timelines at read time', step: 4 },
    { text: 'Approach 2: fan out to per-user timeline caches', step: 5 },
    { text: 'Why the follower distribution is the key load parameter', step: 7 },
  ],
  steps: [
    {
      short: 'A question',
      tag: 'setup',
      title: '“Is it scalable?” is the wrong question',
      body: [
        'A system that works today may not work tomorrow. The common reason is <b>increased load</b>: 10,000 concurrent users become 100,000, or 1 million become 10 million.',
        '<span class="term">Scalability</span> is a system’s ability to cope with increased load. But it is not a label: saying “X is scalable” means nothing.',
        'The useful question is: <b>if the system grows in a particular way, what are our options for coping?</b> How do we add resources to handle it?',
      ],
      metrics: { post: null, home: null, cachew: null },
      scene: {
        nodes: {
          s: { kind: 'server', x: 0, y: 4, label: 'Today', sub: '10 k users', load: 0.35 },
          s2: { kind: 'server', x: 14, y: 4, label: 'Next year', sub: '100 k users', load: 0.98, state: 'hot', tags: [{ text: '10× load', tone: 'red' }] },
        },
        links: { g: { from: 's', to: 's2', label: 'growth', dash: true } },
      },
    },
    {
      short: 'Load parameters',
      tag: 'technique',
      title: 'Describe load with a few numbers',
      body: [
        'Before discussing growth (“what if load doubles?”), describe current load succinctly with <span class="term">load parameters</span>.',
        'Which ones depend on your architecture: requests per second to a web server, read/write ratio in a database, simultaneously active users in a chat room, cache hit rate…',
        'Sometimes the average case matters; sometimes the bottleneck is a <b>small number of extreme cases</b>.',
      ],
      metrics: { post: null, home: null, cachew: null },
      scene: {
        nodes: {
          a: { kind: 'server', x: 0, y: 0, label: 'Web server', tags: [{ text: 'requests / sec', tone: 'violet' }] },
          b: { kind: 'db', x: 12, y: 0, label: 'Database', tags: [{ text: 'reads : writes', tone: 'violet' }] },
          c: { kind: 'users', x: 0, y: 9, label: 'Chat room', tags: [{ text: 'active users', tone: 'violet' }] },
          d: { kind: 'cache', x: 12, y: 9, label: 'Cache', tags: [{ text: 'hit rate', tone: 'violet' }] },
        },
      },
    },
    {
      short: 'Twitter',
      tag: 'setup',
      title: 'Twitter, November 2012',
      body: [
        'Two main operations. <b>Post tweet</b>: publish a message to your followers — 4.6 k requests/s on average, over 12 k/s at peak. <b>Home timeline</b>: view recent tweets from people you follow — 300 k requests/s.',
        'Handling 12 k writes per second is fairly easy. Twitter’s challenge is <span class="term">fan-out</span>: each user follows many people, and is followed by many people.',
      ],
      callout: { kind: 'book', text: 'Fan-out comes from electronics: how many gate inputs one output drives. In data systems: how many requests to other services one incoming request causes.' },
      metrics: { post: '4.6 k', home: '300 k', cachew: null },
      scene: {
        nodes: {
          poster,
          tw: { kind: 'server', x: 12, y: 6, label: 'Twitter' },
          reader,
        },
        links: { p: { from: 'poster', to: 'tw', label: '4.6 k/s (12 k peak)' }, r: { from: 'tw', to: 'reader', label: '300 k/s' } },
        flows: [{ link: 'p', kind: 'write', rate: 0.5 }, { link: 'r', kind: 'read', rate: 2.4 }],
      },
    },
    {
      short: 'Approach 1',
      tag: 'technique',
      title: 'Approach 1: merge at read time',
      body: [
        'Posting simply inserts the tweet into one global <code>tweets</code> collection.',
        'Reading a home timeline looks up everyone you follow, finds their recent tweets, and merges them by time — a three-way join:',
        '<code>SELECT tweets.*, users.* FROM tweets JOIN users ON tweets.sender_id = users.id JOIN follows ON follows.followee_id = users.id WHERE follows.follower_id = current_user</code>',
      ],
      callout: { kind: 'warn', text: 'Writes are cheap; every one of the 300 k reads/s runs this join. The first version of Twitter struggled to keep up.' },
      metrics: { post: '4.6 k', home: '300 k', cachew: 0 },
      bad: ['home'],
      scene: {
        nodes: {
          poster,
          db: { kind: 'db', x: 24, y: 6, label: 'Join at read', state: 'hot', load: 0.95 },
          reader,
        },
        groups: followsTables,
        links: {
          p: { from: 'poster', to: 'tweets' },
          j1: { from: 'tweets', to: 'db' }, j2: { from: 'follows', to: 'db' }, j3: { from: 'users', to: 'db' },
          r: { from: 'db', to: 'reader', label: '300 k joins/s' },
        },
        flows: [{ link: 'p', kind: 'write', rate: 0.5 }, { link: 'j1', kind: 'read', rate: 1.8 }, { link: 'j2', kind: 'read', rate: 1.8 }, { link: 'j3', kind: 'read', rate: 1.8 }, { link: 'r', kind: 'read', rate: 2.2 }],
      },
    },
    {
      short: 'Approach 2',
      tag: 'solution',
      title: 'Approach 2: fan out on write',
      body: [
        'Keep a cache for each user’s home timeline — <b>like a mailbox</b> of tweets per recipient.',
        'When someone posts, look up all their followers and insert the tweet into each follower’s timeline cache. Reading a timeline is now cheap: the result was <b>computed ahead of time</b>.',
        'Twitter switched to this. It works because tweets are posted at a rate almost <b>two orders of magnitude lower</b> than timelines are read — so do more work at write time, less at read time.',
      ],
      changes: ['+ Per-user home timeline caches', '~ Reads become a cache lookup', '~ Each post writes to every follower'],
      metrics: { post: '4.6 k', home: '300 k', cachew: '345 k' },
      good: ['home'],
      scene: {
        nodes: {
          poster,
          all: { kind: 'db', x: 9, y: 6, label: 'All tweets' },
          fan: { kind: 'worker', x: 17, y: 6, label: 'Fan-out' },
          reader,
        },
        groups: {
          t1: box(23, 0, 'Timeline: recipient 1', [{ t: 'T8', mark: 'new', tone: 'orange' }, 'T7', 'T5', 'T3']),
          t2: box(23, 5.5, 'Timeline: recipient 2', [{ t: 'T8', mark: 'new', tone: 'orange' }, 'T6', 'T5', 'T4']),
          t3: box(23, 11, 'Timeline: recipient 3', [{ t: 'T8', mark: 'new', tone: 'orange' }, 'T7', 'T4', 'T3']),
        },
        links: {
          p: { from: 'poster', to: 'all' }, f: { from: 'all', to: 'fan' },
          a: { from: 'fan', to: 't1.0' }, b: { from: 'fan', to: 't2.0' }, c: { from: 'fan', to: 't3.0' },
          r: { from: 't2', to: 'reader' },
        },
        flows: [{ link: 'p', kind: 'write', rate: 0.5 }, { link: 'f', kind: 'write', rate: 0.5 }, { link: 'a', kind: 'write', rate: 0.5 }, { link: 'b', kind: 'write', rate: 0.5 }, { link: 'c', kind: 'write', rate: 0.5 }, { link: 'r', kind: 'read', rate: 2 }],
      },
    },
    {
      short: 'The price',
      tag: 'tradeoff',
      title: 'The price: writes multiply',
      body: [
        'Posting now costs much more. On average a tweet reaches about <b>75 followers</b>, so 4.6 k tweets/s become <b>345 k writes/s</b> to timeline caches.',
        'And that average hides a lot: some users have <b>over 30 million followers</b>. One of their tweets means 30 million cache writes — and Twitter tries to deliver within 5 seconds.',
      ],
      metrics: { post: '4.6 k', home: '300 k', cachew: '345 k' },
      bad: ['cachew'],
      scene: {
        nodes: {
          celeb: { kind: 'user', icon: 'Crown', tone: 'amber', x: 0, y: 6, label: 'Celebrity', sub: '30 M followers' },
          fan: { kind: 'worker', x: 11, y: 6, label: 'Fan-out', state: 'hot', load: 1 },
        },
        groups: {
          many: { x: 19, y: 1, cw: 1.4, ch: 1.4, gap: 0.25, label: 'timeline caches…',
            cells: Array.from({ length: 14 }, () => ({ t: '+', tone: 'orange' })) },
          many2: { x: 19, y: 6, cw: 1.4, ch: 1.4, gap: 0.25, cells: Array.from({ length: 14 }, () => ({ t: '+', tone: 'orange' })) },
          many3: { x: 19, y: 9, cw: 1.4, ch: 1.4, gap: 0.25, note: '30,000,000 writes for one tweet', cells: Array.from({ length: 14 }, () => ({ t: '+', tone: 'orange' })) },
        },
        links: { p: { from: 'celeb', to: 'fan' }, a: { from: 'fan', to: 'many' }, b: { from: 'fan', to: 'many2' }, c: { from: 'fan', to: 'many3' } },
        flows: [{ link: 'p', kind: 'write', rate: 0.5 }, { link: 'a', kind: 'write', rate: 3 }, { link: 'b', kind: 'write', rate: 3 }, { link: 'c', kind: 'write', rate: 3 }],
      },
    },
    {
      short: 'Key parameter',
      tag: 'insight',
      title: 'The load parameter that matters',
      body: [
        'For Twitter, the key load parameter is the <b>distribution of followers per user</b> (perhaps weighted by how often they tweet). It determines the fan-out load.',
        'Your app will have different characteristics, but the same reasoning applies: find the numbers that drive the work.',
      ],
      callout: { kind: 'insight', text: 'An average (75 followers) can hide the extreme case (30 M) that actually breaks the system.' },
      metrics: { post: '4.6 k', home: '300 k', cachew: '345 k' },
      scene: {
        groups: {
          dist: { x: 0, y: 2, dir: 'col', cw: 16, gap: 0.2, label: 'Followers per user (shape, not to scale)',
            cells: [
              { t: 'most users · a few hundred', tone: 'green' },
              { t: 'some users · thousands', tone: 'green' },
              { t: 'few users · millions', tone: 'amber' },
              { t: 'celebrities · 30 M+', tone: 'red', mark: 'new' },
            ] },
        },
        nodes: { avg: { kind: 'chart', x: 22, y: 4, label: 'Average: 75', sub: 'hides the tail' } },
      },
    },
    {
      short: 'Hybrid',
      tag: 'solution',
      title: 'The twist: a hybrid',
      body: [
        'Twitter moved to a <b>hybrid</b>. Most users’ tweets still fan out to timelines on write (approach 2).',
        'A small number of users with huge followings are excepted. When you read your timeline, tweets from celebrities you follow are <b>fetched separately and merged at read time</b>, like approach 1.',
        'This delivers consistently good performance.',
      ],
      changes: ['~ Normal users: fan-out on write', '+ Celebrities: merge on read'],
      metrics: { post: '4.6 k', home: '300 k', cachew: 'bounded' },
      good: ['cachew', 'home'],
      scene: {
        nodes: {
          norm: { kind: 'user', x: 0, y: 2, label: 'Normal user' },
          celeb: { kind: 'user', icon: 'Crown', tone: 'amber', x: 0, y: 12, label: 'Celebrity' },
          fan: { kind: 'worker', x: 10, y: 2, label: 'Fan-out' },
          ct: { kind: 'db', x: 10, y: 12, label: 'Celebrity tweets' },
          merge: { kind: 'app', x: 28, y: 7, label: 'Merge on read' },
          reader: { kind: 'users', x: 37, y: 7, label: 'Reader' },
        },
        groups: { tl: box(17, 1, 'Your timeline cache', ['T9', 'T6', 'T4']) },
        links: {
          a: { from: 'norm', to: 'fan' }, b: { from: 'fan', to: 'tl' }, c: { from: 'celeb', to: 'ct' },
          m1: { from: 'tl', to: 'merge' }, m2: { from: 'ct', to: 'merge' }, r: { from: 'merge', to: 'reader' },
        },
        flows: [{ link: 'a', kind: 'write', rate: 0.6 }, { link: 'b', kind: 'write', rate: 0.6 }, { link: 'c', kind: 'write', rate: 0.4 }, { link: 'm1', kind: 'read', rate: 1.4 }, { link: 'm2', kind: 'read', rate: 1.4 }, { link: 'r', kind: 'read', rate: 1.4 }],
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: describing load',
      body: [
        'Pick load parameters that capture what drives work in your system — and watch for extremes hiding behind averages.',
      ],
      compare: {
        head: ['', 'Approach 1: read-time merge', 'Approach 2: write-time fan-out'],
        rows: [
          ['Post tweet', 'One insert', 'One write per follower (avg 75)'],
          ['Read timeline', 'Join across follows', 'Read one precomputed cache'],
          ['Breaks when', 'Reads dominate (300 k/s)', 'A user has millions of followers'],
        ],
      },
      quiz: {
        q: 'Why did fan-out on write suit Twitter better than merging at read time?',
        options: ['Tweets are posted ~100× less often than timelines are read', 'Caches are always faster than databases', 'Celebrities have few followers'],
        answer: 0,
        explain: 'Home timeline reads (300 k/s) outnumber posts (4.6 k/s) by almost two orders of magnitude, so it pays to do the work once at write time. The celebrity exception is why they later went hybrid.',
      },
      metrics: { post: '4.6 k', home: '300 k', cachew: '345 k' },
      scene: {
        nodes: { poster, all: { kind: 'db', x: 9, y: 6, label: 'All tweets' }, fan: { kind: 'worker', x: 17, y: 6, label: 'Fan-out' }, reader },
        groups: {
          t1: box(23, 0, 'Timeline: recipient 1', ['T8', 'T7', 'T5', 'T3']),
          t2: box(23, 5.5, 'Timeline: recipient 2', ['T8', 'T6', 'T5', 'T4']),
          t3: box(23, 11, 'Timeline: recipient 3', ['T8', 'T7', 'T4', 'T3']),
        },
        links: { p: { from: 'poster', to: 'all' }, f: { from: 'all', to: 'fan' }, a: { from: 'fan', to: 't1.0' }, b: { from: 'fan', to: 't2.0' }, c: { from: 'fan', to: 't3.0' }, r: { from: 't2', to: 'reader' } },
        flows: [{ link: 'f', kind: 'write', rate: 0.5 }, { link: 'r', kind: 'read', rate: 2 }],
      },
    },
  ],
};

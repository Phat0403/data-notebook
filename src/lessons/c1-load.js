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
  summary: 'Scalability is not a label. Describe the load with a few numbers, then ask what you would do if those numbers grew.',
  minutes: 12,
  level: 'beginner',
  pages: '8–11',
  covers: ['Describing load'],
  legend: ['write', 'read'],
  metrics: [
    { id: 'post', label: 'Posts / s', icon: 'Pencil', unit: '/s' },
    { id: 'home', label: 'Feed reads / s', icon: 'Eye', unit: '/s' },
    { id: 'cachew', label: 'Feed writes / s', icon: 'Copy', unit: '/s' },
  ],
  goals: [
    { text: 'Scalability is a question about a particular kind of growth, not a label', step: 1 },
    { text: 'Load parameters: describe the current load with a few numbers', step: 2 },
    { text: 'Approach 1: merge the home timeline when it is read', step: 4 },
    { text: 'Approach 2: fan out into a per-user timeline cache on write', step: 5 },
    { text: 'Why the distribution of followers is the load parameter that matters', step: 7 },
  ],
  steps: [
    {
      short: 'A question',
      tag: 'setup',
      title: '“Is it scalable?” is the wrong question',
      body: [
        'A system that works reliably today may not work reliably later. One common reason is increased load: 10,000 concurrent users become 100,000, or 1 million become 10 million, or the system processes much larger volumes of data.',
        '<span class="term">Scalability</span> is the ability to cope with increased load. It is not a one-dimensional label. Saying “X is scalable” or “Y does not scale” means nothing.',
        'The useful question is: <b>if the system grows in a particular way, what are our options for coping?</b> How can we add computing resources to handle the additional load?',
      ],
      metrics: { post: null, home: null, cachew: null },
      scene: {
        nodes: {
          s: { kind: 'server', x: 0, y: 4, label: 'Today', sub: '10,000 users', load: 0.35 },
          s2: { kind: 'server', x: 14, y: 4, label: 'Later', sub: '100,000 users', load: 0.98, state: 'hot', tags: [{ text: '10× users', tone: 'red' }] },
        },
        links: { g: { from: 's', to: 's2', label: 'growth', dash: true } },
      },
    },
    {
      short: 'Load parameters',
      tag: 'technique',
      title: 'Describe load with a few numbers',
      body: [
        'First describe the current load in a few numbers. Those numbers are <span class="term">load parameters</span>. Only then can you ask what happens if the load doubles.',
        'The best parameters depend on the architecture. It might be requests per second to a web server, the ratio of reads to writes, the number of simultaneously active users in a chat room, or the hit rate on a cache.',
        'Sometimes the average case is what matters. Sometimes the bottleneck is a <b>small number of extreme cases</b>.',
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
        'Two of Twitter’s main operations, from data published in November 2012. <b>Post tweet</b>: a user publishes a new message to their followers. That is 4.6 k requests/s on average, and over 12 k requests/s at peak.',
        '<b>Home timeline</b>: a user views tweets recently published by the people they follow. That is 300 k requests/s.',
        'Simply handling 12,000 writes per second, the peak rate for posting tweets, would be fairly easy. Twitter’s scaling challenge is not primarily tweet volume. It is <span class="term">fan-out</span>: each user follows many people, and each user is followed by many people.',
      ],
      callout: { kind: 'book', text: 'Fan-out is borrowed from electronics: how many gate inputs one output must drive. In transaction processing it means how many requests to other services one incoming request causes.' },
      metrics: { post: '4.6 k', home: '300 k', cachew: null },
      scene: {
        nodes: {
          poster,
          tw: { kind: 'server', x: 12, y: 6, label: 'Twitter' },
          reader,
        },
        links: { p: { from: 'poster', to: 'tw', label: '4.6 k/s (over 12 k peak)' }, r: { from: 'tw', to: 'reader', label: '300 k/s' } },
        flows: [{ link: 'p', kind: 'write', rate: 0.5 }, { link: 'r', kind: 'read', rate: 2.4 }],
      },
    },
    {
      short: 'Approach 1',
      tag: 'technique',
      title: 'Approach 1: merge at read time',
      body: [
        'Posting a tweet writes one record. Reading the home timeline is more work: find the accounts the reader follows, fetch their recent tweets and merge them by time.',
        'The simplified join below finds the candidate tweets. A real timeline also needs ordering and a limit.',
        '<code>SELECT tweets.*, users.* FROM tweets JOIN users ON tweets.sender_id = users.id JOIN follows ON follows.followee_id = users.id WHERE follows.follower_id = current_user</code>',
      ],
      callout: { kind: 'warn', text: 'The first version of Twitter used this approach. The systems struggled to keep up with home-timeline queries, so Twitter switched. At the November 2012 rates, reads (300 k/s) dwarf posts (4.6 k/s average).' },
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
          r: { from: 'db', to: 'reader', label: 'merge on read' },
        },
        flows: [{ link: 'p', kind: 'write', rate: 0.5 }, { link: 'j1', kind: 'read', rate: 1.8 }, { link: 'j2', kind: 'read', rate: 1.8 }, { link: 'j3', kind: 'read', rate: 1.8 }, { link: 'r', kind: 'read', rate: 2.2 }],
      },
    },
    {
      short: 'Approach 2',
      tag: 'solution',
      title: 'Approach 2: fan out on write',
      body: [
        'Maintain a cache for each user’s home timeline. It is like a mailbox of tweets for each recipient.',
        'When a user posts a tweet, look up all the people who follow that user, and insert the new tweet into each of their home-timeline caches. The read is then cheap, because the result was computed ahead of time.',
        'This works better because the average rate of published tweets is almost <b>two orders of magnitude lower</b> than the rate of home-timeline reads. Do more work at write time, and less at read time.',
      ],
      changes: ['+ Per-user home timeline caches', '~ A read is a cache lookup', '~ Each post writes to every follower'],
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
        'Posting a tweet now requires a lot of extra work. On average, a tweet is delivered to about <b>75 followers</b>, so 4.6 k tweets per second become <b>345 k writes per second</b> to the home-timeline caches.',
        'That average hides a wild variation in followers per user. Some users have <b>over 30 million followers</b>. Figure 1-3 marks the top of that range at 31 million, and one tweet may result in over 30 million writes to home timelines.',
        'Doing this in a timely manner is a significant challenge. Twitter tries to deliver tweets to followers within 5 seconds.',
      ],
      metrics: { post: '4.6 k', home: '300 k', cachew: '345 k' },
      bad: ['cachew'],
      scene: {
        nodes: {
          celeb: { kind: 'user', icon: 'Crown', tone: 'amber', x: 0, y: 6, label: 'One user', sub: 'over 30 million followers' },
          fan: { kind: 'worker', x: 11, y: 6, label: 'Fan-out', state: 'hot', load: 1 },
        },
        groups: {
          many: { x: 19, y: 1, cw: 1.4, ch: 1.4, gap: 0.25, label: 'timeline caches',
            cells: Array.from({ length: 14 }, () => ({ t: '+', tone: 'orange' })) },
          many2: { x: 19, y: 6, cw: 1.4, ch: 1.4, gap: 0.25, cells: Array.from({ length: 14 }, () => ({ t: '+', tone: 'orange' })) },
          many3: { x: 19, y: 9, cw: 1.4, ch: 1.4, gap: 0.25, note: 'over 30 million writes for one tweet', cells: Array.from({ length: 14 }, () => ({ t: '+', tone: 'orange' })) },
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
        'Estimate <b>fan-out</b> by counting deliveries per post, not just followers per account. An author who posts 100 times contributes 100 times as often to the workload as one who posts once.',
        'For each author, multiply posts per second by followers. Add those products to estimate timeline writes per second. Then check the largest single burst against the delivery deadline.',
      ],
      callout: { kind: 'insight', text: 'An average of about 75 followers hides the extreme. Some users have over 30 million followers, and that is what stresses fan-out.' },
      metrics: { post: '4.6 k', home: '300 k', cachew: '345 k' },
      scene: {
        groups: {
          dist: { x: 0, y: 2, dir: 'col', cw: 18, gap: 0.2, label: 'Followers per user',
            cells: [
              { t: 'average · about 75', tone: 'green' },
              { t: 'the count varies wildly', tone: 'amber' },
              { t: 'some users · over 30 million', tone: 'red', mark: 'new' },
              { t: 'figure 1-3 · up to 31 million', tone: 'red' },
            ] },
        },
        nodes: { avg: { kind: 'chart', x: 22, y: 4, label: 'Average: about 75', sub: 'hides the tail' } },
      },
    },
    {
      short: 'Hybrid',
      tag: 'solution',
      title: 'The twist: a hybrid',
      body: [
        'In the hybrid design described in the book, most authors still write to their followers’ timeline caches. Authors with very large audiences skip that step.',
        'When you open your feed, the service merges your cached list with recent posts from those high-fan-out authors. This trades extra work on reads for fewer huge bursts of writes.',
        'The 345,000 writes/s figure is the baseline for full fan-out. To size the hybrid, measure which authors bypass the cache and how often they post.',
      ],
      changes: ['~ Most users: fan out on write', '+ Celebrities: fetch and merge on read'],
      metrics: { post: '4.6 k', home: '300 k', cachew: 'depends on mix' },
      good: ['home'],
      scene: {
        nodes: {
          norm: { kind: 'user', x: 0, y: 2, label: 'Most users' },
          celeb: { kind: 'user', icon: 'Crown', tone: 'amber', x: 0, y: 12, label: 'Huge following' },
          fan: { kind: 'worker', x: 10, y: 2, label: 'Fan-out on post' },
          ct: { kind: 'db', x: 10, y: 12, label: 'Celebrity tweets' },
          merge: { kind: 'app', x: 28, y: 7, label: 'Merge on read' },
          reader: { kind: 'users', x: 37, y: 7, label: 'Reader' },
        },
        groups: { tl: box(17, 1, 'Home timeline cache', ['T9', 'T6', 'T4']) },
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
        'Pick load parameters that capture what drives the work. Watch for an extreme case hiding behind an average.',
      ],
      compare: {
        head: ['', 'Approach 1: read-time merge', 'Approach 2: write-time fan-out'],
        rows: [
          ['Post tweet', 'One insert into a global collection', 'One write per follower (about 75 on average)'],
          ['Read timeline', 'Look up followees, merge by time', 'Read a cache computed ahead of time'],
          ['Struggles when', 'Home-timeline reads are the heavy load', 'One user has over 30 million followers'],
        ],
      },
      quiz: {
        q: 'Why did fan-out on write suit Twitter better than merging at read time?',
        options: ['Posts are almost two orders of magnitude rarer than timeline reads', 'A cache is always faster than a database', 'Celebrities have few followers'],
        answer: 0,
        explain: 'Home-timeline reads run at 300 k/s. Posts average 4.6 k/s, almost two orders of magnitude lower, so the work is done at write time. Users with a very large number of followers are why Twitter moved to a hybrid that still merges some tweets at read time.',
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

// Chapter 5 · Detecting concurrent writes: LWW, happens-before, version vectors (pp. 178–186)
const tl = (lanes, items, extra = {}) => ({ w: 38, span: [0, 10], lanes, items, ...extra });

export default {
  id: 'c5-concurrent',
  chapter: 5,
  order: 7,
  title: 'Detecting Concurrent Writes',
  summary: 'Two writes to the same key can arrive in different orders on different nodes. Happens-before, not the wall clock, tells an overwrite from a conflict. Version numbers do that on one replica; version vectors do it across replicas.',
  minutes: 16,
  level: 'advanced',
  pages: '178–186',
  covers: ['Detecting concurrent writes'],
  legend: ['write', 'repl'],
  metrics: [
    { id: 'version', label: 'Server version', icon: 'Hash' },
    { id: 'siblings', label: 'Concurrent siblings kept', icon: 'GitMerge' },
  ],
  goals: [
    { text: 'Concurrent writes with no well-defined order', step: 1 },
    { text: 'Last write wins and why it silently loses data', step: 2 },
    { text: 'The happens-before relationship defines concurrency', step: 3 },
    { text: 'Version numbers: a worked shopping-cart example', step: 4 },
    { text: 'Merging siblings, tombstones, and version vectors', step: 7 },
  ],
  steps: [
    {
      short: 'No order',
      tag: 'setup',
      title: 'Writes can arrive in a different order at every node',
      body: [
        'Two clients independently set X to A and B. Each write reaches at least two of three nodes. Does that mean the nodes agree on which value to return?',
        'Follow the arrows. Node 1 misses B. Node 2 receives A then B; node 3 receives B then A. Keeping the last arrival gives A, B, A. Even the two nodes that received both changes disagree.',
        'A quorum says how many replicas accepted a write, not whether its author saw the other change. Delayed repairs and hinted handoff can expose the same conflict long after both saves.',
      ],
      metrics: { version: null, siblings: null },
      scene: {
        timeline: tl(
          [{ id: 'a', label: 'Client A', kind: 'user' }, { id: 'n1', label: 'Node 1', kind: 'db' }, { id: 'n2', label: 'Node 2', kind: 'db' }, { id: 'n3', label: 'Node 3', kind: 'db' }, { id: 'b', label: 'Client B', kind: 'user' }],
          [
            { msg: 'set X=A', lane: 'a', to: 'n1', t: 0.3, t2: 1.4 },
            { msg: 'set X=A', lane: 'a', to: 'n2', t: 0.3, t2: 2.2 },
            { msg: 'set X=B', lane: 'b', to: 'n2', t: 0.5, t2: 3 },
            { msg: 'set X=B', lane: 'b', to: 'n3', t: 0.5, t2: 1.6 },
            { msg: 'set X=A', lane: 'a', to: 'n3', t: 0.3, t2: 3.4 },
            { msg: '', lane: 'b', to: 'n1', t: 0.5, t2: 4.6, lost: true, tone: 'gray' },
            { note: 'n2 = B; n1 and n3 = A', lane: 'n2', t: 6.5 },
          ],
        ),
      },
    },
    {
      short: 'LWW',
      tag: 'technique',
      title: 'Last write wins: pick one, discard the rest',
      body: [
        'Suppose A carries timestamp 100 and B carries 105. <span class="term">Last write wins</span> (LWW) keeps the greatest timestamp, not the last arrival. With a common tie-breaker for equal times, every replica that gets both writes chooses B.',
        'Both clients may have received success, but A disappears. Worse, suppose a third client reads B and edits it on a slow clock that assigns 103. The edit depends on B, yet 105 still wins.',
        'Discarding a replaceable cache entry may be acceptable. If every edit matters, store each event under its own immutable ID or preserve competing versions and merge them.',
      ],
      callout: { kind: 'warn', text: 'Agreement on a winner does not prove that the winner was written last or that it contains the other edit.' },
      metrics: { version: 'timestamp only', siblings: 0 },
      bad: ['siblings'],
      scene: {
        nodes: {
          wa: { kind: 'db', x: 0, y: 6, label: 'Write A', sub: 'smaller timestamp', tags: [{ text: 'discarded', tone: 'red' }] },
          wb: { kind: 'db', x: 18, y: 6, label: 'Write B', sub: 'bigger timestamp', tags: [{ text: 'kept', tone: 'green' }] },
        },
      },
    },
    {
      short: 'Happens-before',
      tag: 'insight',
      title: 'What "concurrent" precisely means: happens-before',
      body: [
        'Ask what information reached each writer. A inserts x = 1. B reads that row and increments it. A <b>happens before</b> B because B builds on A. Dependencies also travel through intermediaries: if C builds on B, C depends on A too.',
        'By contrast, two disconnected phones can edit the same original note hours apart. Neither edit incorporates the other. They are <span class="term">concurrent</span> even though their typing did not overlap.',
        'For a replacement write, discard the versions it supersedes. Keep unseen competing versions for resolution. Arrival order and physical time cannot tell you which versions the author saw.',
      ],
      metrics: { version: null, siblings: null },
      scene: {
        nodes: {
          a: { kind: 'app', x: 0, y: 2, label: 'Insert x=1', sub: 'op A' },
          b: { kind: 'app', x: 20, y: 2, label: 'value = value + 1', sub: 'op B' },
          c: { kind: 'app', x: 0, y: 14, label: 'Set X = A', sub: 'op C' },
          d: { kind: 'app', x: 20, y: 14, label: 'Set X = B', sub: 'op D' },
        },
        links: { ab: { from: 'a', to: 'b', label: 'A happens before B' } },
        notes: [{ x: 4, y: 18, w: 20, text: 'C and D: no dependency in either direction.' }],
      },
    },
    {
      short: 'Cart v1–v2',
      tag: 'case',
      title: 'Worked example: two clients, one shopping cart (steps 1–2)',
      body: [
        'Use one server and one cart. Both clients start from an empty cart. Each write carries the version the client <b>used</b>. The server assigns the next number when it stores the result. Those numbers answer different questions.',
        '1. Client 1 sends [milk]. The server assigns v1 and returns [milk] with v1.',
        '2. Client 2 sends [eggs] without having seen v1. The server assigns v2 but keeps both values, called <b>siblings</b>. It returns both with context v2, meaning the client has now seen the history through v2.',
      ],
      metrics: { version: 2, siblings: 2 },
      scene: {
        nodes: {
          c1: { kind: 'user', x: 0, y: 1, label: 'Client 1' },
          c2: { kind: 'user', x: 0, y: 13, label: 'Client 2' },
          db: { kind: 'db', x: 18, y: 7, label: 'Server' },
        },
        groups: { cart: { x: 26, y: 5, label: 'Stored (v2)', cells: [{ t: '[milk]', tone: 'blue' }, { t: '[eggs]', tone: 'green' }] } },
        links: { a: { from: 'c1', to: 'db', label: 'set [milk] → v1' }, b: { from: 'c2', to: 'db', label: 'set [eggs] → v2' }, s: { from: 'db', to: 'cart.0' } },
        flows: [{ link: 'a', kind: 'write', rate: 0.8 }, { link: 'b', kind: 'write', rate: 0.8 }],
      },
    },
    {
      short: 'Cart v3',
      tag: 'case',
      title: 'Worked example: version numbers tell overwrite from concurrent (step 3)',
      body: [
        '3. Client 1 adds flour to its last view, [milk] at v1. It sends [milk, flour] with <b>v1</b>. The server already has [eggs] at v2, but client 1 has never seen it.',
        'The server assigns <b>v3</b> to the new cart. It replaces [milk] because the request covered v1. It keeps [eggs] because v2 was outside that history. Both siblings go back to client 1 with context v3.',
        'The trap is comparing the server’s new v3 with v2. Compare the <i>incoming context</i> v1 with v2 instead.',
      ],
      metrics: { version: 3, siblings: 2 },
      good: ['version'],
      scene: {
        groups: {
          before: { x: 0, y: 2, label: 'Before (v2)', cells: [{ t: '[milk] v1', mark: 'ghost' }, { t: '[eggs] v2' }] },
          after: { x: 20, y: 2, label: 'After client 1 writes (v3)', cells: [{ t: '[milk, flour] v3', mark: 'new', tone: 'blue' }, { t: '[eggs] v2' }] },
        },
        links: { x: { from: 'before.0', to: 'after.0', label: 'superseded, overwritten' } },
      },
    },
    {
      short: 'Cart v4–v5',
      tag: 'case',
      title: 'Worked example: merging on write, step by step (steps 4–5)',
      body: [
        '<b>Rule for one server:</b> the client merges all siblings from its last response and sends that response’s version v. The server replaces stored values numbered ≤ v and keeps higher ones. Without a version, the write replaces nothing.',
        '4. Client 2 saw milk and eggs at v2, not flour. It sends [eggs, milk, ham] based on v2. The server assigns v4, replaces the eggs sibling at v2 and keeps [milk, flour] at v3.',
        '5. Client 1 saw flour and eggs in its v3 response, not ham. It sends [milk, flour, eggs, bacon] based on v3. The server assigns v5, replaces v3 and keeps v4.',
        'The v5 response contains <b>both</b> values. A client that sends back v5 after copying only one sibling would tell the server to discard the other. Detection works only if the client merges what it saw.',
      ],
      metrics: { version: 5, siblings: 2 },
      scene: {
        groups: {
          g: { x: 0, y: 0, label: 'Response at v5', cells: [{ t: '[milk, flour, eggs, bacon] v5', tone: 'blue', mark: 'new' }, { t: '[eggs, milk, ham] v4', tone: 'green' }] },
        },
      },
    },
    {
      short: 'Merging',
      tag: 'technique',
      title: 'Merging siblings: union, and the deletion problem',
      body: [
        'For an add-only set, union keeps milk, flour, eggs, bacon and ham. Milk and eggs occur in both siblings because of shared history, not because the shopper ordered two of each. Quantities would require a different rule.',
        'Now remove milk on one phone while the other adds tea to its old copy. A union brings milk back. Absence alone cannot distinguish “removed” from “never saw it.”',
        'A <span class="term">tombstone</span> records a deletion and which version it removed. One policy suppresses the old milk addition but keeps a distinct later addition. Keep enough history to recognize stale copies when they return. A CRDT can implement such a policy automatically.',
      ],
      metrics: { version: 5, siblings: 2 },
      scene: {
        nodes: {
          m: { kind: 'doc', x: 10, y: 6, label: 'Merged result', sub: '[milk, flour, eggs, bacon, ham]', tags: [{ text: 'union, no duplicates', tone: 'green' }] },
        },
        groups: {
          del: { x: 10, y: 12, label: 'Without tombstones', cells: [{ t: 'removed item reappears', tone: 'red' }] },
        },
      },
    },
    {
      short: 'Version vectors',
      tag: 'solution',
      title: 'Version vectors: one counter per replica, not just per key',
      body: [
        'Two replicas can each assign local version 3. For one key, a <span class="term">version vector</span> tracks progress separately for each origin. In order [A, B, C], [3, 1, 0] represents three changes from A, one from B and none from C.',
        'Compare every component. [3, 1, 0] covers [2, 1, 0]: no counter is smaller and one is larger. But [3, 1, 0] and [2, 2, 0] each contain a change the other lacks. They are concurrent. Adding the counters would erase that distinction.',
        'A reader merges both siblings and returns their combined context [3, 2, 0], the maximum in each position. If C records its first edit based on that merge, the result is [3, 2, 1]. It covers both inputs.',
        'The vector describes history, not how to merge the data. Use the context from the read even when writing to a different replica. Real systems may use variants such as dotted version vectors to identify individual updates.',
      ],
      metrics: { version: 'per-replica vector', siblings: 'kept until merged' },
      good: ['version'],
      scene: {
        nodes: {
          r1: { kind: 'db', x: 0, y: 1, label: 'A', sub: '[3, 1, 0]' },
          r2: { kind: 'db', x: 0, y: 13, label: 'B', sub: '[2, 2, 0]' },
          r3: { kind: 'db', x: 20, y: 7, label: 'Merge at C', sub: '[3, 2, 1]' },
        },
        links: { a: { from: 'r1', to: 'r3' }, b: { from: 'r2', to: 'r3' } },
        notes: [{ x: 15, y: 1, w: 20, text: 'Context [3, 2, 0] + C’s first write.' }],
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: concurrency is about causality, not clocks',
      body: [
        'Concurrent means neither operation knew about the other. It does not mean the wall clocks overlapped. On one replica, version numbers say which write overwrites which, and which values must both be kept.',
        'Across replicas, a version vector is that idea with one counter per replica.',
        'Last write wins converges by discarding every concurrent write but one, and it can discard non-concurrent writes too. Siblings plus a client merge, with tombstones for deletions, are how you avoid that loss.',
      ],
      compare: {
        head: ['Approach', 'Loses data?', 'Needs client cooperation?'],
        rows: [
          ['Last write wins', 'Can discard concurrent or even causally later edits', 'No'],
          ['Version number (1 replica)', 'No, if the client merges siblings', 'Yes — read, merge, write the version back'],
          ['Version vectors (n replicas)', 'No, if siblings are merged', 'Yes — same exchange, one counter per replica'],
        ],
      },
      quiz: {
        q: 'Why does the shopping-cart server keep both [milk, flour] and [eggs] as "siblings" instead of picking one?',
        options: ['Neither write’s version number showed it had seen the other — they are concurrent, so discarding either would silently lose data', 'The server ran out of storage and had to keep both', 'Version numbers are always kept in pairs by convention'],
        answer: 0,
        explain: 'Version numbers only let the server detect that [eggs] (v2) was never incorporated into client 1’s write (based on v1) — that is exactly the definition of concurrent, and the safe response is to keep both and let the client merge them.',
      },
      metrics: { version: 'happens-before, not clock time', siblings: 'merged, not discarded' },
      scene: {
        groups: {
          g: { x: 4, y: 4, label: 'Siblings kept until the client merges them', cells: [{ t: '[milk, flour]', tone: 'blue' }, { t: '[eggs]', tone: 'green' }] },
        },
      },
    },
  ],
};

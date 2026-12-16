// Chapter 8 · Unreliable Clocks; Monotonic vs. time-of-day; Clock synchronization and accuracy (pp. 278–282)
export default {
  id: 'c8-clocks',
  chapter: 8,
  order: 4,
  title: 'Unreliable Clocks',
  summary: 'Two clocks per machine with different jobs, both imperfect — and synchronizing them is harder than it looks.',
  minutes: 12,
  level: 'intermediate',
  pages: '278–282',
  covers: ['Monotonic vs. time-of-day clocks', 'Clock synchronization and accuracy'],
  legend: ['event', 'ping'],
  metrics: [
    { id: 'drift', label: 'Clock drift', icon: 'Clock', unit: 'ppm' },
    { id: 'err', label: 'Sync error', icon: 'CircleAlert', unit: 'ms' },
  ],
  goals: [
    { text: 'Why time-of-day and monotonic clocks serve different purposes', step: 2 },
    { text: 'Time-of-day clocks: NTP-synced, but can jump backwards', step: 3 },
    { text: 'Monotonic clocks: always move forward, meaningless in absolute terms', step: 4 },
    { text: 'Clock drift: quartz is imprecise, NTP corrects it over the network', step: 6 },
    { text: 'Leap seconds, bad NTP servers, and VM clock jumps', step: 7 },
  ],
  steps: [
    {
      short: 'Why time?',
      tag: 'setup',
      title: 'Applications lean on clocks constantly',
      body: [
        'Has a request timed out? What’s the 99th percentile response time? How many queries/s in the last 5 minutes? When should a reminder email fire? When does a cache entry expire? What timestamp goes on this log line?',
        'The first three measure a <b>duration</b> (an interval); the last three describe a <b>point in time</b>. In a distributed system, messages take time to travel and we don’t know exactly how much — so it is hard to determine <b>in what order</b> things happened across machines.',
      ],
      metrics: { drift: '?', err: '?' },
      scene: {
        nodes: {
          n1: { kind: 'server', x: 0, y: 2, label: 'Node 1', sub: 'own clock' },
          n2: { kind: 'server', x: 16, y: 2, label: 'Node 2', sub: 'own clock' },
          n3: { kind: 'server', x: 32, y: 2, label: 'Node 3', sub: 'own clock' },
        },
        links: { a: { from: 'n1', to: 'n2', dash: true }, b: { from: 'n2', to: 'n3', dash: true } },
        notes: [{ x: 4, y: 11, w: 28, text: 'Each machine has its own quartz crystal: slightly faster or slower than the others.', tone: 'paper' }],
      },
    },
    {
      short: 'Hardware clock',
      tag: 'setup',
      title: 'Every machine ticks on its own quartz crystal',
      body: [
        'Each machine’s clock is a physical hardware device, usually a <span class="term">quartz crystal oscillator</span>, which is <b>not perfectly accurate</b>. It is possible to synchronize clocks to some degree, most commonly with the <span class="term">Network Time Protocol (NTP)</span>, which adjusts the local clock to match a group of reference servers, which in turn derive their time from a more accurate source such as a GPS receiver.',
      ],
      metrics: { drift: 'varies', err: 'NTP-corrected' },
      scene: {
        nodes: {
          gps: { kind: 'cloud', x: 0, y: 1, icon: 'Globe', label: 'GPS / atomic', sub: 'reference time' },
          ntp: { kind: 'server', x: 16, y: 1, label: 'NTP servers' },
          m1: { kind: 'server', x: 4, y: 12, label: 'Machine A' },
          m2: { kind: 'server', x: 20, y: 12, label: 'Machine B' },
        },
        links: { a: { from: 'gps', to: 'ntp' }, b: { from: 'ntp', to: 'm1' }, c: { from: 'ntp', to: 'm2' } },
        flows: [{ link: 'b', kind: 'ping', rate: 0.5 }, { link: 'c', kind: 'ping', rate: 0.5 }],
      },
    },
    {
      short: 'Time-of-day',
      tag: 'technique',
      title: 'Time-of-day clocks: the calendar clock',
      body: [
        'A <span class="term">time-of-day clock</span> returns the current date and time by some calendar, e.g. <code>clock_gettime(CLOCK_REALTIME)</code> on Linux or <code>System.currentTimeMillis()</code> in Java: seconds/ms since the epoch, midnight UTC on 1 Jan 1970 (Gregorian, not counting leap seconds).',
        'These are usually NTP-synchronized, so a timestamp on one machine ideally means the same instant on another. But: if the local clock is too far ahead of the NTP server, it may be <b>forcibly reset</b> and appear to <b>jump back</b> in time. Older Windows systems also had coarse 10 ms resolution steps — less of an issue now.',
      ],
      callout: { kind: 'warn', text: 'These jumps — plus ignoring leap seconds — make time-of-day clocks unsuitable for measuring elapsed time.' },
      metrics: { drift: 'synced', err: 'can jump back' },
      bad: ['err'],
      scene: {
        timeline: {
          w: 32, span: [0, 10], axis: 'wall clock reading →',
          lanes: [{ id: 't', label: 'Wall clock', kind: 'clock' }],
          items: [
            { bar: 'ticking forward', lane: 't', t: 0, t2: 5, tone: 'blue' },
            { mark: 'NTP forces reset', t: 5 },
            { bar: 'jumps backward!', lane: 't', t: 5, t2: 9, tone: 'red' },
          ],
        },
      },
    },
    {
      short: 'Monotonic',
      tag: 'technique',
      title: 'Monotonic clocks: only for measuring durations',
      body: [
        'A <span class="term">monotonic clock</span> — <code>CLOCK_MONOTONIC</code> on Linux, <code>System.nanoTime()</code> in Java — is guaranteed to always move <b>forwards</b> (never jump back). Read it, do something, read it again: the difference is elapsed time. Its <b>absolute value is meaningless</b> — it might be nanoseconds since boot — so comparing monotonic values across two machines makes no sense.',
        'On multi-socket servers, each CPU may have its own timer; the OS tries to present one monotonic view across cores, but take that guarantee "with a pinch of salt". NTP may <span class="term">slew</span> the rate of a monotonic clock (speed/slow it up to 0.05%) if the local quartz is off, but it never makes it jump. Resolution is usually microseconds or finer.',
      ],
      metrics: { drift: 'n/a (slewed)', err: 'n/a for duration' },
      good: ['err'],
      scene: {
        timeline: {
          w: 32, span: [0, 10], axis: 'ever increasing →',
          lanes: [{ id: 'm', label: 'Monotonic', kind: 'clock' }],

          items: [
            { bar: 'always forward', lane: 'm', t: 0, t2: 9, tone: 'green' },
            { note: 'duration = t2 − t1, absolute value meaningless', lane: 'm', t: 2 },
          ],
        },
        notes: [{ x: 0, y: 9, w: 32, text: 'Right tool for timeouts and elapsed-time measurement in a distributed system.', tone: 'paper' }],
      },
    },
    {
      short: 'Not very accurate',
      tag: 'problem',
      title: 'Even “synchronized” clocks drift and err',
      body: [
        'Quartz clocks drift (run faster/slower), and drift changes with temperature. <b>Google assumes 200 ppm drift</b> for its servers — equivalent to <b>6 ms</b> drift if resynced every 30 s, or <b>17 s</b> drift if resynced only once a day.',
        'If a computer’s clock differs too much from the NTP server, it may refuse to sync, or the local clock gets forcibly reset. If a node is accidentally firewalled off from NTP, the misconfiguration can go unnoticed for a long time.',
      ],
      metrics: { drift: 200, err: '6 ms (30 s sync)' },
      bad: ['drift'],
      scene: {
        nodes: {
          q: { kind: 'clock', x: 0, y: 2, size: 'lg', label: 'Quartz clock', sub: '200 ppm drift (Google)' },
        },
        groups: {
          sync: { x: 16, y: 0, label: 'Resync interval → drift', cells: [{ t: '30 s → 6 ms', tone: 'green' }, { t: '1 day → 17 s', tone: 'red', mark: 'hit' }], ch: 2.6 },
        },
      },
    },
    {
      short: 'More ways to fail',
      tag: 'case',
      title: 'NTP accuracy is limited, and leap seconds bite',
      body: [
        'NTP accuracy is bounded by network delay: over the internet, a minimum error of <b>~35 ms</b> is achievable, with spikes to around a second under congestion — and large delays can make the NTP client give up entirely. Some NTP servers are simply <b>misconfigured</b>, reporting time off by hours; clients cope by querying several servers and ignoring outliers.',
        '<span class="term">Leap seconds</span> make a minute 59 or 61 seconds long, breaking timing assumptions in systems not designed for them — leap seconds have crashed large systems. The fix some providers use: <b>smearing</b> the adjustment gradually over a day instead of applying it in one jump.',
        'In VMs, the hardware clock is virtualized: while a core is shared, a VM is paused for tens of ms, and its clock appears to <b>suddenly jump forward</b>. On devices you don’t control (phones, embedded), you can’t trust the hardware clock at all — users sometimes deliberately set it wrong.',
      ],
      callout: { kind: 'book', text: 'The MiFID II regulation requires high-frequency trading systems to sync within 100 μs of UTC — achievable with GPS receivers, the Precision Time Protocol, and serious engineering effort.' },
      metrics: { drift: 'varies', err: '35 ms–1 s (internet NTP)' },
      scene: {
        groups: {
          issues: {
            x: 0, y: 0, label: 'Ways clock sync goes wrong', dir: 'col', cw: 30, ch: 3,
            cells: [
              { t: 'Internet NTP error: ~35 ms, spikes to ~1 s' },
              { t: 'Misconfigured NTP server reports wrong time' },
              { t: 'Leap second: a 61 s (or 59 s) minute' },
              { t: 'VM pause: clock jumps forward' },
            ],
            tone: 'amber',
          },
        },
      },
    },
    {
      short: 'Silent damage',
      tag: 'insight',
      title: 'Broken clocks fail silently, not loudly',
      body: [
        'If a CPU or network is defective, the machine usually just stops working — noticed and fixed quickly. But if its quartz is defective or its NTP client is misconfigured, <b>most things still seem to work</b>, while the clock drifts further and further from reality.',
        'Software relying on an accurately synchronized clock is more likely to produce <b>silent, subtle data loss</b> than a dramatic crash. The fix: if your software depends on synchronized clocks, you must <b>monitor clock offsets between all machines</b>, and remove any node whose clock has drifted too far.',
      ],
      callout: { kind: 'warn', text: 'A broken clock looks healthy until the data quietly starts being wrong.' },
      metrics: { drift: 'growing, unnoticed', err: 'silent' },
      bad: ['err'],
      scene: {
        nodes: {
          m: { kind: 'server', x: 4, y: 2, size: 'lg', label: 'Node', sub: 'looks healthy', tone: 'green' },
          clk: { kind: 'clock', x: 4, y: 13, icon: 'Clock', tone: 'red', label: 'Clock drifting', sub: 'unnoticed' },
          mon: { kind: 'chart', x: 20, y: 7, icon: 'Gauge', label: 'Clock-offset monitor', sub: 'the fix' },
        },
        links: { a: { from: 'm', to: 'clk' }, b: { from: 'clk', to: 'mon', dash: true } },
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: two clocks, both imperfect',
      body: ['Monotonic clocks measure elapsed time safely; time-of-day clocks need synchronization and still carry uncertainty you usually can’t see.'],
      compare: {
        head: ['', 'Time-of-day clock', 'Monotonic clock'],
        rows: [
          ['Purpose', 'Points in time (timestamps)', 'Durations (elapsed time)'],
          ['Can jump backwards?', 'Yes, on NTP reset', 'No, guaranteed forward'],
          ['Comparable across machines?', 'Meant to be (via NTP)', 'No — meaningless'],
          ['Typical error', 'ms to ~1 s over the internet', 'Negligible for elapsed-time use'],
        ],
      },
      quiz: {
        q: 'Why is it unsafe to use a time-of-day clock to measure how long an operation took?',
        options: ['It has too low a resolution to be useful', 'It can jump backwards or forwards when NTP resynchronizes, making an elapsed-time calculation wrong or even negative', 'It only works on Linux machines'],
        answer: 1,
        explain: 'NTP sync can force the time-of-day clock to jump, so subtracting two readings of it can give a wrong or negative duration. A monotonic clock never jumps and is the right tool for durations.',
      },
      metrics: { drift: 'always present', err: 'unmeasured by default' },
      scene: {
        nodes: {
          tod: { kind: 'clock', x: 0, y: 3, size: 'lg', label: 'Time-of-day', sub: 'can jump', tone: 'orange' },
          mono: { kind: 'clock', x: 18, y: 3, size: 'lg', label: 'Monotonic', sub: 'always forward', tone: 'green' },
        },
      },
    },
  ],
};

// Chapter 8 · Unreliable Clocks; Monotonic vs. time-of-day; Clock synchronization and accuracy (pp. 278–282)
export default {
  id: 'c8-clocks',
  chapter: 8,
  order: 4,
  title: 'Unreliable Clocks',
  summary: 'Measure local durations with a monotonic clock. Use wall time for calendar events, and account for its error when comparing machines.',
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
    { text: 'Duration and a point in time need different clocks', step: 1 },
    { text: 'Time-of-day clocks follow NTP, and they can jump backward', step: 3 },
    { text: 'Why monotonic readings belong to one clock', step: 4 },
    { text: 'Quartz drifts. At 200 ppm: 6 ms in 30 s, 17 s in a day', step: 5 },
    { text: 'Network uncertainty, bad servers, leap seconds, and VM jumps', step: 6 },
  ],
  steps: [
    {
      short: 'Why time?',
      tag: 'setup',
      title: 'How can a request take −180 ms?',
      body: [
        'An API logs a start time of 12:00:00.200. During 20 ms of work, a clock correction moves the clock back 200 ms. The finish time reads 12:00:00.020. Subtract the timestamps and you get −180 ms.',
        'The log needs a <b>point in time</b> that people can relate to a calendar. A latency metric needs a <b>duration</b> that a calendar correction cannot reverse. Use different clock readings for those jobs.',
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
      title: 'Why two machines drift apart',
      body: [
        'A hardware timer commonly counts vibrations of a <span class="term">quartz crystal</span>. Its rate varies with temperature and manufacturing differences. The <span class="term">Network Time Protocol (NTP)</span> estimates the difference from reference servers so the machine can correct its clock.',
      ],
      metrics: { drift: '?', err: '?' },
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
        'A <span class="term">time-of-day clock</span> returns the calendar time. On Linux that is <code>clock_gettime(CLOCK_REALTIME)</code>. In Java it is <code>System.currentTimeMillis()</code>. The count is seconds or milliseconds since midnight UTC on 1 January 1970, Gregorian, not counting leap seconds.',
        'NTP usually keeps these clocks in step, so a timestamp on one machine should mean the same instant on another. If the local clock is too far ahead, NTP may <b>reset</b> it. The clock then <b>jumps backward</b>. Older Windows clocks also stepped in 10 ms jumps. That is less common now.',
      ],
      callout: { kind: 'warn', text: 'Jumps, and skipped leap seconds, make a time-of-day clock a bad way to measure elapsed time.' },
      metrics: { drift: 'synced', err: 'can jump back' },
      bad: ['err'],
      scene: {
        timeline: {
          w: 32, span: [0, 10], axis: 'elapsed time →',
          lanes: [{ id: 't', label: 'Wall clock', kind: 'clock' }],
          items: [
            { bar: 'ticking forward', lane: 't', t: 0, t2: 5, tone: 'blue' },
            { mark: 'NTP forces reset', t: 5 },
            { bar: 'ticks from earlier time', lane: 't', t: 5, t2: 9, tone: 'red' },
          ],
        },
      },
    },
    {
      short: 'Monotonic',
      tag: 'technique',
      title: 'Monotonic clocks: only for measuring durations',
      body: [
        'Read a <span class="term">monotonic clock</span> twice and subtract: <code>CLOCK_MONOTONIC</code> on Linux or <code>System.nanoTime()</code> in one Java process. Readings do not go backward, but two quick reads can be equal. The starting point is arbitrary, so never subtract readings from different machines.',
        'Monotonic does not mean perfectly accurate. The OS can <span class="term">slew</span> the clock, gradually adjusting its rate rather than stepping it. Also check suspend behavior: Linux CLOCK_MONOTONIC excludes time spent in system suspend.',
      ],
      metrics: { drift: 'rate may vary', err: 'n/a for duration' },
      good: ['err'],
      scene: {
        timeline: {
          w: 32, span: [0, 10], axis: 'elapsed time →',
          lanes: [{ id: 'm', label: 'Monotonic', kind: 'clock' }],

          items: [
            { bar: 'nondecreasing', lane: 'm', t: 0, t2: 9, tone: 'green' },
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
        'A rate error of <b>200 parts per million (ppm)</b> can add 200 μs of error per second. Starting exactly on time, that is 6 ms in 30 s or 17.28 s in a day. This is the book’s example assumption, not a bound on every server.',
        'If the local clock is too far from the NTP server, the machine may refuse to sync, or it may reset the clock. A firewall that blocks NTP can go unnoticed for a long time.',
      ],
      metrics: { drift: 200, err: '6 ms (30 s sync)' },
      bad: ['drift'],
      scene: {
        nodes: {
          q: { kind: 'clock', x: 0, y: 2, size: 'lg', label: 'Quartz clock', sub: 'assume 200 ppm' },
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
        'NTP observes a round trip, not the delay in each direction. A slow outbound path and a fast return path can bias its estimate. One internet experiment reported errors from <b>35 ms</b> to about a second. Those results are not universal limits.',
        'Some NTP servers are <b>misconfigured</b> and are hours off. Clients ask several servers and ignore the outliers.',
        'A <span class="term">leap second</span> makes a minute 59 or 61 seconds long. Systems that assume every minute is 60 seconds have crashed. Some providers <b>smear</b> the change across a day instead of jumping once.',
        'In a VM the hardware clock is virtual. While another VM uses the core, this one pauses for tens of milliseconds, and the clock <b>jumps forward</b>. On a phone or an embedded device you do not control, do not trust the clock. Users sometimes set it wrong on purpose.',
      ],
      callout: { kind: 'book', text: 'The MiFID II draft cited in the book asked high-frequency trading clocks to stay within 100 μs of UTC. One approach uses GPS, the Precision Time Protocol, and careful engineering.' },
      metrics: { drift: 200, err: '35 ms in one study' },
      scene: {
        groups: {
          issues: {
            x: 0, y: 0, label: 'Ways clock sync goes wrong', dir: 'col', cw: 30, ch: 3,
            cells: [
              { t: 'One NTP study: 35 ms to ~1 s error' },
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
        'Suppose a firewall blocks NTP. The server still answers health checks and serves traffic. Its timestamps can gradually diverge from the rest of the fleet without any request failing.',
        'Monitor <b>offset</b> (the estimated difference from a reference clock) and time since the last successful sync. If a node can no longer meet a required accuracy bound, stop using it for work that depends on that bound.',
      ],
      callout: { kind: 'warn', text: 'A broken clock looks healthy until the data is quietly wrong.' },
      metrics: { drift: 'growing, unnoticed', err: 'silent' },
      bad: ['err'],
      scene: {
        nodes: {
          m: { kind: 'server', x: 4, y: 2, size: 'lg', label: 'Node', sub: 'looks healthy', tone: 'green' },
          clk: { kind: 'clock', x: 4, y: 13, icon: 'Clock', tone: 'red', label: 'Clock drifting', sub: 'unnoticed' },
          mon: { kind: 'chart', x: 20, y: 7, icon: 'Gauge', label: 'Clock-offset monitor', sub: 'detects drift' },
        },
        links: { a: { from: 'm', to: 'clk' }, b: { from: 'clk', to: 'mon', dash: true } },
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: two clocks, both imperfect',
      body: ['Use a monotonic clock for elapsed time on one machine. A time-of-day clock needs sync, and you usually cannot see its error.'],
      compare: {
        head: ['', 'Time-of-day clock', 'Monotonic clock'],
        rows: [
          ['Purpose', 'Points in time (timestamps)', 'Durations (elapsed time)'],
          ['Can jump backwards?', 'Yes, on NTP reset', 'No, readings may repeat'],
          ['Comparable across machines?', 'Meant to be (via NTP)', 'No — meaningless'],
          ['Accuracy limits', 'Drift, reference and network error', 'Rate error, suspend behavior'],
        ],
      },
      quiz: {
        q: 'Why is it unsafe to use a time-of-day clock to measure how long an operation took?',
        options: ['It has too low a resolution to be useful', 'It can jump backwards or forwards when NTP resynchronizes, making an elapsed-time calculation wrong or even negative', 'It only works on Linux machines'],
        answer: 1,
        explain: 'A wall clock can step in either direction, so subtraction can give a negative or inflated duration. A local monotonic clock avoids these wall-clock steps.',
      },
      metrics: { drift: 'always present', err: 'unmeasured by default' },
      scene: {
        nodes: {
          tod: { kind: 'clock', x: 0, y: 3, size: 'lg', label: 'Time-of-day', sub: 'can jump', tone: 'orange' },
          mono: { kind: 'clock', x: 18, y: 3, size: 'lg', label: 'Monotonic', sub: 'nondecreasing', tone: 'green' },
        },
      },
    },
  ],
};

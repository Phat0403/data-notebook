# Data Notebook

[Open the app](https://ddia.phat.fyi/) · [Start Chapter 1](https://ddia.phat.fyi/#/c1-data-systems/1) · [Practice](https://ddia.phat.fyi/#/practice)

Data Notebook is an interactive study companion for engineers reading Martin Kleppmann’s *Designing Data-Intensive Applications* (DDIA). Step through animated diagrams, inspect what changes after each operation, then test your reasoning against a new scenario.

## Try a study session

1. [Read a latency distribution](https://ddia.phat.fyi/#/c1-performance/5). Locate p95 and p99 in 20 sorted requests. Why does p99 equal the maximum in this sample?
2. [Calculate the cost of a lower cache hit rate](https://ddia.phat.fyi/#/practice/1/cache-hit-cliff). Estimate the extra database reads before checking your answer.
3. [Explore seat booking](https://ddia.phat.fyi/#/u-booking/1). Follow competing reservations, then [decide what a fencing token proves](https://ddia.phat.fyi/#/practice/U/hold-expiry-race) when a delayed write arrives.

Use **Pause** and **Replay** to inspect a diagram. The arrow keys move between steps. Progress and exercise answers are stored in your browser, not synced across devices.

## Course map

The app includes **80 lessons** and **363 exercises**. Follow the chapters in order or jump to a case study and use the review links to revisit a concept.

| Track | Topics |
| --- | --- |
| Foundations · Chapters 1–4 | Reliability, scalability, maintainability, data models, storage engines and schema evolution |
| Distributed systems · Chapters 5–9 | Replication, partitioning, transactions, partial failures, consistency and consensus |
| Derived data · Chapters 10–11 | Batch processing, stream processing, joins and recovery |
| Case studies | News feeds, shopping carts, seat booking, payments, search synchronization and analytics |

Practice includes calculations, single- and multiple-answer questions, matching and ordering tasks. Open-ended design problems use a worked answer and a rubric so you can evaluate the trade-offs in your own solution.

## Run locally

Use Node.js 22.19+ and npm. No Cloudflare account is required for local study.

```sh
git clone https://github.com/Phat0403/data-notebook.git
cd data-notebook
npm ci
npm run dev
```

Open the local URL printed by Vite. The app uses JavaScript, SVG and CSS, with Vite and the Cloudflare plugin for development and builds.

## Edit and verify content

- `src/course.js` defines the course structure. Lesson files in `src/lessons/` pair explanations with diagram scenes, metrics and quizzes.
- `src/stage/` renders the diagrams. `src/exercises/` contains the workbooks and `src/practice.js` handles the exercise UI.
- Keep existing lesson and exercise IDs stable so bookmarks and saved progress still work. When moving a step, update exercise references to it.

```sh
npm run check    # Validate lessons, section coverage and exercises
npm run build    # Create a production build
npm run preview  # Build and serve locally with Wrangler
```

Before submitting a change, open the affected lesson and its linked exercises. Check that the diagram, explanation and answer agree, including after moving back one step.

## Deployment

`npm run deploy` validates content, builds the app and publishes it to Cloudflare Workers. The checked-in `wrangler.jsonc` targets the live `ddia.phat.fyi` domain. **For a fork, change the Worker name and replace or remove the custom domain route before deploying** with your own Cloudflare account.

## Source and scope

This is an independent study project, not an official publication by Martin Kleppmann or O’Reilly. Chapter and page references follow the July 2016 sixth early release of [Designing Data-Intensive Applications](https://dataintensive.net/). Published editions may differ. The practice scenarios and case studies extend the reading; the book PDF is not included.

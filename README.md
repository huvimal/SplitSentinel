# SplitSentinel

Find test rows that already sit in the training data, before they make a model look better than it is. Compares both files in the browser, so the data is never uploaded.

![A training and a test file with a thread for every leaked row](docs/demo.png)

## What it does

- Finds equal rows, nearly equal rows, and customers, sessions or documents that appear on both sides
- Measures how much the leak changes a score, with a small classifier trained on your file in the page
- Points out repeated rows and training texts with more than one label
- Reads CSV, TSV, JSON, JSON lines and text, and saves a clean test set and a list of leaked rows

## What it found in public datasets

| Dataset | Test rows | Equal | Nearly equal | Leaked | Accuracy, all → clean |
| --- | ---: | ---: | ---: | ---: | ---: |
| Banking77 | 3,080 | 25 | 128 | 5.0% | 85.7% → 85.2% |
| SNIPS | 700 | 26 | 3 | 4.1% | 95.7% → 95.5% |
| PhoATIS (Vietnamese) | 893 | 13 | 16 | 3.2% | 91.7% → 91.4% |
| ATIS | 893 | 13 | 12 | 2.8% | 90.3% → 90.1% |
| CLINC150 | 4,500 | 19 | 107 | 2.8% | 88.0% → 87.7% |

- **All five leak a little, and it hardly matters for a simple classifier:** 0.2 to 0.5 points. Larger models that memorise more may gain more; I did not test that.
- In 8 of the Banking77 pairs, nearly the same question has a different label in training than in the test.
- **The fast search missed nothing.** In all ten checks it found the same number of rows as comparing every pair. Banking77, with 31 million possible pairs, takes under 2 seconds.

[Full report](reports/benchmark.md)

## How it works

```mermaid
flowchart LR
    A[Train and test rows] --> B[Case and punctuation removed]
    B --> C[MinHash: 40 bands of 3 pick likely pairs]
    C --> D[Exact share of words and word pairs]
    A --> E[Source column: same customer on both sides]
    D --> F[Leaked rows]
    E --> F
    F --> G[Accuracy with and without them]
```

- "Nearly equal" means sharing at least 80% of words and word pairs. You can move that limit.
- The work runs in a web worker, so the page stays usable.

## Limits

- It compares words, not meaning. A paraphrase with other words is not found.
- A row above the limit can be an honest coincidence: "How do I top up?" and "How do I top up by card?" are close but different questions. Look at the pairs before deleting.
- Text only. Images and number tables are not compared.

## Run it

Needs Node 22:

```bash
npm install
npm run dev
```

Checks: `npm test`, `npm run bench` (downloads the public datasets), and `npm run build && npm run e2e`.

The site is static. To publish it on GitHub Pages, open Settings > Pages and set Source to GitHub Actions.

## The earlier version

[`python/`](python) holds the command-line audit with time windows and reproducible snapshots.

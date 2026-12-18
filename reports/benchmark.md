# Results

## Leaks in five public datasets

A test row counts as leaked when a training row is equal after removing case and punctuation, or shares at least 80% of its words and word pairs. The last accuracy is measured on the test rows that did not leak, with a small naive Bayes classifier.

| Dataset | Train rows | Test rows | Equal | Nearly equal | Leaked | Closest twin has another label | Accuracy, all → clean | Time |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Banking77 | 10,003 | 3,080 | 25 | 128 | 5.0% | 8 | 85.7% → 85.2% | 1.5 s |
| CLINC150 | 15,000 | 4,500 | 19 | 107 | 2.8% | 4 | 88.0% → 87.7% | 2.0 s |
| ATIS | 4,478 | 893 | 13 | 12 | 2.8% | 0 | 90.3% → 90.1% | 0.5 s |
| SNIPS | 13,084 | 700 | 26 | 3 | 4.1% | 0 | 95.7% → 95.5% | 1.2 s |
| PhoATIS (Vietnamese) | 4,478 | 893 | 13 | 16 | 3.2% | 0 | 91.7% → 91.4% | 1.0 s |

## Does the fast search miss anything?

Test rows with a close training row, found by comparing every pair and by the app.

| Dataset | Shared words | All pairs | App |
| --- | ---: | ---: | ---: |
| Banking77 | 60% | 900 | 900 |
| Banking77 | 80% | 153 | 153 |
| CLINC150 | 60% | 1002 | 1002 |
| CLINC150 | 80% | 126 | 126 |
| ATIS | 60% | 155 | 155 |
| ATIS | 80% | 25 | 25 |
| SNIPS | 60% | 108 | 108 |
| SNIPS | 80% | 29 | 29 |
| PhoATIS (Vietnamese) | 60% | 189 | 189 |
| PhoATIS (Vietnamese) | 80% | 29 | 29 |

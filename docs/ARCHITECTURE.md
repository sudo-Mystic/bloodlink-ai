# Architecture and evaluation

The GitHub Pages showcase serves static HTML, CSS, JavaScript and a generated model snapshot. Request drafts and simulated actions live in browser memory for the session.

```mermaid
flowchart TB
  Request["Fictional request"] --> Filter["Filter matching fixtures"]
  Lab["Model lab inputs"] --> Scoring["Browser logistic formula"]
  Filter -->|Candidates found| Scoring
  Filter -->|No candidates| Empty["Empty result"]
  Notebooks["Jupyter training and evaluation"] --> Snapshot["Exported weights and intercept"]
  Snapshot --> Scoring
  Scoring -->|Request workflow| List["Order candidate list"]
  Scoring -->|Model lab| Explanation["Show score and contributions"]
```

## Data and model

| Item | Implementation |
| --- | --- |
| Target | Simulated reply within 24 hours |
| Inputs | Distance, availability, smoothed past reply rate, and days since last active |
| Cohorts | 7,985 training, 2,784 validation, and 2,683 test pairs with independent donor and request pools |
| Candidate filtering | Exact group label in the supported demo fixture. Notebook ranking also checks fictional opt-in. |
| Models compared | Logistic regression, random forest, histogram gradient boosting, and a constant training-set prior |
| Selection rule | Lowest validation log loss among the trained models |
| Browser export | Fold StandardScaler means and scales into the logistic coefficients, then apply the sigmoid to the weighted inputs plus intercept |

The offline experiment uses seed 42. Notebook 03 verifies that the exported formula matches scikit-learn’s probabilities to within `1e-12` across all 2,683 held-out pairs. The numbers below correspond to the committed [model snapshot](../assets/model-snapshot.js).

## What the run found

| Validation model | Log loss ↓ | ROC-AUC ↑ |
| --- | ---: | ---: |
| **Logistic regression** | **0.5388** | **0.7888** |
| Random forest | 0.5437 | 0.7870 |
| Histogram gradient boosting | 0.5470 | 0.7813 |
| Constant prior | 0.6804 | 0.5000 |

The held-out logistic regression achieved **0.8042 ROC-AUC** and **0.5249 log loss**. Its held-out average precision was 0.7115 and Brier score was 0.1749.

| Ranking across 140 test requests | Precision@5 ↑ | NDCG@5 ↑ |
| --- | ---: | ---: |
| Model score | 0.7136 | 0.7676 |
| Availability first | 0.5850 | 0.6244 |
| Nearest first | 0.4250 | 0.4401 |

Precision@5 measures the share of simulated responders among the first five candidates. NDCG@5 rewards placing them earlier. The NDCG average excludes one synthetic request with no positive outcomes, for which the metric is undefined.

These values describe a seeded simulation whose feature–outcome relationships were chosen by design. They provide a way to compare methods inside the experiment. In the app, candidate scores apply to fictional replies, and medical decisions remain with the hospital blood bank.

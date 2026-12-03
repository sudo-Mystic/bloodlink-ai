# BloodLink AI · Model research notebooks

These notebooks run the offline synthetic-data experiment behind the model lab and candidate ranking in the browser showcase.

## Run locally

Use Python 3.11 or 3.12 in a fresh virtual environment. From the repository root:

```bash
python -m venv .venv
# Linux/macOS
source .venv/bin/activate
# Windows PowerShell: .venv\Scripts\Activate.ps1
python -m pip install -r notebooks/requirements.txt
python -m jupyter lab
```

Run the notebooks in order (Restart Kernel and Run All):

| Notebook | Purpose |
| --- | --- |
| [01 — Synthetic data](01_synthetic_data.ipynb) | Generate fictional donor/request pairs with reproducible, disjoint donor and request cohorts. |
| [02 — Response models](02_response_models.ipynb) | Train logistic regression, random forest and histogram gradient boosting; compare with a constant baseline; select on validation log loss; evaluate held-out data. |
| [03 — Candidate ranking](03_candidate_ranking.ipynb) | Compare learned ranking with nearest-first and availability-first ordering; test opt-in, exact-label fixture filtering and empty states. |

Notebook 01 writes CSV data to `notebooks/generated/`. Notebook 02 writes all three fitted models, selected model and metadata. Notebook 03 writes ranking metrics and an example list. It also regenerates [the browser snapshot](../assets/model-snapshot.js) and checks that the raw-feature formula matches scikit-learn on all held-out pairs. Generated artifacts are ignored by Git. The notebooks are committed without execution outputs; run them to obtain metrics. Load only joblib artifacts produced locally in your own trusted environment.

## Scope

The response target is a **simulated acknowledgement within 24 hours**, not actual donation, clinical compatibility or eligibility. Models use only four fictional operational features: distance, availability, prior response rate and activity recency. Blood group is not a model feature. Exact label and whole-blood filtering are toy fixture constraints only, not medical rules. No personal details, real donor datasets, contact notifications or production deployment are included.

Synthetic outcomes are generated using assumed relationships. Any measured results are internal to the simulation and do not establish real performance, safety, or clinical value. The committed snapshot was generated with NumPy 2.3.5, pandas 2.2.3 and scikit-learn 1.8.0. See the [architecture and results](../docs/ARCHITECTURE.md) for the recorded run.


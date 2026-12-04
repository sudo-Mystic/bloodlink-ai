# BloodLink AI

An interactive prototype for coordinating blood requests, paired with a machine-learning experiment on fictional donor responses. The requester, donor and admin flows run in a browser using sample data.

[Open the live showcase](https://sudo-mystic.github.io/bloodlink-ai/) · [Viva walkthrough](docs/VIVA.md) · [Model notebooks](notebooks/) · [Architecture and evaluation](docs/ARCHITECTURE.md)

![BloodLink AI request form with a three-step progress indicator](docs/showcase.webp)

## Try it in two minutes

1. The site opens to a prefilled B+ request. Select **Find donors** to open the shortlist.
2. Switch **Sort by** from **Predicted reply** to **Nearest first** to compare the two orders.
3. Select a donor, choose a response and click **Save response**. The shortlist shows the saved status when you return.
4. Open **Technical details** to play through the request pipeline, change model inputs, compare ranking metrics and inspect how the browser uses the exported model.

Use **Donor profile** to accept or decline a sample request, or **Admin** to mark a sample report reviewed. The interface uses fictional records and session-only actions. Clinical compatibility and donor eligibility require a hospital blood bank.

## What’s in the repo

| Path | What you can show |
| --- | --- |
| [`index.html`](index.html), [`assets/`](assets/) | Request workflow, feature inputs, candidate sorting, and the exported model coefficients |
| [`01_synthetic_data.ipynb`](notebooks/01_synthetic_data.ipynb) | Seeded data generation and independent donor/request cohorts |
| [`02_response_models.ipynb`](notebooks/02_response_models.ipynb) | Logistic regression, random forest, histogram gradient boosting, and a constant baseline |
| [`03_candidate_ranking.ipynb`](notebooks/03_candidate_ranking.ipynb) | Ranking baselines, checks for the fixture rules, and browser export |
| [`docs/VIVA.md`](docs/VIVA.md) | Spoken intro, click-by-click walkthrough and likely examiner questions |

## Run the showcase locally

Open `index.html` from a checkout, or run this from the repository root and open [localhost:8000](http://localhost:8000/).

```sh
python -m http.server 8000
```

The website requires no Python packages. For Jupyter setup and execution order, see the [notebook instructions](notebooks/README.md).

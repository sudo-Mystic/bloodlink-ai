# BloodLink AI

An interactive prototype for coordinating blood requests, paired with a machine-learning experiment on fictional donor responses. The requester, donor and admin flows run in a browser using sample data.

[Viva walkthrough](docs/VIVA.md) · [Model notebooks](notebooks/) · [Architecture and evaluation](docs/ARCHITECTURE.md)

![BloodLink AI showcase with a sample request, ranking steps and demo scenarios](docs/showcase.webp)

## Try it in two minutes

1. Select **Run sample request** to see a B+ whole-blood fixture with four sample donor records.
2. Change **Order by** from **Predicted reply** to **Nearest first**. The order changes because the model also uses availability, past reply rate and activity recency.
3. Open **Model lab**. Turn off availability or change the distance, then expand **Compare validation models**.
4. Return to the overview and select **Test an empty result** to see the AB− request with zero records.

Use **Donor profile** to accept or decline a sample request, or **Admin** to mark a sample report reviewed. The interface uses fictional records and session-only actions. Clinical compatibility and donor eligibility require a hospital blood bank.

## What’s in the repo

| Path | What you can show |
| --- | --- |
| [`index.html`](index.html), [`assets/`](assets/) | Browser demo, feature inputs, candidate sorting, and the exported model coefficients |
| [`01_synthetic_data.ipynb`](notebooks/01_synthetic_data.ipynb) | Seeded data generation and independent donor/request cohorts |
| [`02_response_models.ipynb`](notebooks/02_response_models.ipynb) | Logistic regression, random forest, histogram gradient boosting, and a constant baseline |
| [`03_candidate_ranking.ipynb`](notebooks/03_candidate_ranking.ipynb) | Ranking baselines, checks for the fixture rules, and browser export |
| [`docs/VIVA.md`](docs/VIVA.md) | Spoken intro, click-by-click demo and likely examiner questions |

## Run the showcase locally

The [current GitHub Pages site](https://sudo-mystic.github.io/bloodlink-ai/) serves the main branch. Download or check out the redesign branch to run the version shown above.

Open `index.html` from a checkout, or run this from the repository root and open [localhost:8000](http://localhost:8000/).

```sh
python -m http.server 8000
```

The website requires no Python packages. For Jupyter setup and execution order, see the [notebook instructions](notebooks/README.md).

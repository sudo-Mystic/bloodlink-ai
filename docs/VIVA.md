# BloodLink AI viva walkthrough

## 25-second introduction

> BloodLink AI is a prototype that demonstrates how a requester might coordinate a blood request and how a donor might respond. Using fictional records, it first filters candidates for the sample request and then ranks them by the predicted chance of a reply within 24 hours. I trained and evaluated the ranking model in Python and exported the fitted logistic-regression coefficients so the website can run the same prediction directly in the browser.

## Three-minute walkthrough

| Time | Show | Say |
| --- | --- | --- |
| 0:00–0:35 | **Request blood → Find donors** | “This prefilled B+ whole-blood request brings up four fictional donor records. The shortlist first filters by group label, area and component.” |
| 0:35–1:10 | Switch **Predicted reply** to **Nearest first** | “Varun is farther away than Arjun, but ranks higher by predicted reply because the model also uses availability, reply history and recent activity.” |
| 1:10–1:55 | **See the model** → toggle **Available now** → **Back to shortlist** | “When I toggle one feature, the fitted logistic model recalculates the estimated probability of a reply within 24 hours.” |
| 1:55–2:30 | **Select donor** → choose **Accepted** → **Save response** | “Once a response comes in, the requester can record it here. The saved status also appears in the shortlist.” |
| 2:30–3:00 | Optional: **Back to shortlist → Edit request** → choose **AB−** → **Find donors** | “When the request has no matching records, the shortlist shows why and offers a way to edit the request.” |

**Technical details** also opens directly from the main navigation. Use **Workflow** to explain why the project exists, **Model lab** to change an input, and **Evaluation** to compare the ranker with its baselines.

Have the [architecture and result tables](ARCHITECTURE.md) and [notebooks](../notebooks/) open in separate tabs so you can jump straight to the implementation.

## Likely questions

**Where is the AI?**

Notebook 02 trains the classifiers. Notebook 03 exports the selected model’s weights and intercept. The browser evaluates the same logistic formula using the sample candidate features.

**What exactly do you predict?**

The label is a simulated acknowledgement within 24 hours. Each synthetic pair contains distance, availability, a prior reply rate, and days since last active.

**Why did you use logistic regression?**

It had the lowest validation log loss in this run, 0.5388. It also gives interpretable feature contributions and a lightweight browser export.

**How did you avoid leakage?**

Training, validation and test start with independently generated donor and request pools. The synthetic historical reply rate is generated before the future outcome. Model selection uses validation only.

**Why use log loss and NDCG@5?**

Log loss measures the quality of predicted probabilities and penalizes confidently wrong outputs. NDCG@5 asks how near the top of five suggestions simulated responders appear.

**What would you need for a real deployment?**

A real study would need consented and representative data, independent validation, a hospital-approved screening process, verified identities, contact consent and a secure backend. The current app demonstrates the workflow and the synthetic experiment.

**What happens if there are zero records?**

The app shows why the sample could not be matched. It does not fill the list with unrelated groups or unsupported components.

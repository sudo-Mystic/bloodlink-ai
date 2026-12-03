# BloodLink AI viva walkthrough

## 25-second introduction

> BloodLink AI is a prototype that demonstrates how a requester might coordinate a blood request and how a donor might respond. Using fictional records, it first filters candidates for the sample request and then ranks them by the predicted chance of a reply within 24 hours. I trained and evaluated the ranking model in Python and exported the fitted logistic-regression coefficients so the website can run the same prediction directly in the browser.

## Three-minute demo

| Time | Show | Say |
| --- | --- | --- |
| 0:00–0:35 | Overview → **Run sample request** | “This B+ whole-blood request has four sample records. The fixture filters by the selected group label, area and component before ranking.” |
| 0:35–1:10 | Toggle **Predicted reply** and **Nearest first**, then click **Simulate request** | “A farther candidate can move up if their input features give a higher estimated reply likelihood. The outreach button records a simulated action in this session.” |
| 1:10–1:50 | **See how scoring works** → change **Available now** and **Distance** | “These are the four inputs to the fitted formula. Each value contributes to the log-odds. The sigmoid converts the sum to a probability.” |
| 1:50–2:25 | Open **Compare validation models** | “Logistic regression had the lowest validation log loss. We checked its final classification and ranking metrics on an independent synthetic test cohort.” |
| 2:25–3:00 | Overview → **Test an empty result**, then **Donor profile** if time allows | “When the case has no sample records, the app shows an empty state. The donor and admin views illustrate what follow-up could look like.” |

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

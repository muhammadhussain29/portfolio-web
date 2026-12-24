---
title: "Random Forest for Fraud Detection: Working with Imbalanced Data"
subtitle: "Why 99% accuracy can mean catching nothing, and how to choose a threshold based on what mistakes cost."
description: "Train a Random Forest on imbalanced fraud data with scikit-learn: why accuracy misleads, how to read precision and recall, and how to pick a cost-based cut-off."
publishedAt: 2026-12-24
category: AI & Data
tags: [Machine Learning, Fraud Detection, Python, scikit-learn, Random Forest]
cover: decision-trees
---

Here is a fraud detector with 98.9% accuracy:

```python
def is_fraud(transaction):
    return False
```

It catches nothing. It scores well because only about one transaction in a hundred is fraudulent in the data I tested it on, so saying "no" is nearly always right.

That gap between a good score and a useful model is the central problem in fraud detection. My final-year project was a hybrid credit card fraud detection system that combined machine learning with rule-based logic. This article is a separate, self-contained example. **It uses synthetic data, and its results aren't those of my project.**

## Make an imbalanced dataset

Real card data is confidential, so scikit-learn can generate a stand-in with roughly 1% positives:

```python title="fraud.py"
from sklearn.datasets import make_classification
from sklearn.model_selection import train_test_split

X, y = make_classification(
    n_samples=60_000, n_features=20, n_informative=8, n_redundant=4,
    weights=[0.99], class_sep=1.1, flip_y=0.002, random_state=7,
)

X_rest, X_test, y_rest, y_test = train_test_split(
    X, y, test_size=0.2, stratify=y, random_state=7,
)
X_train, X_val, y_train, y_val = train_test_split(
    X_rest, y_rest, test_size=0.25, stratify=y_rest, random_state=7,
)
```

`stratify` keeps the fraud rate the same in each part. Without it, a small split could end up with very few fraud cases.

There are three parts for a reason. The model learns from the first, decisions such as the cut-off are made on the second, and the third is used once, at the end.

## Why a Random Forest?

A decision tree asks a series of questions: is the amount above X, is the country unusual, how long since the last purchase? A single deep tree memorises its training data. A Random Forest trains many trees, each on a random sample of rows and with a random choice of features at every split, then averages them. The individual mistakes tend to cancel out.

It suits tabular data like this. It handles non-linear patterns, doesn't need scaled features, and gives a reasonable result with little tuning. Gradient boosting often scores higher, so a forest is a strong baseline to beat rather than the final word.

```python title="fraud.py"
from sklearn.ensemble import RandomForestClassifier

model = RandomForestClassifier(
    n_estimators=300,
    min_samples_leaf=3,
    class_weight="balanced_subsample",
    n_jobs=-1,
    random_state=7,
)
model.fit(X_train, y_train)
scores = model.predict_proba(X_test)[:, 1]
```

`class_weight="balanced_subsample"` makes each fraud case count for more during training, in proportion to how rare it is.

## Read the right numbers

- **Precision:** of the transactions we flagged, how many were fraud?
- **Recall:** of all the fraud, how much did we flag?

These are the results from running the code above on 12,000 test transactions, 133 of them fraudulent:

| Model | Accuracy | Precision | Recall |
| --- | --- | --- | --- |
| Always "legitimate" | 0.989 | 0.000 | 0.000 |
| Forest, cut-off 0.50 | 0.994 | 0.985 | 0.489 |
| Forest, cut-off 0.07 | 0.985 | 0.409 | 0.895 |

Look at the last row. It has the *lowest* accuracy of the three, and it catches nearly 90% of the fraud. Judged by accuracy, you would have thrown it away.

To compare models without fixing a cut-off, use average precision, which summarises the precision-recall curve. This forest scores 0.853. A random guess would score about 0.011, the fraud rate itself. ROC AUC is also common, but it can look flattering when positives are this rare.

## Choose the cut-off by cost

`predict()` uses 0.5, which is a default and not a recommendation. The better question is what each mistake costs. Suppose reviewing a flagged transaction costs 5 and missing a fraud costs 200:

```python title="fraud.py"
import numpy as np
from sklearn.metrics import confusion_matrix

REVIEW, MISSED = 5, 200

def cost(y_true, flagged):
    tn, fp, fn, tp = confusion_matrix(y_true, flagged).ravel()
    return (tp + fp) * REVIEW + fn * MISSED

val_scores = model.predict_proba(X_val)[:, 1]
thresholds = np.linspace(0.02, 0.98, 97)
best = min(thresholds, key=lambda t: cost(y_val, val_scores >= t))
```

On the validation set, that picks 0.07. Applied to the test set:

| Cut-off | Fraud caught | Fraud missed | False alarms | Total cost |
| --- | --- | --- | --- | --- |
| Flag nothing | 0 | 133 | 0 | 26,600 |
| 0.50 | 65 | 68 | 1 | 13,930 |
| 0.07 | 119 | 14 | 172 | 4,255 |

The model is the same in the last two rows. Only the decision changed, and the cost fell by more than two thirds. The amounts are invented, so use your own. The habit is what transfers: agree on the costs with the people who handle the cases.

A low number like 0.07 isn't a "7% chance of fraud", either. Class weighting distorts the scores. If you need true probabilities, calibrate them, for example with `CalibratedClassifierCV`.

## What about oversampling?

SMOTE creates synthetic fraud cases by interpolating between real ones. It can help, but try class weights and a tuned cut-off first, since they are simpler.

If you do resample, only touch the training data. Oversampling before splitting puts near-copies of the same case on both sides, and your test score will look wonderful until the model meets real transactions. The `Pipeline` class in `imbalanced-learn` handles this correctly inside cross-validation.

## Where real data is harder

The synthetic example leaves out most of the difficulty:

- **Time.** Fraud patterns change, so train on the past and test on the future. A random split lets the model see tomorrow.
- **Leakage.** A field such as "chargeback date" is only filled in after fraud is confirmed. If it is in your features, the model is cheating. Suspect any result that looks too good.
- **Late labels.** Fraud may be reported weeks later, so recent "legitimate" records aren't certain.
- **Feedback.** Once you block a transaction, you never learn whether it was really fraud.

## Rules and models together

Rules and models fail in different ways, which makes them useful partners:

```text
transaction
   |-- hard rule matched? (blocked card, impossible travel) --> decline
   |-- model score high?                                    --> manual review
   `-- otherwise                                            --> approve, and log the score
```

Rules are explainable, can be changed the same day, and cover known cases. A model finds combinations nobody wrote down. Record which one made each decision, because someone will ask why a payment was refused.

## Takeaways

Start with a trivial baseline so you know what "good" has to beat. Report precision and recall, not accuracy. Pick the cut-off on validation data using real costs. And be suspicious of excellent results until you have looked for leakage.

To put a model like this behind a web interface, see [Next.js with FastAPI](/blog/nextjs-fastapi-type-safe-full-stack).

## Related reading

- [Docker for Next.js developers](/blog/docker-for-nextjs-developers)
- [Using AI-powered CLI tools in modern development](/blog/ai-powered-cli-tools-modern-development)

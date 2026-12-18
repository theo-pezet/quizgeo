// Project 7 — Churn Model from Scratch (FORGE 7). A multi-file professional
// project on a local synthetic churn dataset. NumPy and the standard library
// only: no PyTorch, TensorFlow, scikit-learn or new package. The learner
// splits train/validation/test before learned preprocessing, builds a
// majority-class baseline, implements stable logistic regression with
// gradient descent in NumPy, computes confusion metrics, chooses a threshold
// on validation by business cost, freezes it for a single test evaluation,
// writes deterministic reports/exports and explains limits and recommendation.

const LOAD_SOURCE = String.raw`"""Load a churn CSV with the standard library and NumPy (given).

The file has customer_id, numeric features and binary churned. Returns the
customer ids (for predictions), a float feature matrix X, binary labels y and
the feature names. No pandas, no network, no hidden data access.
"""
import csv
import math

import numpy as np

FEATURES = [
    "tenure_months", "monthly_spend", "support_tickets", "late_payments",
    "sessions_30d", "discount_pct", "auto_renew",
]
REQUIRED = ["customer_id", "churned"] + FEATURES


def load_dataset(path):
    try:
        f = open(path, newline="", encoding="utf-8")
    except FileNotFoundError:
        raise FileNotFoundError(f"churn dataset not found: {path}") from None
    with f:
        reader = csv.DictReader(f)
        if reader.fieldnames is None or any(col not in reader.fieldnames for col in REQUIRED):
            raise ValueError("churn CSV needs columns customer_id, churned and the seven numeric features")
        ids, rows, labels = [], [], []
        seen = set()
        for line_no, row in enumerate(reader, start=2):
            cid = (row.get("customer_id") or "").strip()
            if not cid:
                raise ValueError(f"line {line_no}: missing customer_id")
            if cid in seen:
                raise ValueError(f"line {line_no}: duplicate customer_id {cid!r}")
            seen.add(cid)
            values = []
            for feature in FEATURES:
                try:
                    value = float(row.get(feature, ""))
                except (TypeError, ValueError):
                    raise ValueError(f"line {line_no}: invalid number for {feature}") from None
                if not math.isfinite(value):
                    raise ValueError(f"line {line_no}: non-finite value for {feature}")
                values.append(value)
            try:
                target = float(row.get("churned", ""))
            except (TypeError, ValueError):
                raise ValueError(f"line {line_no}: invalid churned label") from None
            if target not in (0.0, 1.0):
                raise ValueError(f"line {line_no}: churned must be 0 or 1")
            ids.append(cid)
            rows.append(values)
            labels.append(int(target))
    if not rows:
        raise ValueError("churn dataset is empty")
    return {"ids": ids, "X": np.asarray(rows, dtype=float), "y": np.asarray(labels, dtype=int), "features": list(FEATURES)}
`;

const PREPARE_TODO = String.raw`"""Exploration, leak-free split and scaling (to write).

Implement:
- explore_dataset(X, y, feature_names)
- split_and_scale(X, y, seed=0, train=0.6, val=0.2)

Read README.md for the exact keys and rules. Split rows before fitting any
learned transformation; the scaler uses training rows only.
"""


def explore_dataset(X, y, feature_names):
    raise NotImplementedError


def split_and_scale(X, y, seed=0, train=0.6, val=0.2):
    raise NotImplementedError
`;

const PREPARE_MODEL = String.raw`"""Exploration, leak-free split and scaling (model version)."""
import numpy as np


def _check_xy(X, y):
    X = np.asarray(X, dtype=float)
    y = np.asarray(y)
    if X.ndim != 2 or X.shape[0] == 0 or X.shape[1] == 0 or not np.all(np.isfinite(X)):
        raise ValueError("X must be a non-empty finite 2D matrix")
    if y.ndim != 1 or len(y) != len(X):
        raise ValueError("y must be a 1D vector with one label per row")
    if y.dtype.kind not in "biuf":
        raise ValueError("y must contain numeric 0/1 labels")
    y = y.astype(float)
    if not np.all(np.isfinite(y)) or not np.all((y == 0) | (y == 1)):
        raise ValueError("y must contain only 0 and 1")
    return X, y.astype(int)


def explore_dataset(X, y, feature_names):
    X, y = _check_xy(X, y)
    names = list(feature_names or [])
    if len(names) != X.shape[1] or not all(isinstance(n, str) and n.strip() for n in names):
        raise ValueError("feature_names must name every column")
    n = len(y)
    n_pos = int(y.sum())
    return {
        "rows": int(n),
        "features": names,
        "class_counts": {"no_churn": int(n - n_pos), "churn": n_pos},
        "positive_rate": float(n_pos / n),
        "feature_summary": [
            {"name": name, "mean": float(X[:, j].mean()), "min": float(X[:, j].min()), "max": float(X[:, j].max())}
            for j, name in enumerate(names)
        ],
    }


def split_and_scale(X, y, seed=0, train=0.6, val=0.2):
    X, y = _check_xy(X, y)
    if isinstance(seed, bool) or not isinstance(seed, (int, np.integer)):
        raise ValueError("seed must be an integer")
    for name, v in (("train", train), ("val", val)):
        if isinstance(v, bool) or not np.isscalar(v) or not np.isfinite(float(v)) or not 0 < float(v) < 1:
            raise ValueError(f"{name} must be strictly between 0 and 1")
    train, val = float(train), float(val)
    if train + val >= 1.0:
        raise ValueError("train + val must be less than 1")
    n, d = X.shape
    n_train = int(np.floor(n * train))
    n_val = int(np.floor(n * val))
    if n_train < 1 or n_val < 1 or n - n_train - n_val < 1:
        raise ValueError("each split must contain at least one row")
    perm = np.random.default_rng(int(seed)).permutation(n)
    idx_train = perm[:n_train]
    idx_val = perm[n_train:n_train + n_val]
    idx_test = perm[n_train + n_val:]
    mean = X[idx_train].mean(axis=0)
    raw_std = X[idx_train].std(axis=0)
    scale = np.where(raw_std == 0, 1.0, raw_std)

    def scaled(idx):
        return (X[idx] - mean) / scale

    return {
        "X_train": scaled(idx_train), "y_train": y[idx_train].copy(),
        "X_val": scaled(idx_val), "y_val": y[idx_val].copy(),
        "X_test": scaled(idx_test), "y_test": y[idx_test].copy(),
        "idx_train": idx_train, "idx_val": idx_val, "idx_test": idx_test,
        "mean": mean, "scale": scale,
    }
`;

const MODEL_TODO = String.raw`"""Logistic regression from scratch in NumPy (to write).

Implement:
- sigmoid(z) (numerically stable; no overflow for extreme logits)
- loss_and_grads(X, y, w, b, l2=0.0)
- train_logistic(X, y, lr=0.5, steps=200, l2=0.0)
- predict_proba(X, w, b)
- predict_class(X, w, b, threshold=0.5)

NumPy only. See README.md for exact signatures, return keys and validation.
"""


def sigmoid(z):
    raise NotImplementedError


def loss_and_grads(X, y, w, b, l2=0.0):
    raise NotImplementedError


def train_logistic(X, y, lr=0.5, steps=200, l2=0.0):
    raise NotImplementedError


def predict_proba(X, w, b):
    raise NotImplementedError


def predict_class(X, w, b, threshold=0.5):
    raise NotImplementedError
`;

const MODEL_MODEL = String.raw`"""Logistic regression from scratch in NumPy (model version)."""
import numpy as np


def _sig(z):
    e = np.exp(-np.abs(z))
    return np.where(z >= 0, 1.0 / (1.0 + e), e / (1.0 + e))


def sigmoid(z):
    arr = np.asarray(z, dtype=float)
    if arr.dtype == object or not np.all(np.isfinite(arr)):
        raise ValueError("z must contain finite numbers")
    return _sig(arr).astype(float)


def _check_xyw(X, y, w, b, l2):
    X = np.asarray(X, dtype=float)
    y = np.asarray(y)
    w = np.asarray(w, dtype=float)
    if X.ndim != 2 or X.shape[0] == 0 or X.shape[1] == 0 or not np.all(np.isfinite(X)):
        raise ValueError("X must be a non-empty finite 2D matrix")
    if y.ndim != 1 or len(y) != len(X):
        raise ValueError("y must be a 1D vector matching rows of X")
    if y.dtype.kind not in "biuf":
        raise ValueError("y must be numeric 0/1")
    y = y.astype(float)
    if not np.all(np.isfinite(y)) or not np.all((y == 0) | (y == 1)):
        raise ValueError("y must contain only 0 and 1")
    if w.ndim != 1 or len(w) != X.shape[1] or not np.all(np.isfinite(w)):
        raise ValueError("w must be a finite vector matching columns of X")
    if isinstance(b, bool) or not np.isscalar(b) or not np.isfinite(float(b)):
        raise ValueError("b must be a finite scalar")
    if isinstance(l2, bool) or not np.isscalar(l2) or not np.isfinite(float(l2)) or float(l2) < 0:
        raise ValueError("l2 must be a finite non-negative number")
    return X, y, w, float(b), float(l2)


def loss_and_grads(X, y, w, b, l2=0.0):
    X, y, w, b, l2 = _check_xyw(X, y, w, b, l2)
    n = len(y)
    z = X @ w + b
    loss = float(np.mean(np.logaddexp(0.0, z) - y * z) + 0.5 * l2 * np.sum(w * w))
    p = _sig(z)
    residual = p - y
    grad_w = (X.T @ residual) / n + l2 * w
    grad_b = float(np.mean(residual))
    return loss, grad_w, grad_b


def train_logistic(X, y, lr=0.5, steps=200, l2=0.0):
    X = np.asarray(X, dtype=float)
    y = np.asarray(y)
    if X.ndim != 2 or X.shape[0] == 0 or X.shape[1] == 0 or not np.all(np.isfinite(X)):
        raise ValueError("X must be a non-empty finite 2D matrix")
    if y.ndim != 1 or len(y) != len(X) or y.dtype.kind not in "biuf":
        raise ValueError("y must be numeric 0/1 matching rows of X")
    y = y.astype(float)
    if not np.all(np.isfinite(y)) or not np.all((y == 0) | (y == 1)):
        raise ValueError("y must contain only 0 and 1")
    if isinstance(lr, bool) or not np.isscalar(lr) or not np.isfinite(float(lr)) or float(lr) <= 0:
        raise ValueError("lr must be a finite positive number")
    if isinstance(steps, bool) or not isinstance(steps, (int, np.integer)) or int(steps) < 1:
        raise ValueError("steps must be a positive integer")
    if isinstance(l2, bool) or not np.isscalar(l2) or not np.isfinite(float(l2)) or float(l2) < 0:
        raise ValueError("l2 must be a finite non-negative number")
    lr, steps, l2 = float(lr), int(steps), float(l2)
    n, d = X.shape
    w = np.zeros(d, dtype=float)
    b = 0.0
    history = np.empty(steps, dtype=float)
    for step in range(steps):
        z = X @ w + b
        history[step] = float(np.mean(np.logaddexp(0.0, z) - y * z) + 0.5 * l2 * np.sum(w * w))
        p = _sig(z)
        residual = p - y
        grad_w = (X.T @ residual) / n + l2 * w
        grad_b = float(np.mean(residual))
        w = w - lr * grad_w
        b = b - lr * grad_b
    return {"w": w, "b": float(b), "history": history}


def predict_proba(X, w, b):
    X = np.asarray(X, dtype=float)
    w = np.asarray(w, dtype=float)
    if X.ndim != 2 or X.shape[0] == 0 or X.shape[1] == 0 or not np.all(np.isfinite(X)):
        raise ValueError("X must be a non-empty finite 2D matrix")
    if w.ndim != 1 or len(w) != X.shape[1] or not np.all(np.isfinite(w)):
        raise ValueError("w must be a finite vector matching columns of X")
    if isinstance(b, bool) or not np.isscalar(b) or not np.isfinite(float(b)):
        raise ValueError("b must be a finite scalar")
    return _sig(X @ w + float(b)).astype(float)


def predict_class(X, w, b, threshold=0.5):
    if isinstance(threshold, bool) or not np.isscalar(threshold) or not np.isfinite(float(threshold)) or not 0 <= float(threshold) <= 1:
        raise ValueError("threshold must be a finite number between 0 and 1")
    p = predict_proba(X, w, b)
    return (p >= float(threshold)).astype(int)
`;

const EVALUATE_TODO = String.raw`"""Confusion metrics, majority baseline and validation threshold (to write).

Implement:
- binary_metrics(y_true, y_pred)
- majority_baseline(y_train, y_val)
- choose_threshold(y_val, proba_val, fn_cost=5.0, fp_cost=1.0)

Choose the threshold on validation probabilities/labels only; return None
for undefined metrics and never consult test labels here. See README.md.
"""


def binary_metrics(y_true, y_pred):
    raise NotImplementedError


def majority_baseline(y_train, y_val):
    raise NotImplementedError


def choose_threshold(y_val, proba_val, fn_cost=5.0, fp_cost=1.0):
    raise NotImplementedError
`;

const EVALUATE_MODEL = String.raw`"""Confusion metrics, majority baseline and validation threshold (model version)."""
import numpy as np


def _binary(values, name):
    arr = np.asarray(values)
    if arr.ndim != 1 or len(arr) == 0:
        raise ValueError(f"{name} must be a non-empty 1D array")
    if arr.dtype.kind not in "biuf":
        raise ValueError(f"{name} must contain numeric 0/1 labels")
    arr = arr.astype(float)
    if not np.all(np.isfinite(arr)) or not np.all((arr == 0) | (arr == 1)):
        raise ValueError(f"{name} must contain only 0 and 1")
    return arr.astype(int)


def binary_metrics(y_true, y_pred):
    yt = np.asarray(y_true)
    yp = np.asarray(y_pred)
    if yt.ndim != 1 or yp.ndim != 1 or len(yt) == 0 or len(yt) != len(yp):
        raise ValueError("y_true and y_pred must be non-empty 1D arrays of the same length")
    yt = _binary(yt, "y_true")
    yp = _binary(yp, "y_pred")
    tp = int(np.sum((yt == 1) & (yp == 1)))
    fp = int(np.sum((yt == 0) & (yp == 1)))
    tn = int(np.sum((yt == 0) & (yp == 0)))
    fn = int(np.sum((yt == 1) & (yp == 0)))
    precision = tp / (tp + fp) if tp + fp > 0 else None
    recall = tp / (tp + fn) if tp + fn > 0 else None
    if precision is None or recall is None:
        f1 = None
    elif precision + recall == 0:
        f1 = 0.0
    else:
        f1 = 2 * precision * recall / (precision + recall)
    return {"tp": tp, "fp": fp, "tn": tn, "fn": fn, "accuracy": float((tp + tn) / len(yt)), "precision": precision, "recall": recall, "f1": f1}


def majority_baseline(y_train, y_val):
    yt = _binary(y_train, "y_train")
    yv = _binary(y_val, "y_val")
    n_pos = int(yt.sum())
    majority = 1 if n_pos > len(yt) - n_pos else 0
    pred = np.full(len(yv), majority, dtype=int)
    return {"majority": int(majority), "val_positive_rate": float(yv.mean()), "metrics": binary_metrics(yv, pred)}


def choose_threshold(y_val, proba_val, fn_cost=5.0, fp_cost=1.0):
    y = _binary(y_val, "y_val")
    p = np.asarray(proba_val, dtype=float)
    if p.ndim != 1 or len(p) != len(y) or not np.all(np.isfinite(p)) or np.any(p < 0) or np.any(p > 1):
        raise ValueError("proba_val must be probabilities between 0 and 1 matching y_val")
    for name, v in (("fn_cost", fn_cost), ("fp_cost", fp_cost)):
        if isinstance(v, bool) or not np.isscalar(v) or not np.isfinite(float(v)) or float(v) < 0:
            raise ValueError(f"{name} must be a finite non-negative number")
    fn_cost, fp_cost = float(fn_cost), float(fp_cost)
    best_t, best_cost, best_fp, best_fn = None, None, 0, 0
    for t in np.unique(np.concatenate(([0.0, 1.0], p))):
        pred = p >= t
        fp = int(np.sum((y == 0) & pred))
        fn = int(np.sum((y == 1) & ~pred))
        cost = fp_cost * fp + fn_cost * fn
        if best_cost is None or cost <= best_cost:
            best_t, best_cost, best_fp, best_fn = float(t), float(cost), fp, fn
    tp = int(np.sum((y == 1) & (p >= best_t)))
    n_pos = int(np.sum(y == 1))
    n_pred_pos = tp + best_fp
    precision = tp / n_pred_pos if n_pred_pos > 0 else None
    recall = tp / n_pos if n_pos > 0 else None
    return {"threshold": best_t, "cost": best_cost, "fp": best_fp, "fn": best_fn, "precision": precision, "recall": recall}
`;

const REPORT_SOURCE = String.raw`"""Deterministic reports and exports (given).

Writes outputs/metrics.json, outputs/churn_report.md and
outputs/predictions_test.csv with no timestamps, so rerunning on the same
data/config gives byte-identical files. The report states that the dataset is
synthetic and that associations are not causal effects.
"""
import csv
import json
import os


def _fmt(value, digits=3):
    return "n/a" if value is None else f"{value:.{digits}f}"


def write_reports(result, out_dir):
    os.makedirs(out_dir, exist_ok=True)
    payload = {
        "schema": "skilltrail.churn-model",
        "version": 1,
        "site": result["site"],
        "dataset": result["dataset"],
        "config": result["config"],
        "exploration": result["exploration"],
        "split": result["split"],
        "model": result["model"],
        "baseline": result["baseline"],
        "threshold": result["threshold"],
        "validation_metrics": result["validation_metrics"],
        "test_metrics": result["test_metrics"],
    }
    json_path = os.path.join(out_dir, "metrics.json")
    with open(json_path, "w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False, indent=2)
        f.write("\n")

    csv_path = os.path.join(out_dir, "predictions_test.csv")
    predictions = sorted(result["predictions"], key=lambda r: r["customer_id"])
    with open(csv_path, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=["customer_id", "actual_churn", "churn_probability", "predicted_churn"], lineterminator="\n")
        writer.writeheader()
        for row in predictions:
            writer.writerow({
                "customer_id": row["customer_id"],
                "actual_churn": row["actual_churn"],
                "churn_probability": f"{row['churn_probability']:.6f}",
                "predicted_churn": row["predicted_churn"],
            })

    md_path = os.path.join(out_dir, "churn_report.md")
    ex = result["exploration"]
    base = result["baseline"]
    th = result["threshold"]
    val = result["validation_metrics"]
    test = result["test_metrics"]
    lines = [
        f"# {result['site']} — churn model report",
        "",
        "## Scope and data",
        "",
        f"- Dataset: {result['dataset']} (synthetic, local, reproducible). {ex['rows']} customers; churn rate {ex['positive_rate']:.1%} ({ex['class_counts']['churn']} churn / {ex['class_counts']['no_churn']} no churn).",
        "- Features: " + ", ".join(ex["features"]) + ". customer_id is an identifier, never a model feature.",
        "- This is a synthetic exercise. Results describe patterns in the generator, not causal effects on real customers, and the model is not deployed.",
        "",
        "## Leak-free preparation",
        "",
        f"- Rows split before scaling: train {result['split']['train']} / validation {result['split']['val']} / test {result['split']['test']} (seed {result['config']['seed']}).",
        "- The scaler mean and population standard deviation are fitted on training rows only; zero-variance columns use scale 1.0. Validation and test are transformed with training statistics.",
        "",
        "## Model and baseline",
        "",
        f"- Majority-class baseline learned on training labels: class {base['majority']} (validation positive rate {base['val_positive_rate']:.1%}, validation accuracy {base['metrics']['accuracy']:.3f}, recall {_fmt(base['metrics']['recall'])}, F1 {_fmt(base['metrics']['f1'])}).",
        f"- Logistic regression implemented in NumPy (gradient descent, lr {result['config']['lr']}, {result['config']['steps']} steps, L2 {result['config']['l2']}): training loss {_fmt(result['model']['loss_start'], 4)} -> {_fmt(result['model']['loss_end'], 4)}.",
        f"- Chosen on validation only: threshold {th['threshold']:.3f} (validation FP {th['fp']}, FN {th['fn']}, cost {th['cost']:.2f} with FN cost {result['config']['fn_cost']} and FP cost {result['config']['fp_cost']}); frozen before test.",
        "",
        "## Validation metrics at the chosen threshold",
        "",
        "| Metric | Value |", "|---|---|",
        f"| TP / FP / TN / FN | {val['tp']} / {val['fp']} / {val['tn']} / {val['fn']} |",
        f"| Accuracy | {val['accuracy']:.3f} |",
        f"| Precision | {_fmt(val['precision'])} |",
        f"| Recall | {_fmt(val['recall'])} |",
        f"| F1 | {_fmt(val['f1'])} |",
        "",
        "## Test metrics at the frozen threshold (reported once)",
        "",
        "| Metric | Value |", "|---|---|",
        f"| TP / FP / TN / FN | {test['tp']} / {test['fp']} / {test['tn']} / {test['fn']} |",
        f"| Accuracy | {test['accuracy']:.3f} |",
        f"| Precision | {_fmt(test['precision'])} |",
        f"| Recall | {_fmt(test['recall'])} |",
        f"| F1 | {_fmt(test['f1'])} |",
        "",
        "## Limits and reading",
        "",
        "- The threshold was selected on validation with explicit costs; test labels were never used to fit the scaler, train the model or choose the threshold.",
        "- Accuracy is not enough on imbalanced data: read the confusion matrix, precision, recall, F1 and the baseline comparison. Coefficients are conditional associations, not causal effects.",
        "- Synthetic data, one local split, no deployment, no calibration study, no fairness/segment audit and no guarantee of future performance. A real retention decision needs time-ordered validation, monitoring, cost estimates from the business and human review.",
        "",
    ]
    with open(md_path, "w", encoding="utf-8") as f:
        f.write("\n".join(lines))
    return {"json": json_path, "csv": csv_path, "markdown": md_path}
`;

const MAIN_SOURCE = String.raw`"""Churn model from scratch — local synthetic project.

    python main.py
    python main.py --data data/churn.csv --config config.json --out outputs

Loads a local CSV (no network), explores it, splits train/validation/test
before scaling (scaler fitted on training rows only), builds the majority
baseline, trains logistic regression in NumPy, chooses a threshold on
validation by business cost, freezes it and evaluates test once. Writes
outputs/metrics.json, outputs/churn_report.md, outputs/predictions_test.csv
and appends outputs/run.log. Exit code 0 on success, 1 on an error (logged).
"""
import argparse
import json
import logging
import os
import sys

from churn.evaluate import binary_metrics, choose_threshold, majority_baseline
from churn.load import load_dataset
from churn.model import predict_class, predict_proba, train_logistic
from churn.prepare import explore_dataset, split_and_scale
from churn.report import write_reports


def parse_args(argv):
    p = argparse.ArgumentParser(description="Churn model from scratch (synthetic local data)")
    p.add_argument("--data", default="data/churn.csv")
    p.add_argument("--config", default="config.json")
    p.add_argument("--out", default="outputs")
    return p.parse_args(argv)


def _fmt(value, digits=3):
    return "n/a" if value is None else f"{value:.{digits}f}"


def _number(config, key, minimum=None, positive=False, integer=False):
    value = config.get(key)
    if isinstance(value, bool):
        raise ValueError(f"config.{key} must be a number")
    if integer:
        if not isinstance(value, int) or value < 1:
            raise ValueError(f"config.{key} must be a positive integer")
        return value
    if not isinstance(value, (int, float)):
        raise ValueError(f"config.{key} must be a number")
    value = float(value)
    if value != value or value in (float("inf"), float("-inf")):
        raise ValueError(f"config.{key} must be finite")
    if positive and value <= 0:
        raise ValueError(f"config.{key} must be positive")
    if minimum is not None and value < minimum:
        raise ValueError(f"config.{key} must be >= {minimum}")
    return value


def run(args, logger):
    with open(args.config, encoding="utf-8") as f:
        config = json.load(f)
    if not isinstance(config, dict):
        raise ValueError("config must be a JSON object")
    site = config.get("site", "Brightleaf Subscriptions")
    if not isinstance(site, str) or not site.strip():
        raise ValueError("config.site must be a non-empty string")
    seed = _number(config, "seed", integer=True)
    train_fraction = _number(config, "train_fraction")
    val_fraction = _number(config, "val_fraction")
    lr = _number(config, "lr", positive=True)
    steps = _number(config, "steps", integer=True)
    l2 = _number(config, "l2", minimum=0.0)
    fn_cost = _number(config, "fn_cost", minimum=0.0)
    fp_cost = _number(config, "fp_cost", minimum=0.0)
    cfg = {"seed": seed, "train_fraction": train_fraction, "val_fraction": val_fraction, "lr": lr, "steps": steps, "l2": l2, "fn_cost": fn_cost, "fp_cost": fp_cost}

    dataset = load_dataset(args.data)
    logger.info("dataset loaded: %d customers, %d features", len(dataset["ids"]), len(dataset["features"]))
    exploration = explore_dataset(dataset["X"], dataset["y"], dataset["features"])
    split = split_and_scale(dataset["X"], dataset["y"], seed=seed, train=train_fraction, val=val_fraction)
    logger.info("split: %d train / %d validation / %d test; scaler fitted on train only", len(split["y_train"]), len(split["y_val"]), len(split["y_test"]))

    baseline = majority_baseline(split["y_train"], split["y_val"])
    logger.info("majority baseline: class %d, validation accuracy %.3f, recall %s", baseline["majority"], baseline["metrics"]["accuracy"], baseline["metrics"]["recall"])
    model = train_logistic(split["X_train"], split["y_train"], lr=lr, steps=steps, l2=l2)
    val_proba = predict_proba(split["X_val"], model["w"], model["b"])
    threshold = choose_threshold(split["y_val"], val_proba, fn_cost=fn_cost, fp_cost=fp_cost)
    logger.info("threshold chosen on validation only: %.4f (fp=%d, fn=%d, cost=%.2f)", threshold["threshold"], threshold["fp"], threshold["fn"], threshold["cost"])
    frozen = threshold["threshold"]
    val_pred = predict_class(split["X_val"], model["w"], model["b"], frozen)
    val_metrics = binary_metrics(split["y_val"], val_pred)
    test_proba = predict_proba(split["X_test"], model["w"], model["b"])
    test_pred = predict_class(split["X_test"], model["w"], model["b"], frozen)
    test_metrics = binary_metrics(split["y_test"], test_pred)
    logger.info("validation metrics at threshold %.4f: accuracy=%.3f precision=%s recall=%s f1=%s", frozen, val_metrics["accuracy"], val_metrics["precision"], val_metrics["recall"], val_metrics["f1"])
    logger.info("test metrics at FROZEN threshold %.4f: accuracy=%.3f precision=%s recall=%s f1=%s", frozen, test_metrics["accuracy"], test_metrics["precision"], test_metrics["recall"], test_metrics["f1"])

    predictions = []
    for pos, idx in enumerate(split["idx_test"]):
        predictions.append({
            "customer_id": dataset["ids"][int(idx)],
            "actual_churn": int(split["y_test"][pos]),
            "churn_probability": float(test_proba[pos]),
            "predicted_churn": int(test_pred[pos]),
        })
    history = model["history"]
    result = {
        "site": site.strip(),
        "dataset": os.path.basename(args.data),
        "config": cfg,
        "exploration": exploration,
        "split": {"train": int(len(split["y_train"])), "val": int(len(split["y_val"])), "test": int(len(split["y_test"])), "mean": [float(x) for x in split["mean"]], "scale": [float(x) for x in split["scale"]]},
        "model": {"type": "logistic_regression_numpy", "w": [float(x) for x in model["w"]], "b": float(model["b"]), "loss_start": float(history[0]), "loss_end": float(history[-1])},
        "baseline": baseline,
        "threshold": threshold,
        "validation_metrics": val_metrics,
        "test_metrics": test_metrics,
        "predictions": predictions,
    }
    written = write_reports(result, args.out)
    logger.info("reports written: %s, %s, %s", written["json"], written["csv"], written["markdown"])
    print(f"Rows {exploration['rows']} | churn {exploration['positive_rate']:.1%} | baseline val acc {baseline['metrics']['accuracy']:.3f} | threshold {frozen:.3f} | model val F1 {_fmt(val_metrics['f1'])} | test recall {_fmt(test_metrics['recall'])} | test F1 {_fmt(test_metrics['f1'])}")
    print(f"Outputs: {written['json']}, {written['csv']}, {written['markdown']}")
    return 0


def main(argv=None):
    args = parse_args(sys.argv[1:] if argv is None else argv)
    os.makedirs(args.out, exist_ok=True)
    logger = logging.getLogger("churn_model")
    logger.setLevel(logging.INFO)
    logger.propagate = False
    for handler in list(logger.handlers):
        logger.removeHandler(handler)
        handler.close()
    file_handler = logging.FileHandler(os.path.join(args.out, "run.log"), mode="a", encoding="utf-8")
    file_handler.setFormatter(logging.Formatter("%(levelname)s %(message)s"))
    logger.addHandler(file_handler)
    logger.addHandler(logging.StreamHandler(sys.stderr))
    try:
        return run(args, logger)
    except Exception as e:
        logger.error("pipeline failed: %s", e)
        return 1


if __name__ == "__main__":
    sys.exit(main())
`;

const TESTS = String.raw`"""Tests on hand-made data (not the bundled Brightleaf churn file).

Plain test functions with assert: they run with pytest on your computer and
with the workspace's small test runner. NumPy only.
"""
import csv
import json
import os
import shutil
import tempfile

import numpy as np
from numpy.testing import assert_allclose

import main
from churn.evaluate import binary_metrics, choose_threshold, majority_baseline
from churn.load import FEATURES, load_dataset
from churn.model import loss_and_grads, predict_class, predict_proba, sigmoid, train_logistic
from churn.prepare import explore_dataset, split_and_scale
from churn.report import write_reports


def _make_csv(path, X, y, flip=None, start=0):
    with open(path, "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f, lineterminator="\n")
        w.writerow(["customer_id", "churned"] + FEATURES)
        for i, (row, label) in enumerate(zip(X, y)):
            target = int(label)
            if flip is not None and i in flip:
                target = 1 - target
            w.writerow([f"T-{start + i:04d}", target] + [f"{float(v):.4f}" for v in row])


def _hand_rows(n=60):
    rnd = np.random.default_rng(7)
    X = rnd.normal(size=(n, 7))
    X[:, 0] = np.abs(X[:, 0]) * 10 + 1
    X[:, 1] = np.abs(X[:, 1]) * 20 + 15
    y = np.array([1 if (i % 3 == 0) else 0 for i in range(n)], dtype=int)
    return X, y


def test_explore_and_split_no_leakage():
    """Exploration counts and summaries are computed; splits are aligned and scaler ignores validation/test rows."""
    X, y = _hand_rows(80)
    names = ["a", "b", "c", "d", "e", "f", "g"]
    ex = explore_dataset(X, y, names)
    assert ex["rows"] == 80 and ex["class_counts"]["churn"] == int(y.sum()) and ex["class_counts"]["no_churn"] == 80 - int(y.sum())
    assert abs(ex["positive_rate"] - y.mean()) < 1e-12
    assert [r["name"] for r in ex["feature_summary"]] == names
    assert abs(ex["feature_summary"][0]["mean"] - X[:, 0].mean()) < 1e-12
    out = split_and_scale(X, y, seed=5, train=0.6, val=0.2)
    assert out["X_train"].shape == (48, 7) and out["X_val"].shape == (16, 7) and out["X_test"].shape == (16, 7)
    all_idx = np.concatenate([out["idx_train"], out["idx_val"], out["idx_test"]])
    assert sorted(all_idx.tolist()) == list(range(80))
    assert_allclose(out["mean"], X[out["idx_train"]].mean(axis=0), rtol=1e-12)
    assert_allclose(out["scale"], np.where(X[out["idx_train"]].std(axis=0) == 0, 1.0, X[out["idx_train"]].std(axis=0)), rtol=1e-12)
    assert_allclose(out["X_val"], (X[out["idx_val"]] - out["mean"]) / out["scale"], rtol=1e-12)
    # Changing validation/test rows must not change scaler or scaled training split.
    X2 = X.copy()
    X2[np.concatenate([out["idx_val"], out["idx_test"]])] += 50000.0
    changed = split_and_scale(X2, y, seed=5, train=0.6, val=0.2)
    assert_allclose(changed["mean"], out["mean"], rtol=1e-12, atol=1e-12)
    assert_allclose(changed["scale"], out["scale"], rtol=1e-12, atol=1e-12)
    assert_allclose(changed["X_train"], out["X_train"], rtol=1e-12, atol=1e-12)
    # constant column and reproducibility
    Xc = X.copy(); Xc[:, 0] = 4.0
    c = split_and_scale(Xc, y, seed=5)
    assert c["scale"][0] == 1.0 and np.all(c["X_train"][:, 0] == 0.0)
    a = split_and_scale(X, y, seed=9); b = split_and_scale(X, y, seed=9)
    for key in ("idx_train", "idx_val", "idx_test", "X_train", "X_val", "X_test"):
        assert_allclose(a[key], b[key])


def test_model_numerics_gradients_and_training():
    """Sigmoid is stable, gradients match finite differences, training learns and L2 shrinks weights."""
    with np.errstate(over="raise", invalid="raise", divide="raise"):
        p = sigmoid(np.array([-10000.0, -40.0, 0.0, 40.0, 10000.0]))
    assert np.all(np.isfinite(p)) and p[0] == 0.0 and p[-1] == 1.0 and p[2] == 0.5
    rnd = np.random.default_rng(11)
    Xg = rnd.normal(size=(40, 7))
    yg = np.array([1 if i % 2 == 0 else 0 for i in range(40)])
    w = rnd.normal(scale=0.2, size=7)
    b = 0.1
    for l2 in (0.0, 0.4):
        loss, gw, gb = loss_and_grads(Xg, yg, w, b, l2)
        eps = 1e-6
        for j in range(7):
            wp, wm = w.copy(), w.copy(); wp[j] += eps; wm[j] -= eps
            num = (loss_and_grads(Xg, yg, wp, b, l2)[0] - loss_and_grads(Xg, yg, wm, b, l2)[0]) / (2 * eps)
            assert abs(num - gw[j]) < 1e-5, (j, num, gw[j])
        num_b = (loss_and_grads(Xg, yg, w, b + eps, l2)[0] - loss_and_grads(Xg, yg, w, b - eps, l2)[0]) / (2 * eps)
        assert abs(num_b - gb) < 1e-5
    # Separable synthetic data, several seeds.
    for seed in (1, 2, 3):
        rnd = np.random.default_rng(seed)
        Xs = np.vstack([rnd.normal(-1.5, 0.5, size=(25, 2)), rnd.normal(1.5, 0.5, size=(25, 2))])
        ys = np.array([0] * 25 + [1] * 25)
        out = train_logistic(Xs, ys, lr=0.5, steps=200)
        assert out["history"].shape == (200,) and out["history"][-1] < out["history"][0]
        proba = predict_proba(Xs, out["w"], out["b"])
        assert predict_class(Xs, out["w"], out["b"], 0.5).shape == (50,)
        assert np.mean((proba >= 0.5).astype(int) == ys) >= 0.95
        reg = train_logistic(Xs, ys, lr=0.1, steps=200, l2=4.0)
        assert np.linalg.norm(reg["w"]) < np.linalg.norm(out["w"])
    # Boundary rule >= and validation of threshold.
    assert predict_class(np.array([[0.0]]), np.array([0.0]), 0.0, 0.5).tolist() == [1]
    assert predict_class(np.array([[0.0]]), np.array([0.0]), 0.0, 0.5001).tolist() == [0]
    for bad_threshold in (-0.1, 1.1, float("nan"), True):
        try:
            predict_class(np.array([[0.0]]), np.array([0.0]), 0.0, bad_threshold)
        except ValueError:
            continue
        raise AssertionError(f"accepted threshold {bad_threshold!r}")


def test_metrics_baseline_and_threshold_on_validation():
    """Metrics use None for zero denominators, F1 is harmonic, baseline is majority-class, threshold minimises validation cost."""
    got = binary_metrics([1, 1, 0, 0, 0], [1, 1, 1, 0, 0])
    assert got["tp"] == 2 and got["fp"] == 1 and got["fn"] == 0 and got["tn"] == 2
    assert abs(got["precision"] - 2 / 3) < 1e-12 and got["recall"] == 1.0 and abs(got["f1"] - 0.8) < 1e-12
    neg = binary_metrics([0, 1, 1], [0, 0, 0])
    assert neg["precision"] is None and neg["recall"] == 0.0 and neg["f1"] is None and neg["accuracy"] == 1 / 3
    base = majority_baseline([0] * 90 + [1] * 10, [0] * 90 + [1] * 10)
    assert base["majority"] == 0 and abs(base["metrics"]["accuracy"] - 0.9) < 1e-12
    assert base["metrics"]["recall"] == 0.0 and base["metrics"]["precision"] is None and base["metrics"]["f1"] is None
    assert majority_baseline([1, 1, 0, 0], [1, 0])["majority"] == 0
    th = choose_threshold([1, 1, 0, 0, 0], [0.9, 0.4, 0.8, 0.3, 0.1], fn_cost=5.0, fp_cost=1.0)
    assert th["threshold"] == 0.4 and th["fp"] == 1 and th["fn"] == 0 and abs(th["cost"] - 1.0) < 1e-12
    # Tie -> highest threshold; probability equal to threshold is positive.
    tie = choose_threshold([1, 0], [0.5, 0.5], fn_cost=1.0, fp_cost=1.0)
    assert tie["threshold"] == 1.0 and tie["cost"] == 1.0
    one = choose_threshold([1], [0.4], fn_cost=1.0, fp_cost=1.0)
    assert one["threshold"] == 0.4 and one["fn"] == 0 and one["recall"] == 1.0
    for bad in [([1, 0], [0.5]), ([1, 2], [0.5, 0.5]), ([1, 0], [0.5, 1.2])]:
        try:
            choose_threshold(*bad)
        except ValueError:
            continue
        raise AssertionError(f"accepted invalid threshold data {bad!r}")


def test_end_to_end_main_no_test_leakage_and_deterministic_outputs():
    """main writes deterministic outputs; flipping test labels never moves scaler, model, baseline, threshold or validation metrics."""
    root = tempfile.mkdtemp(prefix="churn-main-test-")
    try:
        X, y = _hand_rows(60)
        config = {"site": "Test Subscriptions", "seed": 7, "train_fraction": 0.6, "val_fraction": 0.2, "lr": 0.4, "steps": 120, "l2": 0.1, "fn_cost": 5.0, "fp_cost": 1.0}
        config_path = os.path.join(root, "config.json")
        with open(config_path, "w", encoding="utf-8") as f:
            json.dump(config, f)
        csv_path = os.path.join(root, "customers.csv")
        _make_csv(csv_path, X, y)
        out1 = os.path.join(root, "out1")
        args = ["--data", csv_path, "--config", config_path, "--out", out1]
        assert main.main(args) == 0
        for name in ["metrics.json", "churn_report.md", "predictions_test.csv", "run.log"]:
            assert os.path.exists(os.path.join(out1, name)), name
        with open(os.path.join(out1, "metrics.json"), encoding="utf-8") as f:
            m1 = json.load(f)
        assert m1["schema"] == "skilltrail.churn-model" and m1["version"] == 1 and m1["site"] == "Test Subscriptions"
        assert m1["split"]["train"] == 36 and m1["split"]["val"] == 12 and m1["split"]["test"] == 12
        assert m1["exploration"]["rows"] == 60
        # Deterministic rerun: byte-identical files.
        first = {}
        for name in ["metrics.json", "churn_report.md", "predictions_test.csv"]:
            with open(os.path.join(out1, name), "rb") as f:
                first[name] = f.read()
        assert main.main(args) == 0
        for name, data in first.items():
            with open(os.path.join(out1, name), "rb") as f:
                assert f.read() == data, f"{name} changed on rerun"
        # Predictions sorted by customer id and consistent with test size.
        with open(os.path.join(out1, "predictions_test.csv"), encoding="utf-8", newline="") as f:
            rows = list(csv.DictReader(f))
        assert len(rows) == 12 and [r["customer_id"] for r in rows] == sorted(r["customer_id"] for r in rows)
        for r in rows:
            assert 0.0 <= float(r["churn_probability"]) <= 1.0 and r["predicted_churn"] in ("0", "1")
        # Flip labels ONLY on the rows that belong to the test split.
        split = split_and_scale(X, y, seed=7, train=0.6, val=0.2)
        test_idx = set(int(i) for i in split["idx_test"])
        flipped_csv = os.path.join(root, "customers_flipped.csv")
        _make_csv(flipped_csv, X, y, flip=test_idx)
        out2 = os.path.join(root, "out2")
        assert main.main(["--data", flipped_csv, "--config", config_path, "--out", out2]) == 0
        with open(os.path.join(out2, "metrics.json"), encoding="utf-8") as f:
            m2 = json.load(f)
        assert m2["model"] == m1["model"] and m2["threshold"] == m1["threshold"] and m2["baseline"] == m1["baseline"]
        assert m2["validation_metrics"] == m1["validation_metrics"] and m2["split"] == m1["split"]
        assert m2["test_metrics"] != m1["test_metrics"]
        with open(os.path.join(out1, "churn_report.md"), encoding="utf-8") as f:
            md = f.read()
        assert "not causal" in md and "synthetic" in md.lower() and "frozen" in md.lower()
        # Missing file -> exit 1 and logged error.
        assert main.main(["--data", os.path.join(root, "missing.csv"), "--config", config_path, "--out", out1]) == 1
        with open(os.path.join(out1, "run.log"), encoding="utf-8") as f:
            log = f.read()
        assert "pipeline failed" in log and "churn dataset not found" in log
        with open(os.path.join(out1, "run.log"), encoding="utf-8") as f:
            assert "threshold chosen on validation only" in f.read()
    finally:
        shutil.rmtree(root, ignore_errors=True)
`;

const CONFIG = JSON.stringify(
  {
    site: "Brightleaf Subscriptions",
    seed: 7102,
    train_fraction: 0.6,
    val_fraction: 0.2,
    lr: 0.5,
    steps: 800,
    l2: 0.05,
    fn_cost: 5.0,
    fp_cost: 1.0,
  },
  null,
  2,
) + "\n";

const README = `# Churn Model from Scratch

A Skilltrail project (Python Workspace, Module 7 — Towards AI Engineering).
A fictional subscription company, Brightleaf Subscriptions, wants to identify
customers likely to cancel. You build a complete, honest churn workflow with
NumPy and the standard library only: no PyTorch, TensorFlow, scikit-learn or
new package, no network, no external data.

## Run it in the workspace

The project starts with three modules to complete: \`churn/prepare.py\`,
\`churn/model.py\` and \`churn/evaluate.py\` (plus \`SYNTHESIS.md\`). Run "Run my
tests" on the incomplete template (they fail), implement the functions, rerun
until the project's own tests pass, then "Run main.py". The bundled dataset is
synthetic and deterministic.

On your own computer (after "Export (.zip)"):

    python -m venv .venv
    source .venv/bin/activate          # Windows: .venv\\Scripts\\activate
    pip install -r requirements.txt
    python -m pytest
    python main.py                     # data/churn.csv + config.json -> outputs/

Outputs: \`outputs/metrics.json\`, \`outputs/churn_report.md\`,
\`outputs/predictions_test.csv\` and an appended \`outputs/run.log\`. Exit code
is 0 on success and 1 on an error (logged).

## Dataset

\`data/churn.csv\` is synthetic: 1,000 fictional customers (seed 7101), no
missing values, no duplicate ids, generated by
\`academy/tools/make-churn-dataset.py\` and documented in its docstring.
Columns: \`customer_id\` (identifier, never a feature), \`tenure_months\`,
\`monthly_spend\`, \`support_tickets\`, \`late_payments\`, \`sessions_30d\`,
\`discount_pct\`, \`auto_renew\` and the target \`churned\` (277 churned, 27.7%,
imbalanced on purpose). The generator draws labels from a logistic score;
those parameters are synthetic and are not causal effects.

## What to implement

### \`churn/prepare.py\`

- \`explore_dataset(X, y, feature_names)\`: validate finite 2D X and binary y; return \`rows\`, \`features\`, \`class_counts\` (\`no_churn\`, \`churn\`), \`positive_rate\` and \`feature_summary\` (per feature: \`name\`, \`mean\`, \`min\`, \`max\`).
- \`split_and_scale(X, y, seed=0, train=0.6, val=0.2)\`: validate X/y/fractions; sizes \`floor(n*train)\`, \`floor(n*val)\`, test remainder (all >= 1); shuffle row indices with \`np.random.default_rng(seed).permutation(n)\`. Fit mean and population std on \`X_train\` ONLY (zero std -> scale 1.0), scale all splits with those training statistics. Return \`X_train, y_train, X_val, y_val, X_test, y_test, idx_train, idx_val, idx_test, mean, scale\`.

### \`churn/model.py\`

- \`sigmoid(z)\`: stable float array same shape (\`exp(-abs(z))\`), reject non-finite.
- \`loss_and_grads(X, y, w, b, l2=0.0)\`: stable mean log-loss \`mean(logaddexp(0, z) - y*z) + 0.5*l2*sum(w^2)\`, \`grad_w = X.T @ (p - y)/n + l2*w\`, \`grad_b = mean(p - y)\`.
- \`train_logistic(X, y, lr=0.5, steps=200, l2=0.0)\`: zero init w/b; pre-update loss history of length steps; simultaneous gradient descent updates; return \`{"w", "b", "history"}\`.
- \`predict_proba(X, w, b)\`: stable sigmoid of \`X @ w + b\`, 1D float array.
- \`predict_class(X, w, b, threshold=0.5)\`: validate threshold in [0, 1]; integer 0/1 with \`proba >= threshold\`.
- All shapes, lengths, non-finite values, bools and invalid args raise \`ValueError\`.

### \`churn/evaluate.py\`

- \`binary_metrics(y_true, y_pred)\`: \`tp,fp,tn,fn\` ints plus \`accuracy, precision, recall, f1\`. Undefined precision (no predicted positives) or recall (no actual positives) is \`None\`; F1 is \`None\` if either is \`None\`, else the harmonic mean (\`0.0\` when both are 0).
- \`majority_baseline(y_train, y_val)\`: majority class learned from \`y_train\` only (1 if ones > zeros, tie -> 0); return \`{"majority", "val_positive_rate", "metrics"}\` where \`metrics\` evaluates constant-majority predictions on \`y_val\`.
- \`choose_threshold(y_val, proba_val, fn_cost=5.0, fp_cost=1.0)\`: candidate thresholds are sorted unique values of \`[0, 1]\` plus validation probabilities; predict positive with \`proba >= t\`; minimise \`fn_cost*fn + fp_cost*fp\` on validation only; ties pick the highest threshold. Return \`{"threshold", "cost", "fp", "fn", "precision", "recall"}\` with the undefined rules. Never pass test labels here.

## Rules and limits

- **No leakage:** split before scaling; fit scaler on training rows only; train on training rows only; choose threshold on validation only; freeze it and evaluate test once. Flipping test labels must not change scaler, weights, baseline, threshold or validation metrics.
- **No hard-coded results:** every figure is computed from the input data, including the baseline and confusion metrics.
- **No causal claims:** logistic coefficients describe conditional associations in synthetic data; they are not proof that a feature causes churn.
- **Honest reporting:** accuracy alone hides the 27.7% minority class. Compare with the majority baseline and report TP/FP/TN/FN, precision, recall, F1, cost and limitations. \`SYNTHESIS.md\` is self-assessed with an 8-point grid and a model answer (one good answer among others), not auto-graded.
- The dataset is synthetic and local; one random split does not prove future performance. A real deployment would need time-ordered validation, monitoring, calibration and a segment/fairness audit.
`;

const SYNTHESIS_TODO = `# Brightleaf Subscriptions — churn model synthesis

Write a short professional synthesis (8–12 lines):

1. What does the data say (size, churn rate, imbalance) and why does the baseline matter?
2. What did the model achieve on validation at the chosen threshold, and on test at the frozen threshold? Compare with the majority baseline using confusion metrics, not only accuracy.
3. Why is this threshold justified by the stated costs, and how did you prevent leakage?
4. What are the limits (synthetic data, one split, associations not causes) and what is your concrete recommendation for next week?
`;

const MODEL = [
  "Brightleaf Subscriptions is a synthetic dataset of 1,000 customers with 277 churners (27.7%). Because positives are a minority, a majority baseline that always predicts 'stays' already gets about 72% accuracy on validation while finding zero churners; accuracy alone is misleading, so the model is compared on recall, precision, F1, confusion counts and business cost.",
  "The data is split 600/200/200 before any learned transform. The scaler mean and population standard deviation are computed on training rows only and applied to validation and test, then a majority baseline and a NumPy logistic regression (stable sigmoid and log-loss, gradient descent) are trained. The threshold is chosen on validation probabilities by minimising 5 x false negatives + 1 x false positives, frozen, and applied once to test; test labels never influence the scaler, training weights, baseline or threshold.",
  "On the bundled fixture the selected validation threshold is 0.323: validation accuracy is 0.800, precision 0.535, recall 0.844 and F1 0.655. Applied once and frozen to test, the same threshold gives accuracy 0.750, precision 0.545, recall 0.737 and F1 0.627, versus the majority baseline's 0.775 validation accuracy and zero recall. The model finds most churners at the price of false positives (retention offers sent to customers who would have stayed); test is an estimate, not a promise. F1 uses the harmonic mean and undefined metrics are shown as n/a/null, never invented as zero.",
  "Limits: the dataset is synthetic and generated from a logistic score, the split is one random split, and coefficients are conditional associations, not causal effects. There is no calibration, temporal validation, segment/fairness audit or deployment here. Recommendation: use the scores only as a triage aid with human review, estimate retention-offer cost and capacity with the business before choosing the final threshold, and validate prospectively on real time-ordered cohorts with monitoring.",
];

export const CHURN_MODEL_TEMPLATE = {
  id: "churn-model",
  label: "Project 7 — Churn Model from Scratch",
  entry: "main.py",
  requires: ["numpy"],
  files: {
    "main.py": MAIN_SOURCE,
    "churn/__init__.py": "",
    "churn/load.py": LOAD_SOURCE,
    "churn/prepare.py": PREPARE_TODO,
    "churn/model.py": MODEL_TODO,
    "churn/evaluate.py": EVALUATE_TODO,
    "churn/report.py": REPORT_SOURCE,
    "tests/test_churn.py": TESTS,
    "config.json": CONFIG,
    "README.md": README,
    "SYNTHESIS.md": SYNTHESIS_TODO,
    "requirements.txt": "numpy>=1.26\npytest>=8\n",
  },
  dataFiles: { "data/churn.csv": "datasets/churn/churn-2026.csv" },
  modelFiles: {
    "churn/prepare.py": PREPARE_MODEL,
    "churn/model.py": MODEL_MODEL,
    "churn/evaluate.py": EVALUATE_MODEL,
  },
  grid: [
    "Exploration reports size, churn rate, class counts and feature summaries before modelling; customer_id is never a feature.",
    "Train/validation/test are split before learned transforms; scaler mean/std are fitted on training rows only and applied to all splits.",
    "A majority-class baseline learned on training labels is reported on validation alongside imbalance-aware metrics.",
    "Logistic regression is implemented in NumPy only, with stable sigmoid/log-loss, correct gradients, gradient descent and optional L2.",
    "Confusion metrics (tp/fp/tn/fn, accuracy, precision, recall, harmonic F1) are computed correctly; undefined metrics are None.",
    "The threshold is chosen on validation by explicit business costs, ties choose the highest threshold, and test is evaluated once at that frozen threshold.",
    "Tests and main prove no leakage from test/validation into scaler or training and no leakage from test labels into the threshold; outputs are deterministic and reruns byte-identical.",
    "Reports/exports and SYNTHESIS compare against the baseline, avoid hard-coded results and causal claims, state synthetic limits, and README explains local usage and constraints.",
  ],
  model: MODEL,
};

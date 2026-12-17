"""STAGE 5 - MODEL EVALUATION
Compute metrics on the held-out test set, save metrics.json and chart images.
Run alone:  python -m pipeline.evaluate
"""
import json
from datetime import datetime, timezone

import joblib
import matplotlib
matplotlib.use("Agg")  # no window needed
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
from sklearn.metrics import (accuracy_score, confusion_matrix, f1_score, precision_score,
                             recall_score, roc_auc_score, roc_curve)

import config
from pipeline.constants import TARGET
from pipeline.features import prepare_frame
from pipeline.model import DISPLAY_NAMES


def _thin(arr, n=120):
    """Keep at most n points of a curve so the JSON stays small."""
    arr = np.asarray(arr)
    if len(arr) <= n:
        return [round(float(x), 5) for x in arr]
    idx = np.linspace(0, len(arr) - 1, n).astype(int)
    return [round(float(arr[i]), 5) for i in idx]


def evaluate(processed_dir=None, model_dir=None, verbose: bool = True) -> dict:
    processed_dir = processed_dir or config.PROCESSED_DIR
    model_dir = model_dir or config.MODEL_DIR
    charts_dir = model_dir / "charts"
    charts_dir.mkdir(parents=True, exist_ok=True)

    test_df = pd.read_csv(processed_dir / "test.csv")
    preprocessor = joblib.load(model_dir / "preprocessor.joblib")
    info = json.loads((model_dir / "model_info.json").read_text())
    X_test = preprocessor.transform(prepare_frame(test_df))
    y_test = test_df[TARGET].astype(int).values

    models, roc_store = [], {}
    for name in info["candidates"]:
        clf = joblib.load(model_dir / f"{name}.joblib")
        proba = clf.predict_proba(X_test)[:, 1]
        pred = (proba >= 0.5).astype(int)
        tn, fp, fn, tp = confusion_matrix(y_test, pred, labels=[0, 1]).ravel()
        fpr, tpr, _ = roc_curve(y_test, proba)
        auc = roc_auc_score(y_test, proba)
        roc_store[name] = (fpr, tpr, auc)
        models.append({
            "model_name": name,
            "display_name": DISPLAY_NAMES.get(name, name),
            "accuracy": round(float(accuracy_score(y_test, pred)), 4),
            "precision": round(float(precision_score(y_test, pred, zero_division=0)), 4),
            "recall": round(float(recall_score(y_test, pred, zero_division=0)), 4),
            "f1_score": round(float(f1_score(y_test, pred, zero_division=0)), 4),
            "roc_auc": round(float(auc), 4),
            "confusion_matrix": [[int(tn), int(fp)], [int(fn), int(tp)]],
            "roc_curve": {"fpr": _thin(fpr), "tpr": _thin(tpr)},
        })

    metrics = {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "best_model": info["best_model"],
        "test_rows": int(len(test_df)),
        "test_purchase_rate": round(float(y_test.mean()), 4),
        "models": models,
    }
    with open(model_dir / "metrics.json", "w") as f:
        json.dump(metrics, f, indent=2)

    _draw_charts(models, roc_store, charts_dir)

    if verbose:
        print("=== STAGE 5: MODEL EVALUATION (held-out test set) ===")
        for m in models:
            star = "  <-- best" if m["model_name"] == info["best_model"] else ""
            print(f"{m['display_name']}{star}")
            print(f"  Accuracy={m['accuracy']}  Precision={m['precision']}  Recall={m['recall']}  "
                  f"F1={m['f1_score']}  ROC-AUC={m['roc_auc']}")
            print(f"  Confusion matrix [[TN, FP], [FN, TP]] = {m['confusion_matrix']}")
        print(f"Saved metrics.json and charts in {model_dir}")
    return metrics


def _draw_charts(models, roc_store, charts_dir):
    # Confusion matrices
    for m in models:
        cm = np.array(m["confusion_matrix"])
        fig, ax = plt.subplots(figsize=(4.2, 3.8))
        ax.imshow(cm, cmap="Blues")
        ax.set_xticks([0, 1], ["No Purchase", "Purchase"])
        ax.set_yticks([0, 1], ["No Purchase", "Purchase"])
        ax.set_xlabel("Predicted")
        ax.set_ylabel("Actual")
        ax.set_title(f"Confusion Matrix - {m['display_name']}")
        for i in range(2):
            for j in range(2):
                ax.text(j, i, cm[i, j], ha="center", va="center",
                        color="white" if cm[i, j] > cm.max() / 2 else "black", fontsize=13)
        fig.tight_layout()
        fig.savefig(charts_dir / f"confusion_matrix_{m['model_name']}.png", dpi=130)
        plt.close(fig)

    # ROC curves
    fig, ax = plt.subplots(figsize=(5, 4.5))
    for name, (fpr, tpr, auc) in roc_store.items():
        ax.plot(fpr, tpr, label=f"{DISPLAY_NAMES.get(name, name)} (AUC={auc:.3f})")
    ax.plot([0, 1], [0, 1], "k--", label="Random guess")
    ax.set_xlabel("False Positive Rate")
    ax.set_ylabel("True Positive Rate")
    ax.set_title("ROC Curve")
    ax.legend(loc="lower right")
    fig.tight_layout()
    fig.savefig(charts_dir / "roc_curve.png", dpi=130)
    plt.close(fig)

    # Model comparison (accuracy, precision, recall, F1)
    labels = ["accuracy", "precision", "recall", "f1_score"]
    x = np.arange(len(labels))
    width = 0.8 / len(models)
    fig, ax = plt.subplots(figsize=(6.5, 4.2))
    for i, m in enumerate(models):
        ax.bar(x + i * width, [m[k] for k in labels], width, label=m["display_name"])
    ax.set_xticks(x + width * (len(models) - 1) / 2, ["Accuracy", "Precision", "Recall", "F1"])
    ax.set_ylim(0, 1)
    ax.set_title("Model Comparison")
    ax.legend()
    fig.tight_layout()
    fig.savefig(charts_dir / "model_comparison.png", dpi=130)
    plt.close(fig)


def run(processed_dir=None, model_dir=None, verbose=True):
    return evaluate(processed_dir, model_dir, verbose)


if __name__ == "__main__":
    run()

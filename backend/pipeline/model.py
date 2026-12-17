"""STAGE 4 - MODEL IMPLEMENTATION
Train Logistic Regression and Random Forest, compare them, save the best.
Run alone:  python -m pipeline.model
"""
import json
from datetime import datetime, timezone

import joblib
import pandas as pd
import sklearn
from sklearn.base import clone
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import f1_score, roc_auc_score
from sklearn.model_selection import StratifiedKFold, cross_validate
from sklearn.pipeline import Pipeline

import config
from pipeline.constants import TARGET
from pipeline.features import FEATURE_COLS, RANDOM_STATE, prepare_frame

DISPLAY_NAMES = {
    "logistic_regression": "Logistic Regression",
    "random_forest": "Random Forest",
}


def get_candidates() -> dict:
    # class_weight="balanced" because only ~15% of sessions end in a purchase
    return {
        "logistic_regression": LogisticRegression(max_iter=2000, class_weight="balanced",
                                                  random_state=RANDOM_STATE),
        "random_forest": RandomForestClassifier(n_estimators=300, min_samples_leaf=2,
                                                class_weight="balanced_subsample",
                                                random_state=RANDOM_STATE, n_jobs=-1),
    }


def train(train_df, test_df, preprocessor, model_dir=None, verbose: bool = True) -> dict:
    model_dir = model_dir or config.MODEL_DIR
    model_dir.mkdir(parents=True, exist_ok=True)

    X_train_raw, y_train = prepare_frame(train_df), train_df[TARGET].astype(int)
    X_test = preprocessor.transform(prepare_frame(test_df))
    y_test = test_df[TARGET].astype(int)
    X_train = preprocessor.transform(X_train_raw)

    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=RANDOM_STATE)
    results = {}
    if verbose:
        print("=== STAGE 4: MODEL IMPLEMENTATION ===")

    for name, clf in get_candidates().items():
        # 5-fold cross-validation on the TRAINING set. The preprocessor is re-fitted inside
        # each fold (via Pipeline) so validation folds never leak into scaling/encoding.
        cv_pipe = Pipeline([("prep", clone(preprocessor)), ("clf", clone(clf))])
        cv_res = cross_validate(cv_pipe, X_train_raw, y_train, cv=cv,
                                scoring=["f1", "roc_auc"], n_jobs=1)
        # Final fit on the full training set
        clf.fit(X_train, y_train)
        proba = clf.predict_proba(X_test)[:, 1]
        results[name] = {
            "cv_f1_mean": float(cv_res["test_f1"].mean()),
            "cv_roc_auc_mean": float(cv_res["test_roc_auc"].mean()),
            "test_f1": float(f1_score(y_test, proba >= 0.5)),
            "test_roc_auc": float(roc_auc_score(y_test, proba)),
        }
        joblib.dump(clf, model_dir / f"{name}.joblib")
        if verbose:
            r = results[name]
            print(f"{DISPLAY_NAMES[name]:<20} CV F1={r['cv_f1_mean']:.3f}  CV AUC={r['cv_roc_auc_mean']:.3f}  "
                  f"| Test F1={r['test_f1']:.3f}  Test AUC={r['test_roc_auc']:.3f}")

    # Select the best model by test ROC-AUC (works for imbalanced data, threshold-independent)
    best = max(results, key=lambda n: results[n]["test_roc_auc"])
    joblib.dump(joblib.load(model_dir / f"{best}.joblib"), model_dir / "model.joblib")

    info = {
        "best_model": best,
        "best_model_display_name": DISPLAY_NAMES[best],
        "selection_rule": "highest ROC-AUC on the held-out test set",
        "candidates": list(results.keys()),
        "comparison": results,
        "trained_at": datetime.now(timezone.utc).isoformat(),
        "train_rows": int(len(train_df)),
        "test_rows": int(len(test_df)),
        "input_features": FEATURE_COLS,
        "sklearn_version": sklearn.__version__,
        "dataset": "UCI Online Shoppers Purchasing Intention (CC BY 4.0)",
    }
    with open(model_dir / "model_info.json", "w") as f:
        json.dump(info, f, indent=2)
    if verbose:
        print(f"Best model: {DISPLAY_NAMES[best]}  -> saved as {model_dir / 'model.joblib'}")
    return info


def run(train_df=None, test_df=None, preprocessor=None, processed_dir=None, model_dir=None, verbose=True):
    processed_dir = processed_dir or config.PROCESSED_DIR
    model_dir = model_dir or config.MODEL_DIR
    if train_df is None:
        train_df = pd.read_csv(processed_dir / "train.csv")
        test_df = pd.read_csv(processed_dir / "test.csv")
        preprocessor = joblib.load(model_dir / "preprocessor.joblib")
    return train(train_df, test_df, preprocessor, model_dir, verbose)


if __name__ == "__main__":
    run()

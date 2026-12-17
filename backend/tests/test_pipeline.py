import json

import pandas as pd

from pipeline import clean, gather
from pipeline.features import prepare_frame
from tests.conftest import SAMPLE_SESSION, make_synthetic_sessions


def test_gather_validates_structure(trained_dirs):
    df, report = gather.run(trained_dirs["raw"], verbose=False)
    assert report["structure_ok"] and report["rows"] == len(df)
    assert report["total_missing_values"] == 0


def test_gather_missing_file_gives_helpful_error(tmp_path):
    try:
        gather.load_dataset(tmp_path / "nope.csv")
        assert False, "should have raised"
    except FileNotFoundError as e:
        assert "download_dataset.py" in str(e)


def test_clean_removes_duplicates_and_invalid_but_keeps_outliers():
    df = make_synthetic_sessions(300)
    df = pd.concat([df, df.iloc[:5]])            # 5 exact duplicates
    df.loc[df.index[10], "BounceRates"] = 3.0    # invalid rate
    df.iloc[20, df.columns.get_loc("PageValues")] = 900.0  # extreme but valid
    out, rep = clean.clean(df)
    assert rep["duplicate_rows_removed"] >= 5
    assert rep["invalid_rows_removed"] >= 1
    assert out["PageValues"].max() == 900.0      # outlier kept
    assert out["BounceRates"].max() <= 1


def test_features_no_leakage_and_split_sizes(trained_dirs):
    train = pd.read_csv(trained_dirs["processed"] / "train.csv")
    test = pd.read_csv(trained_dirs["processed"] / "test.csv")
    assert abs(len(test) / (len(train) + len(test)) - 0.2) < 0.01
    assert abs(train["Revenue"].mean() - test["Revenue"].mean()) < 0.02  # stratified
    assert (trained_dirs["models"] / "preprocessor.joblib").exists()


def test_prepare_frame_adds_engineered_columns():
    frame = prepare_frame(pd.DataFrame([SAMPLE_SESSION]))
    assert frame.loc[0, "TotalPages"] == 43
    assert frame.loc[0, "TotalDuration"] == 1590.0


def test_models_saved_and_metrics_sane(trained_dirs):
    m = trained_dirs["metrics"]
    assert {x["model_name"] for x in m["models"]} == {"logistic_regression", "random_forest"}
    for x in m["models"]:
        assert 0.5 < x["roc_auc"] <= 1.0 and 0 <= x["accuracy"] <= 1
        (tn, fp), (fn, tp) = x["confusion_matrix"]
        assert tn + fp + fn + tp == m["test_rows"]
    for f in ["model.joblib", "model_info.json", "metrics.json", "charts/roc_curve.png",
              "charts/model_comparison.png"]:
        assert (trained_dirs["models"] / f).exists(), f
    info = json.loads((trained_dirs["models"] / "model_info.json").read_text())
    assert info["best_model"] in info["candidates"]

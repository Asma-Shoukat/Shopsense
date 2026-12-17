"""STAGE 2 - DATA CLEANING
Handle missing values, duplicates, invalid values; report (but keep) outliers.
Run alone:  python -m pipeline.clean
"""
import json

import numpy as np
import pandas as pd

import config
from pipeline import gather
from pipeline.constants import (BOOLEAN_COLS, CATEGORICAL_COLS, NON_NEGATIVE_COLS,
                                NUMERIC_COLS, RATE_COLS, TARGET)


def _to_bool(series: pd.Series) -> pd.Series:
    if series.dtype == bool:
        return series
    return series.astype(str).str.strip().str.lower().map(
        {"true": True, "false": False, "1": True, "0": False, "1.0": True, "0.0": False}
    )


def iqr_outlier_report(df: pd.DataFrame) -> dict:
    """Count values outside [Q1 - 1.5*IQR, Q3 + 1.5*IQR] for each numeric column.
    We only REPORT these. Very long sessions or large page values are real
    behaviour, not errors, so they are not deleted."""
    out = {}
    for col in NUMERIC_COLS:
        q1, q3 = df[col].quantile(0.25), df[col].quantile(0.75)
        iqr = q3 - q1
        low, high = q1 - 1.5 * iqr, q3 + 1.5 * iqr
        n = int(((df[col] < low) | (df[col] > high)).sum())
        out[col] = {"q1": float(q1), "q3": float(q3), "lower_bound": float(low),
                    "upper_bound": float(high), "outlier_count": n,
                    "outlier_percent": round(100 * n / len(df), 2)}
    return out


def clean(df: pd.DataFrame) -> tuple[pd.DataFrame, dict]:
    df = df.copy()
    report: dict = {"rows_before": int(len(df))}
    df.columns = [c.strip() for c in df.columns]

    # --- normalise data types ---
    if "Month" in df.columns:
        df["Month"] = df["Month"].astype(str).str.strip().replace({"Jun": "June", "Sept": "Sep"})
    df["VisitorType"] = df["VisitorType"].astype(str).str.strip()
    for col in NUMERIC_COLS:
        df[col] = pd.to_numeric(df[col], errors="coerce")
    for col in ["OperatingSystems", "Browser", "Region", "TrafficType"]:
        df[col] = pd.to_numeric(df[col], errors="coerce")
    for col in BOOLEAN_COLS + [TARGET]:
        df[col] = _to_bool(df[col])

    # --- missing values (the UCI data normally has none; we report what we find) ---
    missing_before = {c: int(n) for c, n in df.isna().sum().items() if n > 0}
    for col in NUMERIC_COLS:
        if df[col].isna().any():
            df[col] = df[col].fillna(df[col].median())
    for col in CATEGORICAL_COLS:
        if df[col].isna().any():
            df[col] = df[col].fillna(df[col].mode().iloc[0])
    df = df.dropna(subset=BOOLEAN_COLS + [TARGET])  # cannot guess the label
    report["missing_values_found"] = missing_before
    report["missing_values_handling"] = (
        "No missing values found - nothing imputed." if not missing_before
        else "Numeric -> median, categorical -> mode, missing label/boolean rows dropped."
    )

    # --- invalid values ---
    invalid = pd.Series(False, index=df.index)
    for col in NON_NEGATIVE_COLS:
        invalid |= df[col] < 0
    for col in RATE_COLS:
        invalid |= (df[col] < 0) | (df[col] > 1)
    report["invalid_rows_removed"] = int(invalid.sum())
    df = df[~invalid]

    # --- duplicates (identical sessions) ---
    n_dup = int(df.duplicated().sum())
    df = df.drop_duplicates()
    report["duplicate_rows_removed"] = n_dup

    # --- outliers: report only ---
    report["outliers_iqr"] = iqr_outlier_report(df)
    report["outlier_policy"] = "Reported with the IQR rule but NOT removed (they are valid behaviour)."

    # integer-like columns back to int
    for col in ["Administrative", "Informational", "ProductRelated",
                "OperatingSystems", "Browser", "Region", "TrafficType"]:
        df[col] = df[col].astype(int)

    df = df.reset_index(drop=True)
    report["rows_after"] = int(len(df))
    report["purchase_rate_percent"] = round(100 * float(df[TARGET].mean()), 2)
    return df, report


def run(df: pd.DataFrame | None = None, processed_dir=None, verbose: bool = True):
    processed_dir = processed_dir or config.PROCESSED_DIR
    processed_dir.mkdir(parents=True, exist_ok=True)
    if df is None:
        df, _ = gather.run(verbose=False)
    cleaned, report = clean(df)
    cleaned.to_csv(processed_dir / "cleaned.csv", index=False)
    with open(processed_dir / "cleaning_report.json", "w") as f:
        json.dump(report, f, indent=2)
    if verbose:
        print("=== STAGE 2: DATA CLEANING ===")
        print(f"Rows before: {report['rows_before']}  after: {report['rows_after']}")
        print(f"Missing values: {report['missing_values_found'] or 'none'}")
        print(f"Invalid rows removed: {report['invalid_rows_removed']}")
        print(f"Duplicate rows removed: {report['duplicate_rows_removed']}")
        worst = sorted(report["outliers_iqr"].items(), key=lambda kv: -kv[1]["outlier_count"])[:3]
        print("Most IQR outliers (kept):", [(k, v["outlier_count"]) for k, v in worst])
        print(f"Purchase rate: {report['purchase_rate_percent']}%")
    return cleaned, report


if __name__ == "__main__":
    run()

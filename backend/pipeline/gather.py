"""STAGE 1 - DATA GATHERING
Load the real UCI "Online Shoppers Purchasing Intention" CSV and validate it.
Run alone:  python -m pipeline.gather
"""
import json

import pandas as pd

import config
from pipeline.constants import EXPECTED_COLUMNS, TARGET

EXPECTED_ROWS = 12330  # size of the original UCI dataset


def load_dataset(path=None) -> pd.DataFrame:
    path = path or config.RAW_CSV_PATH
    if not path.exists():
        raise FileNotFoundError(
            f"Dataset not found at {path}.\n"
            "Download it first with:  python scripts/download_dataset.py\n"
            "or manually from https://archive.ics.uci.edu/dataset/468 and save it as "
            "backend/data/raw/online_shoppers_intention.csv"
        )
    return pd.read_csv(path)


def validate_dataset(df: pd.DataFrame) -> dict:
    """Check structure and report problems. Returns a report dictionary."""
    missing_cols = [c for c in EXPECTED_COLUMNS if c not in df.columns]
    extra_cols = [c for c in df.columns if c not in EXPECTED_COLUMNS]
    missing_values = {c: int(n) for c, n in df.isna().sum().items() if n > 0}
    report = {
        "rows": int(len(df)),
        "columns": int(df.shape[1]),
        "expected_rows": EXPECTED_ROWS,
        "row_count_matches_uci": len(df) == EXPECTED_ROWS,
        "missing_columns": missing_cols,
        "unexpected_columns": extra_cols,
        "dtypes": {c: str(t) for c, t in df.dtypes.items()},
        "missing_values": missing_values,
        "total_missing_values": int(sum(missing_values.values())),
        "structure_ok": not missing_cols,
    }
    if TARGET in df.columns:
        counts = df[TARGET].astype(str).str.lower().value_counts().to_dict()
        report["target_distribution"] = {str(k): int(v) for k, v in counts.items()}
    return report


def run(path=None, verbose: bool = True):
    df = load_dataset(path)
    report = validate_dataset(df)
    if not report["structure_ok"]:
        raise ValueError(f"Dataset is missing required columns: {report['missing_columns']}")
    if verbose:
        print("=== STAGE 1: DATA GATHERING ===")
        print(f"Rows: {report['rows']}   Columns: {report['columns']}")
        print(f"Matches original UCI row count ({EXPECTED_ROWS}): {report['row_count_matches_uci']}")
        print(f"Missing values: {report['total_missing_values']}")
        print(f"Target distribution: {report.get('target_distribution')}")
        print("Data types:")
        for col, dt in report["dtypes"].items():
            print(f"  {col:<26}{dt}")
    return df, report


if __name__ == "__main__":
    _, rep = run()
    print(json.dumps({k: v for k, v in rep.items() if k != "dtypes"}, indent=2))

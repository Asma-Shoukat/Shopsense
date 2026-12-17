"""STAGE 3 - FEATURE ENGINEERING
- Optional engineered features (TotalPages, TotalDuration)
- One-hot encoding for categorical columns, scaling for numeric columns
- Stratified 80/20 split, preprocessor fitted on TRAIN ONLY (no data leakage)
Run alone:  python -m pipeline.features
"""
import joblib
import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import OneHotEncoder, StandardScaler

import config
from pipeline.constants import (BOOLEAN_COLS, CATEGORICAL_COLS, ENGINEERED_COLS,
                                NUMERIC_COLS, TARGET)

RANDOM_STATE = 42
FEATURE_COLS = NUMERIC_COLS + ENGINEERED_COLS + CATEGORICAL_COLS + BOOLEAN_COLS


def prepare_frame(df: pd.DataFrame) -> pd.DataFrame:
    """Add engineered features and fix types. Used for training AND for live predictions,
    so both always see identical columns."""
    df = df.copy()
    df["TotalPages"] = df["Administrative"] + df["Informational"] + df["ProductRelated"]
    df["TotalDuration"] = (df["Administrative_Duration"] + df["Informational_Duration"]
                           + df["ProductRelated_Duration"])
    for col in CATEGORICAL_COLS:
        df[col] = df[col].astype(str)
    for col in BOOLEAN_COLS:
        df[col] = df[col].astype(int)
    return df[FEATURE_COLS]


def build_preprocessor() -> ColumnTransformer:
    """Unfitted preprocessing recipe."""
    return ColumnTransformer(
        transformers=[
            ("num", StandardScaler(), NUMERIC_COLS + ENGINEERED_COLS),
            ("cat", OneHotEncoder(handle_unknown="ignore", sparse_output=False), CATEGORICAL_COLS),
            ("bool", "passthrough", BOOLEAN_COLS),
        ]
    )


def split_data(df: pd.DataFrame, test_size: float = 0.2):
    """Stratified split keeps the purchase / no-purchase ratio the same in both parts."""
    y = df[TARGET].astype(int)
    return train_test_split(df, test_size=test_size, stratify=y, random_state=RANDOM_STATE)


def run(cleaned: pd.DataFrame | None = None, processed_dir=None, model_dir=None, verbose: bool = True):
    processed_dir = processed_dir or config.PROCESSED_DIR
    model_dir = model_dir or config.MODEL_DIR
    processed_dir.mkdir(parents=True, exist_ok=True)
    model_dir.mkdir(parents=True, exist_ok=True)
    if cleaned is None:
        cleaned = pd.read_csv(processed_dir / "cleaned.csv")

    train_df, test_df = split_data(cleaned)
    train_df.to_csv(processed_dir / "train.csv", index=False)
    test_df.to_csv(processed_dir / "test.csv", index=False)

    preprocessor = build_preprocessor()
    preprocessor.fit(prepare_frame(train_df))  # FIT ON TRAINING DATA ONLY
    joblib.dump(preprocessor, model_dir / "preprocessor.joblib")

    n_features = len(preprocessor.get_feature_names_out())
    if verbose:
        print("=== STAGE 3: FEATURE ENGINEERING ===")
        print(f"Train rows: {len(train_df)}   Test rows: {len(test_df)}")
        print(f"Train purchase rate: {train_df[TARGET].astype(int).mean():.3f}  "
              f"Test purchase rate: {test_df[TARGET].astype(int).mean():.3f}")
        print(f"Features after preprocessing: {n_features}")
        print(f"Saved preprocessor -> {model_dir / 'preprocessor.joblib'}")
    return train_df, test_df, preprocessor


if __name__ == "__main__":
    run()

"""Column definitions shared by every pipeline stage."""
TARGET = "Revenue"

NUMERIC_COLS = [
    "Administrative", "Administrative_Duration",
    "Informational", "Informational_Duration",
    "ProductRelated", "ProductRelated_Duration",
    "BounceRates", "ExitRates", "PageValues", "SpecialDay",
]
# These are stored as numbers in the CSV but are really category labels
# (e.g. Browser 2 is not "twice" Browser 1), so we one-hot encode them.
CATEGORICAL_COLS = ["Month", "OperatingSystems", "Browser", "Region", "TrafficType", "VisitorType"]
BOOLEAN_COLS = ["Weekend"]

# Optional engineered features (created in features.py)
ENGINEERED_COLS = ["TotalPages", "TotalDuration"]

EXPECTED_COLUMNS = NUMERIC_COLS + CATEGORICAL_COLS + BOOLEAN_COLS + [TARGET]

# Columns that can never be negative
NON_NEGATIVE_COLS = [
    "Administrative", "Administrative_Duration", "Informational", "Informational_Duration",
    "ProductRelated", "ProductRelated_Duration", "PageValues",
]
# Columns that must be between 0 and 1
RATE_COLS = ["BounceRates", "ExitRates", "SpecialDay"]

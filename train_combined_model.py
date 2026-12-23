"""
Train an additional CARGONEX demand model using both:
- the original synthetic cargo_demand.csv dataset
- cargonex_transportation_dataset.csv

This script does not overwrite models/demand_model.joblib. It creates a separate
combined artifact at models/demand_model_combined.joblib.
"""

from datetime import date as date_type, datetime
from pathlib import Path
from typing import Optional, Union

import joblib
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestRegressor
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder

from train_model import (
    CARGO_DEMAND_PATH,
    build_features,
    compute_metrics,
)


BASE_DIR = Path(__file__).resolve().parent
NEW_DATASET_PATH = BASE_DIR / "data" / "cargonex_transportation_dataset.csv"
COMBINED_MODEL_PATH = BASE_DIR / "models" / "demand_model_combined.joblib"
ADDITIONAL_MODEL_PATH = BASE_DIR / "models" / "demand_model_additional.joblib"

NEW_REQUIRED_COLUMNS = [
    "date",
    "origin",
    "destination",
    "demand_tons",
]


def load_and_normalize_combined_data() -> tuple[pd.DataFrame, pd.DataFrame]:
    if not CARGO_DEMAND_PATH.exists():
        raise FileNotFoundError(f"Missing original cargo dataset: {CARGO_DEMAND_PATH}")
    if not NEW_DATASET_PATH.exists():
        raise FileNotFoundError(f"Missing additional dataset: {NEW_DATASET_PATH}")

    original = pd.read_csv(CARGO_DEMAND_PATH)
    original = original.rename(columns={"cargo_demand": "demand_tons"})
    original["date"] = pd.to_datetime(original["date"], errors="raise")
    original["route"] = original["route"].astype(str).str.strip()

    additional = pd.read_csv(NEW_DATASET_PATH)
    missing = [col for col in NEW_REQUIRED_COLUMNS if col not in additional.columns]
    if missing:
        raise ValueError(f"Additional dataset is missing columns: {missing}")
    if additional[NEW_REQUIRED_COLUMNS].isna().any().any():
        raise ValueError("Additional dataset contains missing required values.")

    additional["date"] = pd.to_datetime(additional["date"], errors="raise")
    additional["origin"] = additional["origin"].astype(str).str.strip()
    additional["destination"] = additional["destination"].astype(str).str.strip()
    additional["route"] = additional["origin"] + "-" + additional["destination"]
    additional["demand_tons"] = pd.to_numeric(additional["demand_tons"], errors="raise")

    original_combined = original[["date", "route", "demand_tons"]].copy()
    additional_combined = additional[["date", "route", "demand_tons"]].copy()
    combined = (
        pd.concat([original_combined, additional_combined], ignore_index=True)
        .sort_values(["date", "route"])
        .reset_index(drop=True)
    )
    return original_combined, combined


def build_combined_pipeline() -> Pipeline:
    preprocessor = ColumnTransformer(
        transformers=[
            ("categorical", OneHotEncoder(handle_unknown="ignore"), ["route", "day_of_week"]),
            ("numeric", "passthrough", ["month", "day_of_month", "day_of_year", "is_weekend"]),
        ]
    )
    model = RandomForestRegressor(
        n_estimators=200,
        random_state=42,
        min_samples_leaf=2,
    )
    return Pipeline([("preprocessor", preprocessor), ("model", model)])


def predict_combined_demand(
    future_date: Union[str, date_type, datetime, pd.Timestamp],
    route: str,
    model_path: Path = COMBINED_MODEL_PATH,
    model: Optional[Pipeline] = None,
) -> float:
    if isinstance(future_date, bool) or future_date is None:
        raise ValueError("Invalid date provided.")
    try:
        parsed_date = pd.to_datetime(future_date)
    except Exception as exc:
        raise ValueError(f"Could not parse date '{future_date}'.") from exc
    if pd.isna(parsed_date):
        raise ValueError(f"Invalid date '{future_date}'.")
    if not isinstance(route, str) or not route.strip():
        raise ValueError("Route must be a non-empty string.")

    loaded_model = model
    if loaded_model is None:
        if not model_path.exists():
            raise FileNotFoundError(f"Combined trained model not found at {model_path}.")
        loaded_model = joblib.load(model_path)

    input_df = pd.DataFrame([{"date": parsed_date, "route": route.strip()}])
    prediction = float(loaded_model.predict(build_features(input_df))[0])
    return round(max(0.0, prediction), 1)


def main() -> None:
    _, combined = load_and_normalize_combined_data()
    unique_dates = sorted(combined["date"].unique())
    split_index = int(len(unique_dates) * 0.80)
    train_dates = set(unique_dates[:split_index])
    test_dates = set(unique_dates[split_index:])
    train_df = combined[combined["date"].isin(train_dates)].copy()
    test_df = combined[combined["date"].isin(test_dates)].copy()

    pipeline = build_combined_pipeline()
    pipeline.fit(build_features(train_df), train_df["demand_tons"])
    predictions = pipeline.predict(build_features(test_df))
    mae, rmse = compute_metrics(test_df["demand_tons"], predictions)

    COMBINED_MODEL_PATH.parent.mkdir(parents=True, exist_ok=True)
    joblib.dump(pipeline, COMBINED_MODEL_PATH)

    additional = pd.read_csv(NEW_DATASET_PATH)
    additional["date"] = pd.to_datetime(additional["date"], errors="raise")
    additional["route"] = (
        additional["origin"].astype(str).str.strip()
        + "-"
        + additional["destination"].astype(str).str.strip()
    )
    additional["demand_tons"] = pd.to_numeric(additional["demand_tons"], errors="raise")
    additional_dates = sorted(additional["date"].unique())
    additional_split = int(len(additional_dates) * 0.80)
    additional_train_dates = set(additional_dates[:additional_split])
    additional_train = additional[
        additional["date"].isin(additional_train_dates)
    ].copy()
    additional_pipeline = build_combined_pipeline()
    additional_pipeline.fit(
        build_features(additional_train),
        additional_train["demand_tons"],
    )
    joblib.dump(additional_pipeline, ADDITIONAL_MODEL_PATH)
    print("=== COMBINED MODEL TRAINING ===")
    print(f"Rows used: {len(combined)} (train: {len(train_df)}, test: {len(test_df)})")
    print(f"Unique routes: {combined['route'].nunique()}")
    print(f"Chronological test MAE: {mae:.2f} tons")
    print(f"Chronological test RMSE: {rmse:.2f} tons")
    print(f"Saved additional model to: {COMBINED_MODEL_PATH}")
    print(f"Saved additional-dataset model to: {ADDITIONAL_MODEL_PATH}")


if __name__ == "__main__":
    main()

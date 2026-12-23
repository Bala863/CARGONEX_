"""
CARGONEX - AI-Powered Linehaul Transportation and Fleet Optimization
Team: TEAM NUCLEUS | Problem Statement: PS-TRANS-01

Step 2: Synthetic Dataset Generation

IMPORTANT NOTICE:
All data created by this script is 100% SYNTHETIC (artificially generated)
for hackathon development, learning, and prototyping purposes.
It does NOT represent real data from any logistics or transportation company.

Outputs:
    - data/cargo_demand.csv  : 365 days of daily synthetic cargo demand (3 routes)
    - data/fleet_data.csv    : Illustrative leased and spot fleet records
"""

from pathlib import Path
import numpy as np
import pandas as pd


# Fixed random seed so every run produces the exact same datasets.
RANDOM_SEED = 42

# Output folder and file paths (relative to this script's location).
BASE_DIR = Path(__file__).resolve().parent
DATA_DIR = BASE_DIR / "data"
CARGO_DEMAND_PATH = DATA_DIR / "cargo_demand.csv"
FLEET_DATA_PATH = DATA_DIR / "fleet_data.csv"

# Routes covered by the project.
ROUTES = [
    "Hyderabad-Vijayawada",
    "Hyderabad-Visakhapatnam",
    "Vijayawada-Chennai",
    "Vijayawada-Guntur",
    "Vijayawada-Kakinada",
    "Kakinada-Rajahmundry",
    "Hyderabad-Bengaluru",
    "Bengaluru-Chennai",
    "Hyderabad-Mumbai",
    "Mumbai-Pune",
]

# Base daily demand (in metric tons) per route for synthetic simulation.
ROUTE_BASE_DEMAND = {
    "Hyderabad-Vijayawada": 95.0,
    "Hyderabad-Visakhapatnam": 115.0,
    "Vijayawada-Chennai": 130.0,
    "Vijayawada-Guntur": 42.0,
    "Vijayawada-Kakinada": 68.0,
    "Kakinada-Rajahmundry": 38.0,
    "Hyderabad-Bengaluru": 92.0,
    "Bengaluru-Chennai": 78.0,
    "Hyderabad-Mumbai": 118.0,
    "Mumbai-Pune": 64.0,
}

# Monthly seasonality multipliers (Jan=1 ... Dec=12).
# Models typical dips (e.g., peak summer/monsoon lull) and festival peaks (Oct-Dec).
MONTH_MULTIPLIERS = {
    1: 1.02,   # January: post-year-end steady movement
    2: 0.96,   # February: slightly quieter
    3: 1.05,   # March: financial year-end push
    4: 0.98,   # April: moderate demand
    5: 0.94,   # May: summer slowdown
    6: 0.90,   # June: early monsoon dip
    7: 0.92,   # July: monsoon dip
    8: 0.97,   # August: gradual recovery
    9: 1.04,   # September: pre-festival buildup
    10: 1.15,  # October: festive peak
    11: 1.18,  # November: festive peak
    12: 1.10,  # December: year-end surge
}

# Day-of-week demand multipliers (Monday=0 ... Sunday=6).
# Weekdays are typically busier than weekends for linehaul freight.
DOW_MULTIPLIERS = {
    0: 1.08,  # Monday
    1: 1.05,  # Tuesday
    2: 1.02,  # Wednesday
    3: 1.04,  # Thursday
    4: 1.10,  # Friday
    5: 0.88,  # Saturday
    6: 0.78,  # Sunday
}

# Number of historical days to generate (full non-leap year: 2025).
START_DATE = "2025-01-01"
NUM_DAYS = 365


def generate_cargo_demand(rng: np.random.Generator) -> pd.DataFrame:
    """
    Generate synthetic daily cargo demand for 365 days across the 3 routes.

    Demand units: metric tons per day (synthetic).
    """
    dates = pd.date_range(start=START_DATE, periods=NUM_DAYS, freq="D")
    records = []

    for route in ROUTES:
        base = ROUTE_BASE_DEMAND[route]

        for day_index, current_date in enumerate(dates):
            month = int(current_date.month)
            dow_num = int(current_date.dayofweek)
            dow_name = current_date.day_name()

            # Slight upward annual trend (~5% across the year) + seasonality + noise.
            trend_factor = 1.0 + 0.05 * (day_index / (NUM_DAYS - 1))
            seasonal_factor = MONTH_MULTIPLIERS[month] * DOW_MULTIPLIERS[dow_num]
            random_noise = rng.normal(loc=1.0, scale=0.07)

            # Occasionally simulate a small demand spike (e.g., bulk order day).
            spike = rng.uniform(1.08, 1.18) if rng.random() < 0.04 else 1.0

            demand = base * trend_factor * seasonal_factor * random_noise * spike
            # Clamp to ensure synthetic noise never produces negative demand.
            demand = max(0.0, round(float(demand), 1))

            records.append(
                {
                    "date": current_date.strftime("%Y-%m-%d"),
                    "route": route,
                    "day_of_week": dow_name,
                    "month": month,
                    "cargo_demand": demand,
                }
            )

    df = pd.DataFrame(
        records,
        columns=["date", "route", "day_of_week", "month", "cargo_demand"],
    )
    return df


def generate_fleet_data() -> pd.DataFrame:
    """
    Create an illustrative synthetic fleet dataset with leased and spot vehicles.

    Units:
        - capacity      : metric tons per trip
        - cost_per_trip : illustrative INR (Indian Rupees) per trip
        - availability  : "Available" or "Unavailable"
    """
    fleet_records = [
        # --- Hyderabad-Vijayawada (~275 km) ---
        {"vehicle_id": "VH-HV-01", "vehicle_type": "leased", "capacity": 20.0, "availability": "Available", "cost_per_trip": 13500, "route": "Hyderabad-Vijayawada"},
        {"vehicle_id": "VH-HV-02", "vehicle_type": "leased", "capacity": 20.0, "availability": "Available", "cost_per_trip": 13500, "route": "Hyderabad-Vijayawada"},
        {"vehicle_id": "VH-HV-03", "vehicle_type": "leased", "capacity": 25.0, "availability": "Available", "cost_per_trip": 16000, "route": "Hyderabad-Vijayawada"},
        {"vehicle_id": "VH-HV-04", "vehicle_type": "leased", "capacity": 16.0, "availability": "Available", "cost_per_trip": 11200, "route": "Hyderabad-Vijayawada"},
        {"vehicle_id": "VH-HV-05", "vehicle_type": "leased", "capacity": 16.0, "availability": "Unavailable", "cost_per_trip": 11200, "route": "Hyderabad-Vijayawada"},
        {"vehicle_id": "VH-HV-06", "vehicle_type": "spot", "capacity": 18.0, "availability": "Available", "cost_per_trip": 16500, "route": "Hyderabad-Vijayawada"},
        {"vehicle_id": "VH-HV-07", "vehicle_type": "spot", "capacity": 22.0, "availability": "Available", "cost_per_trip": 19500, "route": "Hyderabad-Vijayawada"},
        {"vehicle_id": "VH-HV-08", "vehicle_type": "spot", "capacity": 25.0, "availability": "Available", "cost_per_trip": 22000, "route": "Hyderabad-Vijayawada"},
        {"vehicle_id": "VH-HV-09", "vehicle_type": "spot", "capacity": 14.0, "availability": "Available", "cost_per_trip": 13200, "route": "Hyderabad-Vijayawada"},
        {"vehicle_id": "VH-HV-10", "vehicle_type": "spot", "capacity": 18.0, "availability": "Available", "cost_per_trip": 16200, "route": "Hyderabad-Vijayawada"},

        # --- Hyderabad-Visakhapatnam (~620 km) ---
        {"vehicle_id": "VH-HZ-01", "vehicle_type": "leased", "capacity": 25.0, "availability": "Available", "cost_per_trip": 31000, "route": "Hyderabad-Visakhapatnam"},
        {"vehicle_id": "VH-HZ-02", "vehicle_type": "leased", "capacity": 25.0, "availability": "Available", "cost_per_trip": 31000, "route": "Hyderabad-Visakhapatnam"},
        {"vehicle_id": "VH-HZ-03", "vehicle_type": "leased", "capacity": 22.0, "availability": "Available", "cost_per_trip": 27800, "route": "Hyderabad-Visakhapatnam"},
        {"vehicle_id": "VH-HZ-04", "vehicle_type": "leased", "capacity": 20.0, "availability": "Available", "cost_per_trip": 25500, "route": "Hyderabad-Visakhapatnam"},
        {"vehicle_id": "VH-HZ-05", "vehicle_type": "leased", "capacity": 18.0, "availability": "Unavailable", "cost_per_trip": 23500, "route": "Hyderabad-Visakhapatnam"},
        {"vehicle_id": "VH-HZ-06", "vehicle_type": "spot", "capacity": 20.0, "availability": "Available", "cost_per_trip": 32500, "route": "Hyderabad-Visakhapatnam"},
        {"vehicle_id": "VH-HZ-07", "vehicle_type": "spot", "capacity": 25.0, "availability": "Available", "cost_per_trip": 39500, "route": "Hyderabad-Visakhapatnam"},
        {"vehicle_id": "VH-HZ-08", "vehicle_type": "spot", "capacity": 22.0, "availability": "Available", "cost_per_trip": 35000, "route": "Hyderabad-Visakhapatnam"},
        {"vehicle_id": "VH-HZ-09", "vehicle_type": "spot", "capacity": 16.0, "availability": "Available", "cost_per_trip": 26800, "route": "Hyderabad-Visakhapatnam"},
        {"vehicle_id": "VH-HZ-10", "vehicle_type": "spot", "capacity": 20.0, "availability": "Available", "cost_per_trip": 32800, "route": "Hyderabad-Visakhapatnam"},

        # --- Vijayawada-Chennai (~450 km) ---
        {"vehicle_id": "VH-VC-01", "vehicle_type": "leased", "capacity": 25.0, "availability": "Available", "cost_per_trip": 24000, "route": "Vijayawada-Chennai"},
        {"vehicle_id": "VH-VC-02", "vehicle_type": "leased", "capacity": 25.0, "availability": "Available", "cost_per_trip": 24000, "route": "Vijayawada-Chennai"},
        {"vehicle_id": "VH-VC-03", "vehicle_type": "leased", "capacity": 22.0, "availability": "Available", "cost_per_trip": 21500, "route": "Vijayawada-Chennai"},
        {"vehicle_id": "VH-VC-04", "vehicle_type": "leased", "capacity": 20.0, "availability": "Available", "cost_per_trip": 19800, "route": "Vijayawada-Chennai"},
        {"vehicle_id": "VH-VC-05", "vehicle_type": "leased", "capacity": 20.0, "availability": "Available", "cost_per_trip": 19800, "route": "Vijayawada-Chennai"},
        {"vehicle_id": "VH-VC-06", "vehicle_type": "spot", "capacity": 25.0, "availability": "Available", "cost_per_trip": 30500, "route": "Vijayawada-Chennai"},
        {"vehicle_id": "VH-VC-07", "vehicle_type": "spot", "capacity": 22.0, "availability": "Available", "cost_per_trip": 27200, "route": "Vijayawada-Chennai"},
        {"vehicle_id": "VH-VC-08", "vehicle_type": "spot", "capacity": 18.0, "availability": "Unavailable", "cost_per_trip": 22800, "route": "Vijayawada-Chennai"},
        {"vehicle_id": "VH-VC-09", "vehicle_type": "spot", "capacity": 20.0, "availability": "Available", "cost_per_trip": 25000, "route": "Vijayawada-Chennai"},
        {"vehicle_id": "VH-VC-10", "vehicle_type": "spot", "capacity": 24.0, "availability": "Available", "cost_per_trip": 29500, "route": "Vijayawada-Chennai"},
        {"vehicle_id": "VH-VC-11", "vehicle_type": "spot", "capacity": 20.0, "availability": "Available", "cost_per_trip": 25200, "route": "Vijayawada-Chennai"},
    ]
    expanded_fleet = {
        "Vijayawada-Guntur": 12000,
        "Vijayawada-Kakinada": 18000,
        "Kakinada-Rajahmundry": 10500,
        "Hyderabad-Bengaluru": 24000,
        "Bengaluru-Chennai": 21000,
        "Hyderabad-Mumbai": 42000,
        "Mumbai-Pune": 15000,
    }
    for route_index, (route, base_cost) in enumerate(expanded_fleet.items(), start=1):
        code = "-".join(word[:3].upper() for word in route.split("-"))
        for i in range(5):
            fleet_records.append({
                "vehicle_id": f"SYN-{code}-L-{i+1}",
                "vehicle_type": "leased",
                "capacity": 18.0 + (i % 3) * 2,
                "availability": "Available",
                "cost_per_trip": round(base_cost * (1 + i * 0.03), 0),
                "route": route,
            })
        for i in range(5):
            fleet_records.append({
                "vehicle_id": f"SYN-{code}-S-{i+1}",
                "vehicle_type": "spot",
                "capacity": 16.0 + (i % 3) * 2,
                "availability": "Available",
                "cost_per_trip": round(base_cost * 1.12 * (1 + i * 0.03), 0),
                "route": route,
            })

    df = pd.DataFrame(
        fleet_records,
        columns=[
            "vehicle_id",
            "vehicle_type",
            "capacity",
            "availability",
            "cost_per_trip",
            "route",
        ],
    )
    return df


def validate_cargo_demand(df: pd.DataFrame) -> None:
    """Validate the cargo demand dataset before saving."""
    required_columns = ["date", "route", "day_of_week", "month", "cargo_demand"]
    missing_cols = [col for col in required_columns if col not in df.columns]
    if missing_cols:
        raise ValueError(f"Cargo demand dataset is missing columns: {missing_cols}")

    if df[required_columns].isna().any().any():
        raise ValueError("Cargo demand dataset contains missing (NaN/null) values.")

    if not pd.api.types.is_numeric_dtype(df["cargo_demand"]):
        raise ValueError("Column 'cargo_demand' must be numeric.")

    if (df["cargo_demand"] < 0).any():
        raise ValueError("Cargo demand contains negative values.")

    if not df["month"].between(1, 12).all():
        raise ValueError("Column 'month' must contain integers from 1 to 12.")

    invalid_routes = set(df["route"].unique()) - set(ROUTES)
    if invalid_routes:
        raise ValueError(f"Unexpected route names found: {invalid_routes}")

    if df.empty:
        raise ValueError("Cargo demand dataset is empty.")


def validate_fleet_data(df: pd.DataFrame) -> None:
    """Validate the fleet dataset before saving."""
    required_columns = [
        "vehicle_id",
        "vehicle_type",
        "capacity",
        "availability",
        "cost_per_trip",
        "route",
    ]
    missing_cols = [col for col in required_columns if col not in df.columns]
    if missing_cols:
        raise ValueError(f"Fleet dataset is missing columns: {missing_cols}")

    if df[required_columns].isna().any().any():
        raise ValueError("Fleet dataset contains missing (NaN/null) values.")

    if df["vehicle_id"].duplicated().any():
        raise ValueError("Fleet dataset contains duplicate 'vehicle_id' values.")

    valid_types = {"leased", "spot"}
    invalid_types = set(df["vehicle_type"].unique()) - valid_types
    if invalid_types:
        raise ValueError(f"Invalid vehicle_type values found: {invalid_types}")

    valid_availability = {"Available", "Unavailable"}
    invalid_avail = set(df["availability"].unique()) - valid_availability
    if invalid_avail:
        raise ValueError(f"Invalid availability values found: {invalid_avail}")

    if not pd.api.types.is_numeric_dtype(df["capacity"]) or (df["capacity"] <= 0).any():
        raise ValueError("Vehicle 'capacity' must be numeric and greater than 0.")

    if (
        not pd.api.types.is_numeric_dtype(df["cost_per_trip"])
        or (df["cost_per_trip"] <= 0).any()
    ):
        raise ValueError("Column 'cost_per_trip' must be numeric and greater than 0.")

    invalid_routes = set(df["route"].unique()) - set(ROUTES)
    if invalid_routes:
        raise ValueError(f"Unexpected route names found: {invalid_routes}")

    if df.empty:
        raise ValueError("Fleet dataset is empty.")


def main() -> None:
    """Generate, validate, save, and preview both synthetic datasets."""
    # Ensure the data directory exists.
    DATA_DIR.mkdir(parents=True, exist_ok=True)

    # Create a seeded random number generator for reproducibility.
    rng = np.random.default_rng(RANDOM_SEED)

    # Generate datasets.
    cargo_demand_df = generate_cargo_demand(rng)
    fleet_df = generate_fleet_data()

    # Validate before writing to disk.
    validate_cargo_demand(cargo_demand_df)
    validate_fleet_data(fleet_df)

    # Save CSV files without the pandas row index.
    cargo_demand_df.to_csv(CARGO_DEMAND_PATH, index=False)
    fleet_df.to_csv(FLEET_DATA_PATH, index=False)

    print("NOTE: Both datasets are SYNTHETIC and intended for prototyping only.\n")

    print(f"Saved: {CARGO_DEMAND_PATH}")
    print(f"Total rows in cargo_demand.csv: {len(cargo_demand_df)}")
    print("Preview (first 5 rows):")
    print(cargo_demand_df.head().to_string(index=False))
    print("\n" + "-" * 70 + "\n")

    print(f"Saved: {FLEET_DATA_PATH}")
    print(f"Total rows in fleet_data.csv: {len(fleet_df)}")
    print("Preview (first 5 rows):")
    print(fleet_df.head().to_string(index=False))


if __name__ == "__main__":
    main()

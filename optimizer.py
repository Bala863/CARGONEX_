"""
CARGONEX - AI-Powered Linehaul Transportation and Fleet Optimization
Team: TEAM NUCLEUS | Problem Statement: PS-TRANS-01

Stage 4: Intelligent Fleet Allocation & Cost Optimization (Google OR-Tools)

COST ASSUMPTION:
    - Uses the `cost_per_trip` column from `data/fleet_data.csv` directly.
    - `cost_per_trip` is treated as the applicable one-trip transportation cost
      for each selected vehicle in this prototype.
    - Fixed monthly lease payments are NOT repeatedly counted as per-trip costs.
    - No additional costs or synthetic savings percentages are invented.

SOLVER APPROACH:
    - Formulates a Binary Integer Linear Program (BILP) using Google OR-Tools
      (`pywraplp` with the CBC solver, falling back to SCIP if unavailable).
    - Each available vehicle on the selected route gets one binary variable
      `x[i] in {0, 1}` so no vehicle can be selected more than once.
    - Objective: Minimize total `sum(x[i] * cost_per_trip[i])`.
    - Constraint: `sum(x[i] * capacity[i]) >= demand`.
"""

import math
from pathlib import Path
from typing import Optional

import pandas as pd
from ortools.linear_solver import pywraplp


BASE_DIR = Path(__file__).resolve().parent
DATA_DIR = BASE_DIR / "data"
FLEET_DATA_PATH = DATA_DIR / "fleet_data.csv"

REQUIRED_FLEET_COLUMNS = [
    "vehicle_id",
    "vehicle_type",
    "capacity",
    "availability",
    "cost_per_trip",
    "route",
]

COST_ASSUMPTION_TEXT = (
    "Uses `cost_per_trip` from `data/fleet_data.csv` as the applicable one-trip cost "
    "for each selected vehicle. Fixed lease payments are not repeatedly counted per trip."
)


def validate_fleet_df(df: pd.DataFrame) -> pd.DataFrame:
    """Validate fleet records before optimization."""
    missing_cols = [col for col in REQUIRED_FLEET_COLUMNS if col not in df.columns]
    if missing_cols:
        raise ValueError(f"fleet_data.csv is missing required columns: {missing_cols}")

    if df.empty:
        raise ValueError("fleet_data.csv is empty.")

    if df[REQUIRED_FLEET_COLUMNS].isna().any().any():
        raise ValueError("fleet_data.csv contains missing (NaN/null) values.")

    if df["vehicle_id"].duplicated().any():
        raise ValueError("fleet_data.csv contains duplicate 'vehicle_id' values.")

    if not pd.api.types.is_numeric_dtype(df["capacity"]) or (df["capacity"] <= 0).any():
        raise ValueError("Vehicle 'capacity' values must be numeric and greater than 0.")

    if (
        not pd.api.types.is_numeric_dtype(df["cost_per_trip"])
        or (df["cost_per_trip"] <= 0).any()
    ):
        raise ValueError("Column 'cost_per_trip' must be numeric and greater than 0.")

    invalid_types = set(df["vehicle_type"].astype(str).str.lower().unique()) - {"leased", "spot"}
    if invalid_types:
        raise ValueError(f"Invalid vehicle_type value(s): {sorted(invalid_types)}")

    invalid_avail = set(df["availability"].astype(str).str.lower().unique()) - {
        "available",
        "unavailable",
    }
    if invalid_avail:
        raise ValueError(f"Invalid availability value(s): {sorted(invalid_avail)}")

    cleaned = df.copy()
    cleaned["vehicle_type"] = cleaned["vehicle_type"].astype(str).str.strip().str.lower()
    cleaned["availability"] = cleaned["availability"].astype(str).str.strip().str.title()
    cleaned["route"] = cleaned["route"].astype(str).str.strip()
    cleaned["vehicle_id"] = cleaned["vehicle_id"].astype(str).str.strip()
    return cleaned


def load_fleet_data(fleet_path: Path = FLEET_DATA_PATH) -> pd.DataFrame:
    """Load and validate fleet records from `data/fleet_data.csv`."""
    path = Path(fleet_path)
    if not path.exists():
        raise FileNotFoundError(
            f"Fleet dataset not found at {path}. Run `python generate_data.py` first."
        )
    df = pd.read_csv(path)
    return validate_fleet_df(df)


def get_available_vehicles(fleet_df: pd.DataFrame, route: str) -> pd.DataFrame:
    """Return only vehicles that are Available for the given route."""
    route_df = fleet_df[fleet_df["route"] == route]
    available_df = route_df[route_df["availability"] == "Available"].copy()
    return available_df.reset_index(drop=True)


def _create_milp_solver() -> pywraplp.Solver:
    """Instantiate an OR-Tools MILP solver (CBC preferred, SCIP fallback)."""
    solver = pywraplp.Solver.CreateSolver("CBC")
    if solver is None:
        solver = pywraplp.Solver.CreateSolver("SCIP")
    if solver is None:
        raise RuntimeError(
            "Unable to create an OR-Tools MILP solver (tried CBC and SCIP)."
        )
    return solver


def _empty_infeasible_result(
    route: str,
    demand: float,
    available_capacity: float,
    message: str,
) -> dict:
    """Build a standardized infeasible optimization result."""
    shortage = round(max(0.0, demand - available_capacity), 2)
    return {
        "feasible": False,
        "status": "Infeasible",
        "message": message,
        "route": route,
        "demand": round(demand, 2),
        "available_capacity": round(available_capacity, 2),
        "demand_covered": False,
        "shortage": shortage,
        "selected_vehicles": [],
        "selected_leased": [],
        "selected_spot": [],
        "selected_vehicle_ids": [],
        "leased_count": 0,
        "spot_count": 0,
        "total_capacity": 0.0,
        "unused_capacity": 0.0,
        "utilization_pct": 0.0,
        "estimated_cost": 0.0,
        "leased_cost": 0.0,
        "spot_cost": 0.0,
        "cost_assumption": COST_ASSUMPTION_TEXT,
    }


def optimize_fleet(
    cargo_demand: float,
    route: str,
    fleet_path: Path = FLEET_DATA_PATH,
    fleet_df: Optional[pd.DataFrame] = None,
) -> dict:
    """
    Select an optimal mix of available leased and spot vehicles for one route.

    Parameters
    ----------
    cargo_demand : float
        Cargo demand to satisfy (metric tons, must be finite and >= 0).
    route : str
        Transportation route name matching `data/fleet_data.csv`.
    fleet_path : Path
        Path to `fleet_data.csv` (used when `fleet_df` is not supplied).
    fleet_df : pd.DataFrame | None
        Optional pre-loaded fleet DataFrame (useful for Streamlit caching).

    Returns
    -------
    dict
        Structured allocation summary including selected vehicle IDs, leased
        and spot breakdown, capacity, unused capacity, cost, and feasibility.
    """
    # Validate cargo demand input.
    if isinstance(cargo_demand, bool) or cargo_demand is None:
        raise ValueError("cargo_demand must be a non-negative number.")
    try:
        demand = float(cargo_demand)
    except (TypeError, ValueError) as exc:
        raise ValueError(f"Invalid cargo_demand '{cargo_demand}'. Enter a number.") from exc

    if math.isnan(demand) or math.isinf(demand) or demand < 0:
        raise ValueError("cargo_demand must be a finite, non-negative number.")

    # Load and validate fleet dataset.
    validated_fleet = load_fleet_data(fleet_path) if fleet_df is None else validate_fleet_df(fleet_df)

    # Validate route input.
    if not isinstance(route, str) or not route.strip():
        valid_routes = sorted(validated_fleet["route"].unique().tolist())
        raise ValueError(f"Route must be a non-empty string. Valid routes: {valid_routes}")

    selected_route = route.strip()
    valid_routes = sorted(validated_fleet["route"].unique().tolist())
    if selected_route not in valid_routes:
        raise ValueError(f"Unknown route '{selected_route}'. Valid routes: {valid_routes}")

    # Filter strictly to available vehicles assigned to the selected route.
    available_df = get_available_vehicles(validated_fleet, selected_route)
    available_capacity = float(available_df["capacity"].sum()) if not available_df.empty else 0.0

    # Handle zero demand explicitly (0 vehicles needed).
    if demand == 0.0:
        return {
            "feasible": True,
            "status": "Optimal (Zero Demand)",
            "message": "Cargo demand is 0 metric tons; no vehicles are required.",
            "route": selected_route,
            "demand": 0.0,
            "available_capacity": round(available_capacity, 2),
            "demand_covered": True,
            "shortage": 0.0,
            "selected_vehicles": [],
            "selected_leased": [],
            "selected_spot": [],
            "selected_vehicle_ids": [],
            "leased_count": 0,
            "spot_count": 0,
            "total_capacity": 0.0,
            "unused_capacity": 0.0,
            "utilization_pct": 0.0,
            "estimated_cost": 0.0,
            "leased_cost": 0.0,
            "spot_cost": 0.0,
            "cost_assumption": COST_ASSUMPTION_TEXT,
        }

    # Handle missing available vehicles.
    if available_df.empty:
        return _empty_infeasible_result(
            route=selected_route,
            demand=demand,
            available_capacity=0.0,
            message=(
                f"No available vehicles on route '{selected_route}'. "
                f"Full demand of {demand:.1f} tons is uncovered."
            ),
        )

    # Check total capacity feasibility before solving.
    if available_capacity + 1e-9 < demand:
        shortage = demand - available_capacity
        return _empty_infeasible_result(
            route=selected_route,
            demand=demand,
            available_capacity=available_capacity,
            message=(
                f"Infeasible allocation: available capacity ({available_capacity:.1f} tons) on "
                f"'{selected_route}' is below required demand ({demand:.1f} tons). "
                f"Shortage: {shortage:.1f} tons."
            ),
        )

    # Build OR-Tools Binary Integer Linear Program.
    solver = _create_milp_solver()
    num_vehicles = len(available_df)

    # Binary decision variable x[i] = 1 if vehicle i is selected, else 0.
    # Binary variables guarantee each vehicle can be selected at most once.
    x = [
        solver.BoolVar(f"select_{available_df.loc[i, 'vehicle_id']}")
        for i in range(num_vehicles)
    ]

    # Capacity constraint: combined capacity of selected vehicles >= demand.
    solver.Add(
        solver.Sum(
            x[i] * float(available_df.loc[i, "capacity"]) for i in range(num_vehicles)
        )
        >= demand
    )

    # Objective: minimize total applicable cost_per_trip.
    # Tiny secondary tie-breaker? No—keep exact cost_per_trip objective pure and transparent.
    solver.Minimize(
        solver.Sum(
            x[i] * float(available_df.loc[i, "cost_per_trip"]) for i in range(num_vehicles)
        )
    )

    status = solver.Solve()
    if status not in (pywraplp.Solver.OPTIMAL, pywraplp.Solver.FEASIBLE):
        return _empty_infeasible_result(
            route=selected_route,
            demand=demand,
            available_capacity=available_capacity,
            message=(
                f"OR-Tools solver could not find a feasible allocation for "
                f"{demand:.1f} tons on '{selected_route}' (solver status code: {status})."
            ),
        )

    # Extract selected vehicles and verify uniqueness and capacity.
    selected_vehicles = []
    for i in range(num_vehicles):
        if x[i].solution_value() > 0.5:
            row = available_df.loc[i]
            selected_vehicles.append(
                {
                    "vehicle_id": str(row["vehicle_id"]),
                    "vehicle_type": str(row["vehicle_type"]),
                    "route": str(row["route"]),
                    "capacity": float(row["capacity"]),
                    "availability": str(row["availability"]),
                    "cost_per_trip": float(row["cost_per_trip"]),
                }
            )

    selected_leased = [v for v in selected_vehicles if v["vehicle_type"] == "leased"]
    selected_spot = [v for v in selected_vehicles if v["vehicle_type"] == "spot"]

    total_capacity = sum(v["capacity"] for v in selected_vehicles)
    estimated_cost = sum(v["cost_per_trip"] for v in selected_vehicles)
    leased_cost = sum(v["cost_per_trip"] for v in selected_leased)
    spot_cost = sum(v["cost_per_trip"] for v in selected_spot)
    unused_capacity = max(0.0, total_capacity - demand)
    utilization_pct = (demand / total_capacity * 100.0) if total_capacity > 0 else 0.0
    demand_covered = total_capacity + 1e-9 >= demand

    status_label = "Optimal" if status == pywraplp.Solver.OPTIMAL else "Feasible"

    return {
        "feasible": True,
        "status": status_label,
        "message": (
            f"{status_label} fleet allocation found: {len(selected_vehicles)} vehicle(s) "
            f"({len(selected_leased)} leased, {len(selected_spot)} spot) covering "
            f"{demand:.1f} tons with {total_capacity:.1f} tons total capacity."
        ),
        "route": selected_route,
        "demand": round(demand, 2),
        "available_capacity": round(available_capacity, 2),
        "demand_covered": bool(demand_covered),
        "shortage": 0.0,
        "selected_vehicles": selected_vehicles,
        "selected_leased": selected_leased,
        "selected_spot": selected_spot,
        "selected_vehicle_ids": [v["vehicle_id"] for v in selected_vehicles],
        "leased_count": len(selected_leased),
        "spot_count": len(selected_spot),
        "total_capacity": round(total_capacity, 2),
        "unused_capacity": round(unused_capacity, 2),
        "utilization_pct": round(utilization_pct, 1),
        "estimated_cost": round(estimated_cost, 2),
        "leased_cost": round(leased_cost, 2),
        "spot_cost": round(spot_cost, 2),
        "cost_assumption": COST_ASSUMPTION_TEXT,
    }


def main() -> None:
    """Quick command-line demonstration of the OR-Tools optimizer."""
    print("NOTE: Uses synthetic fleet data and illustrative `cost_per_trip` values.\n")
    sample_route = "Hyderabad-Vijayawada"
    sample_demand = 107.0
    result = optimize_fleet(sample_demand, sample_route)
    print(f"Route  : {result['route']}")
    print(f"Demand : {result['demand']:.1f} tons")
    print(f"Status : {result['status']} | Feasible: {result['feasible']}")
    print(f"Message: {result['message']}")
    print(f"Selected IDs    : {result['selected_vehicle_ids']}")
    print(f"Total Capacity  : {result['total_capacity']:.1f} tons")
    print(f"Unused Capacity : {result['unused_capacity']:.1f} tons")
    print(f"Estimated Cost  : INR {result['estimated_cost']:,.0f}")


if __name__ == "__main__":
    main()

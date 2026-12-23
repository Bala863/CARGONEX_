r"""
CARGONEX - AI-Powered Linehaul Transportation and Fleet Optimization
Team: TEAM NUCLEUS | Problem Statement: PS-TRANS-01
Event: Infinity Hackathon | College: Gayatri Vidya Parishat Degree and PG College

Local FastAPI backend exposing the existing Scikit-learn demand forecasting
model (`train_model.py`) and Google OR-Tools optimizer (`optimizer.py`).

Run (from CARGONEX project root using .venv):
    .\.venv\Scripts\python.exe -m uvicorn api:app --reload --port 8000

Endpoints:
    GET  /api/health          - Service & artifact readiness check
    GET  /api/overview        - Dataset KPIs & corridor snapshot
    GET  /api/routes          - Routes, hubs & fleet/demand summary
    GET  /api/fleet           - Fleet inventory (filters: route, vehicle_type, availability)
    GET  /api/demand/history  - Historical synthetic cargo demand records
    POST /api/predict         - AI demand prediction (RandomForestRegressor)
    POST /api/forecast        - Alias for /api/predict
    POST /api/optimize        - OR-Tools fleet allocation (AI or manual simulation)
    GET  /api/analytics       - Aggregated demand, availability & cost datasets

IMPORTANT NOTICE:
    All datasets, forecasts, and optimization results served by this API are
    based on SYNTHETIC prototype data and illustrative `cost_per_trip` values.
"""

from datetime import date, timedelta
from functools import lru_cache
from typing import Optional

import joblib
import pandas as pd
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from ortools.linear_solver import pywraplp
from pydantic import BaseModel, Field

from optimizer import COST_ASSUMPTION_TEXT, FLEET_DATA_PATH, load_fleet_data, optimize_fleet
from train_model import (
    CARGO_DEMAND_PATH,
    MODEL_PATH,
    VALID_ROUTES,
    predict_demand,
    validate_cargo_dataset,
)
from train_combined_model import (
    COMBINED_MODEL_PATH,
    ADDITIONAL_MODEL_PATH,
    NEW_DATASET_PATH,
    predict_combined_demand,
)


app = FastAPI(
    title="CARGONEX Logistics Command API",
    description=(
        "Local API for TEAM NUCLEUS (PS-TRANS-01) serving real Scikit-learn "
        "demand predictions and Google OR-Tools fleet optimization on synthetic data."
    ),
    version="2.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:4173",
        "http://127.0.0.1:4173",
        "https://cargonex-three.vercel.app",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------------------------------------------------------------------------
# Conceptual Hub Metadata (Illustrative 3D coordinates — NOT live GPS)
# ---------------------------------------------------------------------------
HUB_METADATA = [
    {"id": "Hyderabad", "code": "HYD", "role": "Primary Inland Hub", "position": [-5.6, 0, -2.5]},
    {"id": "Vijayawada", "code": "VJA", "role": "Central Interchange Hub", "position": [0.4, 0, 0.3]},
    {"id": "Visakhapatnam", "code": "VTZ", "role": "East Coast Port Hub", "position": [6.4, 0, -3.4]},
    {"id": "Chennai", "code": "MAA", "role": "Southern Distribution Hub", "position": [1.8, 0, 5.4]},
    {"id": "Kakinada", "code": "COK", "role": "Coastal Logistics Hub", "position": [8.4, 0, -1.2]},
    {"id": "Rajahmundry", "code": "RJA", "role": "Godavari Logistics Hub", "position": [5.8, 0, 1.2]},
    {"id": "Guntur", "code": "GNT", "role": "Central Andhra Hub", "position": [-1.8, 0, 2.3]},
    {"id": "Bengaluru", "code": "BLR", "role": "Technology & Freight Hub", "position": [-3.8, 0, 8.2]},
    {"id": "Mumbai", "code": "BOM", "role": "Western Gateway Hub", "position": [-10.8, 0, 5.2]},
    {"id": "Pune", "code": "PNQ", "role": "Western Industrial Hub", "position": [-8.8, 0, 8.2]},
]

ROUTE_META = {
    "Hyderabad-Vijayawada": {"origin": "Hyderabad", "destination": "Vijayawada", "approx_km": 275},
    "Hyderabad-Visakhapatnam": {"origin": "Hyderabad", "destination": "Visakhapatnam", "approx_km": 620},
    "Vijayawada-Chennai": {"origin": "Vijayawada", "destination": "Chennai", "approx_km": 450},
    "Vijayawada-Guntur": {"origin": "Vijayawada", "destination": "Guntur", "approx_km": 35},
    "Vijayawada-Kakinada": {"origin": "Vijayawada", "destination": "Kakinada", "approx_km": 165},
    "Kakinada-Rajahmundry": {"origin": "Kakinada", "destination": "Rajahmundry", "approx_km": 65},
    "Hyderabad-Bengaluru": {"origin": "Hyderabad", "destination": "Bengaluru", "approx_km": 575},
    "Bengaluru-Chennai": {"origin": "Bengaluru", "destination": "Chennai", "approx_km": 350},
    "Hyderabad-Mumbai": {"origin": "Hyderabad", "destination": "Mumbai", "approx_km": 710},
    "Mumbai-Pune": {"origin": "Mumbai", "destination": "Pune", "approx_km": 150},
}


# ---------------------------------------------------------------------------
# Cached loaders (reusing existing project modules directly)
# ---------------------------------------------------------------------------
@lru_cache(maxsize=1)
def get_cargo_df() -> pd.DataFrame:
    if not CARGO_DEMAND_PATH.exists():
        raise FileNotFoundError(
            f"Cargo demand dataset not found at {CARGO_DEMAND_PATH}. Run `python generate_data.py`."
        )
    return validate_cargo_dataset(pd.read_csv(CARGO_DEMAND_PATH))


@lru_cache(maxsize=1)
def get_fleet_df() -> pd.DataFrame:
    return load_fleet_data(FLEET_DATA_PATH)


@lru_cache(maxsize=1)
def get_model():
    if not COMBINED_MODEL_PATH.exists():
        raise FileNotFoundError(
            f"Combined trained model not found at {COMBINED_MODEL_PATH}. "
            "Run `python train_combined_model.py`."
        )
    return joblib.load(COMBINED_MODEL_PATH)


@lru_cache(maxsize=1)
def get_original_model():
    if not MODEL_PATH.exists():
        raise FileNotFoundError(f"Original trained model not found at {MODEL_PATH}.")
    return joblib.load(MODEL_PATH)


@lru_cache(maxsize=1)
def get_additional_model():
    if not ADDITIONAL_MODEL_PATH.exists():
        raise FileNotFoundError(
            f"Additional-dataset trained model not found at {ADDITIONAL_MODEL_PATH}. "
            "Run `python train_combined_model.py`."
        )
    return joblib.load(ADDITIONAL_MODEL_PATH)


@lru_cache(maxsize=1)
def get_combined_routes() -> list[str]:
    routes = list(VALID_ROUTES)
    if NEW_DATASET_PATH.exists():
        additional = pd.read_csv(NEW_DATASET_PATH)
        routes.extend(
            (additional["origin"].astype(str).str.strip() + "-" +
             additional["destination"].astype(str).str.strip()).unique().tolist()
        )
    return list(dict.fromkeys(routes))


@lru_cache(maxsize=1)
def get_additional_cargo_df() -> pd.DataFrame:
    df = pd.read_csv(NEW_DATASET_PATH)
    df["date"] = pd.to_datetime(df["date"], errors="raise")
    df["route"] = (
        df["origin"].astype(str).str.strip() + "-" +
        df["destination"].astype(str).str.strip()
    )
    df["cargo_demand"] = pd.to_numeric(df["demand_tons"], errors="raise")
    df["day_of_week"] = df["date"].dt.day_name()
    df["month"] = df["date"].dt.month
    return df


# ---------------------------------------------------------------------------
# Request schemas
# ---------------------------------------------------------------------------
class ForecastRequest(BaseModel):
    route: str = Field(..., description="One of the supported transportation routes")
    date: str = Field(..., description="Forecast date in YYYY-MM-DD format")


class OptimizeRequest(BaseModel):
    route: str = Field(..., description="One of the supported transportation routes")
    demand: float = Field(..., ge=0, description="Cargo demand in metric tons")
    is_simulation: bool = Field(
        default=False,
        description="True when demand was entered manually in What-If Simulation mode",
    )


class SimulationRequest(BaseModel):
    route: str
    baseline_demand: float = Field(..., ge=0)
    scenario_demand: float = Field(..., ge=0)
    unavailable_vehicle_ids: list[str] = Field(default_factory=list)
    leased_cost_multiplier: float = Field(default=1.0, gt=0)
    spot_cost_multiplier: float = Field(default=1.0, gt=0)


class WorkspaceOptimizeRequest(BaseModel):
    cargo_demand_tons: float = Field(..., gt=0)
    leased_trucks_available: int = Field(..., ge=1)
    leased_capacity_tons_per_truck: float = Field(..., gt=0)
    leased_cost_per_truck: float = Field(..., gt=0)
    spot_trucks_available: int = Field(default=0, ge=0)
    spot_capacity_tons_per_truck: float = Field(default=0, ge=0)
    spot_cost_per_truck: float = Field(default=0, ge=0)


# ---------------------------------------------------------------------------
# Helper
# ---------------------------------------------------------------------------
def _build_route_summary(cargo_df: pd.DataFrame, fleet_df: pd.DataFrame) -> list[dict]:
    available_df = fleet_df[fleet_df["availability"] == "Available"]
    demand_summary = (
        cargo_df.groupby("route")["cargo_demand"]
        .agg(min_demand="min", avg_demand="mean", max_demand="max", records="count")
        .reset_index()
    )
    cap_summary = (
        available_df.groupby("route")
        .agg(
            available_vehicles=("vehicle_id", "count"),
            available_capacity=("capacity", "sum"),
        )
        .reset_index()
    )
    type_summary = (
        available_df.groupby("route")
        .agg(
            available_leased=("vehicle_type", lambda s: int((s == "leased").sum())),
            available_spot=("vehicle_type", lambda s: int((s == "spot").sum())),
        )
        .reset_index()
    )
    total_summary = (
        fleet_df.groupby("route")
        .agg(total_vehicles=("vehicle_id", "count"))
        .reset_index()
    )
    snapshot = (
        demand_summary.merge(cap_summary, on="route", how="left")
        .merge(type_summary, on="route", how="left")
        .merge(total_summary, on="route", how="left")
        .fillna(0)
    )
    rows = []
    for _, row in snapshot.iterrows():
        meta = ROUTE_META.get(row["route"], {})
        rows.append(
            {
                "route": row["route"],
                "origin": meta.get("origin", ""),
                "destination": meta.get("destination", ""),
                "approx_km": meta.get("approx_km", 0),
                "records": int(row["records"]),
                "min_demand": round(float(row["min_demand"]), 1),
                "avg_demand": round(float(row["avg_demand"]), 1),
                "max_demand": round(float(row["max_demand"]), 1),
                "total_vehicles": int(row["total_vehicles"]),
                "available_vehicles": int(row["available_vehicles"]),
                "available_leased": int(row["available_leased"]),
                "available_spot": int(row["available_spot"]),
                "available_capacity": round(float(row["available_capacity"]), 1),
            }
        )
    return rows


def _run_prediction(payload: ForecastRequest) -> dict:
    if payload.route not in get_combined_routes():
        raise HTTPException(
            status_code=400,
            detail=f"Unknown route '{payload.route}'. Choose one of: {get_combined_routes()}",
        )
    try:
        cargo_df = get_cargo_df()
        additional_df = get_additional_cargo_df()
        if payload.route in VALID_ROUTES:
            model = get_original_model()
            predicted = predict_demand(
                payload.date,
                payload.route,
                model_path=MODEL_PATH,
                model=model,
            )
        else:
            model = get_additional_model()
            predicted = predict_combined_demand(
                payload.date,
                payload.route,
                model_path=ADDITIONAL_MODEL_PATH,
                model=model,
            )
        start_dt = date.fromisoformat(payload.date)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except FileNotFoundError as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc

    outlook = []
    for offset in range(7):
        d = start_dt + timedelta(days=offset)
        if payload.route in VALID_ROUTES:
            val = predict_demand(d, payload.route, model_path=MODEL_PATH, model=model)
        else:
            val = predict_combined_demand(
                d, payload.route, model_path=ADDITIONAL_MODEL_PATH, model=model
            )
        outlook.append(
            {
                "date": d.isoformat(),
                "day_of_week": d.strftime("%A"),
                "day_short": d.strftime("%a"),
                "predicted_demand": val,
            }
        )

    if payload.route in cargo_df["route"].unique():
        hist_route = cargo_df[cargo_df["route"] == payload.route].sort_values("date")
    else:
        hist_route = additional_df[additional_df["route"] == payload.route].sort_values("date")
        hist_route = hist_route.rename(columns={"cargo_demand": "cargo_demand"})
    monthly = (
        hist_route.groupby("month")["cargo_demand"]
        .mean()
        .round(1)
        .reset_index()
        .rename(columns={"cargo_demand": "avg_demand"})
    )
    month_labels = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
    monthly_series = [
        {"month": month_labels[int(r["month"]) - 1], "avg_demand": float(r["avg_demand"])}
        for _, r in monthly.iterrows()
    ]

    recent_history = [
        {"date": r["date"].strftime("%Y-%m-%d"), "actual_demand": float(r["cargo_demand"])}
        for _, r in hist_route.tail(30).iterrows()
    ]

    return {
        "route": payload.route,
        "date": payload.date,
        "day_of_week": start_dt.strftime("%A"),
        "predicted_demand": predicted,
        "unit": "metric tons",
        "model": (
            "RandomForestRegressor Pipeline (models/demand_model.joblib)"
            if payload.route in VALID_ROUTES
            else "RandomForestRegressor Pipeline (models/demand_model_additional.joblib)"
        ),
        "data_notice": (
            "Predicted using the original synthetic dataset and "
            "cargonex_transportation_dataset.csv; not real-world accuracy."
        ),
        "outlook_7d": outlook,
        "route_monthly_avg": monthly_series,
        "recent_history": recent_history,
        "route_historical_avg": round(float(hist_route["cargo_demand"].mean()), 1),
        "route_historical_peak": round(float(hist_route["cargo_demand"].max()), 1),
        "route_historical_min": round(float(hist_route["cargo_demand"].min()), 1),
    }


# ---------------------------------------------------------------------------
# API Endpoints
# ---------------------------------------------------------------------------
@app.get("/api/health")
def health():
    status = {
        "cargo_data": False,
        "fleet_data": False,
        "demand_model": False,
        "additional_demand_model": False,
    }
    errors = []

    try:
        get_cargo_df()
        status["cargo_data"] = True
    except Exception as exc:
        errors.append(str(exc))

    try:
        get_fleet_df()
        status["fleet_data"] = True
    except Exception as exc:
        errors.append(str(exc))

    try:
        get_model()
        status["demand_model"] = True
    except Exception as exc:
        errors.append(str(exc))

    try:
        get_additional_model()
        status["additional_demand_model"] = True
    except Exception as exc:
        errors.append(str(exc))

    return {
        "ok": all(status.values()),
        "project": "CARGONEX",
        "team": "TEAM NUCLEUS",
        "problem_statement": "PS-TRANS-01",
        "event": "Infinity Hackathon",
        "college": "Gayatri Vidya Parishat Degree and PG College",
        "data_mode": "Synthetic Prototype Data",
        "status": status,
        "routes": get_combined_routes(),
        "original_routes": VALID_ROUTES,
        "additional_dataset_routes": [
            route for route in get_combined_routes() if route not in VALID_ROUTES
        ],
        "errors": errors,
    }


@app.get("/api/routes")
def routes():
    try:
        cargo_df = get_cargo_df()
        fleet_df = get_fleet_df()
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc

    return {
        "routes": _build_route_summary(cargo_df, fleet_df),
        "hubs": HUB_METADATA,
        "visualization_notice": (
            "Conceptual transportation visualization using illustrative coordinates; "
            "not live GPS tracking."
        ),
    }


@app.get("/api/workspace-defaults")
def workspace_defaults():
    fleet_df = get_fleet_df()
    additional_df = get_additional_cargo_df()
    options = []

    for route in sorted(fleet_df["route"].unique()):
        available = fleet_df[
            (fleet_df["route"] == route) &
            (fleet_df["availability"].str.lower() == "available")
        ]
        for vehicle_type in ("leased", "spot"):
            subset = available[available["vehicle_type"] == vehicle_type]
            if subset.empty:
                continue
        leased = available[available["vehicle_type"] == "leased"]
        spot = available[available["vehicle_type"] == "spot"]
        options.append({
            "route": route,
            "source": "cargo_demand.csv + fleet_data.csv",
            "leased_trucks_available": int(len(leased)),
            "leased_capacity_tons_per_truck": round(float(leased["capacity"].mean()), 2) if not leased.empty else 0,
            "leased_cost_per_truck": round(float(leased["cost_per_trip"].mean()), 2) if not leased.empty else 0,
            "spot_trucks_available": int(len(spot)),
            "spot_capacity_tons_per_truck": round(float(spot["capacity"].mean()), 2) if not spot.empty else 0,
            "spot_cost_per_truck": round(float(spot["cost_per_trip"].mean()), 2) if not spot.empty else 0,
        })

    for route in sorted(additional_df["route"].unique()):
        rows = additional_df[additional_df["route"] == route]
        row = rows.iloc[-1]
        leased_count = int(row["leased_trucks_available"])
        spot_count = int(row["spot_trucks_available"])
        options.append({
            "route": route,
            "source": "cargonex_transportation_dataset.csv",
            "leased_trucks_available": leased_count,
            "leased_capacity_tons_per_truck": round(
                float(row["leased_capacity_tons"]) / leased_count, 2
            ) if leased_count else 0,
            "leased_cost_per_truck": round(float(row["leased_cost_per_truck_inr"]), 2),
            "spot_trucks_available": spot_count,
            "spot_capacity_tons_per_truck": round(
                float(row["spot_capacity_tons"]) / spot_count, 2
            ) if spot_count else 0,
            "spot_cost_per_truck": round(float(row["spot_cost_per_truck_inr"]), 2),
        })
    return {"options": options}


@app.get("/api/overview")
def overview():
    try:
        cargo_df = get_cargo_df()
        fleet_df = get_fleet_df()
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc

    available_df = fleet_df[fleet_df["availability"] == "Available"]

    return {
        "total_cargo_records": int(len(cargo_df)),
        "date_range": {
            "start": cargo_df["date"].min().strftime("%Y-%m-%d"),
            "end": cargo_df["date"].max().strftime("%Y-%m-%d"),
        },
        "num_routes": int(cargo_df["route"].nunique()),
        "routes": sorted(cargo_df["route"].unique().tolist()),
        "forecast_routes": get_combined_routes(),
        "total_vehicles": int(len(fleet_df)),
        "available_vehicles": int(len(available_df)),
        "available_leased": int((available_df["vehicle_type"] == "leased").sum()),
        "total_leased": int((fleet_df["vehicle_type"] == "leased").sum()),
        "available_spot": int((available_df["vehicle_type"] == "spot").sum()),
        "total_spot": int((fleet_df["vehicle_type"] == "spot").sum()),
        "total_fleet_capacity": round(float(fleet_df["capacity"].sum()), 1),
        "available_fleet_capacity": round(float(available_df["capacity"].sum()), 1),
        "route_summary": _build_route_summary(cargo_df, fleet_df),
        "hubs": HUB_METADATA,
        "cost_assumption": COST_ASSUMPTION_TEXT,
        "data_notice": (
            "All figures are derived from synthetic prototype datasets generated by "
            "`generate_data.py`. Not live logistics data."
        ),
    }


@app.get("/api/fleet")
def fleet(
    route: Optional[str] = Query(default=None),
    vehicle_type: Optional[str] = Query(default=None),
    availability: Optional[str] = Query(default=None),
):
    try:
        fleet_df = get_fleet_df()
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc

    filtered = fleet_df.copy()
    if route and route != "All":
        filtered = filtered[filtered["route"] == route]
    if vehicle_type and vehicle_type != "All":
        filtered = filtered[filtered["vehicle_type"] == vehicle_type.lower()]
    if availability and availability != "All":
        filtered = filtered[filtered["availability"].str.lower() == availability.lower()]

    avail = filtered[filtered["availability"] == "Available"]
    return {
        "count": int(len(filtered)),
        "available_count": int(len(avail)),
        "unavailable_count": int(len(filtered) - len(avail)),
        "available_capacity": round(float(avail["capacity"].sum()), 1),
        "avg_cost_per_trip": round(float(filtered["cost_per_trip"].mean()), 0)
        if not filtered.empty
        else 0.0,
        "vehicles": filtered.to_dict(orient="records"),
        "cost_assumption": COST_ASSUMPTION_TEXT,
    }


@app.get("/api/demand/history")
def demand_history(route: Optional[str] = Query(default=None)):
    try:
        cargo_df = get_cargo_df()
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc

    df = cargo_df.sort_values(["date", "route"]).copy()
    if route and route != "All":
        df = df[df["route"] == route]

    records = [
        {
            "date": row["date"].strftime("%Y-%m-%d"),
            "route": row["route"],
            "day_of_week": row["day_of_week"],
            "month": int(row["month"]),
            "cargo_demand": float(row["cargo_demand"]),
        }
        for _, row in df.iterrows()
    ]
    return {"count": len(records), "records": records}


@app.post("/api/predict")
def predict(payload: ForecastRequest):
    return _run_prediction(payload)


@app.post("/api/forecast")
def forecast(payload: ForecastRequest):
    return _run_prediction(payload)


@app.post("/api/optimize")
def optimize(payload: OptimizeRequest):
    try:
        fleet_df = get_fleet_df()
        result = optimize_fleet(payload.demand, payload.route, fleet_df=fleet_df)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc

    result["is_simulation"] = bool(payload.is_simulation)
    result["source_label"] = (
        "Manual What-If Simulation (Not an AI Prediction)"
        if payload.is_simulation
        else "AI Forecasted Demand (RandomForestRegressor)"
    )
    return result


@app.post("/api/simulation")
def run_simulation(payload: SimulationRequest):
    fleet_df = get_fleet_df()
    route_fleet = fleet_df[fleet_df["route"] == payload.route]
    if route_fleet.empty:
        raise HTTPException(400, f"Unknown route '{payload.route}'.")

    unavailable = set(payload.unavailable_vehicle_ids)
    scenario_fleet = fleet_df.copy()
    scenario_fleet.loc[
        scenario_fleet["vehicle_id"].isin(unavailable), "availability"
    ] = "Unavailable"
    leased_mask = (scenario_fleet["vehicle_type"].str.lower() == "leased") & (
        scenario_fleet["route"] == payload.route
    )
    spot_mask = (scenario_fleet["vehicle_type"].str.lower() == "spot") & (
        scenario_fleet["route"] == payload.route
    )
    scenario_fleet.loc[leased_mask, "cost_per_trip"] *= payload.leased_cost_multiplier
    scenario_fleet.loc[spot_mask, "cost_per_trip"] *= payload.spot_cost_multiplier

    baseline = optimize_fleet(payload.baseline_demand, payload.route, fleet_df=fleet_df)
    scenario = optimize_fleet(payload.scenario_demand, payload.route, fleet_df=scenario_fleet)
    return {
        "route": payload.route,
        "baseline": baseline,
        "scenario": scenario,
        "cost_assumption": COST_ASSUMPTION_TEXT,
        "scenario_unavailable_vehicle_ids": sorted(unavailable),
    }


@app.post("/api/workspace-optimize")
def workspace_optimize(payload: WorkspaceOptimizeRequest):
    demand = float(payload.cargo_demand_tons)
    leased_count = int(payload.leased_trucks_available)
    leased_capacity = float(payload.leased_capacity_tons_per_truck)
    leased_cost = float(payload.leased_cost_per_truck)
    spot_count = int(payload.spot_trucks_available)
    spot_capacity = float(payload.spot_capacity_tons_per_truck)
    spot_cost = float(payload.spot_cost_per_truck)

    if spot_count > 0 and (spot_capacity <= 0 or spot_cost <= 0):
        raise HTTPException(
            status_code=400,
            detail="When spot trucks are included, spot capacity and spot cost must be greater than zero.",
        )

    solver = pywraplp.Solver.CreateSolver("CBC")
    if solver is None:
        raise HTTPException(status_code=500, detail="OR-Tools CBC solver is unavailable.")

    vehicles = []
    variables = []
    for index in range(leased_count):
        var = solver.IntVar(0, 1, f"leased_{index}")
        variables.append(var)
        vehicles.append(("leased", leased_capacity, leased_cost))
    for index in range(spot_count):
        var = solver.IntVar(0, 1, f"spot_{index}")
        variables.append(var)
        vehicles.append(("spot", spot_capacity, spot_cost))

    solver.Add(
        solver.Sum(
            variables[i] * vehicles[i][1] for i in range(len(variables))
        ) >= demand
    )
    solver.Minimize(
        solver.Sum(
            variables[i] * vehicles[i][2] for i in range(len(variables))
        )
    )
    status = solver.Solve()
    if status not in (pywraplp.Solver.OPTIMAL, pywraplp.Solver.FEASIBLE):
        return {
            "status": "Infeasible",
            "demand_tons": demand,
            "leased_trucks_selected": 0,
            "spot_trucks_selected": 0,
            "total_capacity_tons": 0.0,
            "transported_tons": 0.0,
            "unfilled_demand_tons": demand,
            "total_transportation_cost": 0.0,
            "leased_cost": 0.0,
            "spot_cost": 0.0,
            "objective": "Minimize total truck rent/lease cost regardless of leased or spot type.",
        }

    selected = [
        (vehicles[i][0], i + 1, vehicles[i][1], vehicles[i][2])
        for i in range(len(variables))
        if variables[i].solution_value() > 0.5
    ]
    leased_selected = [v for v in selected if v[0] == "leased"]
    spot_selected = [v for v in selected if v[0] == "spot"]
    total_capacity = sum(v[2] for v in selected)
    leased_cost_total = sum(v[3] for v in leased_selected)
    spot_cost_total = sum(v[3] for v in spot_selected)
    transported = min(total_capacity, demand)
    return {
        "status": "Success",
        "demand_tons": demand,
        "leased_trucks_selected": len(leased_selected),
        "spot_trucks_selected": len(spot_selected),
        "leased_truck_ids": [f"L-{v[1]}" for v in leased_selected],
        "spot_truck_ids": [f"S-{v[1]}" for v in spot_selected],
        "total_capacity_tons": total_capacity,
        "transported_tons": transported,
        "unfilled_demand_tons": max(0.0, demand - total_capacity),
        "unused_capacity_tons": max(0.0, total_capacity - demand),
        "total_transportation_cost": leased_cost_total + spot_cost_total,
        "leased_cost": leased_cost_total,
        "spot_cost": spot_cost_total,
        "objective": "Minimize total truck rent/lease cost regardless of leased or spot type.",
    }


@app.get("/api/analytics")
def analytics():
    try:
        cargo_df = get_cargo_df()
        fleet_df = get_fleet_df()
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc

    monthly_pivot = (
        cargo_df.groupby(["month", "route"])["cargo_demand"]
        .mean()
        .round(1)
        .unstack(fill_value=0)
        .reset_index()
    )
    month_names = [
        "Jan", "Feb", "Mar", "Apr", "May", "Jun",
        "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
    ]
    monthly_series = []
    for _, row in monthly_pivot.iterrows():
        m_idx = int(row["month"])
        entry = {"month": month_names[m_idx - 1], "month_num": m_idx}
        for r in VALID_ROUTES:
            entry[r] = float(row[r]) if r in row else 0.0
        monthly_series.append(entry)

    route_comparison = (
        cargo_df.groupby("route")["cargo_demand"]
        .agg(min="min", avg="mean", peak="max")
        .round(1)
        .reset_index()
        .to_dict(orient="records")
    )

    availability_rows = []
    for r in VALID_ROUTES:
        sub = fleet_df[fleet_df["route"] == r]
        availability_rows.append(
            {
                "route": r,
                "leased_available": int(((sub["vehicle_type"] == "leased") & (sub["availability"] == "Available")).sum()),
                "leased_unavailable": int(((sub["vehicle_type"] == "leased") & (sub["availability"] == "Unavailable")).sum()),
                "spot_available": int(((sub["vehicle_type"] == "spot") & (sub["availability"] == "Available")).sum()),
                "spot_unavailable": int(((sub["vehicle_type"] == "spot") & (sub["availability"] == "Unavailable")).sum()),
                "leased_avg_cost": round(float(sub[sub["vehicle_type"] == "leased"]["cost_per_trip"].mean()), 0),
                "spot_avg_cost": round(float(sub[sub["vehicle_type"] == "spot"]["cost_per_trip"].mean()), 0),
                "available_capacity": round(float(sub[sub["availability"] == "Available"]["capacity"].sum()), 1),
            }
        )

    dow_order = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
    dow_pivot = (
        cargo_df.groupby(["day_of_week", "route"])["cargo_demand"]
        .mean()
        .round(1)
        .unstack(fill_value=0)
    )
    dow_series = []
    for day_name in dow_order:
        if day_name in dow_pivot.index:
            entry = {"day": day_name[:3], "day_full": day_name}
            for r in VALID_ROUTES:
                entry[r] = float(dow_pivot.loc[day_name, r]) if r in dow_pivot.columns else 0.0
            dow_series.append(entry)

    cargo_records = [
        {
            "date": r["date"].strftime("%Y-%m-%d"),
            "route": str(r["route"]),
            "cargo_demand": float(r["cargo_demand"]),
        }
        for _, r in cargo_df.sort_values(["date", "route"]).iterrows()
    ]

    fleet_kpis = {
        "total_vehicles": int(len(fleet_df)),
        "available_vehicles": int((fleet_df["availability"] == "Available").sum()),
        "allocated_vehicles": None,
        "leased_total": int((fleet_df["vehicle_type"] == "leased").sum()),
        "leased_available": int(((fleet_df["vehicle_type"] == "leased") & (fleet_df["availability"] == "Available")).sum()),
        "spot_total": int((fleet_df["vehicle_type"] == "spot").sum()),
        "spot_available": int(((fleet_df["vehicle_type"] == "spot") & (fleet_df["availability"] == "Available")).sum()),
        "fleet_utilization_pct": None,
    }
    route_performance = []
    for route in VALID_ROUTES:
        cargo_route = cargo_df[cargo_df["route"] == route]
        fleet_route = fleet_df[fleet_df["route"] == route]
        available = fleet_route[fleet_route["availability"] == "Available"]
        route_performance.append({
            "route": route,
            "cargo_demand_total": round(float(cargo_route["cargo_demand"].sum()), 1),
            "cargo_demand_average": round(float(cargo_route["cargo_demand"].mean()), 1),
            "available_fleet": int(len(available)),
            "available_capacity": round(float(available["capacity"].sum()), 1),
            "allocated_vehicles": None,
            "fleet_utilization_pct": None,
            "transportation_cost": round(float(available["cost_per_trip"].sum()), 2),
            "distance": None,
        })

    return {
        "monthly_demand": monthly_series,
        "route_comparison": route_comparison,
        "fleet_availability": availability_rows,
        "day_of_week_pattern": dow_series,
        "cargo_records": cargo_records,
        "total_cargo_records": int(len(cargo_df)),
        "total_cargo_demand": round(float(cargo_df["cargo_demand"].sum()), 1),
        "date_range": {
            "start": cargo_df["date"].min().strftime("%Y-%m-%d"),
            "end": cargo_df["date"].max().strftime("%Y-%m-%d"),
        },
        "fleet_kpis": fleet_kpis,
        "route_performance": route_performance,
        "cost_assumption": COST_ASSUMPTION_TEXT,
        "data_notice": "All analytics reflect synthetic 2025 datasets generated for prototyping.",
    }

"""
CARGONEX - AI-Powered Linehaul Transportation and Fleet Optimization
Team: TEAM NUCLEUS | Problem Statement: PS-TRANS-01

Stage 5 & Stage 6: Interactive Streamlit Dashboard and System Integration

Launch command (from the CARGONEX project root):
    streamlit run app.py

IMPORTANT NOTICE:
    This prototype uses SYNTHETIC cargo demand and fleet datasets for hackathon
    demonstration and learning purposes. Demand predictions and cost estimates
    do not represent real logistics company performance.
"""

from datetime import date, timedelta
from pathlib import Path
from typing import Optional

import joblib
import pandas as pd
import plotly.express as px
import plotly.graph_objects as go
import streamlit as st

from optimizer import (
    COST_ASSUMPTION_TEXT,
    FLEET_DATA_PATH,
    load_fleet_data,
    optimize_fleet,
)
from train_model import (
    CARGO_DEMAND_PATH,
    MODEL_PATH,
    predict_demand,
    validate_cargo_dataset,
)


# ---------------------------------------------------------------------------
# Color Palette (Deep Navy Blue, White & Cyan)
# ---------------------------------------------------------------------------
NAVY_DARK = "#071426"
NAVY_PRIMARY = "#0B1F3A"
NAVY_LIGHT = "#143159"
CYAN_ACCENT = "#00C8FF"
CYAN_SOFT = "#38BDF8"
SLATE_TEXT = "#334155"
MUTED_TEXT = "#64748B"
BG_LIGHT = "#F3F7FC"
WHITE = "#FFFFFF"
LEASED_COLOR = "#0B3B73"
SPOT_COLOR = "#00B4D8"
ALERT_RED = "#DC2626"
SUCCESS_GREEN = "#059669"


# ---------------------------------------------------------------------------
# Page Configuration & Styling
# ---------------------------------------------------------------------------
st.set_page_config(
    page_title="CARGONEX | Linehaul Fleet Optimization",
    page_icon="🚚",
    layout="wide",
    initial_sidebar_state="expanded",
)


def inject_custom_css() -> None:
    """Apply deep navy, white, and cyan styling across the dashboard."""
    st.markdown(
        f"""
        <style>
            .stApp {{
                background-color: {BG_LIGHT};
                color: {NAVY_PRIMARY};
                font-family: "Segoe UI", "Inter", system-ui, -apple-system, sans-serif;
            }}

            /* Sidebar theme */
            section[data-testid="stSidebar"] {{
                background: linear-gradient(180deg, {NAVY_DARK} 0%, {NAVY_PRIMARY} 60%, {NAVY_LIGHT} 100%);
                color: {WHITE};
            }}
            section[data-testid="stSidebar"] h1,
            section[data-testid="stSidebar"] h2,
            section[data-testid="stSidebar"] h3,
            section[data-testid="stSidebar"] p,
            section[data-testid="stSidebar"] label,
            section[data-testid="stSidebar"] span,
            section[data-testid="stSidebar"] div {{
                color: {WHITE};
            }}
            section[data-testid="stSidebar"] hr {{
                border-color: rgba(0, 200, 255, 0.25);
            }}

            /* Top Hero Banner */
            .hero-banner {{
                background: linear-gradient(120deg, {NAVY_DARK} 0%, {NAVY_PRIMARY} 55%, {NAVY_LIGHT} 100%);
                padding: 1.5rem 2rem;
                border-radius: 14px;
                border-left: 6px solid {CYAN_ACCENT};
                color: {WHITE};
                margin-bottom: 1.25rem;
                box-shadow: 0 8px 24px rgba(11, 31, 58, 0.14);
            }}
            .hero-title {{
                font-size: 2rem;
                font-weight: 800;
                letter-spacing: 0.04em;
                margin: 0;
                color: {WHITE};
            }}
            .hero-title span {{
                color: {CYAN_ACCENT};
            }}
            .hero-subtitle {{
                font-size: 1rem;
                color: #DBEAFE;
                margin: 0.35rem 0 0.85rem 0;
            }}
            .badge-row {{
                display: flex;
                flex-wrap: wrap;
                gap: 0.5rem;
            }}
            .badge {{
                background: rgba(0, 200, 255, 0.14);
                border: 1px solid rgba(0, 200, 255, 0.45);
                color: {CYAN_ACCENT};
                padding: 0.22rem 0.65rem;
                border-radius: 999px;
                font-size: 0.78rem;
                font-weight: 600;
                letter-spacing: 0.02em;
            }}
            .badge-warn {{
                background: rgba(251, 191, 36, 0.14);
                border: 1px solid rgba(251, 191, 36, 0.55);
                color: #FDE68A;
            }}

            /* Metric Cards */
            .metric-card {{
                background: {WHITE};
                border-radius: 12px;
                padding: 1.1rem 1.25rem;
                border-top: 4px solid {CYAN_ACCENT};
                box-shadow: 0 4px 14px rgba(11, 31, 58, 0.07);
                height: 100%;
            }}
            .metric-card-navy {{
                background: linear-gradient(135deg, {NAVY_PRIMARY} 0%, {NAVY_LIGHT} 100%);
                border-top: 4px solid {CYAN_ACCENT};
                color: {WHITE};
            }}
            .metric-label {{
                font-size: 0.78rem;
                font-weight: 700;
                text-transform: uppercase;
                letter-spacing: 0.05em;
                color: {MUTED_TEXT};
                margin-bottom: 0.35rem;
            }}
            .metric-card-navy .metric-label {{
                color: #BAE6FD;
            }}
            .metric-value {{
                font-size: 1.7rem;
                font-weight: 800;
                color: {NAVY_PRIMARY};
                line-height: 1.15;
            }}
            .metric-card-navy .metric-value {{
                color: {CYAN_ACCENT};
            }}
            .metric-caption {{
                font-size: 0.8rem;
                color: {SLATE_TEXT};
                margin-top: 0.3rem;
            }}
            .metric-card-navy .metric-caption {{
                color: #E2E8F0;
            }}

            /* Section Header */
            .section-header {{
                font-size: 1.25rem;
                font-weight: 700;
                color: {NAVY_PRIMARY};
                border-bottom: 2px solid {CYAN_ACCENT};
                padding-bottom: 0.35rem;
                margin: 0.5rem 0 1rem 0;
            }}

            /* Workflow Step Cards */
            .flow-card {{
                background: {WHITE};
                border: 1px solid #DCE7F5;
                border-left: 4px solid {NAVY_PRIMARY};
                border-radius: 10px;
                padding: 0.9rem 1rem;
                box-shadow: 0 2px 8px rgba(11, 31, 58, 0.04);
                height: 100%;
            }}
            .flow-step {{
                font-size: 0.75rem;
                font-weight: 700;
                color: {SPOT_COLOR};
                text-transform: uppercase;
                letter-spacing: 0.05em;
            }}
            .flow-title {{
                font-size: 0.98rem;
                font-weight: 700;
                color: {NAVY_PRIMARY};
                margin: 0.2rem 0;
            }}
            .flow-desc {{
                font-size: 0.83rem;
                color: {SLATE_TEXT};
                margin: 0;
            }}

            /* Info box */
            .info-strip {{
                background: #E0F2FE;
                border: 1px solid #7DD3FC;
                border-radius: 10px;
                padding: 0.7rem 1rem;
                color: {NAVY_PRIMARY};
                font-size: 0.88rem;
                margin-bottom: 1rem;
            }}
            .sim-strip {{
                background: #FEF3C7;
                border: 1px solid #F59E0B;
                border-radius: 10px;
                padding: 0.75rem 1rem;
                color: #78350F;
                font-size: 0.9rem;
                font-weight: 600;
                margin-bottom: 1rem;
            }}
            .sidebar-info {{
                background: rgba(255, 255, 255, 0.08);
                border: 1px solid rgba(0, 200, 255, 0.35);
                border-radius: 10px;
                padding: 0.8rem 0.95rem;
                font-size: 0.84rem;
                margin-top: 0.5rem;
            }}

            /* Primary buttons */
            div.stButton > button[kind="primary"] {{
                background: linear-gradient(90deg, {NAVY_PRIMARY} 0%, {NAVY_LIGHT} 100%);
                color: {WHITE};
                border: 1px solid {CYAN_ACCENT};
                border-radius: 8px;
                font-weight: 700;
                padding: 0.5rem 1.25rem;
            }}
            div.stButton > button[kind="primary"]:hover {{
                background: linear-gradient(90deg, {CYAN_ACCENT} 0%, {SPOT_COLOR} 100%);
                color: {NAVY_DARK};
                border-color: {CYAN_ACCENT};
            }}
        </style>
        """,
        unsafe_allow_html=True,
    )


def render_metric_card(
    label: str, value: str, caption: str = "", highlight: bool = False
) -> None:
    """Render a clean navy/white/cyan metric card."""
    card_class = "metric-card metric-card-navy" if highlight else "metric-card"
    st.markdown(
        f"""
        <div class="{card_class}">
            <div class="metric-label">{label}</div>
            <div class="metric-value">{value}</div>
            <div class="metric-caption">{caption}</div>
        </div>
        """,
        unsafe_allow_html=True,
    )


def apply_plotly_theme(fig: go.Figure, height: int = 380) -> go.Figure:
    """Apply consistent navy/cyan visual styling to Plotly charts."""
    fig.update_layout(
        template="plotly_white",
        height=height,
        paper_bgcolor=WHITE,
        plot_bgcolor=WHITE,
        font=dict(color=NAVY_PRIMARY, family="Segoe UI, Inter, sans-serif"),
        title_font=dict(size=15, color=NAVY_PRIMARY),
        legend=dict(
            orientation="h",
            yanchor="bottom",
            y=1.02,
            xanchor="right",
            x=1,
        ),
        margin=dict(l=40, r=24, t=58, b=40),
        hoverlabel=dict(bgcolor=NAVY_PRIMARY, font_color=WHITE),
    )
    fig.update_xaxes(showgrid=False, linecolor="#CBD5E1")
    fig.update_yaxes(gridcolor="#E2E8F0", linecolor="#CBD5E1")
    return fig


# ---------------------------------------------------------------------------
# Cached Data & Model Loaders (Reusing train_model.py and optimizer.py)
# ---------------------------------------------------------------------------
@st.cache_data(show_spinner=False)
def cached_load_cargo_data(path_str: str) -> pd.DataFrame:
    """Load and validate cargo_demand.csv using train_model.py validator."""
    path = Path(path_str)
    if not path.exists():
        raise FileNotFoundError(
            f"Cargo demand dataset not found at {path}. Run `python generate_data.py` first."
        )
    raw_df = pd.read_csv(path)
    return validate_cargo_dataset(raw_df)


@st.cache_data(show_spinner=False)
def cached_load_fleet_data(path_str: str) -> pd.DataFrame:
    """Load and validate fleet_data.csv using optimizer.py loader."""
    return load_fleet_data(Path(path_str))


@st.cache_resource(show_spinner=False)
def cached_load_model(path_str: str):
    """Load the saved scikit-learn pipeline from models/demand_model.joblib."""
    path = Path(path_str)
    if not path.exists():
        raise FileNotFoundError(
            f"Trained model not found at {path}. Run `python train_model.py` first."
        )
    return joblib.load(path)


def init_session_state() -> None:
    """Initialize session state keys so modules share results smoothly."""
    defaults = {
        "predicted_demand": None,
        "predicted_route": None,
        "predicted_date": None,
        "optimization_result": None,
        "whatif_result": None,
        "whatif_input_demand": None,
        "whatif_input_route": None,
    }
    for key, value in defaults.items():
        if key not in st.session_state:
            st.session_state[key] = value


# ---------------------------------------------------------------------------
# Reusable Display Helpers
# ---------------------------------------------------------------------------
def build_capacity_vs_demand_chart(result: dict, title: str) -> go.Figure:
    """Create a Plotly bar chart comparing demand against allocated capacity."""
    labels = ["Cargo Demand", "Allocated Capacity", "Unused Capacity"]
    values = [result["demand"], result["total_capacity"], result["unused_capacity"]]
    colors = [NAVY_PRIMARY, CYAN_ACCENT, "#94A3B8"]

    if not result["feasible"]:
        labels = ["Cargo Demand", "Available Capacity", "Shortage"]
        values = [result["demand"], result["available_capacity"], result["shortage"]]
        colors = [NAVY_PRIMARY, SPOT_COLOR, ALERT_RED]

    fig = go.Figure(
        data=[
            go.Bar(
                x=labels,
                y=values,
                marker_color=colors,
                text=[f"{v:.1f} t" for v in values],
                textposition="outside",
            )
        ]
    )
    fig.update_layout(
        title=title,
        yaxis_title="Metric Tons",
        showlegend=False,
    )
    return apply_plotly_theme(fig, height=340)


def render_allocation_details(result: dict, key_prefix: str) -> None:
    """Display optimization outcome banners, metrics, vehicle tables, and chart."""
    if result["feasible"]:
        if result["demand"] == 0:
            st.info(result["message"])
        else:
            st.success(f"Demand Covered: {result['message']}")
    else:
        st.error(
            f"Allocation Infeasible — {result['message']} "
            f"(Shortage: {result['shortage']:.1f} metric tons)"
        )

    c1, c2, c3, c4 = st.columns(4)
    with c1:
        render_metric_card(
            "Total Capacity",
            f"{result['total_capacity']:.1f} t",
            f"Available on route: {result['available_capacity']:.1f} t",
        )
    with c2:
        render_metric_card(
            "Unused Capacity",
            f"{result['unused_capacity']:.1f} t",
            f"Utilization: {result['utilization_pct']:.1f}%"
            if result["feasible"]
            else f"Shortage: {result['shortage']:.1f} t",
        )
    with c3:
        render_metric_card(
            "Estimated Trip Cost",
            f"₹ {result['estimated_cost']:,.0f}",
            f"Leased: ₹ {result['leased_cost']:,.0f} | Spot: ₹ {result['spot_cost']:,.0f}",
            highlight=result["feasible"],
        )
    with c4:
        coverage_label = "Yes" if result["demand_covered"] else "No"
        coverage_sub = (
            f"{result['leased_count']} leased, {result['spot_count']} spot selected"
            if result["feasible"]
            else f"Short by {result['shortage']:.1f} t"
        )
        render_metric_card("Demand Covered", coverage_label, coverage_sub)

    st.caption(f"Cost Assumption: {result['cost_assumption']}")

    col_left, col_right = st.columns([1.2, 1.0])
    with col_left:
        st.markdown("#### Selected Leased Vehicles")
        if result["selected_leased"]:
            leased_df = pd.DataFrame(result["selected_leased"])[
                ["vehicle_id", "route", "capacity", "cost_per_trip"]
            ].rename(
                columns={
                    "vehicle_id": "Vehicle ID",
                    "route": "Route",
                    "capacity": "Capacity (t)",
                    "cost_per_trip": "Cost per Trip (INR)",
                }
            )
            st.dataframe(leased_df, width="stretch", hide_index=True)
        else:
            st.info("No leased vehicles selected in this allocation.")

        st.markdown("#### Selected Spot Vehicles")
        if result["selected_spot"]:
            spot_df = pd.DataFrame(result["selected_spot"])[
                ["vehicle_id", "route", "capacity", "cost_per_trip"]
            ].rename(
                columns={
                    "vehicle_id": "Vehicle ID",
                    "route": "Route",
                    "capacity": "Capacity (t)",
                    "cost_per_trip": "Cost per Trip (INR)",
                }
            )
            st.dataframe(spot_df, width="stretch", hide_index=True)
        else:
            st.info("No spot vehicles selected in this allocation.")

    with col_right:
        chart_title = (
            "Selected Capacity vs. Demand"
            if result["feasible"]
            else "Available Capacity vs. Demand (Infeasible)"
        )
        st.plotly_chart(
            build_capacity_vs_demand_chart(result, chart_title),
            width="stretch",
            key=f"{key_prefix}_cap_chart",
        )


# ---------------------------------------------------------------------------
# Dashboard Sections
# ---------------------------------------------------------------------------
def render_overview(cargo_df: pd.DataFrame, fleet_df: pd.DataFrame) -> None:
    """Section A: Overview."""
    st.markdown('<div class="section-header">A. System Overview</div>', unsafe_allow_html=True)

    available_df = fleet_df[fleet_df["availability"] == "Available"]
    avail_leased = int((available_df["vehicle_type"] == "leased").sum())
    avail_spot = int((available_df["vehicle_type"] == "spot").sum())
    total_fleet_cap = float(fleet_df["capacity"].sum())
    avail_fleet_cap = float(available_df["capacity"].sum())

    c1, c2, c3, c4, c5 = st.columns(5)
    with c1:
        render_metric_card(
            "Total Cargo Records",
            f"{len(cargo_df):,}",
            f"{cargo_df['date'].min().strftime('%b %Y')} – {cargo_df['date'].max().strftime('%b %Y')}",
        )
    with c2:
        render_metric_card(
            "Transportation Routes",
            f"{cargo_df['route'].nunique()}",
            "Active linehaul corridors",
        )
    with c3:
        render_metric_card(
            "Available Leased",
            f"{avail_leased}",
            f"of {int((fleet_df['vehicle_type'] == 'leased').sum())} total leased",
        )
    with c4:
        render_metric_card(
            "Available Spot",
            f"{avail_spot}",
            f"of {int((fleet_df['vehicle_type'] == 'spot').sum())} total spot",
        )
    with c5:
        render_metric_card(
            "Total Fleet Capacity",
            f"{total_fleet_cap:.0f} t",
            f"Available now: {avail_fleet_cap:.0f} t",
            highlight=True,
        )

    st.markdown("<br>", unsafe_allow_html=True)
    st.markdown(
        '<div class="info-strip">'
        "<strong>Data Notice:</strong> CARGONEX currently runs on <strong>synthetic datasets</strong> "
        "generated for hackathon prototyping. It is not connected to live logistics systems."
        "</div>",
        unsafe_allow_html=True,
    )

    st.markdown("#### End-to-End Decision Workflow")
    f1, f2, f3, f4 = st.columns(4)
    with f1:
        st.markdown(
            '<div class="flow-card"><div class="flow-step">Step 1 · Input</div>'
            '<div class="flow-title">Select Route & Date</div>'
            '<p class="flow-desc">Choose a linehaul corridor and future planning date.</p></div>',
            unsafe_allow_html=True,
        )
    with f2:
        st.markdown(
            '<div class="flow-card"><div class="flow-step">Step 2 · AI Forecast</div>'
            '<div class="flow-title">Random Forest Model</div>'
            '<p class="flow-desc">Loads <code>demand_model.joblib</code> to predict cargo demand.</p></div>',
            unsafe_allow_html=True,
        )
    with f3:
        st.markdown(
            '<div class="flow-card"><div class="flow-step">Step 3 · Optimize</div>'
            '<div class="flow-title">Google OR-Tools MILP</div>'
            '<p class="flow-desc">Selects available leased and spot vehicles at minimum trip cost.</p></div>',
            unsafe_allow_html=True,
        )
    with f4:
        st.markdown(
            '<div class="flow-card"><div class="flow-step">Step 4 · Recommend</div>'
            '<div class="flow-title">Fleet Allocation Plan</div>'
            '<p class="flow-desc">Shows vehicle IDs, capacity, utilization, and cost transparently.</p></div>',
            unsafe_allow_html=True,
        )

    st.markdown("<br>", unsafe_allow_html=True)
    st.markdown("#### Route Demand & Capacity Snapshot (Synthetic Data)")
    demand_summary = (
        cargo_df.groupby("route")["cargo_demand"]
        .agg(min_demand="min", avg_demand="mean", max_demand="max")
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
    snapshot = demand_summary.merge(cap_summary, on="route", how="left")
    snapshot["avg_demand"] = snapshot["avg_demand"].round(1)
    snapshot = snapshot.rename(
        columns={
            "route": "Route",
            "min_demand": "Min Demand (t)",
            "avg_demand": "Avg Demand (t)",
            "max_demand": "Peak Demand (t)",
            "available_vehicles": "Available Vehicles",
            "available_capacity": "Available Capacity (t)",
        }
    )
    st.dataframe(snapshot, width="stretch", hide_index=True)


def render_demand_forecasting(cargo_df: pd.DataFrame, model, model_error: Optional[str]) -> None:
    """Section B: AI Demand Forecasting."""
    st.markdown('<div class="section-header">B. AI Demand Forecasting</div>', unsafe_allow_html=True)

    if model_error:
        st.error(model_error)
        st.info("Run `python train_model.py` in your terminal to generate `models/demand_model.joblib`.")
        return

    routes = sorted(cargo_df["route"].unique().tolist())
    col_a, col_b, col_c = st.columns([1.4, 1.2, 0.8])
    with col_a:
        selected_route = st.selectbox(
            "Select Transportation Route",
            routes,
            index=routes.index(st.session_state.predicted_route)
            if st.session_state.predicted_route in routes
            else 0,
            key="forecast_route",
        )
    with col_b:
        default_date = (
            st.session_state.predicted_date
            if isinstance(st.session_state.predicted_date, date)
            else date(2026, 1, 15)
        )
        selected_date = st.date_input(
            "Select Future Date",
            value=default_date,
            min_value=date(2025, 1, 1),
            max_value=date(2030, 12, 31),
            key="forecast_date",
        )
    with col_c:
        st.markdown("<br>", unsafe_allow_html=True)
        predict_clicked = st.button("Predict Demand", type="primary", width="stretch")

    if predict_clicked:
        try:
            predicted_value = predict_demand(
                selected_date,
                selected_route,
                model_path=MODEL_PATH,
                model=model,
            )
            st.session_state.predicted_demand = predicted_value
            st.session_state.predicted_route = selected_route
            st.session_state.predicted_date = selected_date
            # Clear stale optimization result when prediction changes.
            st.session_state.optimization_result = None
        except (ValueError, FileNotFoundError) as exc:
            st.error(f"Prediction failed: {exc}")

    if st.session_state.predicted_demand is not None:
        p_route = st.session_state.predicted_route
        p_date = st.session_state.predicted_date
        p_val = st.session_state.predicted_demand

        m1, m2, m3 = st.columns(3)
        with m1:
            render_metric_card(
                "Predicted Cargo Demand",
                f"{p_val:.1f} tons",
                f"Model: RandomForestRegressor (synthetic data)",
                highlight=True,
            )
        with m2:
            render_metric_card(
                "Selected Route",
                p_route,
                "Linehaul corridor",
            )
        with m3:
            render_metric_card(
                "Forecast Date",
                p_date.strftime("%Y-%m-%d"),
                p_date.strftime("%A"),
            )

        st.markdown("<br>", unsafe_allow_html=True)
        st.success(
            "Forecast saved for optimization. Open **Vehicle Optimization** from the sidebar "
            "and click **Optimize Fleet** to generate the recommended vehicle plan."
        )

        # Historical demand + highlighted prediction point.
        route_hist = cargo_df[cargo_df["route"] == p_route].sort_values("date")
        fig = go.Figure()
        fig.add_trace(
            go.Scatter(
                x=route_hist["date"],
                y=route_hist["cargo_demand"],
                mode="lines",
                name="Historical Synthetic Demand",
                line=dict(color=NAVY_PRIMARY, width=1.8),
            )
        )
        fig.add_trace(
            go.Scatter(
                x=[pd.Timestamp(p_date)],
                y=[p_val],
                mode="markers+text",
                name="Predicted Demand",
                marker=dict(color=CYAN_ACCENT, size=14, symbol="diamond", line=dict(color=NAVY_DARK, width=1.5)),
                text=[f"{p_val:.1f} t"],
                textposition="top center",
            )
        )
        fig.update_layout(
            title=f"Historical Demand & AI Forecast — {p_route} (Synthetic Data)",
            xaxis_title="Date",
            yaxis_title="Cargo Demand (metric tons)",
        )
        st.plotly_chart(apply_plotly_theme(fig, height=390), width="stretch")

        # 7-day forecast preview using the real trained model.
        week_rows = []
        for offset in range(7):
            d = p_date + timedelta(days=offset)
            val = predict_demand(d, p_route, model_path=MODEL_PATH, model=model)
            week_rows.append({"date": d, "day": d.strftime("%a"), "predicted_demand": val})
        week_df = pd.DataFrame(week_rows)

        fig_week = go.Figure(
            data=[
                go.Bar(
                    x=[f"{r['date'].strftime('%b %d')}<br>{r['day']}" for _, r in week_df.iterrows()],
                    y=week_df["predicted_demand"],
                    marker_color=[CYAN_ACCENT if i == 0 else NAVY_LIGHT for i in range(len(week_df))],
                    text=[f"{v:.1f} t" for v in week_df["predicted_demand"]],
                    textposition="outside",
                )
            ]
        )
        fig_week.update_layout(
            title=f"7-Day Model Forecast Outlook Starting {p_date.strftime('%Y-%m-%d')} ({p_route})",
            yaxis_title="Predicted Demand (metric tons)",
            showlegend=False,
        )
        st.plotly_chart(apply_plotly_theme(fig_week, height=320), width="stretch")

    else:
        st.info("Choose a route and future date, then click **Predict Demand** to run the trained ML model.")


def render_fleet_management(fleet_df: pd.DataFrame) -> None:
    """Section C: Fleet Management."""
    st.markdown('<div class="section-header">C. Fleet Management</div>', unsafe_allow_html=True)

    routes = ["All Routes"] + sorted(fleet_df["route"].unique().tolist())
    v_types = ["All Types", "leased", "spot"]

    col1, col2 = st.columns(2)
    with col1:
        route_filter = st.selectbox("Filter by Route", routes, key="fleet_route_filter")
    with col2:
        type_filter = st.selectbox("Filter by Vehicle Type", v_types, key="fleet_type_filter")

    filtered = fleet_df.copy()
    if route_filter != "All Routes":
        filtered = filtered[filtered["route"] == route_filter]
    if type_filter != "All Types":
        filtered = filtered[filtered["vehicle_type"] == type_filter]

    avail_filtered = filtered[filtered["availability"] == "Available"]

    c1, c2, c3, c4 = st.columns(4)
    with c1:
        render_metric_card("Matching Vehicles", f"{len(filtered)}", "After active filters")
    with c2:
        render_metric_card(
            "Available Vehicles",
            f"{len(avail_filtered)}",
            f"{len(filtered) - len(avail_filtered)} unavailable",
        )
    with c3:
        render_metric_card(
            "Available Capacity",
            f"{avail_filtered['capacity'].sum():.1f} t",
            "Ready for dispatch",
            highlight=True,
        )
    with c4:
        avg_cost = filtered["cost_per_trip"].mean() if not filtered.empty else 0.0
        render_metric_card("Avg Cost per Trip", f"₹ {avg_cost:,.0f}", "Illustrative INR rate")

    st.markdown("<br>", unsafe_allow_html=True)
    display_df = filtered[
        ["vehicle_id", "vehicle_type", "route", "capacity", "availability", "cost_per_trip"]
    ].rename(
        columns={
            "vehicle_id": "Vehicle ID",
            "vehicle_type": "Vehicle Type",
            "route": "Route",
            "capacity": "Capacity (tons)",
            "availability": "Availability",
            "cost_per_trip": "Cost per Trip (INR)",
        }
    )
    st.dataframe(display_df, width="stretch", hide_index=True)
    st.caption(f"Cost Assumption: {COST_ASSUMPTION_TEXT}")


def render_vehicle_optimization(fleet_df: pd.DataFrame) -> None:
    """Section D: Vehicle Optimization (OR-Tools)."""
    st.markdown('<div class="section-header">D. Vehicle Optimization (Google OR-Tools)</div>', unsafe_allow_html=True)

    p_demand = st.session_state.predicted_demand
    p_route = st.session_state.predicted_route
    p_date = st.session_state.predicted_date

    if p_demand is None or p_route is None:
        st.warning(
            "No AI cargo demand forecast found yet. Please open **Demand Forecasting**, "
            "select a route and future date, and click **Predict Demand** first."
        )
        return

    s1, s2, s3 = st.columns(3)
    with s1:
        render_metric_card("Forecasted Demand", f"{p_demand:.1f} t", "Passed from Random Forest model", highlight=True)
    with s2:
        render_metric_card("Target Route", p_route, "Only available vehicles on this route")
    with s3:
        render_metric_card("Forecast Date", p_date.strftime("%Y-%m-%d"), p_date.strftime("%A"))

    st.markdown("<br>", unsafe_allow_html=True)
    if st.button("Optimize Fleet", type="primary"):
        try:
            opt_result = optimize_fleet(p_demand, p_route, fleet_df=fleet_df)
            st.session_state.optimization_result = opt_result
        except (ValueError, FileNotFoundError, RuntimeError) as exc:
            st.error(f"Optimization failed: {exc}")

    if st.session_state.optimization_result is not None:
        st.markdown("<br>", unsafe_allow_html=True)
        render_allocation_details(st.session_state.optimization_result, key_prefix="opt")
    else:
        st.info("Click **Optimize Fleet** to select the lowest-cost mix of available leased and spot vehicles.")


def render_analytics(cargo_df: pd.DataFrame, fleet_df: pd.DataFrame) -> None:
    """Section E: Interactive Plotly Analytics."""
    st.markdown('<div class="section-header">E. Analytics & Insights</div>', unsafe_allow_html=True)

    # 1. Historical cargo demand by route.
    fig_hist = px.line(
        cargo_df.sort_values("date"),
        x="date",
        y="cargo_demand",
        color="route",
        title="Historical Cargo Demand by Route (Synthetic 2025 Data)",
        labels={"date": "Date", "cargo_demand": "Cargo Demand (metric tons)", "route": "Route"},
        color_discrete_sequence=[NAVY_PRIMARY, CYAN_ACCENT, "#2563EB"],
    )
    st.plotly_chart(apply_plotly_theme(fig_hist, height=390), width="stretch")

    col_left, col_right = st.columns(2)
    with col_left:
        # 2. Cargo demand comparison between routes (mean vs peak).
        route_comp = (
            cargo_df.groupby("route")["cargo_demand"]
            .agg(Average="mean", Peak="max")
            .reset_index()
            .melt(id_vars="route", var_name="Metric", value_name="Demand")
        )
        fig_comp = px.bar(
            route_comp,
            x="route",
            y="Demand",
            color="Metric",
            barmode="group",
            title="Cargo Demand Comparison Between Routes",
            labels={"route": "Route", "Demand": "Metric Tons"},
            color_discrete_map={"Average": NAVY_PRIMARY, "Peak": CYAN_ACCENT},
            text_auto=".1f",
        )
        st.plotly_chart(apply_plotly_theme(fig_comp, height=360), width="stretch")

    with col_right:
        # 3. Leased vs spot vehicle availability.
        avail_summary = (
            fleet_df.groupby(["route", "vehicle_type", "availability"])
            .size()
            .reset_index(name="count")
        )
        avail_summary["group"] = (
            avail_summary["vehicle_type"].str.title() + " (" + avail_summary["availability"] + ")"
        )
        fig_avail = px.bar(
            avail_summary,
            x="route",
            y="count",
            color="group",
            barmode="stack",
            title="Leased vs. Spot Vehicle Availability",
            labels={"route": "Route", "count": "Vehicle Count", "group": "Category"},
            color_discrete_map={
                "Leased (Available)": LEASED_COLOR,
                "Leased (Unavailable)": "#94A3B8",
                "Spot (Available)": SPOT_COLOR,
                "Spot (Unavailable)": "#CBD5E1",
            },
            text_auto=True,
        )
        st.plotly_chart(apply_plotly_theme(fig_avail, height=360), width="stretch")

    # 4 & 5. Selected capacity vs demand & estimated transportation cost.
    opt_res = st.session_state.optimization_result
    c_left, c_right = st.columns(2)
    with c_left:
        if opt_res is not None:
            st.plotly_chart(
                build_capacity_vs_demand_chart(
                    opt_res,
                    f"Selected Vehicle Capacity vs. Predicted Demand ({opt_res['route']})",
                ),
                width="stretch",
                key="analytics_cap_vs_demand",
            )
        else:
            st.info(
                "Run **Demand Forecasting** → **Vehicle Optimization** to populate the "
                "**Selected Vehicle Capacity vs. Predicted Demand** chart."
            )

    with c_right:
        if opt_res is not None and opt_res["feasible"] and opt_res["estimated_cost"] > 0:
            cost_df = pd.DataFrame(
                {
                    "Vehicle Type": ["Leased", "Spot", "Total Estimated Cost"],
                    "Cost (INR)": [
                        opt_res["leased_cost"],
                        opt_res["spot_cost"],
                        opt_res["estimated_cost"],
                    ],
                }
            )
            fig_cost = px.bar(
                cost_df,
                x="Vehicle Type",
                y="Cost (INR)",
                title=f"Estimated Transportation Cost Breakdown ({opt_res['route']})",
                color="Vehicle Type",
                color_discrete_map={
                    "Leased": LEASED_COLOR,
                    "Spot": SPOT_COLOR,
                    "Total Estimated Cost": NAVY_DARK,
                },
                text_auto=",.0f",
            )
            fig_cost.update_layout(showlegend=False)
            st.plotly_chart(apply_plotly_theme(fig_cost, height=340), width="stretch")
        else:
            # Show illustrative average trip costs by route & type when no active optimization exists.
            avg_cost_df = (
                fleet_df[fleet_df["availability"] == "Available"]
                .groupby(["route", "vehicle_type"])["cost_per_trip"]
                .mean()
                .reset_index()
            )
            fig_cost_ref = px.bar(
                avg_cost_df,
                x="route",
                y="cost_per_trip",
                color="vehicle_type",
                barmode="group",
                title="Illustrative Avg Cost per Trip (Run Optimization for Plan Cost)",
                labels={
                    "route": "Route",
                    "cost_per_trip": "Cost per Trip (INR)",
                    "vehicle_type": "Type",
                },
                color_discrete_map={"leased": LEASED_COLOR, "spot": SPOT_COLOR},
                text_auto=",.0f",
            )
            st.plotly_chart(apply_plotly_theme(fig_cost_ref, height=340), width="stretch")


def render_what_if_simulation(fleet_df: pd.DataFrame) -> None:
    """Section F: Manual What-If Simulation."""
    st.markdown('<div class="section-header">F. What-If Simulation</div>', unsafe_allow_html=True)
    st.markdown(
        '<div class="sim-strip">'
        "SIMULATION ONLY — This scenario uses a manually entered cargo demand value. "
        "It is <strong>NOT</strong> an AI-generated prediction."
        "</div>",
        unsafe_allow_html=True,
    )

    routes = sorted(fleet_df["route"].unique().tolist())
    c1, c2, c3 = st.columns([1.4, 1.2, 0.8])
    with c1:
        sim_route = st.selectbox("Simulation Route", routes, key="sim_route")
    with c2:
        sim_demand = st.number_input(
            "Manual Cargo Demand (metric tons)",
            min_value=0.0,
            max_value=1000.0,
            value=120.0,
            step=5.0,
            help="Enter any non-negative cargo quantity to test how OR-Tools allocates the fleet.",
            key="sim_demand",
        )
    with c3:
        st.markdown("<br>", unsafe_allow_html=True)
        run_sim = st.button("Run Simulation", type="primary", width="stretch")

    if run_sim:
        try:
            sim_result = optimize_fleet(sim_demand, sim_route, fleet_df=fleet_df)
            st.session_state.whatif_result = sim_result
            st.session_state.whatif_input_demand = sim_demand
            st.session_state.whatif_input_route = sim_route
        except (ValueError, FileNotFoundError, RuntimeError) as exc:
            st.error(f"Simulation failed: {exc}")

    if st.session_state.whatif_result is not None:
        st.markdown(
            f"#### Simulation Result — {st.session_state.whatif_input_route} "
            f"(Manual Input: {st.session_state.whatif_input_demand:.1f} metric tons)"
        )
        render_allocation_details(st.session_state.whatif_result, key_prefix="sim")
    else:
        st.info(
            "Try entering a normal load (e.g., `110` tons) or an extreme peak load "
            "(e.g., `250` tons) to test both feasible optimization and infeasible shortage alerts."
        )


# ---------------------------------------------------------------------------
# Main Application Entry Point
# ---------------------------------------------------------------------------
def main() -> None:
    inject_custom_css()
    init_session_state()

    # Load datasets & model gracefully with caching.
    cargo_df = None
    fleet_df = None
    model = None
    model_error = None
    load_errors = []

    try:
        cargo_df = cached_load_cargo_data(str(CARGO_DEMAND_PATH))
    except (FileNotFoundError, ValueError) as exc:
        load_errors.append(f"Cargo dataset error: {exc}")

    try:
        fleet_df = cached_load_fleet_data(str(FLEET_DATA_PATH))
    except (FileNotFoundError, ValueError) as exc:
        load_errors.append(f"Fleet dataset error: {exc}")

    try:
        model = cached_load_model(str(MODEL_PATH))
    except Exception as exc:
        model_error = f"Model loading error: {exc}"

    # Sidebar Navigation & Application Info
    with st.sidebar:
        st.markdown("### 🚚 CARGONEX")
        st.caption("AI Linehaul & Fleet Optimization")
        st.markdown("---")

        page = st.radio(
            "Navigation",
            [
                "Overview",
                "Demand Forecasting",
                "Fleet Management",
                "Vehicle Optimization",
                "Analytics",
                "What-If Simulation",
            ],
            index=0,
        )

        st.markdown("---")
        st.markdown(
            f"""
            <div class="sidebar-info">
                <strong>Application Info</strong><br>
                Team: <strong>TEAM NUCLEUS</strong><br>
                Problem ID: <strong>PS-TRANS-01</strong><br>
                Domain: Transportation &amp; Logistics<br>
                Data Mode: <strong>Synthetic Prototype</strong>
            </div>
            """,
            unsafe_allow_html=True,
        )

        st.markdown("<br>", unsafe_allow_html=True)
        st.caption("System Readiness")
        st.write(f"{'✅' if cargo_df is not None else '❌'} Cargo Demand Data")
        st.write(f"{'✅' if fleet_df is not None else '❌'} Fleet Data")
        st.write(f"{'✅' if model is not None else '❌'} Demand ML Model")

    # Hero Header Banner
    st.markdown(
        """
        <div class="hero-banner">
            <h1 class="hero-title">CARGO<span>NEX</span></h1>
            <p class="hero-subtitle">AI-Powered Linehaul Transportation and Fleet Optimization</p>
            <div class="badge-row">
                <span class="badge">TEAM NUCLEUS</span>
                <span class="badge">PS-TRANS-01</span>
                <span class="badge">Random Forest + OR-Tools</span>
                <span class="badge badge-warn">Synthetic Data Prototype</span>
            </div>
        </div>
        """,
        unsafe_allow_html=True,
    )

    if load_errors:
        for err in load_errors:
            st.error(err)
        st.info(
            "Please run `python generate_data.py` and `python train_model.py` from the "
            "CARGONEX project root folder, then refresh this page."
        )
        return

    if page == "Overview":
        render_overview(cargo_df, fleet_df)
    elif page == "Demand Forecasting":
        render_demand_forecasting(cargo_df, model, model_error)
    elif page == "Fleet Management":
        render_fleet_management(fleet_df)
    elif page == "Vehicle Optimization":
        render_vehicle_optimization(fleet_df)
    elif page == "Analytics":
        render_analytics(cargo_df, fleet_df)
    elif page == "What-If Simulation":
        render_what_if_simulation(fleet_df)


if __name__ == "__main__":
    main()

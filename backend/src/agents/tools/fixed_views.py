from __future__ import annotations

from typing import Any

import pandas as pd
from copilotkit import a2ui
from langchain_core.tools import tool

from src.agents.catalog import CATALOG_ID, SURFACE_ID
from src.processing.data import get_df

BRANCH_COMPARISON_SCHEMA: list[dict[str, Any]] = [
    {
        "id": "root",
        "component": "List",
        "children": {"path": "/branches", "componentId": "branch-card-template"},
        "direction": "horizontal",
    },
    {
        "id": "branch-card-template",
        "component": "DashboardCard",
        "title": {"path": "id"},
        "subtitle": {"path": "city"},
        "child": "card-content",
    },
    {
        "id": "card-content",
        "component": "Column",
        "children": [
            "metric-revenue",
            "metric-transactions",
            "metric-rating",
            "divider",
            "revenue-share-text",
        ],
    },
    {
        "id": "metric-revenue",
        "component": "Metric",
        "label": "Revenue",
        "value": {"path": "revenue"},
    },
    {
        "id": "metric-transactions",
        "component": "Metric",
        "label": "Transactions",
        "value": {"path": "transactions"},
    },
    {
        "id": "metric-rating",
        "component": "Metric",
        "label": "Avg Rating",
        "value": {"path": "avgRating"},
        "trend": {"path": "ratingTrend"},
        "trendValue": {"path": "ratingTrendValue"},
    },
    {"id": "divider", "component": "Divider"},
    {
        "id": "revenue-share-text",
        "component": "Text",
        "text": {"path": "revenueShareText"},
        "variant": "body",
    },
]


@tool
def display_branch_comparison() -> str:
    """Display a side-by-side comparison of the three supermarket branches
    (A in Yangon, B in Mandalay, C in Naypyitaw) as a row of cards. Each
    card shows revenue, transaction count, average rating with trend
    indicator, and revenue share. Call this tool for any request comparing
    the branches against each other (e.g. "compare the branches", "which
    branch is doing best", "branch A vs B vs C"). Do NOT call generate_a2ui
    after this — the fixed schema renders directly.
    """
    df = get_df()
    branches = _compute_branch_metrics(df)
    return a2ui.render(
        operations=[
            a2ui.create_surface(SURFACE_ID, catalog_id=CATALOG_ID),
            a2ui.update_components(SURFACE_ID, BRANCH_COMPARISON_SCHEMA),
            a2ui.update_data_model(SURFACE_ID, {"branches": branches}),
        ],
    )


def _compute_branch_metrics(df: pd.DataFrame) -> list[dict[str, Any]]:
    """Compute per-branch aggregates with formatted values for display."""
    overall_mean_rating = df["Rating"].mean()
    total_revenue = df["Total"].sum()

    branch_city = (
        df.groupby("Branch")["City"]
        .first()
        .sort_index()
    )

    grouped = df.groupby("Branch").agg(
        revenue=("Total", "sum"),
        transactions=("Total", "count"),
        avg_rating=("Rating", "mean"),
    ).sort_index()

    results = []
    for branch in grouped.index:
        row = grouped.loc[branch]
        delta = row["avg_rating"] - overall_mean_rating

        if delta > 0.05:
            trend = "up"
        elif delta < -0.05:
            trend = "down"
        else:
            trend = "neutral"

        share = row["revenue"] / total_revenue * 100

        results.append({
            "id": branch,
            "city": branch_city[branch],
            "revenue": f"${row['revenue']:,.2f}",
            "transactions": str(int(row["transactions"])),
            "avgRating": f"{row['avg_rating']:.1f}",
            "ratingTrend": trend,
            "ratingTrendValue": f"{abs(delta):.1f}",
            "revenueShareText": f"Revenue share: {share:.1f}%",
        })

    return results

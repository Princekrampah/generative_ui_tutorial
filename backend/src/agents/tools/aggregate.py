from __future__ import annotations

import json
from typing import Literal

from langchain_core.tools import tool

from src.processing.data import get_df


@tool
def get_sales_by_dimension(
    dimension: Literal[
        "Branch", "City", "Product line", "Customer type", "Gender", "Payment"
    ],
) -> str:
    """Aggregate total revenue by a categorical dimension and return the
    breakdown sorted descending by value.

    Returns a JSON array of {label, value} objects suitable for bar or pie
    charts. Use this when the user asks to compare revenue across branches,
    cities, product lines, customer types, genders, or payment methods.
    """
    df = get_df()
    grouped = (
        df.groupby(dimension)["Total"]
        .sum()
        .sort_values(ascending=False)
        .reset_index()
    )
    result = [
        {"label": row[dimension], "value": round(row["Total"], 2)}
        for _, row in grouped.iterrows()
    ]
    return json.dumps(result)


@tool
def get_sales_over_time(
    granularity: Literal["day", "week", "month"],
    metric: Literal["revenue", "transactions", "quantity"] = "revenue",
) -> str:
    """Return a time series of sales data at the requested granularity.

    Returns a JSON array of {label, value} objects ordered chronologically,
    suitable for a line chart. Use this when the user asks about trends,
    revenue over time, or time-based patterns.
    """
    df = get_df()

    if granularity == "day":
        df = df.copy()
        df["_period"] = df["Date"].dt.strftime("%Y-%m-%d")
    elif granularity == "week":
        df = df.copy()
        df["_period"] = df["Date"].dt.to_period("W").astype(str)
    else:
        df = df.copy()
        df["_period"] = df["Month"]

    agg_map = {
        "revenue": ("Total", "sum"),
        "transactions": ("Total", "count"),
        "quantity": ("Quantity", "sum"),
    }
    col, func = agg_map[metric]

    grouped = df.groupby("_period")[col].agg(func).sort_index().reset_index()
    result = [
        {"label": row["_period"], "value": round(float(row[col]), 2)}
        for _, row in grouped.iterrows()
    ]
    return json.dumps(result)

from __future__ import annotations

import json

from langchain_core.tools import tool

from src.processing.data import get_df


@tool
def get_dataset_summary() -> str:
    """Return high-level statistics about the supermarket sales dataset.

    Includes row count, date range, list of branches, cities, product lines,
    payment methods, total revenue, and mean customer rating. Use this when the
    user asks for an overview or summary of the data.
    """
    df = get_df()
    summary = {
        "row_count": len(df),
        "date_range": {
            "start": df["Date"].min().strftime("%Y-%m-%d"),
            "end": df["Date"].max().strftime("%Y-%m-%d"),
        },
        "branches": sorted(df["Branch"].unique().tolist()),
        "cities": sorted(df["City"].unique().tolist()),
        "product_lines": sorted(df["Product line"].unique().tolist()),
        "payment_methods": sorted(df["Payment"].unique().tolist()),
        "total_revenue": round(df["Total"].sum(), 2),
        "mean_rating": round(df["Rating"].mean(), 2),
    }
    return json.dumps(summary)

from __future__ import annotations

import json
from typing import Literal

from langchain_core.tools import tool

from src.processing.data import get_df


@tool
def get_top_products(
    n: int = 5,
    by: Literal["revenue", "quantity", "rating"] = "revenue",
) -> str:
    """Return the top N product lines ranked by the chosen metric.

    Returns a JSON array of {label, value} objects sorted descending,
    suitable for a bar chart. Use this when the user asks about best-selling
    or highest-rated product lines.
    """
    df = get_df()
    col_map = {"revenue": "Total", "quantity": "Quantity", "rating": "Rating"}
    col = col_map[by]
    func = "mean" if by == "rating" else "sum"

    grouped = (
        df.groupby("Product line")[col]
        .agg(func)
        .sort_values(ascending=False)
        .head(n)
        .reset_index()
    )
    result = [
        {"label": row["Product line"], "value": round(float(row[col]), 2)}
        for _, row in grouped.iterrows()
    ]
    return json.dumps(result)


@tool
def get_top_transactions(
    n: int = 10,
    by: str = "Total",
) -> str:
    """Return the top N individual transactions ranked by a numeric column.

    Returns a JSON array of row objects with Invoice ID, Branch, Product line,
    Total, and Date. Use this when the user asks for the biggest or highest
    individual sales.
    """
    df = get_df()
    top = df.nlargest(n, by)[
        ["Invoice ID", "Branch", "Product line", "Total", "Date"]
    ].copy()
    top["Date"] = top["Date"].dt.strftime("%Y-%m-%d")
    return top.to_json(orient="records")

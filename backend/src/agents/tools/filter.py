from __future__ import annotations

import pandas as pd
from langchain_core.tools import tool
from pydantic import BaseModel, Field

from src.processing.data import get_df


class FilterInput(BaseModel):
    branch: str | None = Field(None, description="Filter by branch (A, B, or C)")
    product_line: str | None = Field(None, description="Filter by product line")
    customer_type: str | None = Field(
        None, description="Filter by customer type (Member or Normal)"
    )
    min_total: float | None = Field(None, description="Minimum transaction total")
    max_total: float | None = Field(None, description="Maximum transaction total")
    limit: int = Field(20, description="Max rows to return")


@tool(args_schema=FilterInput)
def filter_transactions(
    branch: str | None = None,
    product_line: str | None = None,
    customer_type: str | None = None,
    min_total: float | None = None,
    max_total: float | None = None,
    limit: int = 20,
) -> str:
    """Filter individual transactions by branch, product line, customer type,
    and/or total amount range.

    All filters are optional — only applied when provided. Returns a JSON
    array of row objects with Invoice ID, Branch, City, Product line,
    Customer type, Total, Date, and Rating. Use this when the user wants to
    drill into specific transaction records.
    """
    df = get_df()
    mask = pd.Series(True, index=df.index)

    if branch is not None:
        mask &= df["Branch"] == branch
    if product_line is not None:
        mask &= df["Product line"] == product_line
    if customer_type is not None:
        mask &= df["Customer type"] == customer_type
    if min_total is not None:
        mask &= df["Total"] >= min_total
    if max_total is not None:
        mask &= df["Total"] <= max_total

    result = df.loc[mask].head(limit)[
        [
            "Invoice ID",
            "Branch",
            "City",
            "Product line",
            "Customer type",
            "Total",
            "Date",
            "Rating",
        ]
    ].copy()
    result["Date"] = result["Date"].dt.strftime("%Y-%m-%d")
    return result.to_json(orient="records")

from __future__ import annotations

import json
import logging

import pandas as pd
from langchain_core.tools import tool
from pydantic import BaseModel, Field

from src.processing.data import get_df

logger = logging.getLogger(__name__)

_SAFE_BUILTINS = {
    "abs": abs,
    "len": len,
    "min": min,
    "max": max,
    "sum": sum,
    "round": round,
    "sorted": sorted,
    "list": list,
    "dict": dict,
    "tuple": tuple,
    "str": str,
    "int": int,
    "float": float,
    "bool": bool,
    "True": True,
    "False": False,
    "None": None,
}

MAX_ROWS = 500


class QueryInput(BaseModel):
    code: str = Field(
        description=(
            "A pandas expression that transforms `df` and assigns the final "
            "result to `result`. The variable `df` is pre-loaded with the full "
            "supermarket sales DataFrame. `pd` (pandas) is available. "
            "The `result` must be a DataFrame, Series, scalar, list, or dict. "
            "Example: `result = df.groupby('Product line')['Total'].sum().reset_index()`"
        )
    )


@tool(args_schema=QueryInput)
def query_data(code: str) -> str:
    """Run a flexible pandas query against the supermarket sales dataset.

    Use this tool when the existing tools cannot answer the question, or when
    you need multi-dimensional grouping, cross-tabulations, computed columns,
    conditional aggregation, or any custom analysis.

    The DataFrame `df` has these columns:
      Invoice ID, Branch, City, Customer type, Gender, Product line,
      Unit price, Quantity, Tax 5%, Total, Date (datetime), Time, Payment,
      cogs, gross margin percentage, gross income, Rating

    Derived columns added at load time:
      Month (period string like "2019-01"), DayOfWeek (e.g. "Monday")

    Write pandas code that reads `df` and assigns the answer to `result`.
    Results are automatically truncated to 500 rows and serialized to JSON.
    """
    df = get_df().copy()

    namespace = {
        "__builtins__": _SAFE_BUILTINS,
        "df": df,
        "pd": pd,
    }

    try:
        exec(code, namespace)  # noqa: S102
    except Exception as e:
        logger.warning("query_data exec error: %s", e)
        return json.dumps({"error": f"{type(e).__name__}: {e}"})

    result = namespace.get("result")
    if result is None:
        return json.dumps({"error": "Code must assign to `result`."})

    return _serialize(result)


def _serialize(result) -> str:
    if isinstance(result, pd.DataFrame):
        if len(result) > MAX_ROWS:
            result = result.head(MAX_ROWS)
        for col in result.columns:
            if pd.api.types.is_datetime64_any_dtype(result[col]):
                result[col] = result[col].dt.strftime("%Y-%m-%d")
            elif hasattr(result[col].dtype, "name") and "period" in result[col].dtype.name:
                result[col] = result[col].astype(str)
        return result.to_json(orient="records")

    if isinstance(result, pd.Series):
        if len(result) > MAX_ROWS:
            result = result.head(MAX_ROWS)
        return result.reset_index().to_json(orient="records")

    if isinstance(result, (int, float)):
        return json.dumps({"value": result})

    return json.dumps(result, default=str)

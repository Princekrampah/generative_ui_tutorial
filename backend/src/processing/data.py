from __future__ import annotations

import logging

import pandas as pd

from src.models.settings import settings

logger = logging.getLogger(__name__)

_df: pd.DataFrame | None = None


def get_df() -> pd.DataFrame:
    global _df
    if _df is None:
        logger.info("Loading CSV from %s", settings.csv_path)
        df = pd.read_csv(settings.csv_path)
        df["Date"] = pd.to_datetime(df["Date"], format="%m/%d/%Y")
        df["Month"] = df["Date"].dt.to_period("M").astype(str)
        df["DayOfWeek"] = df["Date"].dt.day_name()
        _df = df
        logger.info("Loaded %d rows", len(_df))
    return _df

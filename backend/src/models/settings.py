from __future__ import annotations

from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    anthropic_api_key: str = ""
    anthropic_model: str = "claude-opus-4-6"
    csv_path: str = "data/raw/supermarket_sales.csv"

    model_config = {"env_file": ".env", "extra": "ignore"}


settings = Settings()

from __future__ import annotations

from pathlib import Path

import yaml
from langchain.agents import create_agent
from langchain_anthropic import ChatAnthropic
from langgraph.checkpoint.memory import MemorySaver

from copilotkit import CopilotKitMiddleware

from src.models.settings import settings
from src.agents.tools.summary import get_dataset_summary
from src.agents.tools.aggregate import get_sales_by_dimension, get_sales_over_time
from src.agents.tools.rank import get_top_products, get_top_transactions
from src.agents.tools.filter import filter_transactions
from src.agents.tools.fixed_views import display_branch_comparison
from src.agents.tools.query import query_data

CONFIG_DIR = Path(__file__).resolve().parent.parent.parent / "config"


def _load_system_prompt() -> str:
    prompt_file = CONFIG_DIR / "prompt_templates.yaml"
    with open(prompt_file) as f:
        templates = yaml.safe_load(f)
    return templates["system_prompt"]


ALL_TOOLS = [
    get_dataset_summary,
    get_sales_by_dimension,
    get_sales_over_time,
    get_top_products,
    get_top_transactions,
    filter_transactions,
    display_branch_comparison,
    query_data,
]


def build_graph():
    model = ChatAnthropic(model=settings.anthropic_model)
    return create_agent(
        model=model,
        tools=ALL_TOOLS,
        middleware=[CopilotKitMiddleware()],
        checkpointer=MemorySaver(),
        system_prompt=_load_system_prompt(),
    )

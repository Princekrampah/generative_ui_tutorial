from __future__ import annotations

import logging

from dotenv import find_dotenv, load_dotenv

load_dotenv(find_dotenv())

from fastapi import FastAPI

from ag_ui_langgraph import LangGraphAgent, add_langgraph_fastapi_endpoint

from src.agents.agent import build_graph

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

graph = build_graph()

agent = LangGraphAgent(
    name="supermarket-sales-agent",
    graph=graph,
    description="Supermarket sales analyst with rich visual UI",
)

app = FastAPI(title="Supermarket Sales Agent")

add_langgraph_fastapi_endpoint(app, agent, "/")

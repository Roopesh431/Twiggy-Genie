from fastapi import FastAPI
from sqlalchemy import text

from app.db import engine

app = FastAPI(
    title="Twiggy Genie API",
    version="0.1.0",
    description="Commerce API and MCP backend for Twiggy Genie.",
)


@app.get("/", tags=["system"])
def root():
    return {"name": "Twiggy Genie API", "docs": "/docs"}


@app.get("/health", tags=["system"])
def health():
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))
        return {"status": "ok", "database": "connected"}
    except Exception:
        return {"status": "error", "database": "unavailable"}

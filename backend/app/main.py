
import asyncio
from contextlib import asynccontextmanager
import logging

from fastapi import FastAPI
from sqlalchemy import text

logger = logging.getLogger(__name__)

from app import models  # noqa: F401
from app.api.auth import router as auth_router
from app.api.cart import router as cart_router
from app.api.menu import router as menu_router
from app.api.orders import router as orders_router, run_order_simulator
from app.api.restaurants import router as restaurants_router
from app.db import Base, engine
from app.mcp.server import mcp, mcp_app
from app.api.chat import router as chat_router
from app.core.config import settings
from fastapi.middleware.cors import CORSMiddleware


@asynccontextmanager
async def lifespan(app: FastAPI):
    try:
        Base.metadata.create_all(bind=engine)
    except Exception as exc:
        logger.warning("Database initialization skipped at startup: %s", exc)
    simulator_task = asyncio.create_task(run_order_simulator())

    try:
        async with mcp.session_manager.run():
            yield
    finally:
        simulator_task.cancel()
        try:
            await simulator_task
        except asyncio.CancelledError:
            pass


app = FastAPI(
    title="Twiggy Genie API",
    version="0.5.0",
    description="Commerce API and MCP backend for Twiggy Genie.",
    lifespan=lifespan,
)

cors_origins = (
    ["*"]
    if settings.allowed_origins.strip() == "*"
    else [o.strip() for o in settings.allowed_origins.split(",") if o.strip()]
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_credentials=cors_origins != ["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Existing commerce API routes
app.include_router(auth_router)
app.include_router(restaurants_router)
app.include_router(menu_router)
app.include_router(cart_router)
app.include_router(orders_router)
app.include_router(chat_router)


@app.get("/", tags=["system"])
def root():
    return {
        "name": "Twiggy Genie API",
        "docs": "/docs",
        "mcp": "/mcp",
    }


@app.get("/ping", tags=["system"])
def ping():
    """Lightweight keep-alive endpoint (no DB query)."""
    return {"status": "alive"}


@app.get("/health", tags=["system"])
def health():
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))

        return {
            "status": "ok",
            "database": "connected",
        }

    except Exception as exc:
        logger.warning("Health DB check failed: %s", exc)
        return {
            "status": "error",
            "database": "unavailable",
            "detail": f"{type(exc).__name__}: {str(exc).split('@')[-1]}",
        }

# Mount MCP after all regular API routes.
app.mount("/", mcp_app)



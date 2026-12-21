from contextlib import asynccontextmanager

from fastapi import FastAPI
from sqlalchemy import text

from app import models  # noqa: F401
from app.api.auth import router as auth_router
from app.api.cart import router as cart_router
from app.api.menu import router as menu_router
from app.api.restaurants import router as restaurants_router
from app.db import Base, engine
from app.api.orders import router as orders_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(
    title="Twiggy Genie API",
    version="0.4.0",
    description="Commerce API and MCP backend for Twiggy Genie.",
    lifespan=lifespan,
)

app.include_router(auth_router)
app.include_router(restaurants_router)
app.include_router(menu_router)
app.include_router(cart_router)
app.include_router(orders_router)


@app.get("/", tags=["system"])
def root():
    return {
        "name": "Twiggy Genie API",
        "docs": "/docs",
    }


@app.get("/health", tags=["system"])
def health():
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))

        return {
            "status": "ok",
            "database": "connected",
        }

    except Exception:
        return {
            "status": "error",
            "database": "unavailable",
        }
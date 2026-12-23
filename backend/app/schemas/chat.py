from typing import Any

from pydantic import BaseModel, Field


class ChatRequest(BaseModel):
    message: str = Field(
        min_length=1,
        max_length=4000,
        description="Message sent to Genie.",
    )


class PendingConfirmation(BaseModel):
    confirmation_id: str
    order_id: str
    restaurant: str
    total: int
    delivery_address: str
    eta_minutes: int
    expires_at: str | None = None


class ChatResponse(BaseModel):
    ok: bool
    reply: str | None = None
    error: str | None = None
    pending_confirmation: PendingConfirmation | None = None
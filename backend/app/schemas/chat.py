from typing import Any

from pydantic import BaseModel, Field


class ChatRequest(BaseModel):
    message: str = Field(
        min_length=1,
        max_length=4000,
        description="Message sent to Genie.",
    )
    conversation_id: str | None = Field(
        default=None,
        max_length=64,
        description="Optional conversation ID for multi-turn context.",
    )


class PendingConfirmation(BaseModel):
    confirmation_id: str
    order_id: str
    restaurant: str
    total: int
    delivery_address: str
    eta_minutes: int
    expires_at: str | None = None
    requires_reconfirmation: bool = False


class ToolTraceItem(BaseModel):
    name: str
    args: dict[str, Any] = Field(default_factory=dict)
    ok: bool = True
    summary: str = ""


class ChatResponse(BaseModel):
    ok: bool
    conversation_id: str | None = None
    reply: str | None = None
    error: str | None = None
    pending_confirmation: PendingConfirmation | None = None
    order_placed: dict[str, Any] | None = None
    tool_calls: list[ToolTraceItem] = Field(default_factory=list)
    options: list[str] = Field(default_factory=list)
    ask_address: bool = False
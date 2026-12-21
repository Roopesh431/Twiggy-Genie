
from pydantic import BaseModel, Field


class OrderPreviewRequest(BaseModel):
    delivery_address: str | None = Field(default=None, max_length=500)
    confirm_high_value: bool = False


class PlaceOrderRequest(BaseModel):
    confirmation_id: str = Field(min_length=36, max_length=36)


from datetime import datetime, timedelta, timezone
import uuid

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.api.deps import get_current_user
from app.db import get_db
from app.models import Cart, CartItem, Order, OrderItem, Restaurant, User
from app.schemas.orders import OrderPreviewRequest
from app.schemas.orders import OrderPreviewRequest, PlaceOrderRequest

router = APIRouter(prefix="/api/orders", tags=["orders"])

# Prototype defaults. We can make these configurable later.
DELIVERY_FEE = 40
TRAVEL_ESTIMATE_MINUTES = 25
CONFIRMATION_VALID_MINUTES = 10
HIGH_VALUE_LIMIT = 2000


@router.post("/preview")
def preview_order(
    request: OrderPreviewRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    profile = current_user.profile

    if not profile:
        raise HTTPException(400, "User profile not found")

    delivery_address = (
        request.delivery_address or profile.address or ""
    ).strip()

    if not delivery_address:
        raise HTTPException(
            400,
            "Please provide a delivery address in your profile or request.",
        )

    cart = db.scalar(
        select(Cart)
        .where(Cart.user_id == current_user.id)
        .options(
            selectinload(Cart.items).selectinload(CartItem.dish)
        )
    )

    if not cart or not cart.items:
        raise HTTPException(400, "Your cart is empty")

    restaurant = db.get(Restaurant, cart.restaurant_id)

    if not restaurant:
        raise HTTPException(404, "Restaurant not found")

    if not restaurant.is_open:
        raise HTTPException(
            400,
            "This restaurant is currently closed and cannot accept orders.",
        )

    subtotal = 0
    max_prep_minutes = 0
    order_items = []

    for cart_item in cart.items:
        dish = cart_item.dish

        if not dish or dish.restaurant_id != restaurant.id:
            raise HTTPException(400, "Invalid item found in cart")

        # Recheck dietary restrictions at preview time.
        if profile.diet == "veg" and dish.veg_type != "veg":
            raise HTTPException(400, f"{dish.name} is not vegetarian")

        if profile.diet == "jain" and not dish.jain_friendly:
            raise HTTPException(400, f"{dish.name} is not Jain-friendly")

        if profile.diet == "eggetarian" and dish.veg_type == "nonveg":
            raise HTTPException(400, f"{dish.name} is not eggetarian-friendly")

        blocked_allergens = set(profile.allergens or [])
        dish_allergens = set(dish.allergens or [])

        if blocked_allergens.intersection(dish_allergens):
            raise HTTPException(
                400,
                f"{dish.name} contains an allergen in your profile.",
            )

        item_total = dish.price * cart_item.quantity
        subtotal += item_total
        max_prep_minutes = max(max_prep_minutes, dish.prep_minutes)

        order_items.append({
            "dish_id": dish.id,
            "dish_name": dish.name,
            "unit_price": dish.price,
            "quantity": cart_item.quantity,
            "item_total": item_total,
        })

    delivery_fee = DELIVERY_FEE
    total = subtotal + delivery_fee
    eta_minutes = max_prep_minutes + TRAVEL_ESTIMATE_MINUTES

    over_budget = total > profile.default_budget
    requires_reconfirmation = total > HIGH_VALUE_LIMIT

    if requires_reconfirmation and not request.confirm_high_value:
        return {
            "status": "reconfirmation_required",
            "message": (
                "This order exceeds ₹2,000. Please explicitly confirm "
                "that you want to proceed, then preview again."
            ),
            "restaurant": restaurant.name,
            "items": order_items,
            "subtotal": subtotal,
            "delivery_fee": delivery_fee,
            "total": total,
            "budget": profile.default_budget,
            "over_budget": over_budget,
            "high_value_limit": HIGH_VALUE_LIMIT,
            "requires_reconfirmation": True,
            "confirmation_id": None,
            "eta_minutes": eta_minutes,
        }

    confirmation_id = str(uuid.uuid4())
    expires_at = datetime.now(timezone.utc) + timedelta(
        minutes=CONFIRMATION_VALID_MINUTES
    )

    order = Order(
        user_id=current_user.id,
        restaurant_id=restaurant.id,
        delivery_address=delivery_address,
        subtotal=subtotal,
        delivery_fee=delivery_fee,
        total=total,
        eta_minutes=eta_minutes,
        status="pending_confirmation",
        confirmation_id=confirmation_id,
        confirmation_expires_at=expires_at,
    )

    db.add(order)
    db.flush()

    for item in order_items:
        db.add(
            OrderItem(
                order_id=order.id,
                dish_id=item["dish_id"],
                dish_name=item["dish_name"],
                unit_price=item["unit_price"],
                quantity=item["quantity"],
                item_total=item["item_total"],
            )
        )

    db.commit()

    return {
        "status": "preview_ready",
        "message": "Review your order before placing it.",
        "order_id": order.id,
        "restaurant": restaurant.name,
        "delivery_address": delivery_address,
        "items": order_items,
        "subtotal": subtotal,
        "delivery_fee": delivery_fee,
        "total": total,
        "budget": profile.default_budget,
        "over_budget": over_budget,
        "requires_reconfirmation": requires_reconfirmation,
        "confirmation_id": confirmation_id,
        "confirmation_expires_at": expires_at,
        "eta_minutes": eta_minutes,
    }

@router.post("/place")
def place_order(
    request: PlaceOrderRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    order = db.scalar(
        select(Order)
        .where(
            Order.confirmation_id == request.confirmation_id,
            Order.user_id == current_user.id,
        )
        .options(selectinload(Order.items))
    )

    if not order:
        raise HTTPException(
            404,
            "Invalid confirmation ID or order not found.",
        )

    if order.status != "pending_confirmation":
        raise HTTPException(
            400,
            "This order has already been processed.",
        )

    if not order.confirmation_expires_at:
        raise HTTPException(400, "Confirmation expiry is missing.")

    expires_at = order.confirmation_expires_at

    # Some database drivers return timezone-naive datetimes.
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)

    if datetime.now(timezone.utc) >= expires_at:
        order.status = "expired"
        db.commit()
        raise HTTPException(
            400,
            "Confirmation has expired. Please preview your order again.",
        )

    cart = db.scalar(
        select(Cart)
        .where(Cart.user_id == current_user.id)
        .options(
            selectinload(Cart.items).selectinload(CartItem.dish)
        )
    )

    if not cart or not cart.items:
        raise HTTPException(
            400,
            "Your cart is empty. Please create a new preview.",
        )

    if cart.restaurant_id != order.restaurant_id:
        raise HTTPException(
            400,
            "Your cart has changed. Please preview your order again.",
        )

    cart_snapshot = sorted(
        (item.dish_id, item.quantity) for item in cart.items
    )
    order_snapshot = sorted(
        (item.dish_id, item.quantity) for item in order.items
    )

    if cart_snapshot != order_snapshot:
        raise HTTPException(
            400,
            "Your cart changed after preview. Please preview again.",
        )

    restaurant = db.get(Restaurant, order.restaurant_id)

    if not restaurant or not restaurant.is_open:
        raise HTTPException(
            400,
            "Restaurant is unavailable and cannot accept this order.",
        )

    order.status = "placed"

    # Clear the cart after successful placement.
    cart.items.clear()
    cart.restaurant_id = None

    db.commit()

    return {
        "status": "placed",
        "message": "Your order has been placed successfully.",
        "order_id": order.id,
        "restaurant_id": order.restaurant_id,
        "total": order.total,
        "delivery_address": order.delivery_address,
        "eta_minutes": order.eta_minutes,
        "order_status": order.status,
    }

@router.get("/{order_id}")
def track_order(
    order_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    order = db.scalar(
        select(Order)
        .where(
            Order.id == order_id,
            Order.user_id == current_user.id,
        )
        .options(selectinload(Order.items))
    )

    if not order:
        raise HTTPException(404, "Order not found")

    return {
        "order_id": order.id,
        "restaurant_id": order.restaurant_id,
        "status": order.status,
        "delivery_address": order.delivery_address,
        "items": [
            {
                "dish_id": item.dish_id,
                "dish_name": item.dish_name,
                "quantity": item.quantity,
                "item_total": item.item_total,
            }
            for item in order.items
        ],
        "subtotal": order.subtotal,
        "delivery_fee": order.delivery_fee,
        "total": order.total,
        "eta_minutes": order.eta_minutes,
        "created_at": order.created_at,
    }

@router.post("/{order_id}/cancel")
def cancel_order(
    order_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    order = db.scalar(
        select(Order).where(
            Order.id == order_id,
            Order.user_id == current_user.id,
        )
    )

    if not order:
        raise HTTPException(404, "Order not found")

    if order.status != "placed":
        raise HTTPException(
            400,
            f"Cannot cancel an order with status '{order.status}'.",
        )

    order.status = "cancelled"
    db.commit()

    return {
        "status": "cancelled",
        "message": "Your order has been cancelled.",
        "order_id": order.id,
        "order_status": order.status,
    }


from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.api.deps import get_current_user
from app.db import get_db
from app.models import Cart, CartItem, Dish, Restaurant, User
from app.schemas.cart import (
    AddCartItemRequest,
    UpdateCartItemRequest,
)


router = APIRouter(prefix="/api/cart", tags=["cart"])


def get_user_cart(db: Session, user_id: str) -> Cart | None:
    statement = (
        select(Cart)
        .where(Cart.user_id == user_id)
        .options(
            selectinload(Cart.items).selectinload(CartItem.dish)
        )
    )

    return db.scalar(statement)


def build_cart_response(cart: Cart | None) -> dict:
    if cart is None:
        return {
            "cart_id": None,
            "restaurant_id": None,
            "count": 0,
            "items": [],
            "subtotal": 0,
        }

    items = []
    subtotal = 0
    total_quantity = 0

    for item in cart.items:
        item_total = item.dish.price * item.quantity
        subtotal += item_total
        total_quantity += item.quantity

        items.append({
            "dish_id": item.dish.id,
            "name": item.dish.name,
            "price": item.dish.price,
            "quantity": item.quantity,
            "item_total": item_total,
        })

    return {
        "cart_id": cart.id,
        "restaurant_id": cart.restaurant_id,
        "count": total_quantity,
        "items": items,
        "subtotal": subtotal,
    }


def check_dietary_restrictions(
    dish: Dish,
    diet: str,
    allergens: list[str],
):
    dish_type = (dish.veg_type or "").lower()

    if diet == "veg" and dish_type != "veg":
        raise HTTPException(
            status_code=403,
            detail="This dish does not match your vegetarian profile.",
        )

    if diet == "jain" and not dish.jain_friendly:
        raise HTTPException(
            status_code=403,
            detail="This dish is not marked Jain-friendly.",
        )

    if diet == "eggetarian" and dish_type == "nonveg":
        raise HTTPException(
            status_code=403,
            detail="This dish does not match your eggetarian profile.",
        )

    blocked = {
        value.strip().lower()
        for value in (allergens or [])
    }

    dish_allergens = {
        value.strip().lower()
        for value in (dish.allergens or [])
    }

    if blocked.intersection(dish_allergens):
        raise HTTPException(
            status_code=403,
            detail="This dish contains an allergen in your profile.",
        )


@router.get("")
def view_cart(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    cart = get_user_cart(db, current_user.id)
    return build_cart_response(cart)


@router.post("/items", status_code=status.HTTP_200_OK)
def add_to_cart(
    request: AddCartItemRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    profile = current_user.profile

    if profile is None:
        raise HTTPException(400, "User profile is missing.")

    dish = db.get(Dish, request.dish_id)

    if dish is None:
        raise HTTPException(404, "Dish not found.")

    restaurant = db.get(Restaurant, dish.restaurant_id)

    if restaurant is None:
        raise HTTPException(404, "Restaurant not found.")

    if not restaurant.is_open:
        raise HTTPException(
            status_code=409,
            detail="This restaurant is currently closed.",
        )

    check_dietary_restrictions(
        dish,
        profile.diet,
        profile.allergens or [],
    )

    cart = get_user_cart(db, current_user.id)

    if cart is None:
        cart = Cart(
            user_id=current_user.id,
            restaurant_id=restaurant.id,
        )
        db.add(cart)
        db.flush()

    elif cart.restaurant_id and cart.restaurant_id != restaurant.id:
        raise HTTPException(
            status_code=409,
            detail=(
                "Your cart already contains items from another restaurant. "
                "Remove those items before switching restaurants."
            ),
        )

    else:
        cart.restaurant_id = restaurant.id

    existing_item = next(
        (
            item for item in cart.items
            if item.dish_id == dish.id
        ),
        None,
    )

    if existing_item:
        new_quantity = existing_item.quantity + request.quantity

        if new_quantity > 20:
            raise HTTPException(
                status_code=400,
                detail="Maximum quantity per dish is 20.",
            )

        existing_item.quantity = new_quantity

    else:
        cart.items.append(
            CartItem(
                dish_id=dish.id,
                quantity=request.quantity,
            )
        )

    db.commit()

    updated_cart = get_user_cart(db, current_user.id)
    return build_cart_response(updated_cart)


@router.patch("/items/{dish_id}")
def update_cart_item(
    dish_id: str,
    request: UpdateCartItemRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    cart = get_user_cart(db, current_user.id)

    if cart is None:
        raise HTTPException(404, "Cart not found.")

    item = next(
        (
            item for item in cart.items
            if item.dish_id == dish_id
        ),
        None,
    )

    if item is None:
        raise HTTPException(404, "Dish not found in cart.")

    item.quantity = request.quantity

    db.commit()

    updated_cart = get_user_cart(db, current_user.id)
    return build_cart_response(updated_cart)


@router.delete("/items/{dish_id}")
def remove_cart_item(
    dish_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    cart = get_user_cart(db, current_user.id)

    if cart is None:
        raise HTTPException(404, "Cart not found.")

    item = next(
        (
            item for item in cart.items
            if item.dish_id == dish_id
        ),
        None,
    )

    if item is None:
        raise HTTPException(404, "Dish not found in cart.")

    db.delete(item)
    db.flush()

    if not cart.items:
        cart.restaurant_id = None

    db.commit()

    updated_cart = get_user_cart(db, current_user.id)
    return build_cart_response(updated_cart)
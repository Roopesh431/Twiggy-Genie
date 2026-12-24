from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db import get_db
from app.models.catalog import Dish, Restaurant
from app.models.user import User
from app.services.catalog_service import estimate_travel_minutes
from app.services.menu_service import get_safe_menu


router = APIRouter(prefix="/api/restaurants", tags=["menu"])


@router.get("/{restaurant_id}/menu")
def get_restaurant_menu(
    restaurant_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get a restaurant menu filtered by the authenticated user's profile."""

    profile = current_user.profile

    if profile is None:
        raise HTTPException(
            status_code=400,
            detail="User profile is missing. Please update your profile.",
        )

    restaurant = db.scalar(
        select(Restaurant).where(Restaurant.id == restaurant_id)
    )

    if restaurant is None:
        raise HTTPException(
            status_code=404,
            detail="Restaurant not found.",
        )

    dishes = get_safe_menu(
        db=db,
        restaurant_id=restaurant_id,
        diet=profile.diet,
        user_allergens=profile.allergens or [],
    )

    travel_minutes = estimate_travel_minutes(restaurant)

    return {
        "restaurant": {
            "id": restaurant.id,
            "name": restaurant.name,
            "city": restaurant.city,
            "cuisine": restaurant.cuisine,
            "rating": restaurant.rating,
            "is_open": restaurant.is_open,
            "orderable": restaurant.is_open,
            "travel_minutes": travel_minutes,
        },
        "user_restrictions": {
            "diet": profile.diet,
            "excluded_allergens": profile.allergens or [],
        },
        "count": len(dishes),
        "menu": [
            {
                "id": dish.id,
                "name": dish.name,
                "veg_type": dish.veg_type,
                "jain_friendly": dish.jain_friendly,
                "spice_level": dish.spice_level,
                "allergens": dish.allergens or [],
                "price": dish.price,
                "prep_minutes": dish.prep_minutes,
                "eta_minutes": dish.prep_minutes + travel_minutes,
                "rating": dish.rating,
            }
            for dish in dishes
        ],
    }
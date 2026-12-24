
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db import get_db
from app.models import User
from app.services.catalog_service import search_restaurants

router = APIRouter(
    prefix="/api/restaurants",
    tags=["Restaurants"],
)


@router.get("/search")
def restaurant_search(
    city: str | None = None,
    cuisine: str | None = None,
    budget: int | None = Query(default=None, gt=0),
    open_only: bool = True,
    min_rating: float | None = Query(default=None, ge=0, le=5),
    max_eta: int | None = Query(default=None, gt=0),
    min_spice: int | None = Query(default=None, ge=1, le=5),
    max_spice: int | None = Query(default=None, ge=1, le=5),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    profile = current_user.profile

    if profile is None:
        raise HTTPException(
            status_code=400,
            detail="User profile not found",
        )

    search_city = city or profile.city
    search_budget = budget or profile.default_budget

    restaurants = search_restaurants(
        db=db,
        city=search_city,
        diet=profile.diet,
        allergens=profile.allergens or [],
        budget=search_budget,
        cuisine=cuisine,
        open_only=open_only,
        min_rating=min_rating,
        max_eta=max_eta,
        min_spice=min_spice,
        max_spice=max_spice,
    )

    return {
        "count": len(restaurants),
        "filters": {
            "city": search_city,
            "diet": profile.diet,
            "allergens": profile.allergens or [],
            "budget": search_budget,
            "cuisine": cuisine,
            "open_only": open_only,
            "min_rating": min_rating,
            "max_eta": max_eta,
            "min_spice": min_spice,
            "max_spice": max_spice,
        },
        "restaurants": [
            {
                "id": restaurant.id,
                "name": restaurant.name,
                "city": restaurant.city,
                "cuisine": restaurant.cuisine,
                "description": restaurant.description,
                "rating": restaurant.rating,
                "is_open": restaurant.is_open,
                "price_band": restaurant.price_band,
                "travel_minutes": travel_minutes,
                "matching_dishes": [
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
                    for dish in matching_dishes
                ],
            }
            for restaurant, matching_dishes, travel_minutes in restaurants
        ],
    }

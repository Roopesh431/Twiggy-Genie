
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
                "matching_dishes": [
                    {
                        "id": dish.id,
                        "name": dish.name,
                        "veg_type": dish.veg_type,
                        "jain_friendly": dish.jain_friendly,
                        "allergens": dish.allergens or [],
                        "price": dish.price,
                        "rating": dish.rating,
                    }
                    for dish in matching_dishes
                ],
            }
            for restaurant, matching_dishes in restaurants
        ],
    }

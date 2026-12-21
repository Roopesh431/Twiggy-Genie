
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.models.catalog import Restaurant


def search_restaurants(
    db: Session,
    city: str,
    diet: str,
    allergens: list[str],
    budget: int,
    cuisine: str | None = None,
    open_only: bool = True,
) -> list[Restaurant]:
    """
    Search restaurants using the user's profile restrictions.

    A restaurant is included only if it has at least one dish
    that satisfies the user's dietary, allergen and budget rules.
    """

    statement = (
        select(Restaurant)
        .options(selectinload(Restaurant.dishes))
        .where(Restaurant.city.ilike(city.strip()))
    )

    if open_only:
        statement = statement.where(Restaurant.is_open.is_(True))

    if cuisine:
        statement = statement.where(
            Restaurant.cuisine.ilike(f"%{cuisine.strip()}%")
        )

    restaurants = db.scalars(statement).unique().all()

    safe_restaurants = []

    for restaurant in restaurants:
        matching_dishes = []

        for dish in restaurant.dishes:
            # Dietary restrictions
            if diet == "veg" and dish.veg_type != "veg":
                continue

            if diet == "jain" and not dish.jain_friendly:
                continue

            if diet == "eggetarian" and dish.veg_type == "nonveg":
                continue

            # Allergen restrictions
            dish_allergens = {
                allergen.lower()
                for allergen in (dish.allergens or [])
            }

            restricted_allergens = {
                allergen.lower()
                for allergen in allergens
            }

            if dish_allergens.intersection(restricted_allergens):
                continue

            # Budget restriction
            if dish.price > budget:
                continue

            matching_dishes.append(dish)

        # Return only restaurants with matching dishes
        if matching_dishes:
            safe_restaurants.append((restaurant, matching_dishes))

    return safe_restaurants

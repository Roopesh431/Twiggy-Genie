from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.catalog import Dish


def get_safe_menu(
    db: Session,
    restaurant_id: str,
    diet: str,
    user_allergens: list[str],
) -> list[Dish]:
    """
    Return only dishes that satisfy the user's dietary restrictions.
    All filtering happens on the backend, not in the AI agent.
    """

    statement = (
        select(Dish)
        .where(Dish.restaurant_id == restaurant_id)
        .order_by(Dish.price.asc(), Dish.name.asc())
    )

    dishes = db.scalars(statement).all()

    blocked_allergens = {
        allergen.strip().lower()
        for allergen in (user_allergens or [])
    }

    safe_dishes = []

    for dish in dishes:
        dish_type = (dish.veg_type or "").lower()

        # Vegetarian users cannot receive egg or non-vegetarian dishes.
        if diet == "veg" and dish_type != "veg":
            continue

        # Jain users can only receive dishes marked Jain-friendly.
        if diet == "jain" and not dish.jain_friendly:
            continue

        # Eggetarian users can have vegetarian and egg dishes.
        if diet == "eggetarian" and dish_type == "nonveg":
            continue

        # Non-vegetarian users have no dish-type restriction.

        dish_allergens = {
            allergen.strip().lower()
            for allergen in (dish.allergens or [])
        }

        if blocked_allergens.intersection(dish_allergens):
            continue

        safe_dishes.append(dish)

    return safe_dishes
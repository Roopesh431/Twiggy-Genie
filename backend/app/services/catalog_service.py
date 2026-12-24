
import math
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.models.catalog import Restaurant

CITY_CENTERS: dict[str, tuple[float, float]] = {
    "bengaluru": (12.9716, 77.5946),
    "mumbai": (19.0760, 72.8777),
    "delhi": (28.6139, 77.2090),
    "hyderabad": (17.3850, 78.4867),
    "chennai": (13.0827, 80.2707),
    "pune": (18.5204, 73.8567),
}


def estimate_travel_minutes(restaurant: Restaurant) -> int:
    """Estimate travel minutes from restaurant coordinates to the city center."""
    center = CITY_CENTERS.get((restaurant.city or "").strip().lower())
    if not center or restaurant.lat is None or restaurant.lng is None:
        return 18

    lat1, lon1 = math.radians(restaurant.lat), math.radians(restaurant.lng)
    lat2, lon2 = math.radians(center[0]), math.radians(center[1])
    dlat = lat2 - lat1
    dlon = lon2 - lon1
    a = (
        math.sin(dlat / 2) ** 2
        + math.cos(lat1) * math.cos(lat2) * math.sin(dlon / 2) ** 2
    )
    distance_km = 2 * 6371 * math.asin(math.sqrt(a))
    # Cap travel time between 10 and 35 minutes for realistic intra-city delivery
    return max(10, min(35, round(10 + distance_km * 1.8)))


def search_restaurants(
    db: Session,
    city: str,
    diet: str,
    allergens: list[str],
    budget: int,
    cuisine: str | None = None,
    open_only: bool = True,
    min_rating: float | None = None,
    max_eta: int | None = None,
    min_spice: int | None = None,
    max_spice: int | None = None,
) -> list[tuple[Restaurant, list, int]]:
    """
    Search restaurants using the user's profile restrictions.

    A restaurant is included only if it has at least one dish
    that satisfies the user's dietary, allergen, budget, ETA, and spice rules.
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

    if min_rating is not None:
        statement = statement.where(Restaurant.rating >= min_rating)

    restaurants = db.scalars(statement).unique().all()

    safe_restaurants = []
    restricted_allergens = {
        allergen.strip().lower()
        for allergen in (allergens or [])
    }

    for restaurant in restaurants:
        travel_minutes = estimate_travel_minutes(restaurant)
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
                allergen.strip().lower()
                for allergen in (dish.allergens or [])
            }

            if dish_allergens.intersection(restricted_allergens):
                continue

            # Budget restriction
            if dish.price > budget:
                continue

            # Spice filters
            if min_spice is not None and dish.spice_level < min_spice:
                continue
            if max_spice is not None and dish.spice_level > max_spice:
                continue

            # Delivery ETA = prep_minutes + distance-based travel
            eta_minutes = dish.prep_minutes + travel_minutes
            if max_eta is not None and eta_minutes > max_eta:
                continue

            matching_dishes.append(dish)

        # Return only restaurants with matching dishes
        if matching_dishes:
            safe_restaurants.append((restaurant, matching_dishes, travel_minutes))

    return safe_restaurants

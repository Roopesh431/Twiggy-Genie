
import json
from pathlib import Path

from sqlalchemy import func, select
from sqlalchemy.dialects.postgresql import insert

from app.db import Base, SessionLocal, engine
from app.models import Dish, Restaurant


ROOT = Path(__file__).resolve().parents[2]
DATA_DIR = ROOT / "data"

BATCH_SIZE = 500


def load_json(filename: str):
    file_path = DATA_DIR / filename

    with file_path.open("r", encoding="utf-8") as file:
        return json.load(file)


def bulk_upsert(db, model, records):
    if not records:
        return

    table = model.__table__
    update_columns = [
        column.name
        for column in table.columns
        if column.name != "id"
    ]

    for start in range(0, len(records), BATCH_SIZE):
        batch = records[start:start + BATCH_SIZE]

        statement = insert(model).values(batch)

        statement = statement.on_conflict_do_update(
            index_elements=["id"],
            set_={
                column: getattr(statement.excluded, column)
                for column in update_columns
            },
        )

        db.execute(statement)


def seed_catalog():
    restaurants = load_json("restaurants.json")
    dishes = load_json("dishes.json")

    print("Creating database tables...")
    Base.metadata.create_all(bind=engine)

    print(f"Importing {len(restaurants)} restaurants...")

    with SessionLocal() as db:
        try:
            bulk_upsert(db, Restaurant, restaurants)
            db.commit()

            print("Restaurants imported successfully.")

            print(f"Importing {len(dishes)} dishes...")

            bulk_upsert(db, Dish, dishes)
            db.commit()

            restaurant_count = db.scalar(
                select(func.count()).select_from(Restaurant)
            )

            dish_count = db.scalar(
                select(func.count()).select_from(Dish)
            )

            print("\nImport completed successfully!")
            print(f"Restaurants: {restaurant_count}")
            print(f"Dishes: {dish_count}")

        except Exception:
            db.rollback()
            raise


if __name__ == "__main__":
    seed_catalog()

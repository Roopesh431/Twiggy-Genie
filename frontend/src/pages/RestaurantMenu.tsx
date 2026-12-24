
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Clock, Star, ShoppingCart } from "lucide-react";
import { restaurantApi } from "../api/restaurants";
import api from "../api/client";
import type { RestaurantMenuResponse, Dish } from "../api/restaurants";

export default function RestaurantMenu() {
  const { restaurantId } = useParams<{ restaurantId: string }>();
  const navigate = useNavigate();

  const [data, setData] = useState<RestaurantMenuResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [addingDish, setAddingDish] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const loadMenu = async () => {
      if (!restaurantId) {
        setError("Restaurant not found.");
        setLoading(false);
        return;
      }

      try {
        const response = await restaurantApi.getMenu(restaurantId);
        setData(response.data);
      } catch (err) {
        console.error("Menu loading failed:", err);
        setError("Unable to load this menu. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    loadMenu();
  }, [restaurantId]);

  const addToCart = async (dish: Dish) => {
    try {
      setAddingDish(dish.id);
      setMessage("");

      await api.post("/api/cart/items", {
        dish_id: dish.id,
        quantity: 1,
      });

      setMessage(`${dish.name} added to your cart!`);
    } catch (err: any) {
      const detail = err.response?.data?.detail;
      setMessage(
        typeof detail === "string"
          ? detail
          : "Could not add this dish. Please try again."
      );
    } finally {
      setAddingDish(null);
    }
  };

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center text-gray-500">
        Loading menu...
      </main>
    );
  }

  if (error || !data) {
    return (
      <main className="min-h-screen bg-gray-50 p-8 text-center">
        <p className="text-red-600">{error || "Menu unavailable."}</p>
        <button
          onClick={() => navigate("/restaurants")}
          className="mt-4 font-semibold text-orange-600"
        >
          Back to restaurants
        </button>
      </main>
    );
  }

  const { restaurant, menu } = data;

  return (
    <main className="min-h-screen bg-gray-50 px-5 py-8 md:px-10">
      <div className="mx-auto max-w-6xl">
        <button
          onClick={() => navigate("/restaurants")}
          className="mb-6 flex items-center gap-2 font-medium text-gray-600 hover:text-orange-600"
        >
          <ArrowLeft size={18} />
          Back to restaurants
        </button>

        <section className="mb-8 rounded-2xl bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="mb-2 text-sm font-semibold text-orange-600">
                {restaurant.cuisine}
              </p>
              <h1 className="text-3xl font-bold text-gray-900">
                {restaurant.name}
              </h1>
              <p className="mt-2 text-gray-500">{restaurant.description}</p>
              <p className="mt-2 text-sm text-gray-500">{restaurant.city}</p>
            </div>

            <div className="flex items-center gap-2 rounded-xl bg-yellow-50 px-4 py-3">
              <Star size={18} className="fill-yellow-400 text-yellow-400" />
              <span className="font-bold">{restaurant.rating}</span>
            </div>
          </div>
        </section>

        <div className="mb-5 flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Our Menu</h2>
            <p className="mt-1 text-sm text-gray-500">
              {menu.length} dishes available
            </p>
          </div>

          <button
            onClick={() => navigate("/cart")}
            className="flex items-center gap-2 rounded-xl bg-gray-900 px-4 py-3 font-semibold text-white hover:bg-gray-700"
          >
            <ShoppingCart size={18} />
            View Cart
          </button>
        </div>

        {message && (
          <div className="mb-5 rounded-xl bg-orange-50 p-4 text-sm font-medium text-orange-800">
            {message}
          </div>
        )}

        {menu.length === 0 ? (
          <div className="rounded-xl bg-white p-10 text-center text-gray-500">
            No matching dishes are currently available.
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {menu.map((dish) => (
              <article
                key={dish.id}
                className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-bold text-gray-900">
                      {dish.name}
                    </h3>

                    <div className="mt-2 flex flex-wrap gap-2">
                      <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-700">
                        {dish.veg_type}
                      </span>

                      {dish.jain_friendly && (
                        <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                          Jain friendly
                        </span>
                      )}
                    </div>
                  </div>

                  <span className="text-lg font-bold text-orange-600">
                    ₹{dish.price}
                  </span>
                </div>

                <div className="mt-4 flex flex-wrap gap-4 text-sm text-gray-500">
                  <span className="flex items-center gap-1">
                    <Star size={15} className="text-yellow-500" />
                    {dish.rating}
                  </span>

                  <span className="flex items-center gap-1">
                    <Clock size={15} />
                    {dish.prep_minutes} min
                  </span>

                  <span>Spice: {dish.spice_level}</span>
                </div>

                <p className="mt-3 text-sm text-gray-500">
                  Allergens:{" "}
                  {dish.allergens.length > 0
                    ? dish.allergens.join(", ")
                    : "None listed"}
                </p>

                <button
                  onClick={() => addToCart(dish)}
                  disabled={addingDish !== null}
                  className="mt-5 w-full rounded-xl bg-orange-600 px-4 py-3 font-semibold text-white hover:bg-orange-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {addingDish === dish.id ? "Adding..." : "Add to Cart"}
                </button>
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}

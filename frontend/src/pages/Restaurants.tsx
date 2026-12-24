import { useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { Search, MapPin, Star, Utensils, RefreshCw } from "lucide-react";
import Navbar from "../components/Navbar";
import { restaurantApi } from "../api/restaurants";
import type { Restaurant } from "../api/restaurants";

export default function Restaurants() {
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [city, setCity] = useState("");
  const [cuisine, setCuisine] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const loadRestaurants = async () => {
    try {
      setLoading(true);
      setError("");

      const params: { city?: string; cuisine?: string } = {};
      if (city.trim()) params.city = city.trim();
      if (cuisine.trim()) params.cuisine = cuisine.trim();

      const response = await restaurantApi.search(params);
      setRestaurants(response.data.restaurants);
    } catch (err) {
      console.error("Restaurant search failed:", err);
      setError("Unable to load restaurants. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRestaurants();
  }, []);

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="animate-fade-up px-5 py-8 md:px-10">
        <div className="mx-auto max-w-6xl">
        <header className="mb-8">
          <p className="mb-2 text-sm font-semibold uppercase tracking-wider text-orange-600">
            Discover your next meal
          </p>
          <h1 className="text-3xl font-bold text-gray-900 md:text-4xl">
            Restaurants near you
          </h1>
          <p className="mt-2 text-gray-500">
            Explore restaurants and find something delicious.
          </p>
        </header>

        <section className="mb-8 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
          <div className="grid gap-3 md:grid-cols-[1fr_1fr_auto]">
            <label className="flex items-center gap-2 rounded-xl border border-gray-200 px-3">
              <MapPin size={18} className="text-gray-400" />
              <input
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="City, e.g. Bengaluru"
                className="w-full py-3 outline-none"
              />
            </label>

            <label className="flex items-center gap-2 rounded-xl border border-gray-200 px-3">
              <Utensils size={18} className="text-gray-400" />
              <input
                value={cuisine}
                onChange={(e) => setCuisine(e.target.value)}
                placeholder="Cuisine, e.g. South Indian"
                className="w-full py-3 outline-none"
              />
            </label>

            <button
              onClick={loadRestaurants}
              disabled={loading}
              className="flex items-center justify-center gap-2 rounded-xl bg-orange-600 px-6 py-3 font-semibold text-white hover:bg-orange-700 disabled:opacity-60"
            >
              <Search size={18} />
              Search
            </button>
          </div>
        </section>

        {loading ? (
          <div className="py-20 text-center text-gray-500">
            Loading restaurants...
          </div>
        ) : error ? (
          <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center">
            <p className="text-red-700">{error}</p>
            <button
              onClick={loadRestaurants}
              className="mt-4 inline-flex items-center gap-2 font-semibold text-red-700"
            >
              <RefreshCw size={16} />
              Try again
            </button>
          </div>
        ) : restaurants.length === 0 ? (
          <div className="rounded-xl border border-gray-200 bg-white p-12 text-center">
            <Utensils className="mx-auto mb-3 text-gray-400" size={32} />
            <h2 className="font-semibold text-gray-800">
              No restaurants found
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Try another city or cuisine.
            </p>
          </div>
        ) : (
          <>
            <p className="mb-4 text-sm text-gray-500">
              {restaurants.length} restaurants found
            </p>

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {restaurants.map((restaurant) => (
                <article
                    key={restaurant.id}
                    onClick={() => navigate(`/restaurants/${restaurant.id}`)}
                    className="cursor-pointer rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
                  >
                  <div className="mb-4 flex items-start justify-between gap-3">
                    <div>
                      <h2 className="text-lg font-bold text-gray-900">
                        {restaurant.name}
                      </h2>
                      <p className="mt-1 text-sm text-gray-500">
                        {restaurant.cuisine}
                      </p>
                    </div>

                    <span
                      className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${
                        restaurant.is_open
                          ? "bg-green-100 text-green-700"
                          : "bg-gray-100 text-gray-600"
                      }`}
                    >
                      {restaurant.is_open ? "Open" : "Closed"}
                    </span>
                  </div>

                  <p className="mb-4 line-clamp-2 text-sm text-gray-600">
                    {restaurant.description}
                  </p>

                  <div className="flex items-center justify-between border-t border-gray-100 pt-4 text-sm">
                    <span className="flex items-center gap-1 font-semibold text-gray-700">
                      <Star size={16} className="fill-yellow-400 text-yellow-400" />
                      {restaurant.rating}
                    </span>
                    <span className="font-medium text-gray-600">
                     {typeof restaurant.price_band === "number"
                       ? "₹".repeat(restaurant.price_band)
                         : restaurant.price_band}
                    </span>
                    <span className="text-gray-500">
                      {restaurant.matching_dishes.length} dishes
                    </span>
                  </div>
                </article>
              ))}
            </div>
          </>
        )}
        </div>
      </main>
    </div>
  );
}


import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Minus, Plus, Trash2, ShoppingBag } from "lucide-react";
import { cartApi } from "../api/cart";
import type { Cart } from "../api/cart";

export default function CartPage() {
  const navigate = useNavigate();
  const [cart, setCart] = useState<Cart | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const loadCart = async () => {
    try {
      setLoading(true);
      const response = await cartApi.getCart();
      setCart(response.data);
      setError("");
    } catch {
      setError("Unable to load your cart.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCart();
  }, []);

  const updateQuantity = async (dishId: string, quantity: number) => {
    try {
      setBusy(true);
      const response = await cartApi.updateItem(dishId, quantity);
      setCart(response.data);
    } catch {
      setError("Could not update quantity.");
    } finally {
      setBusy(false);
    }
  };

  const removeItem = async (dishId: string) => {
    try {
      setBusy(true);
      const response = await cartApi.removeItem(dishId);
      setCart(response.data);
    } catch {
      setError("Could not remove this item.");
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return <div className="p-10 text-center">Loading your cart...</div>;
  }

  return (
    <main className="min-h-screen bg-gray-50 px-5 py-8 md:px-10">
      <div className="mx-auto max-w-4xl">
        <button
          onClick={() => navigate("/restaurants")}
          className="mb-6 flex items-center gap-2 text-gray-600 hover:text-orange-600"
        >
          <ArrowLeft size={18} /> Continue shopping
        </button>

        <h1 className="mb-2 text-3xl font-bold text-gray-900">Your Cart</h1>
        <p className="mb-8 text-gray-500">
          {cart?.count ?? 0} items in your cart
        </p>

        {error && (
          <p className="mb-4 rounded-lg bg-red-50 p-3 text-red-700">{error}</p>
        )}

        {!cart || cart.items.length === 0 ? (
          <div className="rounded-2xl bg-white p-12 text-center shadow-sm">
            <ShoppingBag className="mx-auto mb-4 text-gray-400" size={42} />
            <h2 className="text-xl font-semibold">Your cart is empty</h2>
            <p className="mt-2 text-gray-500">Find something delicious!</p>
            <button
              onClick={() => navigate("/restaurants")}
              className="mt-5 rounded-xl bg-orange-600 px-6 py-3 font-semibold text-white"
            >
              Explore Restaurants
            </button>
          </div>
        ) : (
          <div className="space-y-5">
            <section className="rounded-2xl bg-white p-5 shadow-sm">
              {cart.items.map((item) => (
                <div
                  key={item.dish_id}
                  className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-100 py-5 last:border-0"
                >
                  <div className="min-w-0 flex-1">
                    <h3 className="font-semibold text-gray-900">{item.name}</h3>
                    <p className="mt-1 text-sm text-gray-500">
                      ₹{item.price} each
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <button
                      disabled={busy || item.quantity <= 1}
                      onClick={() =>
                        updateQuantity(item.dish_id, item.quantity - 1)
                      }
                      className="rounded-lg border p-2 disabled:opacity-40"
                      aria-label="Decrease quantity"
                    >
                      <Minus size={16} />
                    </button>

                    <span className="w-5 text-center font-semibold">
                      {item.quantity}
                    </span>

                    <button
                      disabled={busy || item.quantity >= 20}
                      onClick={() =>
                        updateQuantity(item.dish_id, item.quantity + 1)
                      }
                      className="rounded-lg border p-2 disabled:opacity-40"
                      aria-label="Increase quantity"
                    >
                      <Plus size={16} />
                    </button>
                  </div>

                  <div className="w-24 text-right font-bold">
                    ₹{item.item_total}
                  </div>

                  <button
                    disabled={busy}
                    onClick={() => removeItem(item.dish_id)}
                    className="rounded-lg p-2 text-red-500 hover:bg-red-50"
                    aria-label={`Remove ${item.name}`}
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              ))}
            </section>

            <section className="rounded-2xl bg-white p-6 shadow-sm">
              <div className="flex justify-between text-lg font-bold">
                <span>Subtotal</span>
                <span>₹{cart.subtotal}</span>
              </div>
              <p className="mt-2 text-sm text-gray-500">
                Delivery fee will be calculated at checkout.
              </p>

              <button
                onClick={() => navigate("/checkout")}
                disabled={busy || cart.items.length === 0}
                className="mt-6 w-full rounded-xl bg-orange-600 px-5 py-4 font-semibold text-white hover:bg-orange-700 disabled:opacity-50"
              >
                Proceed to Checkout
              </button>
            </section>
          </div>
        )}
      </div>
    </main>
  );
}

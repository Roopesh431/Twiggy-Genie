import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ordersApi, type OrderPreviewResponse } from "../api/orders";

export default function Checkout() {
  const navigate = useNavigate();

  const [address, setAddress] = useState("");
  const [preview, setPreview] = useState<OrderPreviewResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [highValueRequired, setHighValueRequired] = useState(false);
  const [placed, setPlaced] = useState(false);
  const [error, setError] = useState("");

  const getErrorMessage = (err: unknown) => {
    const response = (err as {
      response?: { data?: { detail?: string } };
    })?.response?.data;

    return response?.detail || "Something went wrong. Please try again.";
  };

  const createPreview = async (confirmHighValue = false) => {
    if (!address.trim()) {
      setError("Please enter your delivery address.");
      return;
    }

    setLoading(true);
    setError("");
    setPreview(null);
    setHighValueRequired(false);

    try {
      const response = await ordersApi.preview({
        delivery_address: address.trim(),
        confirm_high_value: confirmHighValue,
      });

      setPreview(response.data);
    } catch (err) {
      const message = getErrorMessage(err);
      setError(message);

      if (
        !confirmHighValue &&
        (message.toLowerCase().includes("2000") ||
          message.toLowerCase().includes("high value"))
      ) {
        setHighValueRequired(true);
      }
    } finally {
      setLoading(false);
    }
  };

  const placeOrder = async () => {
    if (!preview?.confirmation_id) return;

    setPlacing(true);
    setError("");

    try {
      await ordersApi.place({
        confirmation_id: preview.confirmation_id,
      });

      setPlaced(true);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setPlacing(false);
    }
  };

  if (placed && preview) {
    return (
      <main className="min-h-screen bg-gray-50 px-4 py-12">
        <div className="mx-auto max-w-xl rounded-2xl bg-white p-8 text-center shadow-sm">
          <div className="mb-4 text-5xl">🎉</div>
          <h1 className="text-2xl font-bold text-gray-900">
            Order placed successfully!
          </h1>
          <p className="mt-3 text-gray-600">
            Your order has been confirmed.
          </p>
          <div className="mt-6 rounded-xl bg-gray-50 p-4 text-left">
            <p className="text-sm text-gray-500">Order ID</p>
            <p className="break-all font-semibold">{preview.order_id}</p>
            <p className="mt-3 text-sm text-gray-500">Total paid</p>
            <p className="text-xl font-bold">₹{preview.total}</p>
            <p className="mt-3 text-sm text-gray-500">Estimated delivery</p>
            <p className="font-semibold">{preview.eta_minutes} minutes</p>
          </div>
          <button
            onClick={() => navigate(`/orders/${preview.order_id}`)}
            className="mt-6 w-full rounded-lg bg-orange-600 px-5 py-3 font-semibold text-white hover:bg-orange-700"
            >
              Track My Order
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-8">
      <div className="mx-auto max-w-2xl">
        <button
          onClick={() => navigate("/cart")}
          className="mb-5 text-sm font-medium text-orange-600 hover:underline"
        >
          ← Back to Cart
        </button>

        <h1 className="text-3xl font-bold text-gray-900">Checkout</h1>
        <p className="mt-2 text-gray-600">
          Confirm your delivery details and review your order.
        </p>

        <section className="mt-6 rounded-2xl bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold">Delivery address</h2>
          <textarea
            value={address}
            onChange={(event) => setAddress(event.target.value)}
            placeholder="Enter your complete delivery address"
            rows={3}
            className="mt-3 w-full rounded-lg border border-gray-300 p-3 outline-none focus:border-orange-500"
          />

          <button
            onClick={() => createPreview(false)}
            disabled={loading || !address.trim()}
            className="mt-4 w-full rounded-lg bg-orange-600 px-5 py-3 font-semibold text-white hover:bg-orange-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "Preparing preview..." : "Preview Order"}
          </button>

          {highValueRequired && (
            <div className="mt-4 rounded-lg border border-amber-300 bg-amber-50 p-4">
              <p className="font-semibold text-amber-900">
                This order exceeds ₹2,000.
              </p>
              <p className="mt-1 text-sm text-amber-800">
                Please confirm that you want to continue to the order preview.
              </p>
              <button
                onClick={() => createPreview(true)}
                disabled={loading}
                className="mt-3 rounded-lg bg-amber-600 px-4 py-2 font-semibold text-white disabled:opacity-50"
              >
                {loading ? "Please wait..." : "Continue with high-value order"}
              </button>
            </div>
          )}
        </section>

        {error && (
          <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
            {error}
          </p>
        )}

        {preview && (
          <section className="mt-6 rounded-2xl bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold">Order summary</h2>

            <div className="mt-4 space-y-3 text-gray-600">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span>₹{preview.subtotal}</span>
              </div>
              <div className="flex justify-between">
                <span>Delivery fee</span>
                <span>₹{preview.delivery_fee}</span>
              </div>
              <div className="flex justify-between border-t pt-3 text-lg font-bold text-gray-900">
                <span>Total</span>
                <span>₹{preview.total}</span>
              </div>
              <div className="flex justify-between">
                <span>Estimated delivery</span>
                <span>{preview.eta_minutes} minutes</span>
              </div>
            </div>

            {preview.over_budget && (
              <p className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
                This order is above your saved budget. You can still continue,
                but please review the total carefully.
              </p>
            )}

            <p className="mt-4 text-sm text-gray-500">
              By selecting Place Order, you confirm this purchase.
            </p>

            <button
              onClick={placeOrder}
              disabled={placing}
              className="mt-4 w-full rounded-lg bg-green-600 px-5 py-3 font-semibold text-white hover:bg-green-700 disabled:opacity-50"
            >
              {placing ? "Placing order..." : `Place Order · ₹${preview.total}`}
            </button>
          </section>
        )}
      </div>
    </main>
  );
}
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ordersApi } from "../api/orders";

interface OrderDetails {
  order_id: string;
  restaurant_id: string;
  status: string;
  delivery_address: string;
  subtotal: number;
  delivery_fee: number;
  total: number;
  eta_minutes: number;
  created_at: string;
  items: {
    dish_name: string;
    unit_price: number;
    quantity: number;
    item_total: number;
  }[];
}

export default function OrderTracking() {
  const { orderId } = useParams<{ orderId: string }>();
  const [order, setOrder] = useState<OrderDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!orderId) {
      setError("Order ID is missing.");
      setLoading(false);
      return;
    }

    ordersApi.track(orderId)
      .then((response) => setOrder(response.data as OrderDetails))
      .catch((err) => {
        setError(
          err.response?.data?.detail || "Unable to load this order."
        );
      })
      .finally(() => setLoading(false));
  }, [orderId]);

  if (loading) {
    return <main className="p-10 text-center">Loading your order...</main>;
  }

  if (error || !order) {
    return (
      <main className="mx-auto max-w-xl p-8 text-center">
        <p className="text-red-600">{error || "Order not found."}</p>
        <Link to="/" className="mt-4 inline-block text-orange-600">
          Back to Home
        </Link>
      </main>
    );
  }

  const status = order.status.replaceAll("_", " ");

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-10">
      <div className="mx-auto max-w-2xl">
        <Link to="/" className="text-sm font-medium text-orange-600">
          ← Home
        </Link>

        <section className="mt-5 rounded-2xl bg-white p-6 shadow-sm">
          <div className="text-4xl">🎉</div>
          <h1 className="mt-3 text-2xl font-bold text-gray-900">
            Your order is confirmed
          </h1>
          <p className="mt-2 text-gray-600">
            Order ID: <span className="break-all font-medium">{order.order_id}</span>
          </p>

          <div className="mt-6 rounded-xl bg-orange-50 p-4">
            <p className="text-sm capitalize text-gray-600">Order status</p>
            <p className="mt-1 text-xl font-bold capitalize text-orange-700">
              {status}
            </p>
            <p className="mt-2 text-sm text-gray-700">
              Estimated delivery: {order.eta_minutes} minutes
            </p>
          </div>

          <h2 className="mt-6 font-semibold">Items</h2>
          <div className="mt-3 divide-y">
            {order.items?.map((item, index) => (
              <div key={`${item.dish_name}-${index}`} className="flex justify-between py-3">
                <div>
                  <p className="font-medium">{item.dish_name}</p>
                  <p className="text-sm text-gray-500">
                    ₹{item.unit_price} × {item.quantity}
                  </p>
                </div>
                <p className="font-medium">₹{item.item_total}</p>
              </div>
            ))}
          </div>

          <div className="mt-4 space-y-2 border-t pt-4 text-gray-600">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span>₹{order.subtotal}</span>
            </div>
            <div className="flex justify-between">
              <span>Delivery fee</span>
              <span>₹{order.delivery_fee}</span>
            </div>
            <div className="flex justify-between text-lg font-bold text-gray-900">
              <span>Total</span>
              <span>₹{order.total}</span>
            </div>
          </div>

          <div className="mt-5 rounded-lg bg-gray-50 p-4">
            <p className="text-sm font-semibold">Delivery address</p>
            <p className="mt-1 text-sm text-gray-600">{order.delivery_address}</p>
          </div>
        </section>
      </div>
    </main>
  );
}
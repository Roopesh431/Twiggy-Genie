import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Navbar from "../components/Navbar";
import { OrderStageAnimation } from "../components/DeliveryAnimations";
import { ordersApi, streamOrderStatus } from "../api/orders";

const ORDER_STEPS = [
  { key: "placed", label: "Placed" },
  { key: "accepted", label: "Accepted" },
  { key: "preparing", label: "Preparing" },
  { key: "out_for_delivery", label: "Out for delivery" },
  { key: "delivered", label: "Delivered" },
];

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

  useEffect(() => {
    if (!orderId) return;
    const controller = new AbortController();
    streamOrderStatus(
      orderId,
      (update) => {
        setOrder((prev) =>
          prev ? { ...prev, status: update.status, eta_minutes: update.eta_minutes } : prev
        );
      },
      controller.signal
    ).catch(() => {});
    return () => controller.abort();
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
  const currentStep = Math.max(
    0,
    ORDER_STEPS.findIndex((s) => s.key === order.status)
  );

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="mx-auto max-w-2xl px-4 py-8">
        <Link to="/" className="text-sm font-semibold text-orange-600 hover:underline">
          ← Back to Genie AI
        </Link>

        <section className="glass-panel animate-fade-up mt-4 rounded-3xl border border-orange-100/80 p-6 shadow-xl shadow-orange-500/5">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-slate-900">
                Live Order Tracking
              </h1>
              <p className="mt-1 text-xs text-slate-500">
                Order ID: <span className="font-mono font-medium">{order.order_id}</span>
              </p>
            </div>
            <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold uppercase text-emerald-800">
              {status}
            </span>
          </div>

          <div className="mt-6 rounded-2xl bg-gradient-to-br from-orange-50 to-amber-50/70 p-4">
            <div className="flex justify-center pb-2">
              <OrderStageAnimation status={order.status} className="h-24 w-40" />
            </div>
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-orange-700">
                Estimated Delivery
              </p>
              <p className="text-sm font-bold text-slate-900">
                {order.eta_minutes} mins
              </p>
            </div>
            <div className="mt-4 grid grid-cols-5 gap-2">
              {ORDER_STEPS.map((step, idx) => {
                const done = idx <= currentStep;
                return (
                  <div key={step.key} className="flex flex-col items-center text-center">
                    <div
                      className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold transition-all duration-500 ${
                        done
                          ? "bg-emerald-500 text-white shadow-sm shadow-emerald-500/30"
                          : "bg-white text-slate-400"
                      }`}
                    >
                      {done ? "✓" : idx + 1}
                    </div>
                    <span
                      className={`mt-1.5 text-[11px] font-semibold ${
                        done ? "text-slate-900" : "text-slate-400"
                      }`}
                    >
                      {step.label}
                    </span>
                  </div>
                );
              })}
            </div>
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
      </main>
    </div>
  );
}
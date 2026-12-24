import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Home,
  Briefcase,
  MapPin,
  Clock,
  CheckCircle2,
  AlertTriangle,
  ArrowLeft,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import Navbar from "../components/Navbar";
import { DeliveryScooterAnimation } from "../components/DeliveryAnimations";
import { useAuth } from "../context/AuthContext";
import { cartApi, type Cart } from "../api/cart";
import { ordersApi, type OrderPreviewResponse } from "../api/orders";
import {
  parseSavedAddresses,
  upsertSavedAddress,
  type AddressLabel,
} from "../utils/addressStore";

export default function Checkout() {
  const navigate = useNavigate();
  const { user, updateProfile } = useAuth();

  const savedMap = parseSavedAddresses(user?.profile.address);
  const savedEntries = (["Home", "Office", "Others"] as AddressLabel[])
    .filter((lbl) => Boolean(savedMap[lbl]))
    .map((lbl) => ({ label: lbl, value: savedMap[lbl]! }));

  const [selectedChoice, setSelectedChoice] = useState<string>(
    savedEntries[0]?.label || "NEW"
  );
  const [newLabel, setNewLabel] = useState<AddressLabel>("Home");
  const [otherAddress, setOtherAddress] = useState("");
  const [saveNewAddress, setSaveNewAddress] = useState(true);

  const [cart, setCart] = useState<Cart | null>(null);
  const [preview, setPreview] = useState<OrderPreviewResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [highValueRequired, setHighValueRequired] = useState(false);
  const [placedOrderId, setPlacedOrderId] = useState<string | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    cartApi
      .getCart()
      .then((res) => setCart(res.data))
      .catch(() => {});
  }, []);

  const activeAddress =
    selectedChoice === "NEW"
      ? otherAddress.trim()
      : (savedMap[selectedChoice as AddressLabel] || "").trim();

  const getErrorMessage = (err: unknown) => {
    const response = (
      err as {
        response?: { data?: { detail?: string } };
      }
    )?.response?.data;
    return response?.detail || "Something went wrong. Please try again.";
  };

  const createPreview = async (confirmHighValue = false) => {
    if (!activeAddress) {
      setError("Please select a saved address or enter a new delivery address.");
      return;
    }

    setLoading(true);
    setError("");
    setHighValueRequired(false);

    try {
      if (selectedChoice === "NEW" && saveNewAddress && otherAddress.trim()) {
        const updatedMarkdown = upsertSavedAddress(
          user?.profile.address,
          newLabel,
          otherAddress.trim()
        );
        await updateProfile({ address: updatedMarkdown }).catch(() => {});
      }

      const response = await ordersApi.preview({
        delivery_address: activeAddress,
        confirm_high_value: confirmHighValue,
      });

      const data = response.data;
      if (data.status === "reconfirmation_required") {
        setHighValueRequired(true);
        setPreview(null);
      } else {
        setPreview(data);
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const placeOrder = async () => {
    if (!preview?.confirmation_id) return;

    setPlacing(true);
    setError("");

    try {
      const res = await ordersApi.place({
        confirmation_id: preview.confirmation_id,
      });
      setPlacedOrderId(res.data.order_id || preview.order_id);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setPlacing(false);
    }
  };

  if (placedOrderId && preview) {
    return (
      <div className="min-h-screen">
        <Navbar />
        <main className="px-4 py-12">
          <div className="glass-panel animate-scale-in mx-auto max-w-xl rounded-3xl border border-emerald-200/80 p-8 text-center shadow-xl">
            <div className="flex justify-center">
              <DeliveryScooterAnimation className="h-28 w-44" />
            </div>
            <h1 className="mt-2 text-2xl font-bold text-slate-900">
              Order placed successfully!
            </h1>
            <p className="mt-2 text-sm text-slate-600">
              Your food is being prepared and will be dispatched shortly.
            </p>
            <div className="mt-6 space-y-3 rounded-2xl bg-slate-50 p-5 text-left text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">Order ID</span>
                <span className="font-mono font-semibold text-slate-900">
                  #{placedOrderId.slice(0, 8)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Delivering to</span>
                <span className="max-w-xs truncate font-medium text-slate-800">
                  {preview.delivery_address}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Total paid</span>
                <span className="text-base font-bold text-slate-900">
                  ₹{preview.total}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Estimated delivery</span>
                <span className="font-semibold text-emerald-700">
                  {preview.eta_minutes} minutes
                </span>
              </div>
            </div>
            <button
              onClick={() => navigate(`/orders/${placedOrderId}`)}
              className="mt-6 w-full rounded-2xl bg-gradient-to-r from-orange-500 to-orange-600 px-5 py-3.5 font-semibold text-white shadow-md shadow-orange-500/25 transition hover:brightness-105"
            >
              Track Live Order →
            </button>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <Navbar cartCount={cart?.count || 0} />
      <main className="animate-fade-up mx-auto max-w-3xl px-4 py-8">
        <button
          onClick={() => navigate("/cart")}
          className="mb-5 flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-orange-600"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Cart
        </button>

        <h1 className="text-3xl font-bold text-slate-900">Checkout</h1>
        <p className="mt-1 text-sm text-slate-500">
          Choose a saved address or enter a new one to preview your order.
        </p>

        <section className="glass-panel mt-6 rounded-3xl border border-orange-100/80 p-6 shadow-xl shadow-orange-500/5">
          <h2 className="text-base font-bold text-slate-900">
            Select Delivery Address
          </h2>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {savedEntries.map(({ label, value }) => {
              const Icon =
                label === "Home"
                  ? Home
                  : label === "Office"
                  ? Briefcase
                  : MapPin;
              const active = selectedChoice === label;
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => {
                    setSelectedChoice(label);
                    setPreview(null);
                  }}
                  className={`flex flex-col items-start rounded-2xl border p-4 text-left transition-all ${
                    active
                      ? "border-orange-500 bg-orange-50/70 ring-2 ring-orange-200"
                      : "border-slate-200 bg-white hover:border-orange-300"
                  }`}
                >
                  <div className="flex w-full items-center justify-between">
                    <span className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
                      <Icon className="h-4 w-4 text-orange-600" />
                      {label}
                    </span>
                    {active && (
                      <CheckCircle2 className="h-4 w-4 text-orange-600" />
                    )}
                  </div>
                  <p className="mt-2 line-clamp-2 text-xs text-slate-600">
                    {value}
                  </p>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => {
                setSelectedChoice("NEW");
                setPreview(null);
              }}
              className={`flex flex-col items-start rounded-2xl border p-4 text-left transition-all ${
                selectedChoice === "NEW"
                  ? "border-orange-500 bg-orange-50/70 ring-2 ring-orange-200"
                  : "border-slate-200 bg-white hover:border-orange-300"
              }`}
            >
              <div className="flex w-full items-center justify-between">
                <span className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
                  <MapPin className="h-4 w-4 text-orange-600" />
                  Other / New Address
                </span>
                {selectedChoice === "NEW" && (
                  <CheckCircle2 className="h-4 w-4 text-orange-600" />
                )}
              </div>
              <p className="mt-2 text-xs text-slate-600">
                Enter a new address and optionally save it to your profile.
              </p>
            </button>
          </div>

          {selectedChoice === "NEW" && (
            <div className="animate-fade-up mt-4 space-y-3">
              <div className="flex flex-col gap-2 sm:flex-row">
                <select
                  value={newLabel}
                  onChange={(e) => setNewLabel(e.target.value as AddressLabel)}
                  className="rounded-2xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold text-slate-700 outline-none focus:border-orange-500 sm:w-36"
                >
                  <option value="Home">Home</option>
                  <option value="Office">Office</option>
                  <option value="Others">Others</option>
                </select>
                <input
                  type="text"
                  value={otherAddress}
                  onChange={(e) => setOtherAddress(e.target.value)}
                  placeholder="Enter complete delivery address..."
                  className="flex-1 rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
                />
              </div>
              <label className="flex items-center gap-2 text-xs font-medium text-slate-600">
                <input
                  type="checkbox"
                  checked={saveNewAddress}
                  onChange={(e) => setSaveNewAddress(e.target.checked)}
                  className="accent-orange-600"
                />
                Save this as my <strong>{newLabel}</strong> address
              </label>
            </div>
          )}

          <button
            onClick={() => createPreview(false)}
            disabled={loading || !activeAddress}
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-slate-900 px-5 py-3.5 text-sm font-semibold text-white shadow-md transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {loading ? "Preparing preview..." : "Preview Order"}
          </button>

          {highValueRequired && (
            <div className="animate-scale-in mt-4 rounded-2xl border border-amber-300 bg-amber-50 p-4">
              <div className="flex items-center gap-2 font-bold text-amber-900">
                <AlertTriangle className="h-4 w-4 text-amber-700" />
                This order exceeds ₹2,000
              </div>
              <p className="mt-1 text-xs text-amber-800">
                For your safety, please explicitly confirm that you want to
                proceed with this high-value order.
              </p>
              <button
                onClick={() => createPreview(true)}
                disabled={loading}
                className="mt-3 rounded-xl bg-amber-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-amber-700 disabled:opacity-50"
              >
                {loading ? "Please wait..." : "Confirm & Continue"}
              </button>
            </div>
          )}
        </section>

        {error && (
          <p className="mt-4 rounded-2xl bg-rose-50 p-3.5 text-sm font-medium text-rose-700">
            {error}
          </p>
        )}

        {preview && (
          <section className="glass-panel animate-scale-in mt-6 rounded-3xl border border-emerald-200/80 p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                <ShieldCheck className="h-5 w-5 text-emerald-600" />
                Order Preview
              </h2>
              <span className="flex items-center gap-1 rounded-full bg-orange-50 px-3 py-1 text-xs font-semibold text-orange-700">
                <Clock className="h-3.5 w-3.5" />
                ETA {preview.eta_minutes} mins
              </span>
            </div>

            <div className="mt-4 space-y-2.5 text-sm text-slate-600">
              <div className="flex justify-between">
                <span>Delivery Address</span>
                <span className="max-w-xs truncate font-medium text-slate-900">
                  {preview.delivery_address}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span>₹{preview.subtotal}</span>
              </div>
              <div className="flex justify-between">
                <span>Delivery fee</span>
                <span>₹{preview.delivery_fee}</span>
              </div>
              <div className="flex justify-between border-t border-slate-100 pt-3 text-lg font-extrabold text-slate-900">
                <span>Total</span>
                <span>₹{preview.total}</span>
              </div>
            </div>

            {preview.over_budget && (
              <p className="mt-4 rounded-xl bg-amber-50 p-3 text-xs font-medium text-amber-800">
                Note: This order is above your saved budget of ₹
                {user?.profile.default_budget}.
              </p>
            )}

            <button
              onClick={placeOrder}
              disabled={placing}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-600 to-emerald-500 px-5 py-3.5 text-sm font-bold text-white shadow-md shadow-emerald-500/25 transition hover:brightness-105 disabled:opacity-50"
            >
              {placing && <Loader2 className="h-4 w-4 animate-spin" />}
              {placing
                ? "Placing order..."
                : `Confirm & Place Order · ₹${preview.total}`}
            </button>
          </section>
        )}
      </main>
    </div>
  );
}

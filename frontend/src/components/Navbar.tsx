import { useEffect, useState, type FormEvent } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  Sparkles,
  Store,
  ShoppingBag,
  Settings,
  LogOut,
  X,
  Home,
  Check,
  Loader2,
  KeyRound,
  Copy,
  Eye,
  EyeOff,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import type { Diet } from "../api/auth";
import AddressAutocomplete from "./AddressAutocomplete";
import {
  formatSavedAddresses,
  parseSavedAddresses,
  type AddressLabel,
  type SavedAddressMap,
} from "../utils/addressStore";

interface NavbarProps {
  cartCount?: number;
}

const CITIES = ["Bengaluru", "Mumbai", "Delhi", "Hyderabad", "Chennai", "Pune"];
const ALLERGENS = [
  "peanut",
  "dairy",
  "egg",
  "gluten",
  "soy",
  "shellfish",
  "tree_nut",
];

export default function Navbar({ cartCount }: NavbarProps) {
  const { user, logout, updateProfile } = useAuth();
  const location = useLocation();
  const [showSettings, setShowSettings] = useState(false);
  const [logoTaps, setLogoTaps] = useState(0);
  const [partyMode, setPartyMode] = useState(false);

  // Profile form state
  const [name, setName] = useState(user?.name || "");
  const [city, setCity] = useState(user?.profile.city || "Bengaluru");
  const [diet, setDiet] = useState<Diet>(user?.profile.diet || "nonveg");
  const [addressLabel, setAddressLabel] = useState<AddressLabel>("Home");
  const [savedAddresses, setSavedAddresses] = useState<SavedAddressMap>(() =>
    parseSavedAddresses(user?.profile.address)
  );
  const [budget, setBudget] = useState(user?.profile.default_budget || 500);
  const [allergens, setAllergens] = useState<string[]>(
    user?.profile.allergens || []
  );
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  // Developer MCP token hidden by default
  const [showDevSection, setShowDevSection] = useState(false);
  const [revealToken, setRevealToken] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (user && showSettings) {
      setName(user.name);
      setCity(user.profile.city);
      setDiet(user.profile.diet);
      setSavedAddresses(parseSavedAddresses(user.profile.address));
      setBudget(user.profile.default_budget);
      setAllergens(user.profile.allergens || []);
      setSavedMsg("");
      setErrorMsg("");
    }
  }, [user, showSettings]);

  const token = localStorage.getItem("access_token") || "";

  const toggleAllergen = (item: string) => {
    setAllergens((prev) =>
      prev.includes(item) ? prev.filter((a) => a !== item) : [...prev, item]
    );
  };

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg("");
    setErrorMsg("");
    try {
      await updateProfile({
        name: name.trim(),
        city,
        diet,
        address: formatSavedAddresses(savedAddresses),
        allergens,
        default_budget: Number(budget),
      });
      setSavedMsg("Profile updated!");
      setTimeout(() => setShowSettings(false), 900);
    } catch (err: any) {
      setErrorMsg(
        err?.response?.data?.detail || "Could not update profile. Try again."
      );
    } finally {
      setSaving(false);
    }
  };

  const copyToken = () => {
    if (!token) return;
    navigator.clipboard.writeText(token);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const navLinks = [
    { to: "/", label: "Genie AI", icon: Sparkles },
    { to: "/restaurants", label: "Explore", icon: Store },
    { to: "/cart", label: "Cart", icon: ShoppingBag, badge: cartCount },
  ];

  return (
    <>
      <header className="glass-panel sticky top-0 z-40 border-b border-orange-100/80">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
          <Link
            to="/"
            onClick={() => {
              const next = logoTaps + 1;
              if (next >= 5) {
                setLogoTaps(0);
                setPartyMode(true);
                setTimeout(() => setPartyMode(false), 3800);
              } else {
                setLogoTaps(next);
              }
            }}
            className="group flex items-center gap-2.5 text-lg font-bold tracking-tight text-slate-900"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 to-amber-500 text-white shadow-md shadow-orange-500/25 transition-transform duration-300 group-hover:scale-105 group-hover:rotate-3">
              <Sparkles className="h-5 w-5" />
            </span>
            <span>
              Twiggy <span className="text-orange-600">Genie</span>
            </span>
          </Link>

          <nav className="flex items-center gap-1.5 sm:gap-2">
            {navLinks.map(({ to, label, icon: Icon, badge }) => {
              const active = location.pathname === to;
              return (
                <Link
                  key={to}
                  to={to}
                  className={`relative flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold transition-all duration-200 ${
                    active
                      ? "bg-orange-500 text-white shadow-sm shadow-orange-500/30"
                      : "text-slate-600 hover:bg-orange-50 hover:text-orange-600"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span className="hidden sm:inline">{label}</span>
                  {typeof badge === "number" && badge > 0 && (
                    <span
                      className={`ml-0.5 flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-bold transition-transform ${
                        active
                          ? "bg-white text-orange-600"
                          : "bg-orange-600 text-white"
                      }`}
                    >
                      {badge}
                    </span>
                  )}
                </Link>
              );
            })}

            <button
              onClick={() => setShowSettings(true)}
              className="ml-1 flex items-center gap-2 rounded-xl border border-slate-200/80 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-xs transition-all duration-200 hover:border-orange-300 hover:shadow-sm"
            >
              <Settings className="h-4 w-4 text-orange-600" />
              <span className="hidden md:inline capitalize">
                {user?.profile.diet === "nonveg" ? "Any" : user?.profile.diet} ·{" "}
                {user?.profile.city}
              </span>
            </button>

            <button
              onClick={logout}
              title="Logout"
              className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-red-50 hover:text-red-600"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </nav>
        </div>
      </header>

      {partyMode && (
        <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
          {["🍕", "🍔", "🌮", "🍜", "🍦", "🥟", "🍛", "🧁", "🍟", "🥗"].map(
            (emoji, idx) => (
              <span
                key={idx}
                style={{
                  left: `${8 + idx * 9}%`,
                  animationDelay: `${(idx % 4) * 0.18}s`,
                }}
                className="animate-emoji-rain absolute -top-10 text-3xl"
              >
                {emoji}
              </span>
            )
          )}
          <div className="animate-scale-in mx-auto mt-16 w-fit rounded-2xl border border-orange-300 bg-white/95 px-5 py-3 text-center shadow-2xl">
            <p className="text-sm font-extrabold text-orange-600">
              🧞‍♂️ Genie Zero-Calorie Mode Activated!
            </p>
            <p className="text-xs font-medium text-slate-600">
              Everything you order today has 0 calories (source: trust me bro).
            </p>
          </div>
        </div>
      )}

      {showSettings && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-xs"
          onClick={() => setShowSettings(false)}
        >
          <div
            className="animate-scale-in max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-slate-100 bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-orange-100 text-orange-600">
                  <Settings className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Profile & Settings
                  </h3>
                  <p className="text-xs text-slate-500">{user?.email}</p>
                </div>
              </div>
              <button
                onClick={() => setShowSettings(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProfile} className="mt-4 space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-orange-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    City
                  </label>
                  <select
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-orange-500"
                  >
                    {CITIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Food Preference
                  </label>
                  <select
                    value={diet}
                    onChange={(e) => setDiet(e.target.value as Diet)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-orange-500"
                  >
                    <option value="nonveg">Any (Anything is applicable)</option>
                    <option value="veg">Vegetarian</option>
                    <option value="jain">Jain</option>
                    <option value="eggetarian">Eggetarian</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Budget (₹)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={100000}
                    required
                    value={budget}
                    onChange={(e) => setBudget(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-orange-500"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                  <Home className="h-3.5 w-3.5 text-orange-600" />
                  Address
                </label>
                <div className="flex gap-2">
                  <select
                    value={addressLabel}
                    onChange={(e) =>
                      setAddressLabel(e.target.value as AddressLabel)
                    }
                    className="w-28 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-sm font-semibold text-slate-700 outline-none focus:border-orange-500"
                  >
                    <option value="Home">Home</option>
                    <option value="Office">Office</option>
                    <option value="Others">Others</option>
                  </select>
                  <AddressAutocomplete
                    value={savedAddresses[addressLabel] || ""}
                    onChange={(val) =>
                      setSavedAddresses((prev) => ({
                        ...prev,
                        [addressLabel]: val,
                      }))
                    }
                    cityHint={city}
                    placeholder={`Enter ${addressLabel} address...`}
                    inputClassName="w-full rounded-xl border border-slate-200 px-3 py-2 pr-9 text-sm outline-none focus:border-orange-500"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-600">
                  Allergens to Exclude
                </label>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setAllergens([])}
                    className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                      allergens.length === 0
                        ? "bg-emerald-100 text-emerald-800 ring-1 ring-emerald-300"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    No Allergies
                  </button>
                  {ALLERGENS.map((item) => {
                    const active = allergens.includes(item);
                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() => toggleAllergen(item)}
                        className={`rounded-full px-3 py-1 text-xs font-semibold capitalize transition ${
                          active
                            ? "bg-rose-100 text-rose-700 ring-1 ring-rose-300"
                            : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                        }`}
                      >
                        {item.replace("_", " ")}
                      </button>
                    );
                  })}
                </div>
              </div>

              {errorMsg && (
                <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                  {errorMsg}
                </p>
              )}
              {savedMsg && (
                <p className="flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">
                  <Check className="h-4 w-4" /> {savedMsg}
                </p>
              )}

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setShowDevSection((v) => !v)}
                  className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800"
                >
                  <KeyRound className="h-3.5 w-3.5" />
                  {showDevSection ? "Hide Developer Token" : "Developer MCP Token"}
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center gap-1.5 rounded-xl bg-orange-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-orange-700 disabled:opacity-60"
                >
                  {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                  Save Changes
                </button>
              </div>
            </form>

            {showDevSection && (
              <div className="animate-fade-up mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-700">
                    MCP Bearer Token (Private)
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setRevealToken((v) => !v)}
                      className="flex items-center gap-1 rounded-lg bg-white px-2 py-1 text-xs font-medium text-slate-600 shadow-2xs hover:bg-slate-100"
                    >
                      {revealToken ? (
                        <>
                          <EyeOff className="h-3.5 w-3.5" /> Hide
                        </>
                      ) : (
                        <>
                          <Eye className="h-3.5 w-3.5" /> Reveal
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={copyToken}
                      className="flex items-center gap-1 rounded-lg bg-white px-2 py-1 text-xs font-semibold text-orange-700 shadow-2xs hover:bg-orange-50"
                    >
                      {copied ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-600" /> Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" /> Copy
                        </>
                      )}
                    </button>
                  </div>
                </div>
                <p className="mt-2 truncate rounded-lg bg-white px-2.5 py-1.5 font-mono text-[11px] text-slate-600">
                  {revealToken
                    ? token || "No active token"
                    : "••••••••••••••••••••••••••••••••••••••••"}
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}

import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  Sparkles,
  Send,
  Mic,
  MicOff,
  Wrench,
  CheckCircle2,
  XCircle,
  Loader2,
  ShoppingBag,
  Plus,
  Minus,
  Trash2,
  ShieldCheck,
  Clock,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  AlertTriangle,
  Bike,
  Home,
  MapPin,
} from "lucide-react";
import Navbar from "../components/Navbar";
import FormattedText from "../components/FormattedText";
import {
  GenieFoodBowlAnimation,
  OrderStageAnimation,
} from "../components/DeliveryAnimations";
import { useAuth } from "../context/AuthContext";
import {
  parseSavedAddresses,
  upsertSavedAddress,
  type AddressLabel,
} from "../utils/addressStore";
import { cartApi, type Cart } from "../api/cart";
import { ordersApi, streamOrderStatus } from "../api/orders";
import {
  streamChatWithGenie,
  type OrderPlacedInfo,
  type PendingConfirmation,
  type ToolCallTrace,
} from "../api/chat";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  tools?: ToolCallTrace[];
  pendingConfirmation?: PendingConfirmation | null;
  orderPlaced?: OrderPlacedInfo | null;
  options?: string[];
  askAddress?: boolean;
  streaming?: boolean;
}

const ORDER_STEPS = [
  { key: "placed", label: "Placed" },
  { key: "accepted", label: "Accepted" },
  { key: "preparing", label: "Preparing" },
  { key: "out_for_delivery", label: "On the way" },
  { key: "delivered", label: "Delivered" },
];

const QUICK_PROMPTS = [
  "Order something spicy under ₹300 that arrives in 30 mins",
  "Show me top-rated restaurants near me",
  "What is in my cart?",
  "Preview my order",
];

export default function GenieWorkspace() {
  const { user, updateProfile } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [cart, setCart] = useState<Cart | null>(null);
  const [activeOrder, setActiveOrder] = useState<{
    order_id: string;
    status: string;
    eta_minutes: number;
    total: number;
  } | null>(null);
  const [pastOrders, setPastOrders] = useState<
    Array<{
      order_id: string;
      status: string;
      total: number;
      eta_minutes: number;
      created_at: string;
      items: Array<{ dish_name: string; quantity: number }>;
    }>
  >([]);
  const [expandedTools, setExpandedTools] = useState<Record<string, boolean>>({});
  const [listening, setListening] = useState(false);
  const [placingId, setPlacingId] = useState<string | null>(null);
  const [showCustomAddrInput, setShowCustomAddrInput] = useState(false);
  const [customAddrText, setCustomAddrText] = useState("");
  const [customAddrLabel, setCustomAddrLabel] = useState<AddressLabel>("Others");

  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const recognitionRef = useRef<any>(null);

  const refreshCart = async () => {
    try {
      const res = await cartApi.getCart();
      setCart(res.data);
    } catch {
      // ignore
    }
  };

  const refreshOrders = () => {
    ordersApi
      .list()
      .then((res) => {
        const orders = res.data?.orders || [];
        setPastOrders(orders);
        const latest = orders[0];
        if (latest && latest.status !== "delivered" && latest.status !== "cancelled") {
          setActiveOrder({
            order_id: latest.order_id,
            status: latest.status,
            eta_minutes: latest.eta_minutes,
            total: latest.total,
          });
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    refreshCart();
    refreshOrders();
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Live SSE order status tracking
  useEffect(() => {
    if (!activeOrder?.order_id) return;
    if (["delivered", "cancelled", "expired"].includes(activeOrder.status)) return;

    const controller = new AbortController();
    streamOrderStatus(
      activeOrder.order_id,
      (update) => {
        setActiveOrder((prev) =>
          prev && prev.order_id === update.order_id
            ? { ...prev, status: update.status, eta_minutes: update.eta_minutes }
            : prev
        );
      },
      controller.signal
    ).catch(() => {});

    return () => controller.abort();
  }, [activeOrder?.order_id]);

  const sendMessage = async (textOverride?: string) => {
    const text = (textOverride ?? input).trim();
    if (!text || sending) return;

    // Client-side zero-load Easter egg
    if (/^(abracadabra|0 calories|zero calories)$/i.test(text)) {
      if (!textOverride) setInput("");
      setMessages((prev) => [
        ...prev,
        { id: `u-${Date.now()}`, role: "user", text },
        {
          id: `a-${Date.now() + 1}`,
          role: "assistant",
          text: "🧞‍♂️ **Poof!** Zero-Calorie Mode enabled! Everything you order today officially has **0 calories** *(source: trust me bro)*. Tip: you can also click the **Twiggy Genie** logo 5 times!",
        },
      ]);
      return;
    }

    if (!textOverride) setInput("");
    setSending(true);

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      text,
    };
    const assistantId = `a-${Date.now()}`;
    const assistantMsg: ChatMessage = {
      id: assistantId,
      role: "assistant",
      text: "",
      tools: [],
      streaming: true,
    };

    setMessages((prev) => [...prev, userMsg, assistantMsg]);

    try {
      await streamChatWithGenie(text, conversationId, (event) => {
        if (event.type === "conversation") {
          setConversationId(event.conversation_id);
        } else if (event.type === "tool_start") {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId
                ? {
                    ...m,
                    tools: [
                      ...(m.tools || []),
                      { name: event.name, args: event.args, status: "running" },
                    ],
                  }
                : m
            )
          );
        } else if (event.type === "tool_end") {
          setMessages((prev) =>
            prev.map((m) => {
              if (m.id !== assistantId) return m;
              const tools = [...(m.tools || [])];
              const idx = tools.findIndex(
                (t) => t.name === event.name && t.status === "running"
              );
              const updated: ToolCallTrace = {
                name: event.name,
                args: event.args,
                status: event.ok ? "done" : "error",
                summary: event.summary,
              };
              if (idx >= 0) tools[idx] = updated;
              else tools.push(updated);
              return { ...m, tools };
            })
          );
          if (
            ["add_to_cart", "update_cart_item", "view_cart", "place_order"].includes(
              event.name
            )
          ) {
            refreshCart();
          }
        } else if (event.type === "token") {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId ? { ...m, text: m.text + event.text } : m
            )
          );
        } else if (event.type === "done") {
          setConversationId(event.conversation_id);
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId
                ? {
                    ...m,
                    text: event.reply || m.text,
                    pendingConfirmation: event.pending_confirmation,
                    orderPlaced: event.order_placed,
                    options: event.options || [],
                    askAddress: event.ask_address || false,
                    streaming: false,
                  }
                : m
            )
          );
          if (event.order_placed) {
            setActiveOrder({
              order_id: event.order_placed.order_id,
              status: event.order_placed.order_status || "placed",
              eta_minutes: event.order_placed.eta_minutes,
              total: event.order_placed.total,
            });
            refreshOrders();
          }
          refreshCart();
        } else if (event.type === "error") {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId
                ? { ...m, text: event.error, streaming: false }
                : m
            )
          );
        }
      });
    } catch {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantId
            ? {
                ...m,
                text: "Connection error. Please ensure the backend server is running.",
                streaming: false,
              }
            : m
        )
      );
    } finally {
      setSending(false);
    }
  };

  const handleConfirmPlaceOrder = async (confirmationId: string) => {
    if (placingId) return;
    setPlacingId(confirmationId);
    try {
      const res = await ordersApi.place({ confirmation_id: confirmationId });
      const data = res.data;
      setActiveOrder({
        order_id: data.order_id,
        status: data.order_status || "placed",
        eta_minutes: data.eta_minutes,
        total: data.total,
      });
      setMessages((prev) => [
        ...prev,
        {
          id: `placed-${Date.now()}`,
          role: "assistant",
          text: `Order confirmed! Your order #${String(data.order_id).slice(0, 8)} is now placed and will arrive in ~${data.eta_minutes} mins.`,
          orderPlaced: data,
        },
      ]);
      refreshCart();
    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: "assistant",
          text: err?.response?.data?.detail || "Could not place order. Try previewing again.",
        },
      ]);
    } finally {
      setPlacingId(null);
    }
  };

  const toggleVoice = () => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) return;

    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = "en-IN";
    recognition.interimResults = false;
    recognition.onresult = (e: any) => {
      const transcript = e.results?.[0]?.[0]?.transcript || "";
      if (transcript) setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
      setListening(false);
    };
    recognition.onerror = () => setListening(false);
    recognition.onend = () => setListening(false);
    recognitionRef.current = recognition;
    recognition.start();
    setListening(true);
  };

  const updateQty = async (dishId: string, qty: number) => {
    if (qty <= 0) await cartApi.removeItem(dishId);
    else await cartApi.updateItem(dishId, qty);
    refreshCart();
  };

  const currentStepIdx = activeOrder
    ? Math.max(
        0,
        ORDER_STEPS.findIndex((s) => s.key === activeOrder.status)
      )
    : -1;

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar cartCount={cart?.count || 0} />

      <main className="mx-auto grid w-full max-w-7xl flex-1 grid-cols-1 gap-5 p-4 sm:p-6 lg:grid-cols-12">
        {/* Left/Center: Genie Streaming Chat */}
        <section className="glass-panel animate-fade-up flex h-[calc(100vh-7.5rem)] flex-col overflow-hidden rounded-3xl border border-orange-100/80 shadow-xl shadow-orange-500/5 lg:col-span-8">
          {/* Chat Header */}
          <div className="flex items-center justify-between border-b border-slate-100 bg-white/70 px-5 py-3.5">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-500 to-amber-500 text-white shadow-md shadow-orange-500/25">
                <Sparkles className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-base font-bold text-slate-900">
                  Genie AI Concierge
                </h1>
                <p className="text-xs text-slate-500">
                  MCP-powered · {user?.profile.city} ·{" "}
                  <span className="capitalize font-medium text-emerald-700">
                    {user?.profile.diet}
                  </span>
                  {user?.profile.allergens?.length
                    ? ` · No ${user.profile.allergens.join(", ")}`
                    : ""}
                </p>
              </div>
            </div>

            {messages.length > 0 && (
              <button
                onClick={() => {
                  setMessages([]);
                  setConversationId(null);
                }}
                className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-orange-300 hover:text-orange-600"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                New Chat
              </button>
            )}
          </div>

          {/* Messages Area */}
          <div className="flex-1 space-y-4 overflow-y-auto p-5">
            {messages.length === 0 ? (
              <div className="animate-fade-up flex h-full flex-col items-center justify-center text-center">
                <GenieFoodBowlAnimation className="h-28 w-28" />
                <h2 className="mt-3 text-2xl font-bold tracking-tight text-slate-900">
                  Hey {user?.name?.split(" ")[0]}, what are you craving?
                </h2>
                <p className="mt-2 max-w-md text-sm text-slate-500">
                  I search live menus, enforce your{" "}
                  <span className="font-semibold text-emerald-700 capitalize">
                    {user?.profile.diet}
                  </span>{" "}
                  & allergen rules in code, and always preview before ordering.
                </p>

                <div className="mt-6 flex max-w-xl flex-wrap justify-center gap-2">
                  {QUICK_PROMPTS.map((q) => (
                    <button
                      key={q}
                      onClick={() => sendMessage(q)}
                      className="rounded-2xl border border-orange-200/80 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-orange-400 hover:bg-orange-50 hover:text-orange-700"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`animate-fade-up flex flex-col ${
                    msg.role === "user" ? "items-end" : "items-start"
                  }`}
                >
                  {/* Visible MCP Tool Calls */}
                  {msg.role === "assistant" && msg.tools && msg.tools.length > 0 && (
                    <div className="mb-2 flex w-full max-w-xl flex-col gap-1.5">
                      {msg.tools.map((t, i) => {
                        const key = `${msg.id}-${i}`;
                        const isOpen = !!expandedTools[key];
                        return (
                          <div
                            key={key}
                            className="rounded-2xl border border-slate-200/80 bg-slate-50/90 px-3 py-2 text-xs transition-all"
                          >
                            <button
                              onClick={() =>
                                setExpandedTools((prev) => ({
                                  ...prev,
                                  [key]: !prev[key],
                                }))
                              }
                              className="flex w-full items-center justify-between gap-2 text-left"
                            >
                              <span className="flex items-center gap-2 font-semibold text-slate-700">
                                {t.status === "running" ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin text-orange-500" />
                                ) : t.status === "done" ? (
                                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                                ) : (
                                  <XCircle className="h-3.5 w-3.5 text-rose-500" />
                                )}
                                <Wrench className="h-3 w-3 text-slate-400" />
                                <span className="font-mono text-[11px] text-orange-700">
                                  {t.name}
                                </span>
                                {t.summary && (
                                  <span className="font-normal text-slate-500">
                                    · {t.summary}
                                  </span>
                                )}
                              </span>
                              {isOpen ? (
                                <ChevronUp className="h-3.5 w-3.5 text-slate-400" />
                              ) : (
                                <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
                              )}
                            </button>
                            {isOpen && (
                              <pre className="mt-2 overflow-x-auto rounded-xl bg-white p-2 font-mono text-[11px] text-slate-600">
                                {JSON.stringify(t.args, null, 2)}
                              </pre>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Chat Bubble */}
                  <div
                    className={`max-w-[85%] rounded-3xl px-4 py-3 text-sm leading-relaxed shadow-xs sm:max-w-xl ${
                      msg.role === "user"
                        ? "rounded-br-md bg-gradient-to-br from-orange-500 to-orange-600 text-white shadow-orange-500/20"
                        : "rounded-bl-md border border-slate-100 bg-white text-slate-800"
                    }`}
                  >
                    {msg.text ? (
                      msg.role === "assistant" ? (
                        <FormattedText text={msg.text} />
                      ) : (
                        <p className="whitespace-pre-wrap">{msg.text}</p>
                      )
                    ) : (
                      msg.streaming && (
                        <div className="flex items-center gap-1.5 py-1">
                          <span className="typing-dot h-2 w-2 rounded-full bg-orange-400" />
                          <span className="typing-dot h-2 w-2 rounded-full bg-orange-400" />
                          <span className="typing-dot h-2 w-2 rounded-full bg-orange-400" />
                        </div>
                      )
                    )}
                  </div>

                  {/* Clickable Quick-Reply Options */}
                  {msg.role === "assistant" &&
                    !msg.streaming &&
                    msg.options &&
                    msg.options.length > 0 && (
                      <div className="mt-2.5 flex max-w-xl flex-wrap gap-2">
                        {msg.options.map((opt) => (
                          <button
                            key={opt}
                            disabled={sending}
                            onClick={() => sendMessage(opt)}
                            className="rounded-2xl border border-orange-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-orange-700 shadow-2xs transition-all hover:-translate-y-0.5 hover:border-orange-400 hover:bg-orange-50 disabled:opacity-50"
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                    )}

                  {/* Interactive Saved Addresses vs Different Address Prompt */}
                  {msg.role === "assistant" && !msg.streaming && msg.askAddress && (
                    <div className="animate-scale-in mt-3 w-full max-w-md rounded-2xl border border-orange-200 bg-white p-4 shadow-sm">
                      <p className="text-xs font-bold uppercase tracking-wider text-orange-700">
                        Select Delivery Address
                      </p>
                      <div className="mt-2.5 flex flex-col gap-2">
                        {(
                          Object.entries(
                            parseSavedAddresses(user?.profile.address)
                          ) as Array<[AddressLabel, string]>
                        ).map(([lbl, addr]) => (
                          <button
                            key={lbl}
                            disabled={sending}
                            onClick={() => {
                              setShowCustomAddrInput(false);
                              sendMessage(`Deliver to my ${lbl} address: ${addr}`);
                            }}
                            className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5 text-left text-xs font-semibold text-emerald-900 transition hover:bg-emerald-100"
                          >
                            <Home className="h-4 w-4 shrink-0 text-emerald-600" />
                            <span className="truncate">
                              {lbl}: {addr}
                            </span>
                          </button>
                        ))}
                        <button
                          type="button"
                          onClick={() => setShowCustomAddrInput((v) => !v)}
                          className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-left text-xs font-semibold text-slate-700 transition hover:border-orange-300 hover:bg-orange-50"
                        >
                          <MapPin className="h-4 w-4 shrink-0 text-orange-600" />
                          <span>Deliver to a different address</span>
                        </button>
                      </div>

                      {showCustomAddrInput && (
                        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                          <select
                            value={customAddrLabel}
                            onChange={(e) =>
                              setCustomAddrLabel(e.target.value as AddressLabel)
                            }
                            className="rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700 outline-none focus:border-orange-500"
                          >
                            <option value="Home">Home</option>
                            <option value="Office">Office</option>
                            <option value="Others">Others</option>
                          </select>
                          <input
                            type="text"
                            value={customAddrText}
                            onChange={(e) => setCustomAddrText(e.target.value)}
                            placeholder="Type new delivery address..."
                            className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-orange-500"
                          />
                          <button
                            type="button"
                            disabled={!customAddrText.trim() || sending}
                            onClick={async () => {
                              const addr = customAddrText.trim();
                              if (!addr) return;
                              const nextMd = upsertSavedAddress(
                                user?.profile.address,
                                customAddrLabel,
                                addr
                              );
                              await updateProfile({ address: nextMd }).catch(
                                () => {}
                              );
                              setCustomAddrText("");
                              setShowCustomAddrInput(false);
                              sendMessage(
                                `Deliver to my ${customAddrLabel} address: ${addr}`
                              );
                            }}
                            className="rounded-xl bg-orange-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-orange-700 disabled:opacity-50"
                          >
                            Save &amp; Use
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Inline Order Preview Confirmation Card */}
                  {msg.pendingConfirmation && msg.pendingConfirmation.confirmation_id && (
                    <div className="animate-scale-in mt-3 w-full max-w-md rounded-2xl border border-orange-200 bg-gradient-to-br from-orange-50 to-amber-50/70 p-4 shadow-sm">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold uppercase tracking-wider text-orange-700">
                          Order Preview Ready
                        </span>
                        <span className="flex items-center gap-1 text-xs font-semibold text-slate-600">
                          <Clock className="h-3.5 w-3.5 text-orange-500" />
                          {msg.pendingConfirmation.eta_minutes} mins
                        </span>
                      </div>
                      <p className="mt-1 text-base font-bold text-slate-900">
                        {msg.pendingConfirmation.restaurant}
                      </p>
                      <p className="text-xs text-slate-600">
                        Deliver to: {msg.pendingConfirmation.delivery_address}
                      </p>

                      {msg.pendingConfirmation.total > 2000 && (
                        <div className="mt-2 flex items-center gap-1.5 rounded-xl bg-amber-100 px-2.5 py-1.5 text-xs font-semibold text-amber-900">
                          <AlertTriangle className="h-3.5 w-3.5 text-amber-700" />
                          High-value order (&gt;₹2,000) verified
                        </div>
                      )}

                      <div className="mt-3 flex items-center justify-between border-t border-orange-200/70 pt-3">
                        <div>
                          <p className="text-[11px] text-slate-500">Total Payable</p>
                          <p className="text-lg font-extrabold text-slate-900">
                            ₹{msg.pendingConfirmation.total}
                          </p>
                        </div>
                        <button
                          onClick={() =>
                            handleConfirmPlaceOrder(
                              msg.pendingConfirmation!.confirmation_id
                            )
                          }
                          disabled={!!placingId}
                          className="flex items-center gap-1.5 rounded-xl bg-orange-600 px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-orange-500/25 transition-all hover:bg-orange-700 active:scale-95 disabled:opacity-60"
                        >
                          {placingId === msg.pendingConfirmation.confirmation_id ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <CheckCircle2 className="h-4 w-4" />
                          )}
                          Confirm & Place Order
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="border-t border-slate-100 bg-white/80 p-3.5"
          >
            <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xs focus-within:border-orange-400 focus-within:ring-2 focus-within:ring-orange-100">
              <button
                type="button"
                onClick={toggleVoice}
                title="Voice ordering"
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-all ${
                  listening
                    ? "animate-pulse-ring bg-rose-500 text-white"
                    : "text-slate-500 hover:bg-orange-50 hover:text-orange-600"
                }`}
              >
                {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
              </button>

              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask Genie: 'spicy veg under ₹300 in 30 mins' or 'yes' to confirm..."
                className="flex-1 bg-transparent px-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
              />

              <button
                type="submit"
                disabled={sending || !input.trim()}
                className="flex h-10 items-center gap-1.5 rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 px-4 text-sm font-semibold text-white shadow-sm shadow-orange-500/25 transition-all hover:brightness-105 active:scale-95 disabled:opacity-50"
              >
                {sending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                <span className="hidden sm:inline">Send</span>
              </button>
            </div>
          </form>
        </section>

        {/* Right: Live Cart & Live Order Tracker Panel */}
        <aside className="animate-slide-right flex flex-col gap-5 lg:col-span-4">
          {/* Live Order Tracker (SSE) */}
          {activeOrder && (
            <div className="glass-panel animate-scale-in rounded-3xl border border-emerald-200/80 p-5 shadow-lg shadow-emerald-500/5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                    <Bike className="h-4 w-4" />
                  </span>
                  <div>
                    <h2 className="text-sm font-bold text-slate-900">
                      Live Order #{activeOrder.order_id.slice(0, 8)}
                    </h2>
                    <p className="text-[11px] text-slate-500">
                      ETA ~{activeOrder.eta_minutes} mins · ₹{activeOrder.total}
                    </p>
                  </div>
                </div>
                <Link
                  to={`/orders/${activeOrder.order_id}`}
                  className="text-xs font-semibold text-orange-600 hover:underline"
                >
                  Details
                </Link>
              </div>

              <div className="mt-3 flex justify-center">
                <OrderStageAnimation
                  status={activeOrder.status}
                  className="h-24 w-36"
                />
              </div>

              <div className="mt-3 space-y-2.5">
                {ORDER_STEPS.map((step, idx) => {
                  const completed = idx <= currentStepIdx;
                  const current = idx === currentStepIdx;
                  return (
                    <div key={step.key} className="flex items-center gap-3">
                      <div
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold transition-all duration-500 ${
                          completed
                            ? "bg-emerald-500 text-white shadow-sm shadow-emerald-500/30"
                            : "bg-slate-100 text-slate-400"
                        } ${current ? "ring-4 ring-emerald-100" : ""}`}
                      >
                        {completed ? "✓" : idx + 1}
                      </div>
                      <span
                        className={`text-xs font-semibold transition-colors ${
                          completed ? "text-slate-900" : "text-slate-400"
                        }`}
                      >
                        {step.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Live Cart Panel */}
          <div className="glass-panel flex flex-1 flex-col rounded-3xl border border-orange-100/80 p-5 shadow-xl shadow-orange-500/5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-100 text-orange-600">
                  <ShoppingBag className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900">Live Cart</h2>
                  <p className="text-[11px] text-slate-500">
                    {cart?.count || 0} item(s) · Synced with Genie
                  </p>
                </div>
              </div>
              <span className="flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
                <ShieldCheck className="h-3.5 w-3.5" />
                Safe
              </span>
            </div>

            {!cart || cart.items.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center py-10 text-center">
                <ShoppingBag className="h-10 w-10 text-slate-300" />
                <p className="mt-3 text-sm font-semibold text-slate-600">
                  Your cart is empty
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Ask Genie to add dishes or browse restaurants.
                </p>
                <Link
                  to="/restaurants"
                  className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-orange-50 px-3.5 py-2 text-xs font-semibold text-orange-700 transition hover:bg-orange-100"
                >
                  Browse Restaurants <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            ) : (
              <>
                <div className="mt-4 flex-1 space-y-3 overflow-y-auto pr-1">
                  {cart.items.map((item) => (
                    <div
                      key={item.dish_id}
                      className="animate-fade-up flex items-center justify-between gap-2 rounded-2xl border border-slate-100 bg-white p-3 shadow-2xs"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-slate-900">
                          {item.name}
                        </p>
                        <p className="text-xs text-slate-500">
                          ₹{item.price} × {item.quantity} ={" "}
                          <span className="font-semibold text-slate-800">
                            ₹{item.item_total}
                          </span>
                        </p>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => updateQty(item.dish_id, item.quantity - 1)}
                          className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-50"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="w-6 text-center text-xs font-bold">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() => updateQty(item.dish_id, item.quantity + 1)}
                          className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-50"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                        <button
                          onClick={() => updateQty(item.dish_id, 0)}
                          className="ml-1 flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-4 border-t border-slate-100 pt-4">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-500">Subtotal</span>
                    <span className="text-lg font-extrabold text-slate-900">
                      ₹{cart.subtotal}
                    </span>
                  </div>
                  <Link
                    to="/checkout"
                    className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl bg-slate-900 py-3 text-sm font-semibold text-white shadow-md transition-all hover:bg-orange-600 active:scale-98"
                  >
                    Proceed to Checkout <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </>
            )}
          </div>
          {/* Past Orders Panel */}
          <div className="glass-panel rounded-3xl border border-slate-200/80 p-5 shadow-lg shadow-slate-500/5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-sm font-bold text-slate-900">Past Orders</h2>
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                {pastOrders.length}
              </span>
            </div>

            {pastOrders.length === 0 ? (
              <p className="py-4 text-center text-xs text-slate-400">
                No past orders yet. Your order history will appear here.
              </p>
            ) : (
              <div className="mt-3 max-h-56 space-y-2.5 overflow-y-auto pr-1">
                {pastOrders.slice(0, 6).map((o) => (
                  <Link
                    key={o.order_id}
                    to={`/orders/${o.order_id}`}
                    className="block rounded-2xl border border-slate-100 bg-white p-3 transition hover:border-orange-200 hover:shadow-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-bold text-slate-800">
                        #{o.order_id.slice(0, 8)}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                          o.status === "delivered"
                            ? "bg-emerald-100 text-emerald-700"
                            : o.status === "cancelled"
                            ? "bg-rose-100 text-rose-700"
                            : "bg-orange-100 text-orange-700"
                        }`}
                      >
                        {o.status.replaceAll("_", " ")}
                      </span>
                    </div>
                    <p className="mt-1 truncate text-xs text-slate-500">
                      {o.items.map((i) => `${i.quantity}× ${i.dish_name}`).join(", ")}
                    </p>
                    <div className="mt-1.5 flex items-center justify-between text-xs font-semibold text-slate-800">
                      <span>₹{o.total}</span>
                      <span className="text-orange-600">Track →</span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </aside>
      </main>
    </div>
  );
}

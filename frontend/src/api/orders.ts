
import api from "./client";

export interface OrderPreviewRequest {
  delivery_address?: string;
  confirm_high_value: boolean;
}

export interface OrderPreviewResponse {
  order_id: string;
  confirmation_id: string;
  restaurant_id: string;
  delivery_address: string;
  subtotal: number;
  delivery_fee: number;
  total: number;
  eta_minutes: number;
  over_budget: boolean;
  status: string;
}

export interface PlaceOrderRequest {
  confirmation_id: string;
}

export const ordersApi = {
  list: () => api.get("/api/orders"),

  preview: (data: OrderPreviewRequest) =>
    api.post<OrderPreviewResponse>("/api/orders/preview", data),

  place: (data: PlaceOrderRequest) =>
    api.post("/api/orders/place", data),

  track: (orderId: string) =>
    api.get(`/api/orders/${orderId}`),

  cancel: (orderId: string) =>
    api.post(`/api/orders/${orderId}/cancel`),
};

export async function streamOrderStatus(
  orderId: string,
  onUpdate: (data: { order_id: string; status: string; eta_minutes: number }) => void,
  signal?: AbortSignal
): Promise<void> {
  const baseUrl = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000";
  const token = localStorage.getItem("access_token");
  const resp = await fetch(`${baseUrl}/api/orders/${orderId}/stream`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    signal,
  });
  if (!resp.ok || !resp.body) return;

  const reader = resp.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const chunks = buffer.split("\n\n");
    buffer = chunks.pop() || "";
    for (const chunk of chunks) {
      const line = chunk.split("\n").find((l) => l.startsWith("data: "));
      if (!line) continue;
      try {
        const parsed = JSON.parse(line.slice(6));
        if (parsed.status) onUpdate(parsed);
      } catch {
        // ignore
      }
    }
  }
}

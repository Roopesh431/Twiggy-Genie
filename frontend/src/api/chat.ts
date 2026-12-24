const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000";

export interface ToolCallTrace {
  name: string;
  args: Record<string, unknown>;
  status: "running" | "done" | "error";
  summary?: string;
}

export interface PendingConfirmation {
  confirmation_id: string;
  order_id: string;
  restaurant: string;
  total: number;
  delivery_address: string;
  eta_minutes: number;
  expires_at?: string | null;
  requires_reconfirmation?: boolean;
}

export interface OrderPlacedInfo {
  status: string;
  order_id: string;
  restaurant_id: string;
  total: number;
  delivery_address: string;
  eta_minutes: number;
  order_status: string;
}

export type StreamEvent =
  | { type: "conversation"; conversation_id: string }
  | { type: "tool_start"; name: string; args: Record<string, unknown> }
  | { type: "tool_end"; name: string; args: Record<string, unknown>; ok: boolean; summary: string }
  | { type: "token"; text: string }
  | {
      type: "done";
      conversation_id: string;
      reply: string;
      pending_confirmation: PendingConfirmation | null;
      order_placed: OrderPlacedInfo | null;
      tool_calls: Array<{ name: string; args: Record<string, unknown>; ok: boolean; summary: string }>;
      options?: string[];
      ask_address?: boolean;
      tokens?: number;
    }
  | { type: "error"; error: string };

export async function streamChatWithGenie(
  message: string,
  conversationId: string | null,
  onEvent: (event: StreamEvent) => void
): Promise<void> {
  const token = localStorage.getItem("access_token");
  const response = await fetch(`${API_BASE}/api/chat/stream`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({
      message,
      conversation_id: conversationId,
    }),
  });

  if (!response.ok || !response.body) {
    throw new Error(`Chat request failed (${response.status})`);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    const lines = buffer.split("\n\n");
    buffer = lines.pop() || "";

    for (const block of lines) {
      const dataLine = block
        .split("\n")
        .find((line) => line.startsWith("data: "));
      if (!dataLine) continue;
      try {
        const parsed = JSON.parse(dataLine.slice(6)) as StreamEvent;
        onEvent(parsed);
      } catch {
        // Ignore malformed SSE chunk
      }
    }
  }
}

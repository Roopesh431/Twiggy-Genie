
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
  preview: (data: OrderPreviewRequest) =>
    api.post<OrderPreviewResponse>("/api/orders/preview", data),

  place: (data: PlaceOrderRequest) =>
    api.post("/api/orders/place", data),

  track: (orderId: string) =>
    api.get(`/api/orders/${orderId}`),

  cancel: (orderId: string) =>
    api.post(`/api/orders/${orderId}/cancel`),
};

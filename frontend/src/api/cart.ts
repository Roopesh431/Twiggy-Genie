
import api from "./client";

export interface CartItem {
  dish_id: string;
  name: string;
  price: number;
  quantity: number;
  item_total: number;
}

export interface Cart {
  cart_id: string | null;
  restaurant_id: string | null;
  count: number;
  items: CartItem[];
  subtotal: number;
}

export interface AddCartItemRequest {
  dish_id: string;
  quantity: number;
}

export const cartApi = {
  getCart: () => api.get<Cart>("/api/cart"),

  addItem: (data: AddCartItemRequest) =>
    api.post<Cart>("/api/cart/items", data),

  updateItem: (dishId: string, quantity: number) =>
    api.patch<Cart>(`/api/cart/items/${dishId}`, { quantity }),

  removeItem: (dishId: string) =>
    api.delete<Cart>(`/api/cart/items/${dishId}`),
};

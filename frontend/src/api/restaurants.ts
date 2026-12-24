
import api from "./client";

export interface Restaurant {
  id: string;
  name: string;
  city: string;
  cuisine: string;
  description: string;
  rating: number;
  is_open: boolean;
  price_band: string;
  matching_dishes: Dish[];
}

export interface RestaurantSearchResponse {
  count: number;
  filters: {
    city: string;
    cuisine: string | null;
    budget: number;
    open_only: boolean;
  };
  restaurants: Restaurant[];
}

export interface RestaurantSearchParams {
  city?: string;
  cuisine?: string;
  budget?: number;
  open_only?: boolean;
}

export interface Dish {
  id: string;
  restaurant_id: string;
  name: string;
  veg_type: string;
  jain_friendly: boolean;
  spice_level: string;
  allergens: string[];
  price: number;
  prep_minutes: number;
  rating: number;
}

export interface RestaurantMenuResponse {
  restaurant: Restaurant;
  count: number;
  menu: Dish[];
}

export const restaurantApi = {
  search: (params?: RestaurantSearchParams) =>
    api.get<RestaurantSearchResponse>("/api/restaurants/search", {
      params,
    }),

  getMenu: (restaurantId: string) =>
    api.get<RestaurantMenuResponse>(
      `/api/restaurants/${restaurantId}/menu`
    ),
};

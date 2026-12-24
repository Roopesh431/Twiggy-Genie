
import api from "./client";

export type Diet = "veg" | "jain" | "eggetarian" | "nonveg";

export interface UserProfile {
  address: string | null;
  city: string;
  diet: Diet;
  allergens: string[];
  default_budget: number;
}

export interface User {
  id: string;
  name: string;
  email: string;
  profile: UserProfile;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
  profile: UserProfile;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface UpdateProfileRequest {
  name?: string;
  address?: string | null;
  city?: string;
  diet?: Diet;
  allergens?: string[];
  default_budget?: number;
}

export const authApi = {
  register: (data: RegisterRequest) =>
    api.post<AuthResponse>("/api/auth/register", data),

  login: (data: LoginRequest) =>
    api.post<AuthResponse>("/api/auth/login", data),

  getMe: () => api.get<User>("/api/auth/me"),

  updateMe: (data: UpdateProfileRequest) =>
    api.put<User>("/api/auth/me", data),
};

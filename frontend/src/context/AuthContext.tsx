
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

import { authApi } from "../api/auth";
import type {
  AuthResponse,
  LoginRequest,
  RegisterRequest,
  UpdateProfileRequest,
  User,
} from "../api/auth";

interface AuthContextType {
  user: User | null;
  loading: boolean;
  isAuthenticated: boolean;
  login: (data: LoginRequest) => Promise<void>;
  register: (data: RegisterRequest) => Promise<void>;
  updateProfile: (data: UpdateProfileRequest) => Promise<User>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // Restore the user's session when the app starts.
  useEffect(() => {
    let active = true;

    const restoreSession = async () => {
      const token = localStorage.getItem("access_token");

      if (!token) {
        if (active) setLoading(false);
        return;
      }

      try {
        const response = await authApi.getMe();

        if (active) {
          setUser(response.data);
        }
      } catch {
        localStorage.removeItem("access_token");

        if (active) {
          setUser(null);
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    restoreSession();

    return () => {
      active = false;
    };
  }, []);

  const login = async (data: LoginRequest) => {
    const response = await authApi.login(data);
    const result: AuthResponse = response.data;

    localStorage.setItem("access_token", result.access_token);
    setUser(result.user);
  };

  const register = async (data: RegisterRequest) => {
    const response = await authApi.register(data);
    const result: AuthResponse = response.data;

    localStorage.setItem("access_token", result.access_token);
    setUser(result.user);
  };

  const updateProfile = async (data: UpdateProfileRequest) => {
    const response = await authApi.updateMe(data);
    setUser(response.data);
    return response.data;
  };

  const logout = () => {
    localStorage.removeItem("access_token");
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        login,
        register,
        updateProfile,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }

  return context;
}

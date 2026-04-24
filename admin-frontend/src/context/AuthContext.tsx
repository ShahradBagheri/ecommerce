import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { apiService } from "../services/apiService";

interface AuthContextType {
  isAuthenticated: boolean;
  user: { username?: string } | null;
  token: string | null;
  deviceId: string | null;
  login: (token: string, deviceId: string, user?: { username?: string }) => void;
  logout: () => void;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState<{ username?: string } | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [deviceId, setDeviceId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // Check if user is already authenticated on mount
  useEffect(() => {
    const validateSession = async () => {
      const storedToken = localStorage.getItem("authToken");

      if (storedToken) {
        try {
          // Validate token with backend using ApiService
          const isValid = await apiService.validateToken();

          if (isValid) {
            setToken(storedToken);
            setIsAuthenticated(true);
            // Optionally decode JWT to get user info
            try {
              const payload = JSON.parse(atob(storedToken.split(".")[1]));
              setUser({ username: payload.username || payload.sub });
            } catch {
              console.error("Failed to decode token");
            }
          } else {
            // Token is invalid, clear it
            console.warn("Token validation failed");
            localStorage.removeItem("authToken");
            localStorage.removeItem("deviceId");
            setIsAuthenticated(false);
            setToken(null);
          }
        } catch (error) {
          console.error("Token validation error:", error);
          // If validation fails, clear auth
          localStorage.removeItem("authToken");
          localStorage.removeItem("deviceId");
          setIsAuthenticated(false);
          setToken(null);
        }
      }
      setLoading(false);
    };

    validateSession();
  }, []);

  const login = (newToken: string, newDeviceId: string, newUser?: { username?: string }) => {
    localStorage.setItem("authToken", newToken);
    localStorage.setItem("deviceId", newDeviceId);
    setToken(newToken);
    setDeviceId(newDeviceId);
    setIsAuthenticated(true);
    if (newUser) {
      setUser(newUser);
    }
  };

  const logout = () => {
    localStorage.removeItem("authToken");
    localStorage.removeItem("deviceId");
    setToken(null);
    setDeviceId(null);
    setIsAuthenticated(false);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ isAuthenticated, user, token, deviceId, login, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
};

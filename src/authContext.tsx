import { createContext, useContext, useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { API_BASE } from "@/lib/api";
import type { CRMConfig } from "@/config/crmConfig";
import { readTokenClaims } from "@/lib/tokenClaims";

type AuthUser = {
  id: number;
  email: string;
  roles: string[];
  tenant_id: number;
};

// Tenant info returned from backend
export type TenantInfo = {
  id: number;
  name: string;
  slug: string;
  config: CRMConfig;
};

type AuthContextType = {
  token: string | null;
  user: AuthUser | null;
  tenant: TenantInfo | null;
  login: (newToken: string, tenant?: TenantInfo) => void;
  logout: () => void;
  isAuthenticated: boolean;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate();

  const [token, setToken] = useState<string | null>(() => localStorage.getItem("token"));
  const [user, setUser] = useState<AuthUser | null>(() => {
    const stored = localStorage.getItem("authUser");
    return stored ? JSON.parse(stored) : null;
  });
  const [tenant, setTenant] = useState<TenantInfo | null>(() => {
    const stored = localStorage.getItem("authTenant");
    return stored ? JSON.parse(stored) : null;
  });

  const [loading, setLoading] = useState<boolean>(!!token && !user);
  const [showRetryMessage, setShowRetryMessage] = useState(false);
  const [showGiveUp, setShowGiveUp] = useState(false);

  const login = (newToken: string, tenantData?: TenantInfo) => {
    try {
      const payload = readTokenClaims(newToken);

      const newUser: AuthUser = {
        id: payload.sub,
        email: payload.email,
        roles: payload.roles,
        tenant_id: payload.tenant_id || tenantData?.id || 0,
      };

      localStorage.setItem("token", newToken);
      localStorage.setItem("authUser", JSON.stringify(newUser));

      if (tenantData) {
        localStorage.setItem("authTenant", JSON.stringify(tenantData));
        setTenant(tenantData);
      }

      setToken(newToken);
      setUser(newUser);
    } catch (error) {
      console.error("Failed to parse JWT payload", error);
    }
  };

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("authUser");
    localStorage.removeItem("authTenant");
    setToken(null);
    setUser(null);
    setTenant(null);
    navigate("/login");
  };

  const isAuthenticated = !!token;

  // Cached sessions also need current tenant labels and settings after a reload.
  // A temporary refresh failure must not discard a working cached session.
  useEffect(() => {
    if (!token || !user) return;
    const controller = new AbortController();
    fetch(`${API_BASE}/me`, {
      headers: { Authorization: `Bearer ${token}` },
      signal: controller.signal,
    }).then(async (response) => {
      if (!response.ok) return;
      const data = await response.json();
      if (!controller.signal.aborted && data.tenant?.id === user.tenant_id && data.tenant.config) {
        setTenant(data.tenant);
        localStorage.setItem("authTenant", JSON.stringify(data.tenant));
      }
      // Roles change after sign-in (e.g. an admin demoted); follow the server's current roles.
      const roles: unknown = data.roles;
      if (!controller.signal.aborted && data.id === user.id && Array.isArray(roles)
          && roles.every((role) => typeof role === "string")) {
        const current = roles as string[];
        if (current.join(",") !== user.roles.join(",")) {
          const refreshed: AuthUser = { ...user, roles: current };
          localStorage.setItem("authUser", JSON.stringify(refreshed));
          setUser(refreshed);
        }
      }
    }).catch(() => {
      // Keep the cached configuration until the next successful refresh/login.
    });
    return () => controller.abort();
  }, [token, user]);

  // Auto-logout on expiration
  useEffect(() => {
    const interval = setInterval(() => {
      if (!token) return;

      try {
        const payload = readTokenClaims(token);
        if (payload.exp * 1000 < Date.now()) {
          console.warn("JWT expired, logging out");
          logout();
        }
      } catch (err) {
        console.warn("Failed to parse JWT, logging out");
        logout();
      }
    }, 60 * 1000);

    return () => clearInterval(interval);
  }, [token]);

  // Verify token with retry on app load
  useEffect(() => {
    const fetchWithRetry = async (
      url: string,
      options: RequestInit = {},
      retries = 5,
      delay = 1500
    ): Promise<Response> => {
      try {
        const res = await fetch(`${API_BASE}${url}`, options);
        if (!res.ok) throw new Error("Auth check failed");
        return res;
      } catch (err) {
        if (retries > 0) {
          await new Promise((res) => setTimeout(res, delay));
          return fetchWithRetry(url, options, retries - 1, delay * 1.5);
        }
        throw err;
      }
    };

    const verifyToken = async () => {
      if (!token || user) return;

      setLoading(true);

      const retryTimer = setTimeout(() => setShowRetryMessage(true), 5000);
      const giveUpTimer = setTimeout(() => setShowGiveUp(true), 15000);

      try {
        // Use /me endpoint which returns user + tenant config
        const res = await fetchWithRetry("/me", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const data = await res.json();

        // Extract user data
        const userData: AuthUser = {
          id: data.id,
          email: data.email,
          roles: data.roles,
          tenant_id: data.tenant_id,
        };
        setUser(userData);
        localStorage.setItem("authUser", JSON.stringify(userData));

        // Extract tenant data if present
        if (data.tenant) {
          setTenant(data.tenant);
          localStorage.setItem("authTenant", JSON.stringify(data.tenant));
        }
      } catch (err) {
        console.warn("Token invalid or server unreachable, logging out");
        logout();
      } finally {
        clearTimeout(retryTimer);
        clearTimeout(giveUpTimer);
        setLoading(false);
      }
    };

    verifyToken();
  }, []);

  // Connecting / Retry / Give Up UI
  if (loading) {
    return (
      <div className="h-screen flex flex-col items-center justify-center text-lg text-gray-500 space-y-4 px-4 text-center">
        <div>Connecting to server...</div>
        {showRetryMessage && (
          <div className="text-sm text-gray-400">
            Still trying... this may be a cold start or temporary outage.
          </div>
        )}
        {showGiveUp && (
          <button
            onClick={logout}
            className="mt-2 px-4 py-2 text-sm bg-gray-200 hover:bg-gray-300 rounded"
          >
            Back to Login
          </button>
        )}
      </div>
    );
  }

  return (
    <AuthContext.Provider value={{ token, user, tenant, login, logout, isAuthenticated }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};

export function userHasRole(user: AuthUser | null, role: string): boolean {
  return !!user?.roles?.includes(role);
}

import React, { createContext, useContext, useState, useEffect } from "react";
import axios from "axios";

const AuthContext = createContext();

export function useAuth() {
  return useContext(AuthContext);
}

// All prices, totals and budgets are stored and shown in PKR (SRS 1.2, BUD-5)
export const CURRENCIES = {
  PKR: { symbol: "Rs ", label: "Pakistani Rupees (Rs)", rate: 1 },
};

export function AuthProvider({ children }) {
  const [user,     setUser]    = useState(null);
  const [token,    setToken]   = useState(null);
  const [loading,  setLoading] = useState(true);
  const [currency, setCurrencyState] = useState("PKR");

  useEffect(() => {
    const savedToken = localStorage.getItem("token");
    const savedUser  = localStorage.getItem("user");
    if (savedToken && savedUser) {
      try {
        setToken(savedToken);
        setUser(JSON.parse(savedUser));
      } catch {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
      }
    }
    setLoading(false);
  }, []);

  // Refresh the saved user from the server once per visit, so changes made
  // elsewhere (such as being given the data maintainer role) show up.
  useEffect(() => {
    if (!token) return;
    axios.get(`${process.env.REACT_APP_API_URL}/api/auth/me`, { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => {
        setUser((prev) => {
          const merged = { ...(prev || {}), ...res.data };
          localStorage.setItem("user", JSON.stringify(merged));
          return merged;
        });
      })
      .catch(() => {});
  }, [token]);

  const login = (userData, authToken) => {
    setUser(userData);
    setToken(authToken);
    localStorage.setItem("token", authToken);
    localStorage.setItem("user", JSON.stringify(userData));
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem("token");
    localStorage.removeItem("user");
  };

  // PKR is the only currency; kept so existing callers keep working
  const setCurrency = () => setCurrencyState("PKR");

  // Format a PKR amount, rounded to whole rupees (BUD-5)
  const formatPrice = (value) => {
    const amount = Math.round(parseFloat(value || 0));
    return `Rs ${amount.toLocaleString("en-PK")}`;
  };

  const currencySymbol = CURRENCIES.PKR.symbol;

  const value = {
    user,
    token,
    loading,
    login,
    logout,
    isAuthenticated: !!token,
    isMaintainer: user?.role === "maintainer", // DAT-2
    currency,
    setCurrency,
    formatPrice,
    currencySymbol,
    CURRENCIES,
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
}

export default AuthContext;

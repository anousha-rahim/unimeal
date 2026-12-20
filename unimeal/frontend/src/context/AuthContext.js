import React, { createContext, useContext, useState, useEffect } from "react";

const AuthContext = createContext();

export function useAuth() {
  return useContext(AuthContext);
}

// Currency config — rates are approximate, relative to GBP base
export const CURRENCIES = {
  GBP: { symbol: "£", label: "British Pounds (£)", rate: 1 },
  USD: { symbol: "$", label: "US Dollars ($)",     rate: 1.27 },
  PKR: { symbol: "₨", label: "Pakistani Rupees (₨)", rate: 355 },
};

export function AuthProvider({ children }) {
  const [user,     setUser]    = useState(null);
  const [token,    setToken]   = useState(null);
  const [loading,  setLoading] = useState(true);
  const [currency, setCurrencyState] = useState(
    () => localStorage.getItem("um_currency") || "GBP"
  );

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

  const setCurrency = (code) => {
    setCurrencyState(code);
    localStorage.setItem("um_currency", code);
  };

  // Format a GBP price into the selected currency
  const formatPrice = (gbpValue, opts = {}) => {
    const { decimals = 2 } = opts;
    const cfg = CURRENCIES[currency] || CURRENCIES.GBP;
    const converted = parseFloat(gbpValue || 0) * cfg.rate;
    if (currency === "PKR") {
      return `${cfg.symbol}${Math.round(converted).toLocaleString()}`;
    }
    return `${cfg.symbol}${converted.toFixed(decimals)}`;
  };

  const currencySymbol = (CURRENCIES[currency] || CURRENCIES.GBP).symbol;

  const value = {
    user,
    token,
    loading,
    login,
    logout,
    isAuthenticated: !!token,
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

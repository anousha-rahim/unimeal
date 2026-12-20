import React, { createContext, useContext, useEffect, useState } from "react";

// Scope F1: light/dark theme. Light by default; the user's choice is
// remembered on this device.
const ThemeContext = createContext({ dark: false, toggleTheme: () => {} });
const KEY = "um-theme";

function initialDark() {
  try {
    return localStorage.getItem(KEY) === "dark";
  } catch {
    return false;
  }
}

export function useTheme() {
  return useContext(ThemeContext);
}

export function ThemeProvider({ children }) {
  const [dark, setDark] = useState(initialDark);

  useEffect(() => {
    document.documentElement.classList.toggle("um-night", dark);
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", dark ? "#1C1712" : "#F2E7CF");
  }, [dark]);

  const toggleTheme = () => {
    setDark((d) => {
      try { localStorage.setItem(KEY, d ? "light" : "dark"); } catch {}
      return !d;
    });
  };

  return (
    <ThemeContext.Provider value={{ dark, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

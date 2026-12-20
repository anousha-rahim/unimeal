import React, { createContext, useContext, useState, useCallback } from "react";

const ToastContext = createContext();

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((message, type = "success", duration = 3000, onAction = null, actionLabel = "Undo") => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, message, type, onAction, actionLabel }]);
    const timer = setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, duration);
    return () => clearTimeout(timer);
  }, []);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return (
    <ToastContext.Provider value={{ addToast }}>
      {children}
      <div className="toast-container">
        {toasts.map((toast) => (
          <div key={toast.id} className={`toast toast-${toast.type}`}>
            <span>{toast.message}</span>
            {toast.onAction && (
              <button
                onClick={() => { toast.onAction(); removeToast(toast.id); }}
                style={{
                  marginLeft: "0.75rem",
                  background: "rgba(255,255,255,0.2)",
                  border: "1.5px solid currentColor",
                  borderRadius: "999px",
                  color: "inherit",
                  fontFamily: "var(--um-sans, sans-serif)",
                  fontSize: "0.78rem",
                  fontWeight: 700,
                  padding: "0.25rem 0.85rem",
                  cursor: "pointer",
                  letterSpacing: "0.03em",
                  opacity: 0.95,
                  flexShrink: 0,
                  whiteSpace: "nowrap",
                }}
              >
                {toast.actionLabel}
              </button>
            )}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}

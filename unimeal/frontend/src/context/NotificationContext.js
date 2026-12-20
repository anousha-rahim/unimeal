import React, { createContext, useContext, useState, useCallback } from "react";

const NotificationContext = createContext({
  notifications: [],
  addNotification: () => {},
  markRead: () => {},
  clearAll: () => {},
  unreadCount: 0,
});

export function useNotifications() {
  return useContext(NotificationContext);
}

export function NotificationProvider({ children }) {
  const [notifications, setNotifications] = useState([]);

  const addNotification = useCallback(({ type, message, recipeId, recipeName }) => {
    setNotifications(prev => [
      {
        id: Date.now() + Math.random(),
        type,        // "review" | "rating" | "comment"
        message,
        recipeId,
        recipeName,
        time: new Date(),
        read: false,
      },
      ...prev,
    ]);
  }, []);

  const markRead = useCallback((id) => {
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
  }, []);

  const markAllRead = useCallback(() => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  }, []);

  const clearAll = useCallback(() => {
    setNotifications([]);
  }, []);

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <NotificationContext.Provider value={{ notifications, addNotification, markRead, markAllRead, clearAll, unreadCount }}>
      {children}
    </NotificationContext.Provider>
  );
}

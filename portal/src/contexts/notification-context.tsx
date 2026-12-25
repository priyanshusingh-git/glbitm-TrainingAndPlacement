"use client"

import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/contexts/auth-context";
import { useToast } from "@/hooks/use-toast";
import { useRealtime } from "@/contexts/ably-context";

export type Notification = {
  id: string;
  title: string;
  message: string;
  type: "INFO" | "WARNING" | "SUCCESS";
  isRead: boolean;
  createdAt: string;
};

interface NotificationContextType {
  notifications: Notification[];
  unreadCount: number;
  isLoading: boolean;
  fetchNotifications: () => Promise<void>;
  markAsRead: (id: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
}

const NotificationContext = createContext<NotificationContextType>({
  notifications: [],
  unreadCount: 0,
  isLoading: false,
  fetchNotifications: async () => { },
  markAsRead: async () => { },
  markAllAsRead: async () => { },
});

export const useNotifications = () => useContext(NotificationContext);

export function NotificationProvider({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, user } = useAuth();
  const { client: ablyClient } = useRealtime();
  const { toast } = useToast();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const fetchNotifications = useCallback(async (fresh = false) => {
    if (!isAuthenticated) return;
    try {
      setIsLoading(true);
      const data = await api.get('/notifications', { fresh });
      setNotifications(data);
    } catch (error) {
      // Silent failure — avoid cascading toasts on network blips
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated]);

  const markAsRead = async (id: string) => {
    try {
      // Optimistic update
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, isRead: true } : n));
      await api.put(`/notifications/${id}/read`, {});
    } catch (error) {
      fetchNotifications(); // Revert on failure
    }
  };

  const markAllAsRead = async () => {
    try {
      // Optimistic update
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
      await api.put('/notifications/read-all', {});
    } catch (error) {
      fetchNotifications(); // Revert on failure
    }
  };

  // Defer initial notifications fetch slightly so primary page data wins the DB pool first
  useEffect(() => {
    if (!isAuthenticated || !user) {
      setNotifications([]);
      return;
    }
    const timer = window.setTimeout(() => {
      void fetchNotifications();
    }, 400);
    return () => window.clearTimeout(timer);
  }, [isAuthenticated, user?.id, fetchNotifications]);

  // Subscribe to user-specific Ably channel for real-time notifications
  useEffect(() => {
    if (!isAuthenticated || !user?.id || !ablyClient) return;

    const channel = ablyClient.channels.get(`user-${user.id}`);

    const onNotification = (event: { data?: unknown }) => {
      void fetchNotifications(true);
      const notification = event.data && typeof event.data === "object"
        ? event.data as Partial<Notification>
        : null;
      toast({
        title: notification?.title || "New update",
        description: notification?.message || "You have a new update in your dashboard.",
      });
    };

    channel.subscribe("notification", onNotification);
    console.log(`[Ably] Subscribed to user-${user.id}`);

    return () => {
      channel.unsubscribe("notification", onNotification);
    };
  }, [isAuthenticated, user?.id, ablyClient, fetchNotifications]);

  const unreadCount = notifications.filter(n => !n.isRead).length;

  return (
    <NotificationContext.Provider value={{
      notifications,
      unreadCount,
      isLoading,
      fetchNotifications,
      markAsRead,
      markAllAsRead
    }}>
      {children}
    </NotificationContext.Provider>
  );
}

"use client";

import React, { createContext, useContext, useEffect, useRef, useState } from "react";
import type * as Ably from "ably";
import { useAuth } from "@/contexts/auth-context";

interface RealtimeContextType {
  isConnected: boolean;
  client: Ably.Realtime | null;
}

const RealtimeContext = createContext<RealtimeContextType>({ isConnected: false, client: null });

export const useRealtime = () => useContext(RealtimeContext);

/**
 * A lazily-accessed reference to the singleton Ably client.
 * The Ably SDK is dynamically imported only when a user is authenticated,
 * keeping public routes (/ and /login) free of the Ably bundle.
 */
let _ablyClientInstance: Ably.Realtime | null = null;
let _ablyLoadingPromise: Promise<Ably.Realtime | null> | null = null;

export function getAblyClient(): Ably.Realtime | null {
  return _ablyClientInstance;
}

async function loadAblyClient(): Promise<Ably.Realtime | null> {
  if (typeof window === "undefined") return null;
  if (_ablyClientInstance) return _ablyClientInstance;
  if (!_ablyLoadingPromise) {
    _ablyLoadingPromise = import("ably").then((AblyModule) => {
      if (!_ablyClientInstance) {
        const RealtimeCtor = AblyModule.Realtime ?? AblyModule.default?.Realtime;
        _ablyClientInstance = new RealtimeCtor({
          authUrl: "/api/ably/auth",
          autoConnect: false,
        });
      }
      return _ablyClientInstance;
    });
  }
  return _ablyLoadingPromise;
}

export function AblyRealtimeProvider({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuth();
  const [isConnected, setIsConnected] = useState(false);
  const [client, setClient] = useState<Ably.Realtime | null>(null);
  const initialized = useRef(false);

  useEffect(() => {
    let cancelled = false;

    // Only connect when user is authenticated in the browser
    if (!isAuthenticated) {
      // If user logs out, close existing connection gracefully
      if (_ablyClientInstance && _ablyClientInstance.connection.state === "connected") {
        const instance = _ablyClientInstance;
        _ablyClientInstance = null;
        _ablyLoadingPromise = null;
        initialized.current = false;
        instance.close();
        queueMicrotask(() => {
          setClient(null);
          setIsConnected(false);
        });
      }
      return;
    }

    // Already initialized - don't create a second client
    if (initialized.current) return;
    initialized.current = true;

    let cleanupListeners: (() => void) | undefined;

    // Defer real-time WebSocket handshake slightly so primary page data loads first
    const deferTimer = window.setTimeout(() => {
      if (cancelled) return;
      void loadAblyClient().then((ablyClient) => {
        if (cancelled || !ablyClient) {
          initialized.current = false;
          return;
        }

        setClient(ablyClient);

        // Handlers
        const onConnected = () => {
          setIsConnected(true);
          console.log("[Ably] Secure real-time connection established.");
        };
        const onDisconnected = () => {
          setIsConnected(false);
          console.warn("[Ably] Disconnected. Will retry automatically.");
        };
        const onSuspended = () => {
          setIsConnected(false);
          console.warn("[Ably] Connection suspended (likely a transient auth/network issue). Retrying...");
          ablyClient.connect();
        };
        const onFailed = () => {
          console.error("[Ably] Connection permanently failed.");
          setIsConnected(false);
        };

        ablyClient.connection.on("connected", onConnected);
        ablyClient.connection.on("disconnected", onDisconnected);
        ablyClient.connection.on("suspended", onSuspended);
        ablyClient.connection.on("failed", onFailed);

        // Only connect if not already connecting/connected
        const state = ablyClient.connection.state;
        if (state === "initialized" || state === "closed" || state === "suspended") {
          ablyClient.connect();
        }

        cleanupListeners = () => {
          ablyClient.connection.off("connected", onConnected);
          ablyClient.connection.off("disconnected", onDisconnected);
          ablyClient.connection.off("suspended", onSuspended);
          ablyClient.connection.off("failed", onFailed);
        };
      });
    }, 800);

    return () => {
      cancelled = true;
      window.clearTimeout(deferTimer);
      cleanupListeners?.();
    };
  }, [isAuthenticated]);

  return (
    <RealtimeContext.Provider value={{ isConnected, client }}>
      {children}
    </RealtimeContext.Provider>
  );
}

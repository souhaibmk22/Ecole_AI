"use client";

import { io, Socket } from "socket.io-client";
import { API_BASE_URL } from "./api";

let socketInstance: Socket | null = null;
let currentToken: string | null = null;

function getSocketBaseUrl(): string {
  return API_BASE_URL.replace(/\/api\/?$/, "");
}

/**
 * Retourne un client Socket.IO singleton connecté à l'API Gateway (:4000).
 * Réutilise la connexion tant que le JWT est identique.
 */
export function getRealtimeSocket(token?: string | null): Socket | null {
  if (typeof window === "undefined" || !token) return null;

  if (socketInstance && currentToken === token) {
    if (!socketInstance.connected) {
      socketInstance.connect();
    }
    return socketInstance;
  }

  if (socketInstance) {
    socketInstance.disconnect();
    socketInstance = null;
  }

  currentToken = token;
  socketInstance = io(getSocketBaseUrl(), {
    auth: { token },
    transports: ["websocket", "polling"],
    reconnection: true,
    reconnectionAttempts: 8,
    reconnectionDelay: 1000,
    timeout: 8000,
  });

  return socketInstance;
}

export function disconnectRealtimeSocket() {
  if (socketInstance) {
    socketInstance.disconnect();
    socketInstance = null;
    currentToken = null;
  }
}

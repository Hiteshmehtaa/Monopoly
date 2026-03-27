import { io } from "socket.io-client";

const socketUrl = import.meta.env.VITE_SOCKET_URL || "http://localhost:5001";
const SESSION_KEY = "monopoly-realtime-session-id";
const LEGACY_SESSION_KEY = "monopoly-realtime-session-id";

export const socket = io(socketUrl, {
  autoConnect: false,
  transports: ["websocket", "polling"],
});

function getSessionStorage() {
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

function getLegacyStorage() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function getSessionId() {
  const sessionStorage = getSessionStorage();

  const existing = sessionStorage?.getItem(SESSION_KEY);

  if (existing) {
    return existing;
  }

  // Migrate away from localStorage so separate windows can join as unique players.
  const legacyStorage = getLegacyStorage();
  const legacyValue = legacyStorage?.getItem(LEGACY_SESSION_KEY);

  if (legacyValue) {
    sessionStorage?.setItem(SESSION_KEY, legacyValue);
    legacyStorage?.removeItem(LEGACY_SESSION_KEY);
    return legacyValue;
  }

  const nextValue = window.crypto.randomUUID();
  sessionStorage?.setItem(SESSION_KEY, nextValue);
  return nextValue;
}

export function resetSessionId() {
  const nextValue = window.crypto.randomUUID();
  const sessionStorage = getSessionStorage();
  sessionStorage?.setItem(SESSION_KEY, nextValue);
  return nextValue;
}

export function connectSocket(username, options = {}) {
  const { forceNewIdentity = false } = options;

  const sessionId = forceNewIdentity ? resetSessionId() : getSessionId();
  const previousAuth = socket.auth || {};

  socket.auth = {
    sessionId,
    username,
  };

  if (socket.connected) {
    const identityChanged =
      previousAuth.sessionId !== sessionId || previousAuth.username !== username;

    if (!identityChanged) {
      return Promise.resolve(socket);
    }

    socket.disconnect();
  }

  return new Promise((resolve, reject) => {
    const handleConnect = () => {
      cleanup();
      resolve(socket);
    };

    const handleError = (error) => {
      cleanup();
      reject(error);
    };

    const cleanup = () => {
      socket.off("connect", handleConnect);
      socket.off("connect_error", handleError);
    };

    socket.on("connect", handleConnect);
    socket.on("connect_error", handleError);
    socket.connect();
  });
}

export function emitWithAck(eventName, payload) {
  return new Promise((resolve, reject) => {
    socket.timeout(5000).emit(eventName, payload, (error, response) => {
      if (error) {
        reject(error);
        return;
      }

      if (!response?.ok) {
        reject(new Error(response?.message || "Request failed"));
        return;
      }

      resolve(response);
    });
  });
}

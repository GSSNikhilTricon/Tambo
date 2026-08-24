import { io } from "socket.io-client";

// Same-origin connection — the server serves this built app itself,
// so no URL configuration is needed in production or dev (via the Vite proxy).
export const socket = io({ autoConnect: true });

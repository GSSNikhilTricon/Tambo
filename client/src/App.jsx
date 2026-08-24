import React from "react";
import HostView from "./HostView.jsx";
import PlayerView from "./PlayerView.jsx";

export default function App() {
  const isHost = window.location.pathname.replace(/\/+$/, "") === "/host";
  return isHost ? <HostView /> : <PlayerView />;
}

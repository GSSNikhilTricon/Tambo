import React, { useEffect, useState } from "react";
import { socket } from "./socket.js";

const PATTERN_ORDER = ["earlyFive", "topLine", "middleLine", "bottomLine", "fourCorners", "fullHouse"];
const PATTERN_LABELS = {
  earlyFive: "Early Five",
  topLine: "Top Line",
  middleLine: "Middle Line",
  bottomLine: "Bottom Line",
  fourCorners: "Four Corners",
  fullHouse: "Full House",
};

export default function HostView() {
  const [joined, setJoined] = useState(false);
  const [passcode, setPasscode] = useState("");
  const [error, setError] = useState("");

  const [calledNumbers, setCalledNumbers] = useState([]);
  const [lastFive, setLastFive] = useState([]);
  const [wonPatterns, setWonPatterns] = useState({});
  const [justCalled, setJustCalled] = useState(null);

  useEffect(() => {
    socket.on("state:sync", (s) => {
      setCalledNumbers(s.calledNumbers || []);
      setLastFive(s.lastFive || []);
      setWonPatterns(s.wonPatterns || {});
    });
    socket.on("number:called", (s) => {
      setCalledNumbers(s.calledNumbers || []);
      setLastFive(s.lastFive || []);
      setWonPatterns(s.wonPatterns || {});
      setJustCalled(s.number);
    });
    socket.on("game:reset", (s) => {
      setCalledNumbers(s.calledNumbers || []);
      setLastFive(s.lastFive || []);
      setWonPatterns(s.wonPatterns || {});
      setJustCalled(null);
    });
    return () => {
      socket.off("state:sync");
      socket.off("number:called");
      socket.off("game:reset");
    };
  }, []);

  const calledSet = new Set(calledNumbers);

  function submitPasscode(e) {
    e.preventDefault();
    setError("");
    socket.emit("host:join", passcode, (res) => {
      if (res?.error) {
        setError(res.error);
        return;
      }
      setCalledNumbers(res.calledNumbers || []);
      setLastFive(res.lastFive || []);
      setWonPatterns(res.wonPatterns || {});
      setJoined(true);
    });
  }

  function draw() {
    socket.emit("host:draw");
  }

  function reset() {
    if (window.confirm("Reset the whole game? This clears all called numbers, tickets, and winners.")) {
      socket.emit("host:reset");
    }
  }

  if (!joined) {
    return (
      <div className="screen">
        <div className="card host-passcode-gate">
          <p className="eyebrow">Host access</p>
          <h1 className="title" style={{ fontSize: 28 }}>
            Enter the host passcode
          </h1>
          {error && <div className="error-banner">{error}</div>}
          <form onSubmit={submitPasscode}>
            <input
              type="password"
              className="text-input"
              placeholder="Passcode"
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              autoFocus
            />
            <button className="btn btn-primary" style={{ width: "100%", marginTop: 14 }} type="submit">
              Enter
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="screen">
      <div className="host-header">
        <div>
          <p className="eyebrow">Tambola — Host Board</p>
          <h1 className="title">{calledNumbers.length} of 90 called</h1>
        </div>
        <div className="draw-panel">
          <span className="remaining-count">{90 - calledNumbers.length} numbers left</span>
          <button className="btn btn-primary" onClick={draw} disabled={calledNumbers.length >= 90}>
            {calledNumbers.length >= 90 ? "All numbers called" : "Draw number"}
          </button>
          <button className="btn btn-ghost" onClick={reset}>
            Reset game
          </button>
        </div>
      </div>

      <div className="last-five">
        <span className="last-five-label">Last called</span>
        {lastFive.length === 0 && <span className="remaining-count">No numbers yet</span>}
        {lastFive.map((n, i) => (
          <div
            className={`chip chip-lg called ${i === 0 && n === justCalled ? "just-called" : ""}`}
            key={n}
          >
            {n}
          </div>
        ))}
      </div>

      <div className="board-grid">
        {Array.from({ length: 90 }, (_, i) => i + 1).map((n) => (
          <div key={n} className={`chip ${calledSet.has(n) ? "called" : ""} ${n === justCalled ? "just-called" : ""}`}>
            {n}
          </div>
        ))}
      </div>

      <div className="card winners-panel">
        <h2>Prizes</h2>
        <div className="winners-list">
          {PATTERN_ORDER.map((p) => {
            const won = wonPatterns[p];
            return (
              <div className={`winner-row ${won ? "" : "pending"}`} key={p}>
                <span className="pattern">{PATTERN_LABELS[p]}</span>
                <span className="name">{won ? won.name : "Unclaimed"}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

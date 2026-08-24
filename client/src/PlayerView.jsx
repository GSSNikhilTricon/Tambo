import React, { useEffect, useRef, useState } from "react";
import { socket } from "./socket.js";
import Ticket from "./Ticket.jsx";

const PATTERN_ORDER = ["earlyFive", "topLine", "middleLine", "bottomLine", "fourCorners", "fullHouse"];
const PATTERN_LABELS = {
  earlyFive: "Early Five",
  topLine: "Top Line",
  middleLine: "Middle Line",
  bottomLine: "Bottom Line",
  fourCorners: "Four Corners",
  fullHouse: "Full House",
};

const STORAGE_KEY = "tambola_player_id";

export default function PlayerView() {
  const [stage, setStage] = useState("join"); // join | picking | playing
  const [name, setName] = useState("");
  const [playerId, setPlayerId] = useState(null);
  const [tickets, setTickets] = useState([]);
  const [pickIndex, setPickIndex] = useState(null);
  const [activeTicket, setActiveTicket] = useState(null);

  const [calledNumbers, setCalledNumbers] = useState([]);
  const [lastFive, setLastFive] = useState([]);
  const [wonPatterns, setWonPatterns] = useState({});
  const [crossed, setCrossed] = useState(new Set());

  const [toast, setToast] = useState(null);
  const [winnerBanner, setWinnerBanner] = useState(null);
  const toastTimer = useRef(null);
  const bannerTimer = useRef(null);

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
    });
    socket.on("winner:announced", (w) => {
      setWonPatterns((prev) => ({ ...prev, [w.pattern]: { name: w.name, patternLabel: w.patternLabel } }));
      setWinnerBanner(`${w.name} won ${w.patternLabel}!`);
      clearTimeout(bannerTimer.current);
      bannerTimer.current = setTimeout(() => setWinnerBanner(null), 5000);
    });
    socket.on("game:reset", () => {
      window.localStorage.removeItem(STORAGE_KEY);
      window.location.reload();
    });
    return () => {
      socket.off("state:sync");
      socket.off("number:called");
      socket.off("winner:announced");
      socket.off("game:reset");
    };
  }, []);

  function showToast(msg) {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 3200);
  }

  function join(e) {
    e.preventDefault();
    const existingId = window.localStorage.getItem(STORAGE_KEY);
    socket.emit("player:join", { name, playerId: existingId }, (res) => {
      setPlayerId(res.playerId);
      window.localStorage.setItem(STORAGE_KEY, res.playerId);
      setTickets(res.tickets);
      setCalledNumbers(res.calledNumbers || []);
      setLastFive(res.lastFive || []);
      setWonPatterns(res.wonPatterns || {});

      if (res.selectedTicket) {
        setActiveTicket(res.selectedTicket);
        setStage("playing");
      } else {
        setStage("picking");
      }
    });
  }

  function confirmTicket() {
    if (pickIndex == null) return;
    socket.emit("player:selectTicket", { playerId, ticketIndex: pickIndex }, (res) => {
      if (res.error) {
        showToast(res.error);
        return;
      }
      setActiveTicket(res.ticket);
      setStage("playing");
    });
  }

  function toggleCross(num) {
    setCrossed((prev) => {
      const next = new Set(prev);
      if (next.has(num)) next.delete(num);
      else next.add(num);
      return next;
    });
  }

  function claim(pattern) {
    socket.emit("player:claimWin", { playerId, pattern }, (res) => {
      if (res.error) {
        showToast(res.error);
      } else {
        showToast(`Claim sent for ${PATTERN_LABELS[pattern]} — nice!`);
      }
    });
  }

  const calledSet = new Set(calledNumbers);

  if (stage === "join") {
    return (
      <div className="screen">
        <div className="card join-form">
          <p className="eyebrow">Tambola</p>
          <h1 className="title" style={{ fontSize: 28 }}>
            Enter your name
          </h1>
          <p className="subtitle">You'll get 6 tickets to choose from.</p>
          <form onSubmit={join}>
            <input
              className="text-input"
              placeholder="Your name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoFocus
              required
            />
            <button className="btn btn-primary" type="submit">
              Get my tickets
            </button>
          </form>
        </div>
      </div>
    );
  }

  if (stage === "picking") {
    return (
      <div className="screen">
        <p className="eyebrow">Choose one</p>
        <h1 className="title">Pick your ticket</h1>
        <p className="subtitle">Tap a ticket to preview it, then confirm. You can't change it later.</p>

        <div className="ticket-picker-grid">
          {tickets.map((t, i) => (
            <div key={i}>
              <div
                className={`ticket-pick-card ${pickIndex === i ? "selected" : ""}`}
                onClick={() => setPickIndex(i)}
              >
                <Ticket ticket={t} calledSet={new Set()} crossed={new Set()} interactive={false} />
              </div>
              <p className="pick-label">Ticket {i + 1}</p>
            </div>
          ))}
        </div>

        <button
          className="btn btn-primary"
          style={{ width: "100%", marginTop: 24 }}
          disabled={pickIndex == null}
          onClick={confirmTicket}
        >
          {pickIndex == null ? "Select a ticket above" : `Play with Ticket ${pickIndex + 1}`}
        </button>
      </div>
    );
  }

  return (
    <div className="screen">
      {winnerBanner && <div className="winner-banner">{winnerBanner}</div>}

      <div className="player-toolbar">
        <div>
          <p className="eyebrow">Tambola</p>
          <span className="player-name-badge">{name}</span>
        </div>
        <div className="last-five">
          <span className="last-five-label">Last called</span>
          {lastFive.length === 0 && <span className="remaining-count">Waiting for host…</span>}
          {lastFive.map((n) => (
            <div className="chip called" key={n}>
              {n}
            </div>
          ))}
        </div>
      </div>

      <div className="active-ticket-wrap">
        <Ticket ticket={activeTicket} calledSet={calledSet} crossed={crossed} onCellClick={toggleCross} />
      </div>

      <div className="patterns-grid">
        {PATTERN_ORDER.map((p) => {
          const won = wonPatterns[p];
          return (
            <button
              key={p}
              className={`pattern-btn ${won ? "won" : ""}`}
              disabled={!!won}
              onClick={() => claim(p)}
            >
              {won ? `${PATTERN_LABELS[p]} ✓ ${won.name}` : `Claim ${PATTERN_LABELS[p]}`}
            </button>
          );
        })}
      </div>

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}

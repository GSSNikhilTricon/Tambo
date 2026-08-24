const express = require("express");
const http = require("http");
const path = require("path");
const crypto = require("crypto");
const { Server } = require("socket.io");
const { generateTicketSet } = require("./ticketGenerator");
const { checkPattern, PATTERNS, PATTERN_LABELS } = require("./winChecker");

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });

const PORT = process.env.PORT || 3000;
// Change this before deploying, or set HOST_PASSCODE in your environment.
const HOST_PASSCODE = process.env.HOST_PASSCODE || "tambola123";

// ---------------- In-memory game state ----------------
const calledSet = new Set();
const state = {
  calledNumbers: [], // in call order
  wonPatterns: {}, // pattern -> { name, patternLabel }
  gameStarted: false,
};

const players = new Map(); // playerId -> { name, tickets, ticket, ticketIndex, socketId }
const socketToPlayer = new Map(); // socket.id -> playerId
let hostSocketId = null;

function publicState() {
  return {
    calledNumbers: state.calledNumbers,
    lastFive: state.calledNumbers.slice(-5).reverse(),
    wonPatterns: state.wonPatterns,
    gameStarted: state.gameStarted,
    remaining: 90 - state.calledNumbers.length,
  };
}

function resetGame() {
  calledSet.clear();
  state.calledNumbers = [];
  state.wonPatterns = {};
  state.gameStarted = false;
  players.clear();
  socketToPlayer.clear();
}

io.on("connection", (socket) => {
  socket.emit("state:sync", publicState());

  // ---------------- Host ----------------
  socket.on("host:join", (passcode, cb) => {
    if (passcode !== HOST_PASSCODE) {
      return cb && cb({ error: "Wrong passcode" });
    }
    hostSocketId = socket.id;
    cb && cb({ success: true, ...publicState() });
  });

  socket.on("host:draw", () => {
    if (socket.id !== hostSocketId) return;
    if (calledSet.size >= 90) return;
    let num;
    do {
      num = Math.floor(Math.random() * 90) + 1;
    } while (calledSet.has(num));
    calledSet.add(num);
    state.calledNumbers.push(num);
    state.gameStarted = true;
    io.emit("number:called", { number: num, ...publicState() });
  });

  socket.on("host:reset", () => {
    if (socket.id !== hostSocketId) return;
    resetGame();
    io.emit("game:reset", publicState());
  });

  // ---------------- Players ----------------
  socket.on("player:join", ({ name, playerId }, cb) => {
    let id = playerId;
    let player = id ? players.get(id) : null;

    if (!player) {
      id = crypto.randomUUID();
      player = {
        name: (name || "Player").trim().slice(0, 40),
        tickets: generateTicketSet(),
        ticket: null,
        ticketIndex: null,
        socketId: socket.id,
      };
      players.set(id, player);
    } else {
      player.socketId = socket.id;
      if (name) player.name = name.trim().slice(0, 40);
    }

    socketToPlayer.set(socket.id, id);
    cb({
      playerId: id,
      name: player.name,
      tickets: player.tickets,
      selectedTicket: player.ticket,
      ticketIndex: player.ticketIndex,
      ...publicState(),
    });
  });

  socket.on("player:selectTicket", ({ playerId, ticketIndex }, cb) => {
    const player = players.get(playerId);
    if (!player) return cb({ error: "Join first" });
    if (ticketIndex < 0 || ticketIndex >= player.tickets.length) {
      return cb({ error: "Invalid ticket index" });
    }
    player.ticket = player.tickets[ticketIndex];
    player.ticketIndex = ticketIndex;
    cb({ success: true, ticket: player.ticket, ...publicState() });
  });

  socket.on("player:claimWin", ({ playerId, pattern }, cb) => {
    const player = players.get(playerId);
    if (!player || !player.ticket) return cb({ error: "Pick a ticket first" });
    if (!PATTERNS.includes(pattern)) return cb({ error: "Unknown pattern" });
    if (state.wonPatterns[pattern]) {
      return cb({ error: `Already claimed by ${state.wonPatterns[pattern].name}` });
    }
    const valid = checkPattern(pattern, player.ticket, calledSet);
    if (!valid) return cb({ error: "Not a valid claim yet — keep checking your numbers" });

    state.wonPatterns[pattern] = { name: player.name, patternLabel: PATTERN_LABELS[pattern] };
    io.emit("winner:announced", {
      name: player.name,
      pattern,
      patternLabel: PATTERN_LABELS[pattern],
    });
    cb({ success: true });
  });

  socket.on("disconnect", () => {
    if (socket.id === hostSocketId) hostSocketId = null;
    socketToPlayer.delete(socket.id);
  });
});

// ---------------- Serve built client ----------------
const clientDist = path.join(__dirname, "../client/dist");
app.use(express.static(clientDist));
app.get("*", (req, res) => {
  res.sendFile(path.join(clientDist, "index.html"));
});

server.listen(PORT, () => {
  console.log(`Tambola server running on port ${PORT}`);
  console.log(`Host passcode: ${HOST_PASSCODE}`);
});

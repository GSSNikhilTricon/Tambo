const PATTERNS = ["earlyFive", "topLine", "middleLine", "bottomLine", "fourCorners", "fullHouse"];

const PATTERN_LABELS = {
  earlyFive: "Early Five",
  topLine: "Top Line",
  middleLine: "Middle Line",
  bottomLine: "Bottom Line",
  fourCorners: "Four Corners",
  fullHouse: "Full House",
};

function ticketNumbers(ticket) {
  const nums = [];
  for (const row of ticket) for (const n of row) if (n != null) nums.push(n);
  return nums;
}

function rowNumbers(ticket, rowIndex) {
  return ticket[rowIndex].filter((n) => n != null);
}

function fourCornerNumbers(ticket) {
  const top = rowNumbers(ticket, 0);
  const bottom = rowNumbers(ticket, 2);
  if (top.length === 0 || bottom.length === 0) return [];
  return [top[0], top[top.length - 1], bottom[0], bottom[bottom.length - 1]];
}

function checkPattern(pattern, ticket, calledSet) {
  switch (pattern) {
    case "earlyFive": {
      const marked = ticketNumbers(ticket).filter((n) => calledSet.has(n));
      return marked.length >= 5;
    }
    case "topLine":
      return rowNumbers(ticket, 0).every((n) => calledSet.has(n));
    case "middleLine":
      return rowNumbers(ticket, 1).every((n) => calledSet.has(n));
    case "bottomLine":
      return rowNumbers(ticket, 2).every((n) => calledSet.has(n));
    case "fourCorners": {
      const corners = fourCornerNumbers(ticket);
      return corners.length === 4 && corners.every((n) => calledSet.has(n));
    }
    case "fullHouse":
      return ticketNumbers(ticket).every((n) => calledSet.has(n));
    default:
      return false;
  }
}

module.exports = { checkPattern, PATTERNS, PATTERN_LABELS, ticketNumbers };

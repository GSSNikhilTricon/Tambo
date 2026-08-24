// Generates one full "strip" of 6 Tambola/Housie tickets.
// Rules enforced:
// - 90 numbers total (1-90), each appears exactly once across the 6 tickets
// - Each ticket: 3 rows x 9 columns, 15 numbers per ticket, 5 numbers per row
// - Column c holds numbers from a fixed range (col 0: 1-9, col 1: 10-19, ... col 8: 80-90)
// - Each column has between 1 and 3 numbers per ticket
// - Numbers within a column read top-to-bottom in ascending order

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function columnRanges() {
  const ranges = [[1, 9]];
  for (let c = 1; c <= 7; c++) ranges.push([c * 10, c * 10 + 9]);
  ranges.push([80, 90]);
  return ranges;
}

// Returns a 6x9 matrix: counts[ticket][col] = how many numbers that ticket
// draws from that column. Satisfies column totals, ticket totals of 15, and
// a max of 3 per column per ticket.
function generateColumnCounts() {
  const sizes = [9, 10, 10, 10, 10, 10, 10, 10, 11];
  for (let attempt = 0; attempt < 3000; attempt++) {
    // Every ticket must have at least one number in every column, so seed
    // that first, then randomly distribute the remainder of each column.
    const counts = Array.from({ length: 6 }, () => Array(9).fill(1));
    const ticketTotals = Array(6).fill(9); // 9 columns x 1 each
    let failed = false;

    for (let c = 0; c < 9 && !failed; c++) {
      let remaining = sizes[c] - 6;
      let guard = 0;
      while (remaining > 0) {
        guard++;
        if (guard > 2000) { failed = true; break; }
        const candidates = [0, 1, 2, 3, 4, 5].filter(
          (t) => counts[t][c] < 3 && ticketTotals[t] < 15
        );
        if (candidates.length === 0) { failed = true; break; }
        const t = candidates[Math.floor(Math.random() * candidates.length)];
        counts[t][c]++;
        ticketTotals[t]++;
        remaining--;
      }
    }

    if (!failed && ticketTotals.every((x) => x === 15)) return counts;
  }
  throw new Error("Could not balance column counts, retrying generation");
}

// Given one ticket's per-column counts (9 numbers, each 0-3, summing to 15),
// decide which of the 3 rows each column's numbers land in, so every row
// ends up with exactly 5 numbers.
function assignRows(colCounts) {
  for (let attempt = 0; attempt < 2000; attempt++) {
    const rowCounts = [0, 0, 0];
    const grid = Array.from({ length: 3 }, () => Array(9).fill(false));
    let failed = false;

    for (let c = 0; c < 9; c++) {
      const need = colCounts[c];
      const availableRows = [0, 1, 2].filter((r) => rowCounts[r] < 5);
      if (availableRows.length < need) { failed = true; break; }
      const chosen = shuffle(availableRows).slice(0, need);
      chosen.forEach((r) => { grid[r][c] = true; rowCounts[r]++; });
    }

    if (!failed && rowCounts.every((x) => x === 5)) return grid;
  }
  throw new Error("Could not lay out rows, retrying generation");
}

function generateTicketSet() {
  for (let outerAttempt = 0; outerAttempt < 100; outerAttempt++) {
    try {
      const ranges = columnRanges();
      const pools = ranges.map(([lo, hi]) => {
        const arr = [];
        for (let n = lo; n <= hi; n++) arr.push(n);
        return shuffle(arr);
      });

      const colCounts = generateColumnCounts(); // [ticket][col]
      const tickets = [];

      for (let t = 0; t < 6; t++) {
        const countsForTicket = colCounts[t];
        const grid = assignRows(countsForTicket); // 3x9 booleans
        const numberGrid = Array.from({ length: 3 }, () => Array(9).fill(null));

        for (let c = 0; c < 9; c++) {
          const rowsForCol = [0, 1, 2].filter((r) => grid[r][c]);
          const nums = [];
          for (let i = 0; i < rowsForCol.length; i++) nums.push(pools[c].pop());
          nums.sort((a, b) => a - b);
          rowsForCol
            .slice()
            .sort((a, b) => a - b)
            .forEach((r, idx) => { numberGrid[r][c] = nums[idx]; });
        }

        tickets.push(numberGrid);
      }

      return tickets;
    } catch (e) {
      continue;
    }
  }
  throw new Error("Could not generate a valid ticket strip after many attempts");
}

module.exports = { generateTicketSet };

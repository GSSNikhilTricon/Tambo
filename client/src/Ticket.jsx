import React from "react";

// ticket: 3x9 array of numbers/null
// calledSet: Set<number> of numbers announced so far
// crossed: Set<number> of numbers the player has manually crossed
// onCellClick(number): called only for cells the player is allowed to cross
export default function Ticket({ ticket, calledSet, crossed, onCellClick, interactive = true }) {
  return (
    <div className="ticket">
      {ticket.map((row, rIdx) => (
        <div className="ticket-row" key={rIdx}>
          {row.map((num, cIdx) => {
            if (num == null) {
              return <div className="ticket-cell blank" key={cIdx} />;
            }
            const isCalled = calledSet.has(num);
            const isCrossed = crossed.has(num);
            const classes = ["ticket-cell"];
            if (interactive) classes.push("playable");
            if (interactive && isCalled && !isCrossed) classes.push("callable");
            if (isCrossed) classes.push("crossed");

            return (
              <div
                className={classes.join(" ")}
                key={cIdx}
                onClick={() => {
                  if (interactive && isCalled && onCellClick) onCellClick(num);
                }}
              >
                {num}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

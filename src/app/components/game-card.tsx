import Link from "next/link";
import { RUN_A } from "@/app/play/sprites";

const TITLE = "A Day in the Life of a Developer";

/** The game's runner, drawn from the same pixel map the game uses. */
function Runner() {
  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 ${RUN_A[0].length} ${RUN_A.length}`}
      className="h-10 w-auto shrink-0 text-foreground"
      shapeRendering="crispEdges"
    >
      {RUN_A.flatMap((row, y) =>
        [...row].map((cell, x) =>
          cell === "X" ? (
            <rect
              // biome-ignore lint/suspicious/noArrayIndexKey: a fixed pixel map
              key={`${x}-${y}`}
              x={x}
              y={y}
              width={1}
              height={1}
              fill="currentColor"
            />
          ) : null
        )
      )}
    </svg>
  );
}

/** The card at the end of the resume that invites a reader to play. */
export function GameCard() {
  return (
    <aside
      aria-label="A small game"
      className="flex items-center gap-4 rounded-lg bg-muted p-4"
    >
      <Runner />
      <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-sans text-[17px] font-semibold text-foreground">
            Need a break?
          </p>
          <p className="mt-1 text-[15px] text-body">
            Thanks for reading this far. I made a small game: {TITLE}.
          </p>
        </div>
        <Link
          href="/play"
          aria-label={`Play ${TITLE}`}
          className="shrink-0 self-start rounded-md bg-foreground px-3 py-1.5 text-sm text-background transition-opacity hover:opacity-90 sm:self-auto"
        >
          Play →
        </Link>
      </div>
    </aside>
  );
}

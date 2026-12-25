export const STAGE_WIDTH = 196
export const STAGE_GAP = 72
/** From one row of stages to the next: room for the tallest stage and the turn down to the next row. */
export const ROW_STEP = 230
/** How far down a stage its heading's middle is, where its side edges attach. */
export const STAGE_HEAD_MIDDLE = 22

/** The most tickets a stage lists before it says how many more. */
export const STAGE_TICKETS_SHOWN = 4

/** How long a move stays drawn as a ticket travelling down its edge. */
export const MOVE_SHOWN_MS = 2600
/** The most tickets drawn travelling down one edge at once: a bulk move is still a few dots, not a crowd. */
export const MOVES_DRAWN = 3

/** How the whole flow is fitted to its space: a little room round it, never larger than life. */
export const FIT_VIEW = { padding: 0.08, maxZoom: 1 }

/** How long the space must stay one size before the flow is fitted to it again: once a panel has slid open, not on
 *  every frame of it. */
export const FIT_SETTLE_MS = 150

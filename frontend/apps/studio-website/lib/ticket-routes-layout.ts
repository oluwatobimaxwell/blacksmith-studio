import { diagramCurve } from './diagram-curve'

/** Where the ticket-routing diagram's boxes sit, in its own units: the SVG scales them to its width. */
const ROW = { top: 44, height: 40, step: 47, count: 8 }
const rowTops = Array.from({ length: ROW.count }, (_, index) => ROW.top + index * ROW.step)
const MID = ROW.top + ((ROW.count - 1) * ROW.step + ROW.height) / 2
const TICKET = { x: 24, y: MID - 38, width: 176, height: 76 }
const TEAMMATE = { x: 292, width: 214 }
const PR = { x: 590, y: MID - 96, width: 186, height: 56 }
const REVIEWER = { x: 590, y: MID + 40, width: 186, height: 56 }

export const TICKET_ROUTES_LAYOUT = {
  width: 800,
  height: ROW.top + (ROW.count - 1) * ROW.step + ROW.height + 20,
  rowHeight: ROW.height,
  rowTops,
  ticket: TICKET,
  teammate: TEAMMATE,
  pr: PR,
  reviewer: REVIEWER,
  labelY: ROW.top - 16,
  /** From the ticket to each teammate. */
  inPaths: rowTops.map((top) => diagramCurve(TICKET.x + TICKET.width, MID, TEAMMATE.x, top + ROW.height / 2)),
  /** From each teammate to the pull request. */
  outPaths: rowTops.map((top) =>
    diagramCurve(TEAMMATE.x + TEAMMATE.width, top + ROW.height / 2, PR.x, PR.y + PR.height / 2),
  ),
  toReviewer: `M${PR.x + PR.width / 2} ${PR.y + PR.height}V${REVIEWER.y}`,
}

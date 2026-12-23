import { FlowBoardScreen, useFlowBoardPage } from '@/pages/flow-board'

/** A Flow project's board, as its own page has it, in the Tickets tab. */
export function WorkFlowBoard() {
  return <FlowBoardScreen page={useFlowBoardPage()} />
}

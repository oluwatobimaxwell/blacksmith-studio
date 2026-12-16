import { agentSummary } from '../agent/agent-summary'
import { boardChanges } from '../agent/board-changes'
import { centreOf } from '../model/geometry'
import { boundsOfElement } from '../registry/element-geometry'
import { NO_AGENT, type AgentActions } from './agent-state'
import { boardArrived } from './board-arrived'
import { stepped } from './board-history'
import type { BoardStore } from './board-state'

type Set = (partial: Partial<BoardStore>) => void
type Get = () => BoardStore

/** The store's actions for an agent at work. Its writes are steps people can undo, but are not handed back to be
 *  kept: they came from where the board is kept. */
export function agentActions(set: Set, get: Get): AgentActions {
  return {
    agentStarts: (agent) =>
      set({ ...NO_AGENT, agent, agentCursor: agent.claim && centreOf(agent.claim), following: true }),
    agentClaims: (agent) =>
      set({
        agent,
        ...(get().agentWriteCount === 0 && agent.claim ? { agentCursor: centreOf(agent.claim) } : {}),
      }),
    agentWrites: (board) => {
      const { board: before, gestureStart, history, marks, agentWriteCount } = get()
      const write = agentWriteCount + 1
      const { added, changed } = boardChanges(before, board)
      const last = [...added, ...changed].at(-1)
      const element = last ? board.elements[last] : undefined
      const box = element && boundsOfElement(element, board)
      set({
        ...boardArrived(board, before, gestureStart),
        history: stepped(history, gestureStart ?? before),
        agentWriteCount: write,
        marks: {
          ...marks,
          ...Object.fromEntries(changed.map((id) => [id, { kind: marks[id]?.kind ?? 'changed', write }])),
          ...Object.fromEntries(added.map((id) => [id, { kind: 'added', write }])),
        },
        ...(box ? { agentCursor: centreOf(box) } : {}),
      })
    },
    agentEnds: () => {
      const { agent, marks } = get()
      set({
        agent: null,
        agentCursor: null,
        following: false,
        agentToast: agent && agentSummary(agent.name, marks),
      })
    },
    stopFollowing: () => set({ following: false }),
    clearAgentToast: () => set({ agentToast: null, marks: {} }),
  }
}

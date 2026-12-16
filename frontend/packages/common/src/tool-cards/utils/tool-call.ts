import type { ReactNode } from 'react'
import type { ConversationToolCard } from '@blacksmith/ui-kit'

/** A card a surface draws for one of its own tools. The shared renderer
 *  shows the running and refused states; `render` gets the rest. */
export interface ToolCardView {
  /** The title while the call runs: "Suggesting tasks". */
  working: string
  /** The title when the call was refused. */
  failed?: string
  /** `callId` tells one call of the tool from another, for a card that acts once per call. */
  render: (card: ConversationToolCard, callId: string) => ReactNode
  /** In place of the shared running state, for a card that acts on what the call was asked to do before it is done. */
  renderWorking?: (input: Record<string, unknown>, callId: string) => ReactNode
}

/** The tool calls the thread draws a card for. Every other call is the
 *  agent's own step, and stays hidden. */
export const CARD_TOOLS = ['draft_sprint_tasks', 'add_task', 'update_task'] as const

export type CardTool = (typeof CARD_TOOLS)[number]

export function isCardTool(name: string): name is CardTool {
  return (CARD_TOOLS as readonly string[]).includes(name)
}

export type ToolCallState = 'working' | 'done' | 'failed'

/** A call is working until its result lands. */
export function toolCallState(card: ConversationToolCard | undefined): ToolCallState {
  if (!card) return 'working'
  return card.ok ? 'done' : 'failed'
}

function taskCount(card: ConversationToolCard | undefined): string {
  const n = card?.tasks?.length ?? 0
  return `${n} ${n === 1 ? 'task' : 'tasks'}`
}

function firstCode(card: ConversationToolCard | undefined): string {
  return card?.tasks?.[0]?.code || 'a task'
}

const TITLES: Record<CardTool, Record<ToolCallState, (card?: ConversationToolCard) => string>> = {
  draft_sprint_tasks: {
    working: () => 'Drafting tasks',
    done: (card) => `Drafted ${taskCount(card)}`,
    failed: () => 'The tasks were not drafted',
  },
  add_task: {
    working: () => 'Adding a task',
    done: (card) => `Added ${firstCode(card)}`,
    failed: () => 'The task was not added',
  },
  update_task: {
    working: () => 'Updating a task',
    done: (card) => `Updated ${firstCode(card)}`,
    failed: () => 'The task was not updated',
  },
}

export function toolCallTitle(tool: CardTool, state: ToolCallState, card: ConversationToolCard | undefined): string {
  return TITLES[tool][state](card)
}

/** Why a call failed, in the tool's own words when it gave some. */
export function toolCallDetail(card: ConversationToolCard | undefined): string {
  return card?.message || 'It did not go through.'
}

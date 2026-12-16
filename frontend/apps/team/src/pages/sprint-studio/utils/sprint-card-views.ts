import { writingCardViews } from '@blacksmith/common/document-editor'
import type { SprintWrite } from './sprint-write'
import { WRITE_TOOLS } from './write-tools'
import { writeLine } from './write-line'

/** The cards the agent's writing leaves in the chat, by tool. */
export const SPRINT_CARD_VIEWS = writingCardViews<SprintWrite>(WRITE_TOOLS, writeLine, 'Put it in the plan')

import type {
  Deployment,
  DeploymentDetail,
  DeployTarget,
  Environment,
  Message,
  ProjectSession,
  SprintStudio,
  SecurityFinding,
  SecurityOverview,
  TaskMessage,
} from '@blacksmith/api'
import type { TicketChat } from '../ledger/ticket-chat'

/** The Security center as a scene has it now: its overview and its open findings. */
export interface SecurityState {
  overview: SecurityOverview
  open: SecurityFinding[]
}

/** Deploys as a scene has them now: the environments as Infrastructures lists them and as a branch's Preview does, and
 *  the deploys it started, each with its log so far. */
export interface DeployState {
  targets: DeployTarget[]
  environments: Environment[]
  started: DeploymentDetail[]
}

/** A recording's story: what it serves in place of the usual data, and what it plays once someone acts, or once the
 *  recorder starts it. */
export interface Scene {
  /** Its chats, by their ticket's or session's id. */
  chats?: Record<string, TicketChat>
  /** Its project sessions, as they stand now, in place of the usual ones with the same id. */
  sessions?: ProjectSession[]
  /** Its sprint being planned. */
  draft?: SprintStudio
  /** Its chats with a teammate outside any ticket, by the teammate. */
  conversations?: Record<string, Message[]>
  /** Someone wrote to a teammate in one of them: the message as saved, after which the scene plays the reply. */
  onConversationMessage?: (slug: string, body: string) => Message
  /** Its Security center. */
  security?: SecurityState
  /** Its Infrastructures. */
  deploys?: DeployState
  /** Someone pressed Deploy on one of its environments: the deploy started, which the scene then runs to its end. */
  onDeploy?: (targetId: string) => Deployment
  /** Someone deployed a branch from its ticket's Preview: the deploy started, run then to its end. */
  onDeployBranch?: (branch: string) => Deployment
  /** Someone wrote in one of its chats: the message as saved, after which the scene plays the teammate's turn. */
  onMessage?: (chatId: string, body: string) => TaskMessage
  /** Plays what happens with nobody acting: a scan running to its end. */
  start?: () => void
}

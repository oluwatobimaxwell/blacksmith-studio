import type { RequestHandler } from 'msw'
import { handlers as testHandlers } from '@/__tests__/mocks/handlers'
import { realtimeHandlers } from '../realtime/realtime-link'
import { ledgerAgentHandlers } from './agents'
import { ledgerAppHandlers } from './apps'
import { ledgerArtifactHandlers } from './artifacts'
import { ledgerAuthHandlers } from './auth'
import { ledgerCodebaseHandlers } from './codebase'
import { ledgerDashboardHandlers } from './dashboard'
import { ledgerDeploymentHandlers } from './deployments'
import { ledgerFlowHandlers } from './flow'
import { ledgerGithubHandlers } from './github'
import { ledgerInfrastructureHandlers } from './infrastructures'
import { ledgerInstanceSetupHandlers } from './instance-setup'
import { ledgerLinkHandlers } from './links'
import { ledgerConnectorHandlers } from './connectors'
import { ledgerConversationHandlers } from './conversations'
import { ledgerPortraitHandlers } from './portraits'
import { ledgerProjectSessionHandlers } from './project-sessions'
import { ledgerRosterHandlers } from './roster'
import { ledgerSearchHandlers } from './search'
import { ledgerSecurityHandlers } from './security'
import { ledgerShellHandlers } from './shell'
import { ledgerSprintHandlers } from './sprints'
import { ledgerTaskChatHandlers } from './task-chat'
import { ledgerTaskHandlers } from './tasks'
import { ledgerTeamHandlers } from './team'
import { ledgerUploadHandlers } from './uploads'

/** Every answer the probe gives the app: Ledger's first, then the tests' handlers for anything Ledger does not answer
 *  yet. MSW uses the first handler that matches, so the backlog comes before a sprint by id. */
export const ledgerHandlers: (RequestHandler | (typeof realtimeHandlers)[number])[] = [
  ...realtimeHandlers,
  ...ledgerFlowHandlers,
  ...ledgerAuthHandlers,
  ...ledgerSearchHandlers,
  ...ledgerArtifactHandlers,
  ...ledgerAgentHandlers,
  ...ledgerAppHandlers,
  ...ledgerTeamHandlers,
  ...ledgerPortraitHandlers,
  ...ledgerRosterHandlers,
  ...ledgerShellHandlers,
  ...ledgerCodebaseHandlers,
  ...ledgerDashboardHandlers,
  ...ledgerDeploymentHandlers,
  ...ledgerGithubHandlers,
  ...ledgerInfrastructureHandlers,
  ...ledgerInstanceSetupHandlers,
  ...ledgerSecurityHandlers,
  ...ledgerConnectorHandlers,
  ...ledgerConversationHandlers,
  ...ledgerLinkHandlers,
  ...ledgerTaskHandlers,
  ...ledgerTaskChatHandlers,
  ...ledgerProjectSessionHandlers,
  ...ledgerSprintHandlers,
  ...ledgerUploadHandlers,
  ...testHandlers,
]

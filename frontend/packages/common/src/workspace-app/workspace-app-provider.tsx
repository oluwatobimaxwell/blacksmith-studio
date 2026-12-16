import { createContext, useContext, type ReactNode } from 'react'
import { OrganizationKindEnum } from '@blacksmith/api'
import { TEAM_KIND } from './team-kind'
import type { WorkspaceApp } from './types'

/** With no provider (a test), every kind is this app's, setup offers a team's, and there is no other app. */
const EVERY_KIND: WorkspaceApp = {
  kinds: Object.values(OrganizationKindEnum),
  setupKinds: [TEAM_KIND],
  otherAppUrl: '',
}

const WorkspaceAppContext = createContext<WorkspaceApp>(EVERY_KIND)

/** Declares, once at the app's root, which workspaces this app shows. `app` must not change between renders. */
export function WorkspaceAppProvider({ app, children }: { app: WorkspaceApp; children: ReactNode }) {
  return <WorkspaceAppContext.Provider value={app}>{children}</WorkspaceAppContext.Provider>
}

export function useWorkspaceApp(): WorkspaceApp {
  return useContext(WorkspaceAppContext)
}

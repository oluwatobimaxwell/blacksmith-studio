import { TEAM_KIND, type WorkspaceApp } from '@blacksmith/common/workspace-app'

/** The app other workspace kinds live in, when a product built on Studio has one. `VITE_MAIN_APP_URL` names it. */
export const MAIN_APP_URL = (import.meta.env.VITE_MAIN_APP_URL || 'http://localhost:5173').replace(/\/$/, '')

/** Only team workspaces live here; every other kind lives in the main app. */
export const WORKSPACE_APP: WorkspaceApp = { kinds: ['team'], setupKinds: [TEAM_KIND], otherAppUrl: MAIN_APP_URL }

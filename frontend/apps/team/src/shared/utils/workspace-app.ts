import { TEAM_KIND, type WorkspaceApp } from '@blacksmith/common/workspace-app'

/** The main Blacksmith Experience app. `VITE_MAIN_APP_URL` points each environment at its own. */
export const MAIN_APP_URL = (import.meta.env.VITE_MAIN_APP_URL || 'https://app.blacksmithexp.dev').replace(/\/$/, '')

/** Only team workspaces live here; every other kind lives in the main app. */
export const WORKSPACE_APP: WorkspaceApp = { kinds: ['team'], setupKinds: [TEAM_KIND], otherAppUrl: MAIN_APP_URL }

import { Outlet } from 'react-router-dom'
import { AuthFrame } from './auth-frame'
import type { PanelStory } from './panel-story'
import { StoryPanel } from './story-panel'
import { TEAM_STORY } from './team-story'

interface AuthLayoutProps {
  /** The stories the picture panel plays in turn. Defaults to Blacksmith Studio's own. */
  stories?: PanelStory[]
}

const STUDIO_STORIES = [TEAM_STORY]

/**
 * Shared auth-page chrome. Apps consume it via
 * `createAuthRoutes({ authLayout: <AuthLayout /> }, ...)`.
 */
export function AuthLayout({ stories = STUDIO_STORIES }: AuthLayoutProps) {
  return (
    <AuthFrame picture={<StoryPanel stories={stories} />}>
      <Outlet />
    </AuthFrame>
  )
}

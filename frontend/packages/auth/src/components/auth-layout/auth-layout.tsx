import { Outlet } from 'react-router-dom'
import { AuthFrame } from './auth-frame'
import { CentredAuthFrame } from './centred-auth-frame'
import type { PanelStory } from './panel-story'
import { StoryPanel } from './story-panel'

interface AuthLayoutProps {
  /** Stories for the picture panel to play in turn, for an app that tells its own; without them the page is one calm
   *  column in the middle. */
  stories?: PanelStory[]
}

/**
 * Shared auth-page chrome. Apps consume it via
 * `createAuthRoutes({ authLayout: <AuthLayout /> }, ...)`.
 */
export function AuthLayout({ stories }: AuthLayoutProps) {
  if (stories) {
    return (
      <AuthFrame picture={<StoryPanel stories={stories} />}>
        <Outlet />
      </AuthFrame>
    )
  }
  return (
    <CentredAuthFrame>
      <Outlet />
    </CentredAuthFrame>
  )
}

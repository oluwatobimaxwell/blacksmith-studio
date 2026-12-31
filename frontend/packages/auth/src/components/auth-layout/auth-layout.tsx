import { Outlet } from 'react-router-dom'
import { AuthFrame } from './auth-frame'
import type { PanelStory } from './panel-story'
import { SHOWCASE_SLIDES, ShowcasePanel } from './showcase-panel'
import { StoryPanel } from './story-panel'

interface AuthLayoutProps {
  /** Stories for the picture panel to play in turn, for an app that tells its own; else Studio's scenes show. */
  stories?: PanelStory[]
}

/**
 * Shared auth-page chrome. Apps consume it via
 * `createAuthRoutes({ authLayout: <AuthLayout /> }, ...)`.
 */
export function AuthLayout({ stories }: AuthLayoutProps) {
  return (
    <AuthFrame picture={stories ? <StoryPanel stories={stories} /> : <ShowcasePanel slides={SHOWCASE_SLIDES} />}>
      <Outlet />
    </AuthFrame>
  )
}

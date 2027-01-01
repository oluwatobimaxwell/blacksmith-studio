import { Outlet } from 'react-router-dom'
import type { AuthTestimonial } from '../auth-quote'
import { AuthFrame } from './auth-frame'
import { CentredAuthFrame } from './centred-auth-frame'
import type { PanelStory } from './panel-story'
import { StoryPanel } from './story-panel'

interface AuthLayoutProps {
  /** Stories for the picture panel to play in turn, for an app that tells its own; without them the page is one calm
   *  column in the middle. */
  stories?: PanelStory[]
  /** Customers' words, shown in turn at the foot of the centred pages. Only real ones, shown with their permission;
   *  none, and nothing shows. */
  testimonials?: AuthTestimonial[]
}

/**
 * Shared auth-page chrome. Apps consume it via
 * `createAuthRoutes({ authLayout: <AuthLayout /> }, ...)`.
 */
export function AuthLayout({ stories, testimonials }: AuthLayoutProps) {
  if (stories) {
    return (
      <AuthFrame picture={<StoryPanel stories={stories} />}>
        <Outlet />
      </AuthFrame>
    )
  }
  return (
    <CentredAuthFrame testimonials={testimonials}>
      <Outlet />
    </CentredAuthFrame>
  )
}

/** What a screen's error page is given: what was thrown, and a way to draw the screen again. */
export interface ScreenErrorPageProps {
  error: unknown
  retry: () => void
}

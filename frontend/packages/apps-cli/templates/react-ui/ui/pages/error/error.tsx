import { ScreenErrorPage, type ScreenErrorPageProps } from '@blacksmith/apps-react'

/** What the app shows when one of its pages throws while drawing: Studio's error page, with a way to try again.
 *  Restyle it here; Studio is told of the error either way, so its developer can ask the agent to fix it. */
export function ErrorPage(props: ScreenErrorPageProps) {
  return <ScreenErrorPage {...props} />
}

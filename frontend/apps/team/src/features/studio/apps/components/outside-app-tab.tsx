import type { StudioBranch } from '../../utils/studio-branch'
import type { StudioSubject } from '../../screen/utils/studio-subject'
import type { OutsidePage } from '../../screen/utils/studio-pages'
import { useOutsideAppTab } from '../hooks/use-outside-app-tab'
import { AppScreen } from './app-screen'

interface Props {
  page: OutsidePage
  subject: StudioSubject
  work: StudioBranch | null
}

/** An outside app's tab: its screen, where the app is on for the project and shows in this kind of chat, held in place
 *  from the moment the tab opens, while the project's apps load and then the screen. */
export function OutsideAppTab({ page, subject, work }: Props) {
  const { screen, identity, isLoading } = useOutsideAppTab(page, subject, work)
  if (!screen && !isLoading) return null
  return <AppScreen key={screen?.src} frame={screen ?? null} app={identity} />
}

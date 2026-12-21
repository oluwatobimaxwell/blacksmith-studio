import type { StudioBranch } from '../../utils/studio-branch'
import type { StudioSubject } from '../../screen/utils/studio-subject'
import type { OutsidePage } from '../../screen/utils/studio-pages'
import { useOutsideAppTab } from '../hooks/use-outside-app-tab'
import { AppNotRunning } from './app-not-running'
import { AppScreen } from './app-screen'
import { EditableAppTab } from './editable-app-tab'

interface Props {
  page: OutsidePage
  subject: StudioSubject
  work: StudioBranch | null
}

/** An outside app's tab: its screen, where the app is on for the project and shows in this kind of chat, held in place
 *  from the moment the tab opens, while the project's apps load and then the screen. Someone who can edit the app
 *  gets its floating bar and its code too. */
export function OutsideAppTab({ page, subject, work }: Props) {
  const { screen, screenKey, identity, isLoading, notRunning, editing } = useOutsideAppTab(page, subject, work)
  if (notRunning) return <AppNotRunning {...notRunning} />
  if (!screen && !isLoading) return null
  if (editing && work)
    return (
      <EditableAppTab screen={screen ?? null} screenKey={screenKey} identity={identity} editing={editing} work={work} />
    )
  return <AppScreen key={screenKey} frame={screen ?? null} app={identity} />
}

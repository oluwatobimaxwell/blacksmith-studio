import type { StudioBranch } from '../../utils/studio-branch'
import type { StudioSubject } from '../../screen/utils/studio-subject'
import type { OutsidePage } from '../../screen/utils/studio-pages'
import { useOutsideAppTab } from '../hooks/use-outside-app-tab'
import { AppFrame } from './app-frame'

interface Props {
  page: OutsidePage
  subject: StudioSubject
  work: StudioBranch | null
}

/** An outside app's tab: its screen, where the app is on for the project and shows in this kind of chat. */
export function OutsideAppTab({ page, subject, work }: Props) {
  const tab = useOutsideAppTab(page, subject, work)
  return tab && <AppFrame key={tab.src} src={tab.src} title={tab.title} context={tab.context} api={tab.api} />
}

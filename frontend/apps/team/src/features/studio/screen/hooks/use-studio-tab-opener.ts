import { useStableCallback } from '@/shared/hooks'
import type { StudioView } from '@/stores'
import type { StudioPage } from '../utils/studio-pages'
import type { StudioSubject } from '../utils/studio-subject'
import { openTab } from '../utils/tab-moves'
import { useSubjectGo } from './use-subject-go'

/** Opens a chat's studio on a tab, from within it or from anywhere else, with more of its view as asked when opened;
 *  none for a ticket's chat, which has no studio of its own to go to. */
export function useStudioTabOpener(subject: StudioSubject | null, page: StudioPage) {
  const go = useSubjectGo()
  const open = useStableCallback(
    (more?: Partial<StudioView>) => subject && go(subject, (view) => openTab(view, page, more)),
  )
  return subject && subject.kind !== 'task' ? open : null
}

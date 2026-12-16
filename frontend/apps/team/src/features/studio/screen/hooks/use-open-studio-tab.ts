import type { StudioSubject } from '../utils/studio-subject'
import { useStableCallback } from '@/shared/hooks'
import type { StudioView } from '@/stores'
import type { StudioPage } from '../utils/studio-pages'
import { useStudioTabOpener } from './use-studio-tab-opener'

/** Opening a codebase chat's studio on a tab, from within it or from anywhere else, with more of its view when given;
 *  none for a ticket's chat, which has no studio of its own to go to. */
export function useOpenStudioTab(target: StudioSubject | null, page: StudioPage, more?: Partial<StudioView>) {
  const opener = useStudioTabOpener(target, page)
  const open = useStableCallback(() => opener?.(more))
  return opener ? open : null
}

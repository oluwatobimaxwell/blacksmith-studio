import { useChatFileChange } from '@/api/hooks/chat'
import { findPrFile } from '../utils/find-pr-file'
import { type StudioBranch } from '../../utils/studio-branch'
import { useStudioCode } from '../../code/hooks/use-studio-code'

/**
 * One file the agent changed: as the ticket's or the chat's branch has it on
 * the server, which is there from the first line written, and from the
 * pull request when the server cannot say. With the latest review's notes.
 */
export function useChangedFile(work: StudioBranch, path: string | null | undefined) {
  const local = useChatFileChange(work.target, path)
  const code = useStudioCode(work)
  const file = local.data ?? findPrFile(code.files, path)

  return {
    file,
    notes: code.notes,
    isLoading: local.isLoading || (!local.data && code.isLoading),
    /** Kept before paths were kept whole, and so cannot be looked up. */
    isCutShort: Boolean(path?.endsWith('…')),
  }
}

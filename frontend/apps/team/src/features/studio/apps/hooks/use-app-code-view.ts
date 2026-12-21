import type { StudioBranch } from '../../utils/studio-branch'
import { useFileEditing } from '../../code/hooks/use-file-editing'
import { openFileSource } from '../../code/utils/open-file-source'
import { useAppTabView } from './use-app-tab-view'

/** One app's code, in its own tab: its files as its last save has them, the file open, kept in the studio store with
 *  the tab, and editing it, saved into the app's folder on the chat's machine. */
export function useAppCodeView(work: StudioBranch, appId: string, tab: { chatId: string; page: string }) {
  const [shown, change] = useAppTabView(tab.chatId, tab.page)
  const file = shown.file || null
  const source = openFileSource(work, appId)
  return {
    source,
    file,
    openFile: (path: string) => change({ file: path }),
    closeFile: () => change({ file: '' }),
    editing: useFileEditing(work, source, file, appId),
  }
}

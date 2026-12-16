import { studioActions, useStudioView } from '@/stores'

/** The file open on a chat's Code tab, kept with the chat's view, with the line a search opened it at; and opening and
 *  closing it. */
export function useOpenCodeFile(chatId: string) {
  const file = useStudioView(chatId, 'file') || null
  const line = useStudioView(chatId, 'line')
  return {
    file,
    /** The line a search result opened the file at, brought into view and marked. */
    focusLine: line || undefined,
    openFile: (path: string, at?: number) => studioActions.update(chatId, { file: path, line: at ?? 0 }),
    closeFile: () => studioActions.update(chatId, { file: '', line: 0 }),
  }
}

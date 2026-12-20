import { studioActions, useStudioView } from '@/stores'

/** The file open on a chat's Code tab, kept with the chat's view, with the Studio app it is a file of and the line a
 *  search opened it at; and opening and closing it. */
export function useOpenCodeFile(chatId: string) {
  const file = useStudioView(chatId, 'file') || null
  const fileApp = useStudioView(chatId, 'fileApp')
  const line = useStudioView(chatId, 'line')
  return {
    file,
    /** The id of the app the file is of; '' for one of the repository's. */
    fileApp,
    /** The line a search result opened the file at, brought into view and marked. */
    focusLine: line || undefined,
    /** Opens a file of the repository, or of the app named. */
    openFile: (path: string, at?: number, app = '') =>
      studioActions.update(chatId, { file: path, fileApp: app, line: at ?? 0 }),
    closeFile: () => studioActions.update(chatId, { file: '', fileApp: '', line: 0 }),
  }
}

import type { TaskPrFile } from '@blacksmith/api'
import { useLocalStorage } from '@blacksmith/ui-kit'
import { viewedKey } from '../utils/viewed-key'

type Viewed = Record<string, string>

const NONE: Viewed = {}

/**
 * Files marked as read, as on GitHub: kept by path with the content as it was read, so a file changed since stops
 * counting as viewed by itself. Kept in this browser, beside the chat's draft.
 */
export function useViewedFiles(taskId: string, files: readonly TaskPrFile[]) {
  const [viewed, setViewed] = useLocalStorage<Viewed>(`studio:${taskId}:viewed`, NONE)
  const isViewed = (file: TaskPrFile) => viewed[file.path] === viewedKey(file)
  return {
    isViewed,
    toggle: (file: TaskPrFile) =>
      setViewed((was) => {
        const next = { ...was }
        if (was[file.path] === viewedKey(file)) delete next[file.path]
        else next[file.path] = viewedKey(file)
        return next
      }),
    count: files.filter(isViewed).length,
    total: files.length,
  }
}

export type ViewedFiles = ReturnType<typeof useViewedFiles>

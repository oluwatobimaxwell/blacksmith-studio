import type { TaskPrFile } from '@blacksmith/api'

/** What a file was when it was marked viewed: its content, by blob sha; a removed file has none, so its going stands
 *  in for it. */
export const viewedKey = (file: TaskPrFile) => file.sha || `${file.status}:${file.path}`

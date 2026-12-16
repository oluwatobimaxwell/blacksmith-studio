import { useLocalStorage } from '@blacksmith/ui-kit'
import { DOCS_VIEW_STORAGE_KEY, type DocsView } from '../utils'

/** Whether the docs show as a list or a grid, remembered on this device. */
export function useDocsView() {
  return useLocalStorage<DocsView>(DOCS_VIEW_STORAGE_KEY, 'list')
}

import { useState } from 'react'
import { usePickerKeys } from '@blacksmith/common/picker-menu'
import type { CodebaseSource } from '@blacksmith/common/queries/projects'
import type { PathReference } from '../utils/code-references'
import { useCodebaseMatches } from './use-codebase-matches'

/** The file picker's search over the codebase, a folder at a time (`useCodebaseMatches`). The arrows move, Enter adds
 *  the one marked, Tab goes into a folder, Escape closes. */
export function useFilePicker(source: CodebaseSource, onPick: (reference: PathReference) => void, onClose: () => void) {
  const [query, setQuery] = useState('')
  const { folder, items, isLoading, errorMessage, isTruncated, goesInto } = useCodebaseMatches(source, query)
  const enter = (item: PathReference | undefined) => {
    if (item && goesInto(item)) setQuery(`${item.path}/`)
    else if (item) onPick(item)
  }
  const { active, setActive, listRef } = usePickerKeys({
    count: items.length,
    resetOn: query,
    onPick: (index) => {
      const item = items[index]
      if (item) onPick(item)
    },
    onComplete: (index) => enter(items[index]),
    onDismiss: onClose,
  })

  return {
    query,
    setQuery,
    folder,
    items,
    listRef,
    isLoading,
    errorMessage,
    isTruncated,
    isActive: (index: number) => index === active,
    mark: setActive,
    /** Goes into a folder, or adds a file or the folder listed. */
    enter,
  }
}

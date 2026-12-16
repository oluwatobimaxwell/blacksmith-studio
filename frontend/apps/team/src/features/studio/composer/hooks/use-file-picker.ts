import { useEffect, useMemo, useRef, useState } from 'react'
import { usePickerKeys } from '@blacksmith/common/picker-menu'
import { useCodebaseEntries, type CodebaseSource } from '@blacksmith/common/queries/projects'
import type { PathReference } from '../utils/code-references'
import { pickedPath } from '../utils/picked-path'
import { splitPath } from '../../utils/split-path'

/** The file picker's search over the codebase, a folder at a time: what is typed up to the last slash is the folder
 *  listed, and the rest narrows it. The arrows move, Enter adds the one marked, Tab goes into a folder, Escape closes.
 *  Inside a folder, the folder itself is offered first. */
export function useFilePicker(source: CodebaseSource, onPick: (reference: PathReference) => void, onClose: () => void) {
  const [query, setQuery] = useState('')
  // Up to the last slash is the folder listed; after it, the words narrowing it.
  const { folder, name: needle } = splitPath(query)
  const listing = useCodebaseEntries(source, folder)
  const items = useMemo(() => {
    const lowered = needle.toLowerCase()
    const found = (listing.data?.entries ?? [])
      .filter((entry) => entry.name.toLowerCase().includes(lowered))
      .map((entry) => pickedPath(folder, entry.name, entry.type === 'dir'))
    return folder && !needle ? [{ kind: 'path' as const, path: folder, isFolder: true }, ...found] : found
  }, [listing.data, folder, needle])
  const listRef = useRef<HTMLDivElement | null>(null)
  const enter = (item: PathReference | undefined) => {
    if (item?.isFolder && item.path !== folder) setQuery(`${item.path}/`)
    else if (item) onPick(item)
  }
  const { active, setActive } = usePickerKeys({
    count: items.length,
    resetOn: query,
    onPick: (index) => {
      const item = items[index]
      if (item) onPick(item)
    },
    onComplete: (index) => enter(items[index]),
    onDismiss: onClose,
  })

  useEffect(() => {
    listRef.current?.querySelector('[data-active]')?.scrollIntoView({ block: 'nearest' })
  }, [active])

  return {
    query,
    setQuery,
    folder,
    items,
    listRef,
    isLoading: listing.isLoading,
    errorMessage: listing.errorMessage ?? null,
    isTruncated: listing.data?.truncated === true,
    isActive: (index: number) => index === active,
    mark: setActive,
    /** Goes into a folder, or adds a file or the folder listed. */
    enter,
  }
}

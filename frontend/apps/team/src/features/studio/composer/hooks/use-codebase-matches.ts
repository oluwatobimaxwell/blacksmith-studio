import { useMemo } from 'react'
import { useCodebaseEntries, type CodebaseSource } from '@blacksmith/common/queries/projects'
import type { PathReference } from '../utils/code-references'
import { pickedPath } from '../utils/picked-path'
import { splitPath } from '../../utils/split-path'

/** The codebase's files and folders a search names, a folder at a time: what is typed up to the last slash is the
 *  folder listed, and the rest narrows it. Inside a folder, the folder itself comes first. */
export function useCodebaseMatches(source: CodebaseSource, query: string) {
  const { folder, name: needle } = splitPath(query)
  const listing = useCodebaseEntries(source, folder)
  const items = useMemo(() => {
    const lowered = needle.toLowerCase()
    const found = (listing.data?.entries ?? [])
      .filter((entry) => entry.name.toLowerCase().includes(lowered))
      .map((entry) => pickedPath(folder, entry.name, entry.type === 'dir'))
    return folder && !needle ? [{ kind: 'path' as const, path: folder, isFolder: true }, ...found] : found
  }, [listing.data, folder, needle])
  return {
    folder,
    items: items as PathReference[],
    isLoading: listing.isLoading,
    errorMessage: listing.errorMessage ?? null,
    isTruncated: listing.data?.truncated === true,
    /** A folder in the list, other than the one listed, is gone into rather than picked. */
    goesInto: (reference: PathReference) => reference.isFolder && reference.path !== folder,
  }
}

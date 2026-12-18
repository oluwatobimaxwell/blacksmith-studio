import { useMemo, useState } from 'react'
import type { ProjectDocument } from '@blacksmith/api'
import { docRef, type DocRef } from '@blacksmith/common/docs-screen'
import { usePickerKeys } from '@blacksmith/common/picker-menu'
import { useProjectDocs } from '@/api/hooks/project-docs'
import { useArtifactHref } from '../../artifacts/hooks/use-artifact-href'
import { searchArtifacts } from '../utils/search-artifacts'

/** Picking one of the project's artifacts from the `+` menu: what is typed narrows them by title, the arrows move,
 *  Enter adds the one marked, Escape closes. */
export function useArtifactPicker(projectId: string, onPick: (doc: DocRef) => void, onClose: () => void) {
  const { data, isLoading } = useProjectDocs(projectId)
  const hrefOf = useArtifactHref()
  const [query, setQuery] = useState('')
  const found = useMemo(() => searchArtifacts(data?.results ?? [], query), [data, query])
  const pick = (doc: ProjectDocument) => onPick(docRef(doc, hrefOf(doc)))
  const { active, setActive, listRef } = usePickerKeys({
    count: found.length,
    resetOn: query,
    onPick: (index) => {
      const doc = found[index]
      if (doc) pick(doc)
    },
    onDismiss: onClose,
  })

  return {
    query,
    setQuery,
    found,
    isLoading,
    hasNone: !isLoading && (data?.results ?? []).length === 0,
    listRef,
    pick,
    isActive: (index: number) => index === active,
    mark: setActive,
  }
}

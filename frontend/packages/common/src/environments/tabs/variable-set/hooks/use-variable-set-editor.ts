import { useMemo, useState, type ClipboardEvent } from 'react'
import type { QueryKey } from '@tanstack/react-query'
import type { PreviewVariable, PreviewVariableImportResult, ResolvedVariable } from '@blacksmith/api'
import { useDisclosure } from '@blacksmith/ui-kit'
import { useDeletePreviewVariable } from '../../../../queries/previews'
import { useEditVariable } from '../../../../variables/hooks/use-edit-variable'
import { useVariableForm } from '../../../../variables/hooks/use-variable-form'
import { useVariableImport } from '../../../../variables/hooks/use-variable-import'
import { looksLikeEnvFile } from '../../../../variables/utils/looks-like-env-file'
import { environmentVariableResolver, type VariableFormValues } from '../../../../variables/utils/variable-schema'
import type { ReferenceCatalog } from '../../../../variables/utils/reference-catalog'
import type { VariableScopes } from '../../../../variables/utils/variable-scope'
import { variableRemovalLine } from '../utils/variable-removal-line'
import type { VariableSetScope } from '../utils/variable-set-scopes'
import { variableSetRows } from '../utils/variable-set-rows'

type Callbacks<Result = unknown> = { onSuccess: (result: Result) => void; onError: (error: unknown) => void }

/** Where a set's variables come from and go to. */
export interface VariableSetSource {
  /** Who reads the set's own: the environment's name, or "Shared". */
  name: string
  isShared: boolean
  scopes: VariableScopes<VariableSetScope>
  /** Every list a change to one shows in. */
  shownIn: QueryKey[]
  shared: PreviewVariable[]
  own: PreviewVariable[]
  /** For an environment: what its variables with references resolve to, shown under each. */
  resolved?: readonly ResolvedVariable[]
  /** For an environment: what a value can refer to, suggested while one is typed. */
  references?: ReferenceCatalog
  /** Over the set's own: who reads them. */
  ownTitle: string
  isPending: boolean
  loadError: string
  isSaving: boolean
  isImporting: boolean
  save: (values: VariableFormValues<VariableSetScope>, callbacks: Callbacks) => void
  send: (
    body: { scope: VariableSetScope; text: string; is_secret: boolean },
    callbacks: Callbacks<PreviewVariableImportResult>,
  ) => void
}

/** A set's variables to work on: added in a dialog or a line, imported from a `.env`, found by name, changed and
 *  removed, each removal confirmed first. */
export function useVariableSetEditor(projectId: string, source: VariableSetSource) {
  const { name, isShared, scopes, shownIn, shared, own, resolved } = source
  const remove = useDeletePreviewVariable(projectId, shownIn)
  const adder = useDisclosure()
  const importer = useDisclosure()
  const [editing, setEditing] = useState<PreviewVariable | null>(null)
  const [removing, setRemoving] = useState<PreviewVariable | null>(null)
  const [search, setSearch] = useState('')

  // Both ways of adding one, the dialog and the quick-add row, save alike; each has its own form, so one never clears
  // the other's, and the row stays ready for the next.
  const adding = {
    resolver: environmentVariableResolver,
    scopes,
    isSaving: source.isSaving,
    save: source.save,
    references: source.references,
  }
  const addForm = useVariableForm({ ...adding, onAdded: adder.onClose })
  const quickForm = useVariableForm({ ...adding, onAdded: () => undefined })
  const importForm = useVariableImport({ scopes, isImporting: source.isImporting, send: source.send })
  const editForm = useEditVariable(projectId, editing, () => setEditing(null), shownIn, source.references)
  const rows = useMemo(
    () => variableSetRows(shared, own, isShared, name, search, resolved),
    [shared, own, isShared, name, search, resolved],
  )

  return {
    name,
    isShared,
    ownTitle: source.ownTitle,
    rows,
    total: isShared ? shared.length : own.length,
    inheritedTotal: isShared ? 0 : shared.length,
    search,
    setSearch,
    isLoading: source.isPending,
    loadError: source.loadError,
    adder,
    importer,
    addForm,
    quickForm,
    importForm,
    /** A whole `.env` pasted where one name goes: imported instead, through the import dialog. */
    pasteIntoKey: (event: ClipboardEvent<HTMLInputElement>) => {
      const text = event.clipboardData.getData('text')
      if (!looksLikeEnvFile(text)) return
      event.preventDefault()
      importForm.setText(text)
      importer.onOpen()
    },
    /** Both variables of one name, side by side: a shared one and the set's own that wins over it. */
    showBothOf: setSearch,
    editForm,
    editing,
    edit: setEditing,
    stopEditing: () => setEditing(null),
    removing,
    /** Who stops getting the one being removed. */
    removingLine: variableRemovalLine(isShared || shared.some((each) => each.id === removing?.id), name),
    askRemove: setRemoving,
    cancelRemove: () => setRemoving(null),
    isRemoving: remove.isPending,
    confirmRemove: () => {
      if (!removing) return
      remove.mutate({ path: { project_id: projectId, id: removing.id } }, { onSettled: () => setRemoving(null) })
    },
  }
}

export type VariableSetEditorModel = ReturnType<typeof useVariableSetEditor>

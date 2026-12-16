import { useState } from 'react'
import {
  organizationsDisciplinesCreateMutation,
  organizationsDisciplinesPartialUpdateMutation,
  parseApiError,
  type DisciplineSettings,
} from '@blacksmith/api'
import { useDisciplineMutation } from '@/api/hooks/disciplines'
import { NO_FOCUS } from '../utils'

interface DisciplineValues {
  label: string
  description: string
  focus: string
}

const EMPTY: DisciplineValues = { label: '', description: '', focus: NO_FOCUS }

/** The dialog that makes a discipline or changes one of the workspace's own: what it holds, and saving it. */
export function useDisciplineForm(workspaceId: string) {
  const [editing, setEditing] = useState<DisciplineSettings | 'new' | null>(null)
  const [values, setValues] = useState<DisciplineValues>(EMPTY)
  const [error, setError] = useState<string | null>(null)
  const create = useDisciplineMutation(workspaceId, organizationsDisciplinesCreateMutation())
  const update = useDisciplineMutation(workspaceId, organizationsDisciplinesPartialUpdateMutation())

  const open = (discipline: DisciplineSettings | 'new') => {
    setEditing(discipline)
    setValues(
      discipline === 'new'
        ? EMPTY
        : { label: discipline.label, description: discipline.description, focus: discipline.focus },
    )
    setError(null)
  }
  const close = () => setEditing(null)
  const done = { onSuccess: close, onError: (err: unknown) => setError(parseApiError(err).message) }

  return {
    isOpen: editing !== null,
    isNew: editing === 'new',
    values,
    error,
    isReady: values.label.trim().length > 0,
    isSaving: create.isPending || update.isPending,
    set: (field: keyof DisciplineValues, value: string) => setValues((current) => ({ ...current, [field]: value })),
    openNew: () => open('new'),
    openEdit: (discipline: DisciplineSettings) => open(discipline),
    close,
    submit: () => {
      if (editing === 'new') create.mutate({ path: { org_id: workspaceId }, body: values }, done)
      else if (editing) update.mutate({ path: { org_id: workspaceId, key: editing.key }, body: values }, done)
    },
  }
}

export type DisciplineForm = ReturnType<typeof useDisciplineForm>

import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import type { QueryKey } from '@tanstack/react-query'
import type { PreviewVariable } from '@blacksmith/api'
import { getErrorMessage } from '@blacksmith/api'
import { useUpdatePreviewVariable } from '../../queries/previews'
import type { ReferenceCatalog } from '../utils/reference-catalog'

interface EditValues {
  value: string
  is_secret: boolean
}

/** Changing one variable: a new value, or whether it is sensitive. A
 *  sensitive value is never shown, so leaving the box empty keeps it.
 *  `alsoShownIn`: other lists showing it, read again after; `references`, what its value can refer to. */
export function useEditVariable(
  projectId: string,
  variable: PreviewVariable | null,
  onDone: () => void,
  alsoShownIn: QueryKey[] = [],
  references?: ReferenceCatalog,
) {
  const update = useUpdatePreviewVariable(projectId, alsoShownIn)
  const form = useForm<EditValues>({ defaultValues: { value: '', is_secret: false } })

  useEffect(() => {
    form.reset({ value: variable?.value ?? '', is_secret: variable?.is_secret ?? false })
  }, [variable, form])

  const save = form.handleSubmit(({ value, is_secret }) => {
    if (!variable) return
    const keepsValue = variable.is_secret && value === ''
    update.mutate(
      { path: { project_id: projectId, id: variable.id }, body: keepsValue ? { is_secret } : { value, is_secret } },
      { onSuccess: onDone, onError: (failure) => form.setError('root', { message: getErrorMessage(failure) }) },
    )
  })

  return {
    register: form.register,
    value: form.watch('value'),
    setValue: (next: string) => form.setValue('value', next, { shouldDirty: true }),
    /** What its value can refer to, picked while typing. */
    references,
    isSecret: form.watch('is_secret'),
    setSecret: (next: boolean) => form.setValue('is_secret', next),
    error: form.formState.errors.root?.message ?? '',
    isSaving: update.isPending,
    save,
  }
}

export type EditVariableModel = ReturnType<typeof useEditVariable>

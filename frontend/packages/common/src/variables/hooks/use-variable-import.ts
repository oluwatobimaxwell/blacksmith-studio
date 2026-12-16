import { useState } from 'react'
import { useForm } from 'react-hook-form'
import type { PreviewVariableImportResult } from '@blacksmith/api'
import { getErrorMessage } from '@blacksmith/api'
import type { VariableScopes } from '../utils/variable-scope'

interface ImportBody<S extends string> {
  scope: S
  text: string
  is_secret: boolean
}

interface Options<S extends string> {
  scopes: VariableScopes<S>
  isImporting: boolean
  /** Sends it: the section's own endpoint. */
  send: (
    body: ImportBody<S>,
    callbacks: { onSuccess: (result: PreviewVariableImportResult) => void; onError: (error: unknown) => void },
  ) => void
}

/** Pasting a `.env` file: where it goes, whether it is sensitive, and how it went. */
export function useVariableImport<S extends string>({ scopes, isImporting, send }: Options<S>) {
  const empty: ImportBody<string> = { scope: scopes[0].value, text: '', is_secret: true }
  const form = useForm<ImportBody<string>>({ defaultValues: empty })
  const [result, setResult] = useState<PreviewVariableImportResult | null>(null)
  const chosen = form.watch('scope')
  const scope = scopes.find((one) => one.value === chosen) ?? scopes[0]

  const submit = form.handleSubmit(({ text, is_secret }) => {
    send(
      { scope: scope.value, text, is_secret: scope.canBeSecret && is_secret },
      { onSuccess: setResult, onError: (failure) => form.setError('root', { message: getErrorMessage(failure) }) },
    )
  })

  return {
    scopes: scopes as VariableScopes<string>,
    hasScopeChoice: scopes.length > 1,
    scope: scope as VariableScopes<string>[number],
    setScope: (next: string) => form.setValue('scope', next),
    register: form.register,
    text: form.watch('text'),
    /** Filled from outside, as when a whole `.env` is pasted where one name goes. */
    setText: (next: string) => form.setValue('text', next),
    isSecret: form.watch('is_secret'),
    setSecret: (next: boolean) => form.setValue('is_secret', next),
    result,
    error: form.formState.errors.root?.message ?? '',
    isImporting,
    submit,
    /** Back to an empty form, keeping where they go, for the next time it opens. */
    reset: () => {
      form.reset({ ...empty, scope: form.getValues('scope') })
      setResult(null)
    },
  }
}

export type VariableImportModel = ReturnType<typeof useVariableImport>

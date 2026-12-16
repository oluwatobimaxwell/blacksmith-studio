import { useForm, type Resolver } from 'react-hook-form'
import { parseApiError } from '@blacksmith/api'
import { useToast } from '@blacksmith/ui-kit'
import type { ReferenceCatalog } from '../utils/reference-catalog'
import type { VariableFormValues } from '../utils/variable-schema'
import type { VariableScopes } from '../utils/variable-scope'

const FIELDS = ['key', 'value', 'is_secret'] as const

interface SaveCallbacks {
  onSuccess: () => void
  onError: (error: unknown) => void
}

interface Options<S extends string> {
  resolver: Resolver<VariableFormValues>
  scopes: VariableScopes<S>
  isSaving: boolean
  /** Sends it: the section's own endpoint. `is_secret` is already false where the scope cannot be secret. */
  save: (values: VariableFormValues<S>, callbacks: SaveCallbacks) => void
  /** Closes whatever holds the form. */
  onAdded: () => void
  /** What its value can refer to, suggested while typing; none where nothing resolves references. */
  references?: ReferenceCatalog
}

/** The add form: checked here first, then by the server, whose word wins. */
export function useVariableForm<S extends string>({
  resolver,
  scopes,
  isSaving,
  save,
  onAdded,
  references,
}: Options<S>) {
  const toast = useToast()
  const empty: VariableFormValues = { scope: scopes[0].value, key: '', value: '', is_secret: true }
  const form = useForm<VariableFormValues>({ resolver, defaultValues: empty, mode: 'onSubmit' })
  const chosen = form.watch('scope')
  const scope = scopes.find((one) => one.value === chosen) ?? scopes[0]

  const submit = form.handleSubmit((values) => {
    save(
      { ...values, scope: scope.value, is_secret: scope.canBeSecret && values.is_secret },
      {
        onSuccess: () => {
          toast({ intent: 'success', title: `${values.key} added`, description: 'It applies on the next deploy.' })
          form.reset({ ...empty, scope: values.scope })
          onAdded()
        },
        onError: (error) => {
          const { fieldErrors, message } = parseApiError(error)
          const field = FIELDS.find((name) => fieldErrors[name]?.length)
          form.setError(field ?? 'key', { message: field ? fieldErrors[field]![0] : message })
        },
      },
    )
  })

  return {
    scopes: scopes as VariableScopes<string>,
    /** Whether there is more than one place it can go, so a choice to show. */
    hasScopeChoice: scopes.length > 1,
    scope: scope as VariableScopes<string>[number],
    setScope: (next: string) => form.setValue('scope', next),
    register: form.register,
    /** Its name as it will be saved, which its value never refers to. */
    ownKey: form.watch('key').trim().toUpperCase(),
    value: form.watch('value'),
    setValue: (next: string) => form.setValue('value', next, { shouldDirty: true }),
    /** What its value can refer to, picked while typing. */
    references,
    errors: form.formState.errors,
    isSecret: form.watch('is_secret'),
    setSecret: (next: boolean) => form.setValue('is_secret', next),
    isSaving,
    submit,
    /** Back to an empty form, for the next time it opens. */
    clear: () => form.reset(empty),
  }
}

export type VariableFormModel = ReturnType<typeof useVariableForm>

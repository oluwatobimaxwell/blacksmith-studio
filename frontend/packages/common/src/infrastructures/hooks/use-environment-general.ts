import { useEffect, useMemo } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import type { DeployTarget } from '@blacksmith/api'
import { useToast } from '@blacksmith/ui-kit'
import { useChangeProjectEnvironment } from '../../queries/deployments'
import { environmentGeneralSchema, type EnvironmentGeneralValues } from '../utils/environment-general-schema'
import { useEnvironmentKindBranch } from './use-environment-kind-branch'

/** An environment's name, branch and type, changed and saved together; the form starts again from what is saved
 *  whenever that changes. */
export function useEnvironmentGeneral(projectId: string, environment: DeployTarget | null) {
  const toast = useToast()
  const change = useChangeProjectEnvironment(projectId)
  const saved = useMemo<EnvironmentGeneralValues>(
    () => ({
      name: environment?.name ?? '',
      kind: environment?.kind ?? 'production',
      branch: environment?.branch ?? '',
    }),
    [environment?.name, environment?.kind, environment?.branch],
  )
  const form = useForm<EnvironmentGeneralValues>({
    resolver: zodResolver(environmentGeneralSchema),
    defaultValues: saved,
    mode: 'onChange',
  })
  const { reset } = form
  useEffect(() => reset(saved), [saved, reset])

  return {
    register: form.register,
    /** Its type, and the branch that goes with it. */
    choice: useEnvironmentKindBranch(projectId, form, saved.branch),
    errors: { name: form.formState.errors.name?.message },
    isDirty: form.formState.isDirty,
    isValid: form.formState.isValid,
    isSaving: change.isPending,
    discard: () => reset(saved),
    submit: form.handleSubmit((values) => {
      if (!environment) return
      change.mutate(
        { path: { project_id: projectId, target_id: environment.id }, body: values },
        {
          onSuccess: () =>
            toast({
              intent: 'success',
              title: 'Saved',
              description: `${values.name} is a ${values.kind} environment.`,
            }),
          onError: (error) => toast({ intent: 'danger', title: 'Could not save it', description: error.message }),
        },
      )
    }),
  }
}

export type EnvironmentGeneralModel = ReturnType<typeof useEnvironmentGeneral>

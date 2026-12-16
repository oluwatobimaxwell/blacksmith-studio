import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import type { DeployTarget } from '@blacksmith/api'
import { useStateParams } from '../../hooks/use-state-params'
import { useAddProjectEnvironment } from '../../queries/deployments'
import { environmentGeneralSchema, type EnvironmentGeneralValues } from '../utils/environment-general-schema'
import { ADD_ENVIRONMENT_PARAM, ADD_ENVIRONMENT_VALUE } from '../utils/add-environment-href'
import { ENVIRONMENT_PRESETS } from '../utils/environment-presets'
import { useEnvironmentKindBranch } from './use-environment-kind-branch'

const EMPTY: EnvironmentGeneralValues = { name: '', kind: 'production', branch: '' }

/** Adding an environment: a name typed or taken from a ready-made one, the branch it deploys, and a type; once made,
 *  its dialog closes and `onAdded` opens it. Its dialog is open while the address says so, so a link from anywhere can open it. */
export function useAddEnvironment(projectId: string, onAdded: (environment: DeployTarget) => void) {
  const [params, setParams] = useStateParams({ [ADD_ENVIRONMENT_PARAM]: '' })
  const close = () => setParams({ [ADD_ENVIRONMENT_PARAM]: '' })
  const add = useAddProjectEnvironment(projectId)
  const form = useForm<EnvironmentGeneralValues>({
    resolver: zodResolver(environmentGeneralSchema),
    defaultValues: EMPTY,
    mode: 'onChange',
  })
  const choice = useEnvironmentKindBranch(projectId, form, '')
  const name = form.watch('name')

  return {
    isOpen: params[ADD_ENVIRONMENT_PARAM] === ADD_ENVIRONMENT_VALUE,
    open: () => {
      form.reset(EMPTY)
      add.reset()
      setParams({ [ADD_ENVIRONMENT_PARAM]: ADD_ENVIRONMENT_VALUE })
    },
    close,
    register: form.register,
    choice,
    errors: { name: form.formState.errors.name?.message },
    /** A ready-made one picked by its name: its name and type filled in. */
    pick: (presetName: string) => {
      const preset = ENVIRONMENT_PRESETS.find((each) => each.name === presetName)
      if (!preset) return
      form.setValue('name', preset.name, { shouldValidate: true })
      choice.setKind(preset.kind)
    },
    /** The ready-made one the name and type are still those of, if any. */
    picked: ENVIRONMENT_PRESETS.find((preset) => preset.name === name.trim() && preset.kind === choice.kind) ?? null,
    canAdd: !!name.trim(),
    error: add.error?.message ?? '',
    isAdding: add.isPending,
    submit: form.handleSubmit((values) =>
      add.mutate(
        { path: { project_id: projectId }, body: values },
        {
          onSuccess: (environment) => {
            close()
            onAdded(environment)
          },
        },
      ),
    ),
  }
}

export type AddEnvironmentModel = ReturnType<typeof useAddEnvironment>

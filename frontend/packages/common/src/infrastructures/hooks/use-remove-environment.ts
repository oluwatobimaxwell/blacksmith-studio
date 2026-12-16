import { useForm } from 'react-hook-form'
import { usePlace } from '../../place'
import type { DeployTarget } from '@blacksmith/api'
import { useDisclosure, useToast } from '@blacksmith/ui-kit'
import { useRemoveProjectEnvironment } from '../../queries/deployments'
import { removalEffects } from '../utils/removal-effects'

/** Removing an environment once each of what it takes with it is ticked, then opening the section, which goes to another or
 *  its empty state; and what removing it does. */
export function useRemoveEnvironment(
  projectId: string,
  environment: DeployTarget | null,
  environments: readonly DeployTarget[],
  sectionHref: string,
) {
  const toast = useToast()
  const { go } = usePlace()
  const confirm = useDisclosure()
  const remove = useRemoveProjectEnvironment(projectId)
  const effects = environment ? removalEffects(environments, environment) : null
  const form = useForm<{ ticked: boolean[] }>({ defaultValues: { ticked: [] } })
  const ticked = form.watch('ticked') ?? []
  // Every one of what it takes with it is ticked, so it can be removed.
  const canRemove = !!effects && effects.toConfirm.every((_, index) => ticked[index])
  return {
    effects,
    confirm: {
      ...confirm,
      onOpen: () => {
        form.reset({ ticked: (effects?.toConfirm ?? []).map(() => false) })
        confirm.onOpen()
      },
    },
    register: form.register,
    /** Which of what it takes with it are ticked. */
    ticked,
    canRemove,
    isRemoving: remove.isPending,
    remove: () => {
      if (!environment || !canRemove) return
      remove.mutate(
        { path: { project_id: projectId, target_id: environment.id } },
        {
          onSuccess: () => {
            confirm.onClose()
            toast({ intent: 'success', title: `${environment.name} removed` })
            go(sectionHref)
          },
          onError: (error) => toast({ intent: 'danger', title: 'Could not remove it', description: error.message }),
        },
      )
    },
  }
}

export type RemoveEnvironmentModel = ReturnType<typeof useRemoveEnvironment>

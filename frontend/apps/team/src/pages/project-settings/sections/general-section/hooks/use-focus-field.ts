import { useEffect, useMemo, useState } from 'react'
import {
  projectsMembershipSetupCreateMutation,
  projectsRetrieveQueryKey,
  useApiMutation,
  type Project,
  type SpecializationEnum,
} from '@blacksmith/api'
import { focusOptions } from '@blacksmith/common/identity-options'
import { useToast } from '@blacksmith/ui-kit'

/** The part of the code this person works on here, staged until saved on their membership. Their archetype is the
 *  team's, never theirs to change. */
export function useFocusField(project: Project) {
  const toast = useToast()
  const saved = (project.effective_specialization || null) as SpecializationEnum | null
  const [focus, setFocus] = useState(saved)
  useEffect(() => setFocus(saved), [saved])
  const options = useMemo(focusOptions, [])
  const mutation = useApiMutation({
    ...projectsMembershipSetupCreateMutation(),
    invalidateKeys: [projectsRetrieveQueryKey({ path: { id: project.id } })],
  })

  return {
    focus,
    options,
    choose: (value: string) => setFocus(value as SpecializationEnum),
    isDirty: focus !== saved,
    isSaving: mutation.isPending,
    /** `quietly` when something else saved with it says so. */
    save: ({ quietly = false }: { quietly?: boolean } = {}) => {
      if (!focus) return
      mutation.mutate(
        { path: { id: project.id }, body: { specialization: focus } },
        {
          onSuccess: () => {
            if (!quietly) toast({ intent: 'success', title: 'Changes saved' })
          },
          onError: () =>
            toast({ intent: 'danger', title: 'Could not save your focus', description: 'Try again in a moment.' }),
        },
      )
    },
    discard: () => setFocus(saved),
  }
}

export type FocusField = ReturnType<typeof useFocusField>

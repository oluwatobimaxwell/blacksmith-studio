import type { Project } from '@blacksmith/api'
import { useFocusField } from './use-focus-field'
import { useGeneralForm } from './use-general-form'

/** Everything General changes, staged across its cards and saved together from the one bar: the project's name, when
 *  this person may change it, and their own focus. */
export function useGeneralSettings(project: Project, { canEditProject }: { canEditProject: boolean }) {
  const form = useGeneralForm({ project })
  const focus = useFocusField(project)
  const projectDirty = canEditProject && form.isDirty

  return {
    form,
    focus,
    isDirty: projectDirty || focus.isDirty,
    isValid: !projectDirty || form.isValid,
    isSubmitting: form.isSubmitting || focus.isSaving,
    submit: () => {
      if (projectDirty) form.submit()
      if (focus.isDirty) focus.save({ quietly: projectDirty })
    },
    discard: () => {
      form.discard()
      focus.discard()
    },
  }
}

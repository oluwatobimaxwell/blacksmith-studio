import { useNavigate } from 'react-router-dom'
import type { FieldErrors, UseFormReturn } from 'react-hook-form'
import { useToast } from '@blacksmith/ui-kit'
import { useCommitSprintDraft, useDiscardSprintDraft, useSaveSprintPlan } from '@/api/hooks/sprint-studio'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/shared/hooks/use-build-path'
import { firstInvalidSection } from '../utils/first-invalid-section'
import type { SprintSectionId } from '../utils/sprint-sections'
import { studioToValues } from '../utils/studio-to-values'
import type { SprintFormValues } from '../utils/sprint-form-values'
import { valuesToPlan } from '../utils/values-to-plan'

interface UseSprintSaveArgs {
  sprintId: string
  form: UseFormReturn<SprintFormValues>
  isDraft: boolean
  /** A field failed its check: bring up the section that holds it, or the title when none does. */
  onInvalid: (section: SprintSectionId | null) => void
}

/** Saving the sprint whole, committing a draft once saved, and throwing a draft away. A save puts the saved sprint
 *  back in the form, so a task it added carries its id from then on. */
export function useSprintSave({ sprintId, form, isDraft, onInvalid }: UseSprintSaveArgs) {
  const navigate = useNavigate()
  const p = useBuildPath()
  const toast = useToast()
  const save = useSaveSprintPlan(sprintId)
  const commit = useCommitSprintDraft(sprintId)
  const discard = useDiscardSprintDraft(sprintId)
  const sprintHref = p.build(Path.SprintDetail, { sprintId })

  /** Saved, the saved sprint put back in the form, then `then`. A refusal shows through `errorMessage`. */
  const persist = (values: SprintFormValues, then: () => void) =>
    save.mutate(valuesToPlan(values), {
      onSuccess: (saved) => {
        form.reset(studioToValues(saved))
        then()
      },
    })
  const toInvalid = (errors: FieldErrors<SprintFormValues>) => onInvalid(firstInvalidSection(errors))

  return {
    /** A draft stays open once saved; a committed sprint goes back to its board. */
    save: form.handleSubmit(
      (values) =>
        persist(values, () => (isDraft ? toast({ intent: 'success', title: 'Draft saved' }) : navigate(sprintHref))),
      toInvalid,
    ),
    commit: form.handleSubmit(
      (values) =>
        persist(values, () => commit.mutate(undefined, { onSuccess: () => navigate(sprintHref, { replace: true }) })),
      toInvalid,
    ),
    discard: (onSettled?: () => void) =>
      discard.mutate(undefined, { onSuccess: () => navigate(p.build(Path.Sprints)), onSettled }),
    /** Anything is on its way to the server, so nothing else should start. */
    isBusy: save.isPending || commit.isPending || discard.isPending,
    isSaving: save.isPending,
    isCommitting: commit.isPending,
    isDiscarding: discard.isPending,
    /** The newest refusal, in the server's words. */
    errorMessage: save.errorMessage ?? commit.errorMessage ?? discard.errorMessage,
  }
}

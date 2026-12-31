import { useNavigate } from 'react-router-dom'
import { useWatch, useFormState } from 'react-hook-form'
import type { ProjectMembership, TaskDocument } from '@blacksmith/api'
import { documentSaveState, formValues, useAssistedDocument } from '@blacksmith/common/document-editor'
import { useMe } from '@blacksmith/common/hooks'
import { useProjectMembers } from '@/api/hooks/project-members'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/shared/hooks/use-build-path'
import { useCurrentProject } from '@/shared/hooks'
import { useTicketLink } from '@/shared/ticket-link'
import { THE_AGENT } from '@/shared/utils/the-agent'
import { applyTaskWrite } from '../utils/apply-task-write'
import { taskOutline } from '../utils/task-outline'
import { useTaskForm } from './use-task-form'
import { useTaskSave } from './use-task-save'
import { useWaitsOn } from './use-waits-on'

/** One task as a document, new or saved: its form and sections, where it stands against what is saved, the
 *  agent's writing played into it, and the save. `document` is the task as last saved, or its sprint for a new one. */
export function useTaskEditor(document: TaskDocument) {
  const sprintId = document.sprint_id
  const taskId = document.task?.id
  const navigate = useNavigate()
  const p = useBuildPath()
  const ticketLink = useTicketLink()
  const { project } = useCurrentProject()
  const members = useProjectMembers(document.project_id)
  const { data: me } = useMe()
  const form = useTaskForm(document)
  // Subscribed, not read off the form: the form changes it in place, which React does not see.
  const { isDirty } = useFormState({ control: form.control })
  const editable = project?.can_manage_sprints ?? false
  const assisted = useAssistedDocument({
    values: formValues(form),
    savedAt: document.saved_at,
    apply: applyTaskWrite,
    writer: THE_AGENT,
  })
  const { sections } = assisted
  const saving = useTaskSave({
    sprintId,
    taskId,
    form,
    onInvalid: () => sections.scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' }),
  })
  const waitsOn = useWaitsOn(document, form)
  const [title, description, waitsOnIds] = useWatch({
    control: form.control,
    name: ['title', 'description', 'waitsOn'],
  })

  return {
    sprintId,
    taskId,
    projectId: document.project_id,
    sprintName: document.sprint_name,
    task: document.task,
    isNew: !taskId,
    editable,
    /** The project reviews design, so the form asks whether this task needs it. */
    reviewsDesign: project?.design_review_enabled === true,
    members: (members.data ?? []) as ProjectMembership[],
    currentUserId: me?.id ?? null,
    form,
    assisted,
    outline: taskOutline({ description, waitsOn: waitsOnIds }),
    saveState: editable
      ? documentSaveState({
          isSaving: saving.isSaving,
          hasError: !!saving.errorMessage,
          isDirty,
        })
      : undefined,
    saving,
    waitsOn,
    taskName: title.trim() || 'Untitled task',
    close: () =>
      navigate(taskId ? ticketLink({ id: taskId, sprint: sprintId }) : p.build(Path.SprintDetail, { sprintId })),
  }
}

export type TaskEditor = ReturnType<typeof useTaskEditor>

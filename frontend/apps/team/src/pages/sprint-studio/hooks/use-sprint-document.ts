import { useNavigate } from 'react-router-dom'
import { useWatch, useFormState } from 'react-hook-form'
import type { ProjectMembership, SprintStudio } from '@blacksmith/api'
import { documentSaveState, formValues, useAssistedDocument } from '@blacksmith/common/document-editor'
import { useMe } from '@blacksmith/common/hooks'
import { useProjectMembers } from '@/api/hooks/project-members'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/shared/hooks/use-build-path'
import { useCurrentProject } from '@/shared/hooks'
import { THE_AGENT } from '@/shared/utils/the-agent'
import { applyWrite } from '../utils/apply-write'
import { commitBlocker } from '../utils/commit-blocker'
import { sprintOutline } from '../utils/sprint-outline'
import { useSprintForm } from './use-sprint-form'
import { useSprintSave } from './use-sprint-save'

/** The sprint as one document, for one loaded sprint: its form, its sections and contents, where it stands against
 *  what is saved, the agent's writing played into it, and the save. `studio` is the sprint as last saved. */
export function useSprintDocument(studio: SprintStudio) {
  const sprintId = studio.id
  const navigate = useNavigate()
  const p = useBuildPath()
  const { project } = useCurrentProject()
  const members = useProjectMembers(studio.project_id)
  const { data: me } = useMe()
  const { form, tasks } = useSprintForm(studio)
  const isDraft = studio.status === 'draft'
  const editable = project?.can_manage_sprints ?? false
  const assisted = useAssistedDocument({
    values: formValues(form),
    savedAt: studio.updated_at,
    apply: applyWrite,
    writer: THE_AGENT,
  })
  const { sections } = assisted
  const saving = useSprintSave({
    sprintId,
    form,
    isDraft,
    onInvalid: (section) =>
      section ? sections.scrollTo(section) : sections.scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' }),
  })
  const [name, goal, brief, taskValues] = useWatch({ control: form.control, name: ['name', 'goal', 'brief', 'tasks'] })
  // Subscribed, not read off the form: the form changes these in place, which React does not see.
  const { errors, isDirty } = useFormState({ control: form.control })

  return {
    sprintId,
    projectId: studio.project_id,
    status: studio.status,
    editable,
    isDraft,
    /** The project's roster, who tasks can be assigned to. */
    members: (members.data ?? []) as ProjectMembership[],
    currentUserId: me?.id ?? null,
    form,
    tasks,
    assisted,
    outline: sprintOutline({ goal, brief, tasks: taskValues }, errors),
    saveState: editable
      ? documentSaveState({ isSaving: saving.isSaving, hasError: !!saving.errorMessage, isDirty })
      : undefined,
    saving,
    sprintName: name.trim() || 'Untitled sprint',
    commitBlocker: isDraft ? commitBlocker({ goal, tasks: taskValues }) : null,
    close: () => navigate(isDraft ? p.build(Path.Sprints) : p.build(Path.SprintDetail, { sprintId })),
  }
}

export type SprintDocument = ReturnType<typeof useSprintDocument>

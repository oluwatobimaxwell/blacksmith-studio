import { useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { parseApiError } from '@blacksmith/api'
import { disciplineOptions } from '@blacksmith/common/identity-options'
import { useProjectDisciplines } from '@blacksmith/common/queries/project-members'
import { useProject } from '@/api/hooks/projects'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/shared/hooks/use-build-path'
import { getMyMembership } from '@/shared/utils'
import { useJoinDiscipline } from './use-join-discipline'

/** A member joining a team's project: they say what they do on it, and saving it finishes joining. A team meets no EM. */
export function useProjectJoin() {
  const { projectId = '' } = useParams<{ projectId: string }>()
  const navigate = useNavigate()
  const p = useBuildPath()
  const { data: project, isLoading } = useProject(projectId)
  const membership = getMyMembership(project)
  const [error, setError] = useState<string | null>(null)
  const { discipline, setDiscipline, isSaving, save } = useJoinDiscipline(projectId, membership?.discipline)
  const { data: disciplineList } = useProjectDisciplines(projectId)
  const disciplines = useMemo(() => disciplineOptions(disciplineList ?? []), [disciplineList])

  return {
    isLoading: isLoading || !project,
    projectName: project?.name ?? '',
    discipline,
    setDiscipline,
    isSaving,
    error,
    disciplines,
    onClose: () => navigate(p.build(Path.Projects)),
    onJoin: () => {
      setError(null)
      save({ onSuccess: () => navigate(p.build(Path.Project)), onError: (err) => setError(parseApiError(err).message) })
    },
  }
}

export type ProjectJoin = ReturnType<typeof useProjectJoin>

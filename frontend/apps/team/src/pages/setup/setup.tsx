import { useNavigate, useParams } from 'react-router-dom'
import { buildPath, Path } from '@/router/paths'
import { useBuildPath } from '@/shared/hooks/use-build-path'
import { NewProjectForm, SetupFrame, SetupProgress } from './components'
import { useTeamSetup } from './hooks'

export default function SetupPage() {
  const { workspaceId, projectId } = useParams<{ workspaceId: string; projectId: string }>()
  const navigate = useNavigate()
  const p = useBuildPath()
  const setup = useTeamSetup({
    workspaceId,
    projectId,
    onFinished: (id) => navigate(buildPath(Path.Project, { workspaceId: workspaceId ?? '', projectId: id })),
  })
  const close = () => navigate(p.build(Path.Projects))
  return (
    <SetupFrame onClose={setup.isCreated ? undefined : close}>
      {setup.isCreated ? <SetupProgress setup={setup} /> : <NewProjectForm setup={setup} />}
    </SetupFrame>
  )
}

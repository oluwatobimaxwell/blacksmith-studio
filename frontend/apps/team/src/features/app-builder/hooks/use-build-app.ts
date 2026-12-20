import { useState } from 'react'
import { useFailureToast } from '@blacksmith/common/hooks'
import { useProjects } from '@/api/hooks/projects'
import { useCurrentOrg } from '@/shared/hooks'
import { useStartAppBuild } from '@/api/hooks/apps'
import { projectOptions } from '../utils/project-options'
import { suggestedAppId } from '../utils/suggested-app-id'
import { useGoToBuildChat } from './use-go-to-build-chat'

/** As many of the workspace's projects as the picker lists. */
const PROJECTS = 100

/** Building a new app: its name, its id (suggested from the name until changed), the project to build it in (`projectId`
 *  when it is made from inside one, so the projects are not read) and what it should do; made, it opens the code chat
 *  building it. */
export function useBuildApp(workspaceId: string, projectId: string) {
  const { organization } = useCurrentOrg()
  const projects =
    useProjects(undefined, { workspaceId: projectId ? '' : workspaceId, pageSize: PROJECTS }).data?.results ?? []
  const [name, setName] = useState('')
  const [typedId, setTypedId] = useState<string | null>(null)
  const [picked, setPicked] = useState(projectId)
  const [brief, setBrief] = useState('')
  const starting = useStartAppBuild(workspaceId)
  const goTo = useGoToBuildChat()
  const failed = useFailureToast()
  const id = typedId ?? suggestedAppId(organization?.slug ?? '', name)
  const project = picked || projects[0]?.id || ''
  const submit = () =>
    starting.mutate(
      { path: { org_id: workspaceId }, body: { name: name.trim(), key: id, project, brief } },
      { onSuccess: goTo, onError: failed('App not made') },
    )
  return {
    name,
    setName,
    id,
    setId: setTypedId,
    project,
    setProject: setPicked,
    projects: projectOptions(projects),
    brief,
    setBrief,
    canSubmit: Boolean(name.trim() && id && project),
    isSubmitting: starting.isPending,
    submit,
  }
}

export type BuildApp = ReturnType<typeof useBuildApp>

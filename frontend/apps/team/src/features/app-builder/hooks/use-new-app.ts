import { useDisclosure } from '@blacksmith/ui-kit'
import { useCurrentProject } from '@/shared/hooks'
import { useCanBuildApps } from './use-can-build-apps'

/** Making a new app from inside a project: its form, open or shut, set to build it there, and `onNew`, which opens it
 *  after `onPicked` (such as closing a menu), for those who may make one; none for others. */
export function useNewApp(onPicked?: () => void) {
  const { workspaceId = '', projectId } = useCurrentProject()
  const form = useDisclosure()
  const onNew = () => {
    onPicked?.()
    form.onOpen()
  }
  return { workspaceId, projectId, ...form, onNew: useCanBuildApps(workspaceId) ? onNew : undefined }
}

export type NewApp = ReturnType<typeof useNewApp>

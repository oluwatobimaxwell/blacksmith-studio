import { useDefaultChannel } from './use-default-channel'

export function usePlanningChannel(projectId: string | undefined) {
  return useDefaultChannel(projectId, 'planning')
}

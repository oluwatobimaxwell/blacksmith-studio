import { useDefaultChannel } from './use-default-channel'

export function useHelpChannel(projectId: string | undefined) {
  return useDefaultChannel(projectId, 'help')
}

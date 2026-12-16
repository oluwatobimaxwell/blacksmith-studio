import type { DutiesEnum } from '@blacksmith/api'
import { findDutyHolder } from './find-duty-holder'
import { useAgents } from './use-agents'

/** The agent who holds a duty on this project. */
export function useDutyHolder(duty: DutiesEnum, projectId: string | undefined) {
  const { data } = useAgents(projectId)
  return findDutyHolder(data, duty)
}

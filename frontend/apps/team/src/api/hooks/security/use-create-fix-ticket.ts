import { projectsSecurityFixTicketsCreateMutation, useApiMutation } from '@blacksmith/api'
import { findingsKey } from './security-keys'

/** Write a ticket into the sprint for what one fix clears; its findings then link to it. Their statuses, and so the
 *  overview's counts, stay as they were. */
export function useCreateFixTicket(projectId: string) {
  return useApiMutation({ ...projectsSecurityFixTicketsCreateMutation(), invalidateKeys: [findingsKey(projectId)] })
}

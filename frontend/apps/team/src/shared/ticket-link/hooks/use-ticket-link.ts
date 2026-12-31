import { useBuildPath } from '@/shared/hooks/use-build-path'
import { useCurrentProject } from '@/shared/hooks'
import { ticketAddress } from '../utils/ticket-address'

/** A ticket's own address in the project open, to copy or to land on after editing it. */
export function useTicketLink() {
  const p = useBuildPath()
  const isFlow = useCurrentProject().project?.is_flow === true
  return (task: { id: string; sprint?: string | null }) => ticketAddress(p.build, isFlow, task)
}

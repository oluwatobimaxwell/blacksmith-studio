import { useBreakpointValue } from '@chakra-ui/react'

/** Whether the ticket has room for its facts in a rail beside the work: from a laptop's width up. Narrower, the rail
 *  would lay over the work rather than sit beside it. */
export function useIsTaskSplit(): boolean {
  return useBreakpointValue({ base: false, lg: true }) ?? false
}

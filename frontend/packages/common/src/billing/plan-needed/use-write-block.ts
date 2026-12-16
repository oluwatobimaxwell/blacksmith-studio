import { useSubscription } from '../../queries/billing'
import type { WriteBlock } from './plan-needed-copy'

/** Why the workspace can't make anything new right now, if it can't. */
export function useWriteBlock(workspaceId: string | undefined): { block: WriteBlock; isLoading: boolean } {
  const subscription = useSubscription(workspaceId)
  return { block: subscription.data?.write_block ?? '', isLoading: subscription.isLoading }
}

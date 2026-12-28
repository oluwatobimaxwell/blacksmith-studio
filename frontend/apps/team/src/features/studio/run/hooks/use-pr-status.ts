import { useDisclosure, useToast } from '@blacksmith/ui-kit'
import type { Agent } from '@blacksmith/api'
import { useChatPrActions, type ChatTarget } from '@/api/hooks/chat'
import { useLivePrStatus } from '@/api/ws-v2'

interface Args {
  projectId: string
  target: ChatTarget
  /** Who brings the branch up to date, for the confirm. */
  teammate: Agent | null
  teammateName: string
}

/**
 * The ticket's or the chat's pull request and CI checks, kept current by webhooks, read
 * again when the reader asks.
 * Merged by the teammate when asked, the chat's own or one of its tickets', without a question first; brought up to
 * date by it when it conflicts with its base or falls behind it.
 */
export function usePrStatus({ projectId, target, teammate, teammateName }: Args) {
  const toast = useToast()
  const status = useLivePrStatus(projectId, target)
  const { refresh, merge: mergePr, fixConflicts } = useChatPrActions(target)
  const confirmConflicts = useDisclosure()

  return {
    status,
    teammate,
    teammateName,
    isRefreshing: refresh.isPending,
    refresh: () =>
      refresh.mutate(undefined, {
        onError: (error) => toast({ intent: 'danger', title: 'Could not check GitHub', description: error.message }),
      }),
    merge: {
      /** Whose merge is being asked for: '' for the chat's own, a ticket's id for its own; null when none is. */
      asking: mergePr.isPending ? (mergePr.variables ?? '') : null,
      send: (ticket?: string) =>
        mergePr.mutate(ticket, {
          onError: (error) => toast({ intent: 'danger', title: 'Could not ask to merge', description: error.message }),
        }),
    },
    conflicts: {
      confirm: confirmConflicts,
      isSending: fixConflicts.isPending,
      send: () =>
        fixConflicts.mutate(undefined, {
          onSuccess: () => confirmConflicts.onClose(),
          onError: (error) => {
            confirmConflicts.onClose()
            toast({ intent: 'danger', title: 'Could not send the conflicts to be fixed', description: error.message })
          },
        }),
    },
  }
}

export type PrStatusState = ReturnType<typeof usePrStatus>

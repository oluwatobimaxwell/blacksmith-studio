import type { ChatTarget } from '@/api/hooks/chat'
import { useComposerList } from './use-composer-list'
import type { ThreatRef } from '@/features/security/utils'

/** The Security center's threats the next message hands on. */
export function useComposerThreats(target: ChatTarget) {
  const list = useComposerList<ThreatRef>(target, 'threats')
  return { threats: list.items, addThreats: list.add, removeThreat: list.remove, clearThreats: list.clear }
}

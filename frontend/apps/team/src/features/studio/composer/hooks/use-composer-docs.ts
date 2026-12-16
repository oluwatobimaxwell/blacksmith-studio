import type { DocRef } from '@blacksmith/common/docs-screen'
import type { ChatTarget } from '@/api/hooks/chat'
import { useComposerList } from './use-composer-list'

/** The docs the next message asks about. */
export function useComposerDocs(target: ChatTarget) {
  const list = useComposerList<DocRef>(target, 'docs')
  return { docs: list.items, addDoc: (doc: DocRef) => list.add([doc]), removeDoc: list.remove, clearDocs: list.clear }
}

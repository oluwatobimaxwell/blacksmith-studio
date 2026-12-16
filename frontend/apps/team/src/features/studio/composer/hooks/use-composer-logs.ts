import type { LogSnippet } from '@blacksmith/common/log-snippet'
import type { ChatTarget } from '@/api/hooks/chat'
import { useComposerList } from './use-composer-list'

/** The log lines the next message hands on to look into. */
export function useComposerLogs(target: ChatTarget) {
  const list = useComposerList<LogSnippet>(target, 'logs')
  return {
    logs: list.items,
    addLog: (snippet: LogSnippet) => list.add([snippet]),
    removeLog: list.remove,
    clearLogs: list.clear,
  }
}

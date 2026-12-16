import { useMemo } from 'react'
import type { LogHandoff, LogSnippet } from '@blacksmith/common/log-snippet'
import { useStableCallback } from '@/shared/hooks'
import type { PlainChatPanel } from './use-plain-chat-panel'
import type { StudioPanelDrops } from './use-studio-panel-drops'
import { LOGS_TO } from '../utils/logs-to'

/** Log lines picked on a page beside the panel: waiting above its chat's box, or sent to its chat now; the panel
 *  brought out either way to show them. */
export function useHandLogsToPanel(panel: PlainChatPanel, drops: StudioPanelDrops): LogHandoff {
  const attach = useStableCallback((snippet: LogSnippet) => {
    drops.attached.addLog(snippet)
    panel.open()
  })
  const send = useStableCallback((snippet: LogSnippet) => {
    drops.attached.sendLog(snippet)
    panel.open()
  })
  return useMemo(() => ({ to: LOGS_TO, attach, send }), [attach, send])
}

import { useAskAgentBox } from '@/features/docs/hooks/use-ask-agent-box'
import { useAskPick } from '../../design/hooks/use-ask-pick'
import { useFrameAgent } from '../../design/hooks/use-frame-agent'
import type { AppTabEditing } from './use-app-tab-editing'
import { useAppTabView } from './use-app-tab-view'

/** An app's tab for someone who can edit it: its screen, on the width picked, or its code, which puts it on the chat
 *  first, as kept in the studio store; picking an element on the screen, and asking the agent for a change. */
export function useEditableAppTab(editing: AppTabEditing, screenUrl: string) {
  const [shown, change] = useAppTabView(editing.chatId, editing.page)
  const frame = useFrameAgent(screenUrl)
  const ask = useAskAgentBox(editing.ask)
  const pick = useAskPick(frame, ask, shown.view === 'preview')
  return {
    view: shown.view,
    showView: (view: typeof shown.view) =>
      view === 'code' ? editing.onChat(() => change({ view })) : change({ view }),
    viewport: shown.viewport,
    setViewport: (viewport: typeof shown.viewport) => change({ viewport }),
    frame: { ref: frame.frame, onLoad: frame.onLoad },
    pick,
    ask,
  }
}

export type EditableAppTab = ReturnType<typeof useEditableAppTab>

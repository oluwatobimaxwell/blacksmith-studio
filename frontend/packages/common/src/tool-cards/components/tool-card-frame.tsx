import type { ComponentProps, ReactNode } from 'react'
import { ChatCard, ChatCardRow, ChatCardStatus } from '@blacksmith/ui-kit'
import { TOOL_CALL_STATUS, type ToolCallState } from '../utils'

interface ToolCardFrameProps {
  title: ReactNode
  icon?: ComponentProps<typeof ChatCard>['icon']
  /** How the call stands, at the header's end, when given. */
  state?: ToolCallState
  /** At the header's end, in place of the state. */
  aside?: ReactNode
  /** Quiet lines under the title. */
  description?: ReactNode
  /** Small pills at the bottom right. */
  footer?: ReactNode
  /** What the tool's own card shows, in one row under the header. */
  children?: ReactNode
}

/** The shell every tool card in a thread shares: the kit's chat card, its header the tool's title and how it stands. */
export function ToolCardFrame({ title, icon, state, aside, description, footer, children }: ToolCardFrameProps) {
  const status = state ? <ChatCardStatus {...TOOL_CALL_STATUS[state]} isWorking={state === 'working'} /> : aside
  return (
    <ChatCard icon={icon} title={title} status={status} description={description} footer={footer}>
      {children && <ChatCardRow>{children}</ChatCardRow>}
    </ChatCard>
  )
}

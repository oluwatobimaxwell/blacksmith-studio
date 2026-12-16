import type { ReactNode } from 'react'
import { Button, TypingIndicator } from '@blacksmith/ui-kit'
import type { ProjectNoticesState } from '../hooks'
import { BarNotice } from './bar-notice'
import { WorkingNoticeLeading } from './working-notice-leading'

interface Props {
  notice: NonNullable<ProjectNoticesState['working']>
  isCompact?: boolean
  addon?: ReactNode
}

/** What the agent is doing. Its button opens the drawer that lists every run and review rather than
 *  jumping to one, since the notice can name one run and would leave the others out. */
export function WorkingNotice({ notice, isCompact, addon }: Props) {
  const { mode, title, description, actionLabel, open } = notice

  return (
    <BarNotice
      variant={mode === 'working' ? 'accent' : 'neutral'}
      leading={<WorkingNoticeLeading mode={mode} label={title} />}
      title={title}
      titleAddon={mode === 'working' ? <TypingIndicator size="sm" /> : undefined}
      description={description}
      actions={
        <Button variant="ghost" size="sm" borderRadius="full" onClick={open}>
          {actionLabel}
        </Button>
      }
      addon={addon}
      isCompact={isCompact}
    />
  )
}

import { Link } from 'react-router-dom'
import { ChatCardAction } from '@blacksmith/ui-kit'
import type { TaskRun } from '@blacksmith/api'
import { useBillingBlock } from '@/shared/hooks'
import { runOutcomeCopy } from '../utils/run-outcome-copy'
import { RunNote } from './run-note'

/** How a turn ended short, and the way past it when billing was what stopped it. */
export function OutcomeLine({ run, isCarriedOn }: { run: TaskRun; isCarriedOn: boolean }) {
  const copy = runOutcomeCopy(run.state, isCarriedOn)
  const blocked = useBillingBlock(run.blocked_action ?? '', run.message)
  return (
    <RunNote
      icon={copy.icon}
      tone={copy.tone}
      label={copy.label}
      text={blocked?.reason || run.message || copy.said}
      action={
        blocked?.action && (
          <ChatCardAction as={Link} to={blocked.action.href}>
            {blocked.action.label}
          </ChatCardAction>
        )
      }
    />
  )
}

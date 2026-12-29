import { Button } from '@blacksmith/ui-kit'
import type { ProjectNoticesState } from '../hooks'
import { NoticeChip } from './notice-chip'
import { WorkingNoticeLeading } from './working-notice-leading'

interface Props {
  notice: NonNullable<ProjectNoticesState['working']>
}

/** What the agent is doing. Its button opens the drawer that lists every run and review rather than
 *  jumping to one, since the notice can name one run and would leave the others out. */
export function WorkingNotice({ notice }: Props) {
  const { mode, title, description, actionLabel, open } = notice

  return (
    <NoticeChip
      variant={mode === 'working' ? 'accent' : 'neutral'}
      leading={<WorkingNoticeLeading mode={mode} label={title} />}
      title={title}
      description={description}
      actions={
        <Button variant="ghost" size="sm" borderRadius="full" onClick={open}>
          {actionLabel}
        </Button>
      }
    />
  )
}

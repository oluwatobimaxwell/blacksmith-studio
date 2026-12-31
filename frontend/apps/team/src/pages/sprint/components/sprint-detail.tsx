import { ShellPage } from '@blacksmith/common/shell-page'
import { PlaceRedirect, usePlace } from '@blacksmith/common/place'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/shared/hooks/use-build-path'
import { SPRINT_WIDEN_KEY } from '@/shared/utils'
import { useSprintDetail } from '../hooks'
import { HeaderSkeleton } from './header-skeleton'
import { SprintPage } from './sprint-page'

/** One sprint, wherever the work is open, back to every sprint once deleted. The backlog, reached by its id like a
 *  sprint, moves on to its own page. */
export function SprintDetail({ sprintId }: { sprintId: string }) {
  const p = useBuildPath()
  const { go } = usePlace()
  const { sprint, isLoading, errorMessage } = useSprintDetail({ sprintId })

  if (sprint?.is_backlog) return <PlaceRedirect to={p.build(Path.Backlog)} />
  if (sprint) return <SprintPage sprint={sprint} onDeleted={() => go(p.build(Path.Sprints))} />
  return (
    <ShellPage
      widenKey={SPRINT_WIDEN_KEY}
      hasOwnWidthToggle
      errorMessage={errorMessage}
      isLoading={isLoading}
      loadingState={<HeaderSkeleton />}
    />
  )
}

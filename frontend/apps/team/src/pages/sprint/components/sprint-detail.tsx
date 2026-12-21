import { Link } from 'react-router-dom'
import { ShellPage } from '@blacksmith/common/shell-page'
import { PlaceRedirect, usePlace } from '@blacksmith/common/place'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/router/use-build-path'
import { SPRINT_WIDEN_KEY } from '@/shared/utils'
import { useSprintDetail } from '../hooks'
import { HeaderSkeleton } from './header-skeleton'
import { SprintView } from './sprint-view'

interface Props {
  sprintId: string
  /** The trail above it on its own page; none where it opens in a studio tab. */
  breadcrumbItems?: { label: string; to?: string }[]
}

/** One sprint, wherever the work is open: its head, tasks and dashboard, back to every sprint once deleted. The
 *  backlog, reached by its id like a sprint, moves on to its own page. */
export function SprintDetail({ sprintId, breadcrumbItems }: Props) {
  const p = useBuildPath()
  const { go } = usePlace()
  const { sprint, isLoading, errorMessage } = useSprintDetail({ sprintId })

  if (sprint?.is_backlog) return <PlaceRedirect to={p.build(Path.Backlog)} />

  return (
    <ShellPage
      widenKey={SPRINT_WIDEN_KEY}
      hasOwnWidthToggle
      breadcrumbLinkAs={Link}
      breadcrumbItems={breadcrumbItems}
      errorMessage={errorMessage}
      isLoading={isLoading && !sprint}
      loadingState={<HeaderSkeleton />}
    >
      {sprint && <SprintView sprint={sprint} onDeleted={() => go(p.build(Path.Sprints))} />}
    </ShellPage>
  )
}

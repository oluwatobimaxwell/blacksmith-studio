import { useEffect, useMemo } from 'react'
import { format, parseISO } from 'date-fns'
import type { DeployTarget, ProjectDocument } from '@blacksmith/api'
import { useLocalStorage } from '@blacksmith/ui-kit'
import { useProjectDashboardStats } from '@/api/hooks/projects'
import { useStudioHref } from '@/features/studio-panel'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/shared/hooks/use-build-path'
import { sinceLastLook } from '../utils'

interface Options {
  projectId: string | undefined
  docs: ProjectDocument[]
  environments: DeployTarget[]
}

/**
 * What changed while the reader was away, remembered per project on this device. A first visit has nothing to
 * compare against, so it only starts the clock; marking it seen moves the clock to now. Tasks shipped and pull
 * requests merged are counted by the day, so they show only when the last look was on an earlier day.
 */
export function useSinceLastLook({ projectId, docs, environments }: Options) {
  const p = useBuildPath()
  const studioHref = useStudioHref(projectId ?? '')
  const [seenAt, setSeenAt] = useLocalStorage<string | null>(projectId ? `project:${projectId}:seen-at` : null, null)

  useEffect(() => {
    if (projectId && seenAt === null) setSeenAt(new Date().toISOString())
  }, [projectId, seenAt, setSeenAt])

  const today = format(new Date(), 'yyyy-MM-dd')
  const from = seenAt ? format(parseISO(seenAt), 'yyyy-MM-dd') : today
  // Shipping is counted by the day: seen earlier today, today's count would repeat what was already seen.
  const countsDays = from < today
  const stats = useProjectDashboardStats(countsDays ? projectId : undefined, { dateFrom: from, dateTo: today })

  const items = useMemo(
    () =>
      seenAt
        ? sinceLastLook({
            seenAt,
            stats: countsDays ? stats.data : undefined,
            docs,
            environments,
            hrefs: {
              sprints: p.build(Path.Sprints),
              codebase: studioHref,
              docs: p.build(Path.ProjectDocs),
              infrastructures: p.build(Path.ProjectInfrastructures),
            },
          })
        : [],
    [seenAt, countsDays, stats.data, docs, environments, p, studioHref],
  )

  return { seenAt, items, markSeen: () => setSeenAt(new Date().toISOString()) }
}

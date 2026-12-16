import pluralize from 'pluralize'
import type { DeployTarget, ProjectDashboard, ProjectDocument } from '@blacksmith/api'
import { environmentDeploysLink } from './environment-deploys-link'
import { ARTIFACT_WORDS } from '@blacksmith/common/docs-screen'

export type SinceTone = 'neutral' | 'danger'

/** One thing that changed since the reader last looked. */
export interface SinceItem {
  key: string
  label: string
  tone: SinceTone
  href: string
}

interface SinceInput {
  /** When the reader last marked the page seen, ISO. */
  seenAt: string
  /** The project's figures from that day to today. */
  stats: ProjectDashboard | undefined
  docs: ProjectDocument[]
  environments: DeployTarget[]
  hrefs: { sprints: string; codebase: string; docs: string; infrastructures: string }
}

const after = (iso: string | null | undefined, seenAt: string) => Boolean(iso) && (iso as string) > seenAt

/**
 * What happened while the reader was away, as a few short facts: tasks shipped and pull requests merged since the day
 * they last looked, the docs that changed, and any environment whose deploy failed meanwhile. Nothing to say, nothing
 * listed.
 */
export function sinceLastLook({ seenAt, stats, docs, environments, hrefs }: SinceInput): SinceItem[] {
  const items: SinceItem[] = []
  const shipped = stats?.delivery.tasks_shipped ?? 0
  const merged = stats?.code.prs_merged ?? 0
  if (shipped)
    items.push({
      key: 'shipped',
      label: `${pluralize('task', shipped, true)} shipped`,
      tone: 'neutral',
      href: hrefs.sprints,
    })
  if (merged)
    items.push({
      key: 'merged',
      label: `${pluralize('pull request', merged, true)} merged`,
      tone: 'neutral',
      href: hrefs.codebase,
    })
  const changed = docs.filter((doc) => after(doc.updated_at, seenAt))
  const [onlyChanged] = changed
  if (changed.length === 1 && onlyChanged)
    items.push({ key: 'docs', label: `${onlyChanged.title} changed`, tone: 'neutral', href: hrefs.docs })
  else if (changed.length > 1)
    items.push({
      key: 'docs',
      label: `${pluralize(ARTIFACT_WORDS.doc, changed.length, true)} changed`,
      tone: 'neutral',
      href: hrefs.docs,
    })
  for (const environment of environments) {
    const latest = environment.latest
    if (latest?.state === 'failed' && after(latest.finished_at ?? latest.created_at, seenAt)) {
      items.push({
        key: `deploy-${environment.id}`,
        label: `${environment.name} deploy failed`,
        tone: 'danger',
        href: environmentDeploysLink(hrefs.infrastructures, environment, latest.id),
      })
    }
  }
  return items
}

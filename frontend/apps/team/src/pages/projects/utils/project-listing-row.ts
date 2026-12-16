import type { Location } from 'react-router-dom'
import type { WorkProjectListing } from '@blacksmith/api'
import type { OverlayRouteState } from '@/shared/hooks'

export interface ProjectListingLinks {
  project: (projectId: string) => string
  /** A project's roster, opened over the list. */
  roster: (projectId: string) => string
}

export interface ProjectListingRow {
  project: WorkProjectListing
  href: string
  linkState?: OverlayRouteState
  note?: string
  isDimmed: boolean
}

/** How one project shows on the Projects page: one the reader is on opens into itself; one they are not opens its
 *  roster over the list, where they can add people, themselves included. One still being set up says so, and an
 *  archived one is drawn quieter. */
export function projectListingRow(
  project: WorkProjectListing,
  links: ProjectListingLinks,
  background: Location,
): ProjectListingRow {
  return {
    project,
    href: project.is_member ? links.project(project.id) : links.roster(project.id),
    linkState: project.is_member ? undefined : { backgroundLocation: background },
    note: project.setup_complete ? undefined : project.is_member ? 'Finish setup' : 'Being set up',
    isDimmed: project.status === 'archived',
  }
}

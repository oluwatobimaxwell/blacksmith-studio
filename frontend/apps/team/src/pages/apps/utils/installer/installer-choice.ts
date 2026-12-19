import type { AppBundleReview, ProjectSelectionEnum } from '@blacksmith/api'

/** What the admin approves on review: the optional permissions granted, and the projects the app is on for. */
export interface InstallerChoice {
  optional: string[]
  selection: ProjectSelectionEnum
  projects: string[]
}

/** Where the review starts: a new app with no optional permission and on for every project; an update as the
 *  workspace has it, keeping the optional permissions it has granted. */
export function installerChoiceOf(review: AppBundleReview): InstallerChoice {
  return {
    optional: review.permissions.filter((each) => each.is_optional && each.is_granted).map((each) => each.scope),
    selection: review.installed?.project_selection ?? 'all',
    projects: review.installed?.projects ?? [],
  }
}

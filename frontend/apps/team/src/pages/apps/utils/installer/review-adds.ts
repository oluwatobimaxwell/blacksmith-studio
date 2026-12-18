import type { AppBundleReview } from '@blacksmith/api'
import { formatList } from '@blacksmith/common/utils'
import pluralize from 'pluralize'
import { showsInText } from '../app-detail/shows-in-text'

/** One thing a reviewed app adds to Studio. */
export interface ReviewAdd {
  kind: 'tab' | 'tools' | 'skills'
  title: string
  detail: string
}

/** What an app adds, as its review lists it: its tab, then any tools and skills. */
export function reviewAdds(review: AppBundleReview): ReviewAdd[] {
  const adds: ReviewAdd[] = [
    { kind: 'tab', title: `A ${review.group.label} tab`, detail: `In ${showsInText(review.shows_in)}, from the + menu` },
  ]
  if (review.tools.length)
    adds.push({
      kind: 'tools',
      title: `${pluralize('tool', review.tools.length, true)} for the agent`,
      detail: formatList(review.tools.map((tool) => tool.name)),
    })
  if (review.skills.length)
    adds.push({
      kind: 'skills',
      title: pluralize('skill', review.skills.length, true),
      detail: formatList(review.skills.map((skill) => skill.name)),
    })
  return adds
}

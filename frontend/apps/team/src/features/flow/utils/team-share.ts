import pluralize from 'pluralize'
import type { FlowLimit } from '@blacksmith/api'

/** How the team sets a stage's limit, in words: "2 people, 2 each". */
export const teamShare = (limit: FlowLimit): string =>
  `${pluralize('person', limit.people, true)}, ${limit.per_person} each`

import type { FieldPath } from 'react-hook-form'
import type { SprintFormValues } from './sprint-form-values'

export type SprintSectionId = 'goal' | 'brief' | 'tasks'

export interface SprintSection {
  id: SprintSectionId
  title: string
  description: string
  /** The fields written in it, so an error can be traced back to it. */
  fields: FieldPath<SprintFormValues>[]
}

/** The sprint's sections, in the order the page shows them. Its name is the page's title and its dates are
 *  properties under it, above them. */
export const SPRINT_SECTIONS: SprintSection[] = [
  {
    id: 'goal',
    title: 'Goal',
    description: 'What is done at the end of the sprint, and how the team will know.',
    fields: ['goal'],
  },
  {
    id: 'brief',
    title: 'Brief',
    description: 'Why this sprint, what is in and out of scope, and anything the team should know first.',
    fields: ['brief'],
  },
  {
    id: 'tasks',
    title: 'Tasks',
    description: 'In the order they should be done. A task can wait on others.',
    fields: ['tasks'],
  },
]

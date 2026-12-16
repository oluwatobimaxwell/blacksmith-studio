import type { NotificationPreferenceCategoryEnum } from '@blacksmith/api'

/** One switch: what it turns off, in the reader's words. */
export interface CategoryCopy {
  category: NotificationPreferenceCategoryEnum
  label: string
  description: string
}

export const DIGEST_COPY: CategoryCopy = {
  category: 'digest',
  label: 'Daily digest',
  description:
    'One morning email on weekdays: what your team shipped, overdue sprints, unclaimed work and anything unread.',
}

export const STUDIO_COPY: CategoryCopy = {
  category: 'studio',
  label: 'Studio',
  description:
    'A chat waiting on your answer, a reply that stopped, and the reviewer finishing, when you have not seen them within ten minutes.',
}

/** Blacksmith Studio's switches, in the page's order. The categories that always send have none. */
export const CATEGORY_COPY: CategoryCopy[] = [
  DIGEST_COPY,
  {
    category: 'sprints',
    label: 'Sprints and tickets',
    description: 'Sprints starting and ending, plans being ready, and tickets assigned to you.',
  },
  {
    category: 'reviews_growth',
    label: 'Reviews',
    description: 'Pull request reviews, comments on your tickets and what your team did each day.',
  },
  {
    category: 'docs',
    label: 'Artifacts',
    description: 'New artifacts published in your projects, and artifacts you have not read yet.',
  },
  STUDIO_COPY,
]

/** Emails no switch turns off, and why, so a missing switch is not a
 *  mystery. */
export const ALWAYS_SENT: string[] = ['Your account and sign-in security', 'Billing, payments and receipts']

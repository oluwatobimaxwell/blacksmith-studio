import type { HomeSection } from '@/lib/paths'
import { ARTIFACTS_PAGE } from './artifacts'
import { BOARD_PAGE } from './board'
import { CODE_REVIEW_PAGE } from './code-review'
import { CODEBASE_PAGE } from './codebase'
import { CONNECTORS_PAGE } from './connectors'
import { DEPLOYS_PAGE } from './deploys'
import { DESIGN_REVIEW_PAGE } from './design-review'
import { OVERVIEW_PAGE } from './overview'
import { PULL_REQUESTS_PAGE } from './pull-requests'
import { SECURITY_PAGE } from './security'
import { SPRINTS_PAGE } from './sprints'
import { STUDIO_PAGE } from './studio'
import { TESTS_PAGE } from './tests'
import { TICKETS_PAGE } from './tickets'
import type { FeaturePage } from './feature-page'

export type { FeaturePage, FeaturePart } from './feature-page'

/** Every feature that has a page of its own. */
export const FEATURE_PAGES: FeaturePage[] = [
  SPRINTS_PAGE,
  BOARD_PAGE,
  ARTIFACTS_PAGE,
  STUDIO_PAGE,
  TICKETS_PAGE,
  CODE_REVIEW_PAGE,
  TESTS_PAGE,
  DESIGN_REVIEW_PAGE,
  PULL_REQUESTS_PAGE,
  CODEBASE_PAGE,
  DEPLOYS_PAGE,
  SECURITY_PAGE,
  OVERVIEW_PAGE,
  CONNECTORS_PAGE,
]

export function featurePageFor(section: HomeSection): FeaturePage | undefined {
  return FEATURE_PAGES.find((page) => page.section === section)
}

export function featurePageBySlug(slug: string): FeaturePage | undefined {
  return FEATURE_PAGES.find((page) => page.slug === slug)
}

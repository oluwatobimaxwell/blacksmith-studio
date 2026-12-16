import { featurePageFor } from '@/data/features/pages'
import { HomeSection, featurePagePath, homeSectionHref } from './paths'

/** Where a link to a part of the studio goes: its own page once it has one, its home page section until then. */
export function sectionHref(section: HomeSection): string {
  const page = featurePageFor(section)
  return page ? featurePagePath(page.slug) : homeSectionHref(section)
}

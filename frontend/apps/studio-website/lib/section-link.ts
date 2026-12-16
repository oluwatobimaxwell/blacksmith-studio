import type { HomeSection } from './paths'

/** A word in a feature's closing line that links to another part of the page, shown with that part's icon. */
export interface SectionLink {
  section: HomeSection
  label: string
}

export function sectionLinkTo(section: HomeSection, label: string): SectionLink {
  return { section, label }
}

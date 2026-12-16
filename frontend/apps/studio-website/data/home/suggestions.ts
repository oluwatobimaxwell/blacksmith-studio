import { HomeSection } from '@/lib/paths'
import { sectionHref } from '@/lib/section-href'

/** Under the closing signup: what a team does first, each linking to where the site shows it. */
export const FIRST_STEPS = [
  { label: 'Plan a sprint', href: sectionHref(HomeSection.Sprints) },
  { label: 'Ask for a change to the code', href: sectionHref(HomeSection.Codebase) },
  { label: 'Deploy to your own server', href: sectionHref(HomeSection.Deploys) },
]

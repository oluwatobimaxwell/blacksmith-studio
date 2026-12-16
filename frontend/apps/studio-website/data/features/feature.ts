import type { LucideIcon } from 'lucide-react'
import type { HomeSection } from '@/lib/paths'
import type { SectionLink } from '@/lib/section-link'
import type { FeaturePicture } from '@/data/media/feature-picture'
import type { FeatureGroup } from './feature-groups'

export type FeatureLine = (string | SectionLink)[]

export interface Feature {
  section: HomeSection
  group: FeatureGroup
  /** Short, for the sidebar and the hero's tabs. */
  label: string
  icon: LucideIcon
  title: string
  lede: string
  picture: FeaturePicture
  /** The closing line under the picture, tying this part to the others. */
  line: FeatureLine
  /** One of the parts the hero's window switches between. */
  isInHero?: boolean
}

import type { HomeSection } from '@/lib/paths'
import type { FeatureLine } from '@/data/features/feature'
import type { FeaturePicture } from '@/data/media/feature-picture'
import type { Point } from '@/data/shared/point'

/** One part of a feature's page: what it does, its points, and its picture when it has one. */
export interface FeaturePart {
  /** Its anchor on the page. */
  id: string
  title: string
  body: string
  points?: Point[]
  picture?: FeaturePicture
  line?: FeatureLine
}

/** A feature's own page, which its home page section leads to. */
export interface FeaturePage {
  /** The home page section it expands, whose title, lede and picture open the page. */
  section: HomeSection
  slug: string
  /** For search results and link previews. */
  description: string
  parts: FeaturePart[]
  /** The feature a reader goes on to at the foot of the page. */
  next: HomeSection
}

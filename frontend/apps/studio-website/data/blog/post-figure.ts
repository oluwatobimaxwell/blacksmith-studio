import type { FeatureMedia } from '@/data/media/feature-media'

/** A picture of the studio set into a post, where its Markdown says `<!-- figure:<id> -->`. */
export interface PostFigure {
  id: string
  media: FeatureMedia
  /** The app window's title, the part of the studio it shows. */
  title: string
  /** Under it: what to notice. */
  caption: string
}

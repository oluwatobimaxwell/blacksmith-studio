import { type FeatureMedia, MediaKind } from '@/data/media/feature-media'
import { Shot } from '@/data/media/shots'

/** Pictures more than one post sets in. */
export const CODE_REVIEW_MEDIA: FeatureMedia = {
  kind: MediaKind.Screenshot,
  shows: "A ticket's changes, with the reviewer's notes on them.",
  shot: Shot.ReviewNotes,
}

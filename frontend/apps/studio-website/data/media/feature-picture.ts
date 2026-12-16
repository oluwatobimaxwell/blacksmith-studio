import type { Wallpaper } from '@/lib/backdrops'
import type { FeatureMedia } from '@/data/media/feature-media'

/** A picture of the studio: what it shows, and the wallpaper it sits on. */
export interface FeaturePicture {
  media: FeatureMedia
  wallpaper: Wallpaper
}

import { OG_CONTENT_TYPE, OG_SIZE, ogImage } from '@/lib/og-image'
import { Wallpaper } from '@/lib/backdrops'

export const size = OG_SIZE
export const contentType = OG_CONTENT_TYPE
export const dynamic = 'force-static'
export const alt = 'The Blacksmith Studio podcast'

export default function Image() {
  return ogImage({ eyebrow: 'Podcast', title: 'Talking through the studio.', wallpaper: Wallpaper.Ember })
}

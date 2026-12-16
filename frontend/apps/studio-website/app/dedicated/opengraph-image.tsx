import { OG_CONTENT_TYPE, OG_SIZE, ogImage } from '@/lib/og-image'
import { Wallpaper } from '@/lib/backdrops'

export const size = OG_SIZE
export const contentType = OG_CONTENT_TYPE
export const dynamic = 'force-static'
export const alt = 'Blacksmith Studio, set up for you'

export default function Image() {
  return ogImage({ eyebrow: 'Dedicated setup', title: 'We set it up for you.', wallpaper: Wallpaper.Ember })
}

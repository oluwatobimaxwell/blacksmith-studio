import { OG_CONTENT_TYPE, OG_SIZE, ogImage } from '@/lib/og-image'
import { Wallpaper } from '@/lib/backdrops'

export const size = OG_SIZE
export const contentType = OG_CONTENT_TYPE
export const dynamic = 'force-static'
export const alt = 'Self-hosting Blacksmith Studio'

export default function Image() {
  return ogImage({
    eyebrow: 'Self-host · Free at launch',
    title: 'Run it on your own server.',
    wallpaper: Wallpaper.Ocean,
  })
}

import { OG_CONTENT_TYPE, OG_SIZE, ogImage } from '@/lib/og-image'
import { Wallpaper } from '@/lib/backdrops'

export const size = OG_SIZE
export const contentType = OG_CONTENT_TYPE
export const dynamic = 'force-static'
export const alt = 'The Blacksmith Studio blog'

export default function Image() {
  return ogImage({ eyebrow: 'Blog', title: 'Notes from the studio.', wallpaper: Wallpaper.Rose })
}

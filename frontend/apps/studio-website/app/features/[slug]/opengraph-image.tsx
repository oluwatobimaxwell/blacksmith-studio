import { FEATURE_PAGES, featurePageBySlug } from '@/data/features/pages'
import { featureBySection } from '@/data/features/features'
import { OG_CONTENT_TYPE, OG_SIZE, ogImage } from '@/lib/og-image'

export const size = OG_SIZE
export const contentType = OG_CONTENT_TYPE
export const dynamic = 'force-static'
export const alt = 'A feature of Blacksmith Studio'

export function generateStaticParams() {
  return FEATURE_PAGES.map((page) => ({ slug: page.slug }))
}

/** A feature's preview: its name over its home page title, on its picture's wallpaper. */
export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const page = featurePageBySlug((await params).slug)
  const feature = page && featureBySection(page.section)
  if (!feature) throw new Error('No feature for this page')
  return ogImage({ eyebrow: feature.label, title: feature.title, wallpaper: feature.picture.wallpaper })
}

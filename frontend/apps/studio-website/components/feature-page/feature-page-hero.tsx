'use client'

import { MediaFrame, PageIntro } from '@/components/shared'
import type { Feature } from '@/data/features/feature'

/** The top of a feature's page: where it sits in the work, its headline, and its picture, in its own colour. */
export function FeaturePageHero({ feature }: { feature: Feature }) {
  return (
    <PageIntro
      title={feature.title}
      lede={feature.lede}
      eyebrow={{ icon: feature.icon, text: `${feature.group} · ${feature.label}` }}
      wallpaper={feature.picture.wallpaper}
    >
      <MediaFrame picture={feature.picture} title={feature.label} mx={{ base: 0, xl: '-60px' }} />
    </PageIntro>
  )
}

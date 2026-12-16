'use client'

import { ArrowLink, FeatureLineText, MediaFrame, PageSection, SectionHead, SectionLede } from '@/components/shared'
import { featurePageFor } from '@/data/features/pages'
import type { Feature } from '@/data/features/feature'
import { featurePagePath } from '@/lib/paths'

/** One part of the studio: what it does, its picture, how it leads to the others, and its own page when it has one. */
export function FeatureSection({ feature }: { feature: Feature }) {
  const page = featurePageFor(feature.section)
  return (
    <PageSection id={feature.section}>
      <SectionHead title={feature.title} />
      <SectionLede>{feature.lede}</SectionLede>
      <MediaFrame picture={feature.picture} title={feature.label} mt={{ base: 'xl', md: 'xxl' }} />
      <FeatureLineText line={feature.line} />
      {page && (
        <ArrowLink href={featurePagePath(page.slug)} mt="lg">
          Learn about {feature.label.toLowerCase()}
        </ArrowLink>
      )}
    </PageSection>
  )
}

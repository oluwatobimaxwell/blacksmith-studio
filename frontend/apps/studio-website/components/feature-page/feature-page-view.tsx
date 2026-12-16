'use client'

import type { FeaturePage } from '@/data/features/pages'
import { featureBySection } from '@/data/features/features'
import { ClosingSection } from '@/components/home'
import { FeaturePageHero } from './feature-page-hero'
import { FeaturePartSection } from './feature-part-section'
import { NextFeatureLink } from './next-feature-link'

/** A feature's own page: its hero, each of its parts, the next feature, and the signup. */
export function FeaturePageView({ page }: { page: FeaturePage }) {
  const feature = featureBySection(page.section)
  const next = featureBySection(page.next)
  if (!feature) return null
  return (
    <>
      <FeaturePageHero feature={feature} />
      {page.parts.map((part) => (
        <FeaturePartSection key={part.id} part={part} label={feature.label} />
      ))}
      {next && <NextFeatureLink feature={next} />}
      <ClosingSection />
    </>
  )
}

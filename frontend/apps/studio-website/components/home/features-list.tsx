'use client'

import { FEATURES } from '@/data/features/features'
import { FeatureSection } from './feature-section'

export function FeaturesList() {
  return (
    <>
      {FEATURES.map((feature) => (
        <FeatureSection key={feature.section} feature={feature} />
      ))}
    </>
  )
}

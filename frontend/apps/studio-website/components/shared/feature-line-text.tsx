'use client'

import { Text } from '@ui-kit/atoms'
import type { FeatureLine } from '@/data/features/feature'
import { SectionLinkText } from './section-link-text'

/** The line under a feature's picture, its linked words leading to the other parts of the studio. */
export function FeatureLineText({ line }: { line: FeatureLine }) {
  return (
    <Text
      mt={{ base: 'lg', md: 'xl' }}
      maxW="640px"
      fontSize={{ base: '17px', md: '19px' }}
      lineHeight="1.65"
      color="ink.subtle"
    >
      {line.map((part, index) => (typeof part === 'string' ? part : <SectionLinkText key={index} link={part} />))}
    </Text>
  )
}

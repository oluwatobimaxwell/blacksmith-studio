'use client'

import { SimpleGrid } from '@chakra-ui/react'
import { FeatureLineText, MediaFrame, PageSection, PointItem, SectionHead, SectionLede } from '@/components/shared'
import type { FeaturePart } from '@/data/features/pages'
import { pointColumns } from '@/lib/point-columns'

/** One part of a feature's page: what it does, its points, its picture when it has one, and where it leads. */
export function FeaturePartSection({ part, label }: { part: FeaturePart; label: string }) {
  return (
    <PageSection id={part.id}>
      <SectionHead title={part.title} />
      <SectionLede>{part.body}</SectionLede>
      {part.points && (
        <SimpleGrid
          as="ul"
          columns={{ base: 1, md: pointColumns(part.points.length) }}
          spacing="xl"
          mt={{ base: 'xl', md: 'xxl' }}
        >
          {part.points.map((point) => (
            <PointItem key={point.title} point={point} />
          ))}
        </SimpleGrid>
      )}
      {part.picture && <MediaFrame picture={part.picture} title={label} mt={{ base: 'xl', md: 'xxl' }} />}
      {part.line && <FeatureLineText line={part.line} />}
    </PageSection>
  )
}

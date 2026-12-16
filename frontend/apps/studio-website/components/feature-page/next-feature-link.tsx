'use client'

import { HStack, VStack } from '@chakra-ui/react'
import NextLink from 'next/link'
import { Text } from '@ui-kit/atoms'
import { ArrowRight } from 'lucide-react'
import { IconEyebrow, PageSection } from '@/components/shared'
import type { Feature } from '@/data/features/feature'
import { sectionHref } from '@/lib/section-href'

/** The foot of a feature's page: the next part of the studio to read about. */
export function NextFeatureLink({ feature }: { feature: Feature }) {
  return (
    <PageSection>
      <HStack
        as={NextLink}
        href={sectionHref(feature.section)}
        justify="space-between"
        spacing="lg"
        p={{ base: 'lg', md: 'xl' }}
        bg="surface.paper"
        borderWidth="1px"
        borderColor="border.subtle"
        borderRadius="20px"
        transition="border-color 160ms ease"
        _hover={{ borderColor: 'border' }}
      >
        <VStack align="flex-start" spacing="xs">
          <IconEyebrow icon={feature.icon} text={`Next · ${feature.label}`} wallpaper={feature.picture.wallpaper} />
          <Text fontSize={{ base: '20px', md: '24px' }} fontWeight={500} letterSpacing="-0.02em">
            {feature.title}
          </Text>
        </VStack>
        <ArrowRight size={22} aria-hidden />
      </HStack>
    </PageSection>
  )
}

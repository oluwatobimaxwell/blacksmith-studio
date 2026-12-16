'use client'

import { VStack } from '@chakra-ui/react'
import NextLink from 'next/link'
import { Button, Heading, Text } from '@ui-kit/atoms'
import { Path } from '@/lib/paths'
import { PageSection } from './page-section'

export function NotFound() {
  return (
    <PageSection>
      <VStack align="flex-start" spacing="lg">
        <Heading as="h1" fontSize="36px">
          This page doesn&apos;t exist.
        </Heading>
        <Text variant="lede">It may have moved, or the link may be wrong.</Text>
        <Button as={NextLink} href={Path.Home} variant="secondary">
          Back to the home page
        </Button>
      </VStack>
    </PageSection>
  )
}

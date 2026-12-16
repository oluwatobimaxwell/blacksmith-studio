'use client'

import { HStack, VStack } from '@chakra-ui/react'
import { Button, Flex, LiveDot, Text } from '@ui-kit/atoms'
import { ArrowRight } from 'lucide-react'
import { GET_STARTED_LINK } from '@/lib/nav'
import { SITE_TAGLINE } from '@/lib/site-meta'
import { SiteBrand } from './site-brand'

/** The footer's first row: the brand and what it is on the left, the cloud's state and the way into it on the right. */
export function FooterBrand() {
  return (
    <Flex
      direction={{ base: 'column', md: 'row' }}
      justify="space-between"
      align={{ base: 'flex-start', md: 'flex-end' }}
      gap="lg"
    >
      <VStack align="flex-start" spacing="sm" maxW="340px">
        <SiteBrand />
        <Text fontSize="14px" lineHeight="1.55" color="ink.muted">
          {SITE_TAGLINE}.
        </Text>
      </VStack>
      <HStack spacing="md">
        <HStack spacing="xs">
          <LiveDot intent="success" size="sm" />
          <Text as="span" fontSize="12.5px" color="ink.faint" whiteSpace="nowrap">
            The cloud is open
          </Text>
        </HStack>
        <Button
          as="a"
          href={GET_STARTED_LINK.href}
          variant="primary"
          size="sm"
          h="36px"
          px="md"
          borderRadius="full"
          rightIcon={<ArrowRight size={14} aria-hidden />}
        >
          {GET_STARTED_LINK.label}
        </Button>
      </HStack>
    </Flex>
  )
}

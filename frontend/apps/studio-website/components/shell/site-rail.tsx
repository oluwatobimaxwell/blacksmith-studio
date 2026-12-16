'use client'

import { Box, VStack } from '@chakra-ui/react'
import { RAIL_WIDTH } from '@/lib/layout'
import { GetStartedCard } from './get-started-card'
import { PageOutline } from './page-outline'
import { RunsOnCard } from './runs-on-card'
import { WaysCard } from './ways-card'

/** The right column on a wide screen, held in place: the call to action, the page's outline, the ways to run it, and
 *  what a server of your own needs. */
export function SiteRail() {
  return (
    <Box
      as="aside"
      aria-label="Get Blacksmith Studio"
      display={{ base: 'none', lg: 'block' }}
      w={RAIL_WIDTH}
      flexShrink={0}
      position="sticky"
      top={0}
      h="100vh"
      overflowY="auto"
      px="md"
      py="lg"
      sx={{ scrollbarWidth: 'none', '&::-webkit-scrollbar': { display: 'none' } }}
    >
      <VStack align="stretch" spacing="sm">
        <GetStartedCard />
        <PageOutline />
        <WaysCard />
        <RunsOnCard />
      </VStack>
    </Box>
  )
}

'use client'

import { Box, HStack, VStack } from '@chakra-ui/react'
import { ColorModeToggle } from '@ui-kit/atoms'
import { SIDEBAR_WIDTH } from '@/lib/layout'
import { SidebarNav } from './sidebar-nav'
import { SiteBrand } from './site-brand'

/** The left column on a wide screen: the brand and the light or dark switch, then every feature, held in place while the
 *  page scrolls. */
export function SiteSidebar() {
  return (
    <Box
      as="aside"
      display={{ base: 'none', lg: 'block' }}
      w={SIDEBAR_WIDTH}
      flexShrink={0}
      position="sticky"
      top={0}
      h="100vh"
      overflowY="auto"
      borderRightWidth="1px"
      borderColor="border.subtle"
      px="md"
      py="lg"
    >
      <VStack align="stretch" spacing="xl">
        <HStack pl="10px" justify="space-between">
          <SiteBrand />
          <ColorModeToggle />
        </HStack>
        <SidebarNav />
      </VStack>
    </Box>
  )
}

'use client'

import { Box } from '@chakra-ui/react'
import { Flex } from '@ui-kit/atoms'
import type { ReactNode } from 'react'
import { COLUMN_GUTTER, COLUMN_WIDTH } from '@/lib/layout'
import { useBrowserThemeColor } from './hooks/use-browser-theme-color'
import { MobileBar } from './mobile-bar'
import { PageLoadBar } from './page-load-bar'
import { SiteFooter } from './site-footer'
import { SiteRail } from './site-rail'
import { SiteSidebar } from './site-sidebar'

/** Laid out like a desktop app: the features on the left, the page in the middle, the ways on at the right. The phone's
 *  address bar follows the light or dark mode, and a bar at the top shows when the next page is loading. */
export function SiteShell({ children }: { children: ReactNode }) {
  useBrowserThemeColor()
  return (
    <>
      <PageLoadBar />
      <MobileBar />
      <Flex align="flex-start">
        <SiteSidebar />
        <Box flex={1} minW={0} px={COLUMN_GUTTER} overflowX="clip">
          <Box as="main" maxW={COLUMN_WIDTH} mx="auto">
            {children}
          </Box>
          <Box maxW={COLUMN_WIDTH} mx="auto" mt="xxxl">
            <SiteFooter />
          </Box>
        </Box>
        <SiteRail />
      </Flex>
    </>
  )
}

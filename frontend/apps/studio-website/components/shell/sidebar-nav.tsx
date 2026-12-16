'use client'

import { VStack } from '@chakra-ui/react'
import { SIDEBAR_GROUPS } from '@/lib/nav'
import { useActiveSection } from './hooks/use-active-section'
import { useIsCurrentLink } from './hooks/use-is-current-link'
import { SidebarGroup } from './sidebar-group'

/** Every way round the site, grouped, with the part being read lit. In the sidebar, and in the menu on a phone. */
export function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  const isCurrent = useIsCurrentLink(useActiveSection())
  return (
    <VStack as="nav" aria-label="Site" align="stretch">
      <VStack as="ul" align="stretch" spacing="lg">
        {SIDEBAR_GROUPS.map((group, index) => (
          <SidebarGroup key={group.title ?? index} group={group} isCurrent={isCurrent} onNavigate={onNavigate} />
        ))}
      </VStack>
    </VStack>
  )
}

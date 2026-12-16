'use client'

import { VStack } from '@chakra-ui/react'
import { Text } from '@ui-kit/atoms'
import type { NavGroup, NavLink } from '@/lib/nav'
import { SidebarLink } from './sidebar-link'

interface Props {
  group: NavGroup
  isCurrent: (link: NavLink) => boolean
  onNavigate?: () => void
}

/** A titled run of sidebar links. */
export function SidebarGroup({ group, isCurrent, onNavigate }: Props) {
  return (
    <VStack as="li" align="stretch" spacing="2px" listStyleType="none">
      {group.title && (
        <Text px="10px" pb="xs" fontSize="12.5px" color="ink.faint">
          {group.title}
        </Text>
      )}
      {group.links.map((link) => (
        <SidebarLink key={link.href} link={link} isCurrent={isCurrent(link)} onNavigate={onNavigate} />
      ))}
    </VStack>
  )
}

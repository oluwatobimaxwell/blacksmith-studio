'use client'

import { HStack } from '@chakra-ui/react'
import NextLink from 'next/link'
import { Text } from '@ui-kit/atoms'
import type { NavLink } from '@/lib/nav'

interface Props {
  link: NavLink
  isCurrent: boolean
  onNavigate?: () => void
}

/** One row of the sidebar: an icon and a label, lit while it is where the reader is. */
export function SidebarLink({ link, isCurrent, onNavigate }: Props) {
  const Icon = link.icon
  return (
    <HStack
      as={NextLink}
      href={link.href}
      onClick={onNavigate}
      aria-current={isCurrent ? 'location' : undefined}
      spacing="10px"
      h="34px"
      px="10px"
      borderRadius="md"
      color={isCurrent ? 'ink' : 'ink.muted'}
      bg={isCurrent ? 'surface.raised' : 'transparent'}
      transition="background 120ms ease, color 120ms ease"
      _hover={{ color: 'ink', bg: isCurrent ? 'surface.raised' : 'surface.subtle' }}
    >
      {Icon && <Icon size={16} strokeWidth={1.75} aria-hidden />}
      <Text as="span" fontSize="14.5px" color="inherit">
        {link.label}
      </Text>
    </HStack>
  )
}

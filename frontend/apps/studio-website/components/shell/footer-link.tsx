'use client'

import { HStack } from '@chakra-ui/react'
import NextLink from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import type { NavLink } from '@/lib/nav'

/** One footer link. Another site's opens in a new tab and says so with an arrow. */
export function FooterLink({ link }: { link: NavLink }) {
  const isExternal = link.href.startsWith('http')
  return (
    <HStack
      as={isExternal ? 'a' : NextLink}
      href={link.href}
      {...(isExternal && !link.href.includes('theblacksmith.studio') ? { target: '_blank', rel: 'noreferrer' } : {})}
      spacing="4px"
      whiteSpace="nowrap"
      fontSize="14px"
      color="ink.muted"
      transition="color 160ms ease"
      _hover={{ color: 'ink' }}
    >
      <span>{link.label}</span>
      {isExternal && <ArrowUpRight size={13} aria-hidden />}
    </HStack>
  )
}

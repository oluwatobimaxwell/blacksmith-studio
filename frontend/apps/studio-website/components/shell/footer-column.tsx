'use client'

import { VStack } from '@chakra-ui/react'
import { Kicker } from '@/components/shared'
import type { NavGroup } from '@/lib/nav'
import { FooterLink } from './footer-link'

/** One column of the footer: its title in capitals, then its links. */
export function FooterColumn({ group }: { group: NavGroup }) {
  return (
    <VStack as="nav" aria-label={group.title} align="flex-start" spacing="sm">
      <Kicker fontSize="11px" color="ink.faint" mb="xs">
        {group.title}
      </Kicker>
      {group.links.map((link) => (
        <FooterLink key={link.href} link={link} />
      ))}
    </VStack>
  )
}

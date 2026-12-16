'use client'

import { HStack, VStack } from '@chakra-ui/react'
import { Text } from '@ui-kit/atoms'
import { FooterLink } from '@/components/shell/footer-link'
import { MAKER } from '@/data/why/maker'
import { MakerPortrait } from './maker-portrait'

/** Who wrote the note: their picture, name and role, and where to find them. */
export function MakerSignature() {
  return (
    <HStack spacing="md" align="center">
      <MakerPortrait />
      <VStack align="flex-start" spacing="2px">
        <Text fontSize="16px" fontWeight={500} color="ink">
          {MAKER.name}
        </Text>
        <Text fontSize="14px" color="ink.muted">
          {MAKER.role}
        </Text>
        <HStack spacing="md" mt="xs">
          {MAKER.links.map((link) => (
            <FooterLink key={link.href} link={link} />
          ))}
        </HStack>
      </VStack>
    </HStack>
  )
}

'use client'

import { Flex } from '@ui-kit/atoms'
import { Center } from '@chakra-ui/react'
import NextLink from 'next/link'
import { ArrowUpRight } from 'lucide-react'

/** A thing to do first, as a row that links to where the page shows it. */
export function FirstStepRow({ label, href }: { label: string; href: string }) {
  return (
    <Flex
      as={NextLink}
      href={href}
      align="center"
      justify="space-between"
      minH="52px"
      fontSize="14px"
      borderBottomWidth="1px"
      borderColor="border.subtle"
      _hover={{ color: 'ink.subtle' }}
    >
      {label}
      <Center boxSize="24px" borderRadius="full" borderWidth="1px" borderColor="border" aria-hidden>
        <ArrowUpRight size={12} strokeWidth={2} />
      </Center>
    </Flex>
  )
}

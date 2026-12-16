'use client'

import { HStack, type StackProps } from '@chakra-ui/react'
import NextLink from 'next/link'
import { ArrowLeft, ArrowRight } from 'lucide-react'

export interface ArrowLinkProps extends StackProps {
  href: string
  /** Leads back, with the arrow before the words pointing left. */
  isBack?: boolean
}

/** A quiet link with an arrow: after it, leading on; or before it, leading back. */
export function ArrowLink({ href, isBack = false, children, ...rest }: ArrowLinkProps) {
  return (
    <HStack
      as={NextLink}
      href={href}
      display="inline-flex"
      spacing="xs"
      fontSize="15px"
      fontWeight={500}
      color="ink"
      _hover={{ color: 'ink.subtle' }}
      {...rest}
    >
      {isBack && <ArrowLeft size={16} aria-hidden />}
      <span>{children}</span>
      {!isBack && <ArrowRight size={16} aria-hidden />}
    </HStack>
  )
}

'use client'

import { Stack, type StackProps } from '@chakra-ui/react'
import NextLink from 'next/link'
import { Button } from '@ui-kit/atoms'
import { ArrowRight } from 'lucide-react'
import { GET_STARTED_LINK, WAYS_LINK } from '@/lib/nav'

export interface StartActionsProps extends StackProps {
  onNavigate?: () => void
}

/** The two ways on: get started in the cloud first, then the ways to run it. Under a page's entry and in the menu. */
export function StartActions({ onNavigate, ...rest }: StartActionsProps) {
  return (
    <Stack spacing="sm" {...rest}>
      <Button
        as="a"
        href={GET_STARTED_LINK.href}
        onClick={onNavigate}
        variant="primary"
        h="44px"
        px="lg"
        borderRadius="full"
        rightIcon={<ArrowRight size={16} aria-hidden />}
      >
        {GET_STARTED_LINK.label}
      </Button>
      <Button
        as={NextLink}
        href={WAYS_LINK.href}
        onClick={onNavigate}
        variant="secondary"
        h="44px"
        px="lg"
        borderRadius="full"
      >
        {WAYS_LINK.label}
      </Button>
    </Stack>
  )
}

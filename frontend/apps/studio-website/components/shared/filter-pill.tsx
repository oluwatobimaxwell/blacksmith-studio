'use client'

import { Box } from '@chakra-ui/react'

interface Props {
  label: string
  isActive: boolean
  onSelect: () => void
  /** Said on hover, when the label needs explaining. */
  title?: string
  /** Edged even when not chosen, as a tag. */
  isOutlined?: boolean
}

/** One choice in a row of pills, lit while it is the one chosen or in view. */
export function FilterPill({ label, isActive, onSelect, title, isOutlined = false }: Props) {
  return (
    <Box
      as="button"
      onClick={onSelect}
      aria-pressed={isActive}
      title={title}
      flexShrink={0}
      h="32px"
      px="md"
      borderRadius="full"
      fontSize="13.5px"
      borderWidth="1px"
      borderColor={isActive ? 'border.strong' : isOutlined ? 'border' : 'transparent'}
      bg={isActive ? 'surface.raised' : 'transparent'}
      color={isActive ? 'ink' : 'ink.muted'}
      transition="background 160ms ease, color 160ms ease"
      _hover={{ color: 'ink' }}
    >
      {label}
    </Box>
  )
}

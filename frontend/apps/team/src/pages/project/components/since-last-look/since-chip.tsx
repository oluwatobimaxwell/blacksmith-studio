import { Link as RouterLink } from 'react-router-dom'
import { Box } from '@chakra-ui/react'
import { Link } from '@blacksmith/ui-kit'
import type { SinceItem } from '../../utils'

/** One thing that changed, linking to where it happened. */
export function SinceChip({ item }: { item: SinceItem }) {
  const isDanger = item.tone === 'danger'
  return (
    <Link
      as={RouterLink}
      to={item.href}
      display="inline-flex"
      alignItems="center"
      gap="6px"
      h="26px"
      px="sm"
      borderRadius="full"
      bg="surface.subtle"
      fontSize="12px"
      color={isDanger ? 'danger' : 'ink.subtle'}
      _hover={{ color: isDanger ? 'danger' : 'ink', textDecoration: 'none' }}
    >
      <Box as="span" w="6px" h="6px" borderRadius="full" bg={isDanger ? 'danger' : 'ink.muted'} aria-hidden />
      {item.label}
    </Link>
  )
}

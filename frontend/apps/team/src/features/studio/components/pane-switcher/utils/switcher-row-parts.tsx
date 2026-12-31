import { Box } from '@chakra-ui/react'
import type { LucideIcon } from 'lucide-react'
import { Text } from '@ui-kit/atoms'

/** A pane switcher row's icon, at its start. */
export function iconOf(Icon: LucideIcon) {
  return (
    <Box as="span" display="flex" color="ink.muted">
      <Icon size={13} aria-hidden />
    </Box>
  )
}

/** A pane switcher row's hint, at its far end: a branch, a pull request's number, Add. */
export function hintOf(text: string) {
  return (
    <Text as="span" fontSize="11.5px" color="ink.faint" noOfLines={1} maxW="120px">
      {text}
    </Text>
  )
}

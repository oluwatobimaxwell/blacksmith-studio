import type { LucideIcon } from 'lucide-react'
import { Box, Flex } from '@chakra-ui/react'
import { Text } from '@blacksmith/ui-kit'

interface Props {
  icon: LucideIcon
  /** The colour token the glyph and word are in. */
  color: string
  text: string
}

/** The small line at the top of a recent card's picture: a glyph and a word in a colour, why a ticket waits or what
 *  kind an artifact is. */
export function CardKicker({ icon: Icon, color, text }: Props) {
  return (
    <Flex align="center" gap="6px" color={color} minW={0}>
      <Box as="span" display="inline-flex" flexShrink={0}>
        <Icon size={13} aria-hidden />
      </Box>
      <Text as="span" fontSize="11.5px" fontWeight={600} color="inherit" noOfLines={1}>
        {text}
      </Text>
    </Flex>
  )
}

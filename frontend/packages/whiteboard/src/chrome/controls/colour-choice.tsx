import { HStack } from '@chakra-ui/react'
import { Text } from '@blacksmith/ui-kit'
import { Check } from 'lucide-react'
import { ColourSwatch } from './colour-swatch'

interface Props {
  name: string
  /** The CSS colour shown; none draws the crossed-out "no colour" mark. */
  shown?: string
  isChosen: boolean
  choose: () => void
}

/** One colour in a colour picker's list: its swatch and name, with a check when it is the one in force. */
export function ColourChoice({ name, shown, isChosen, choose }: Props) {
  return (
    <HStack
      as="button"
      type="button"
      role="menuitemradio"
      aria-checked={isChosen}
      w="full"
      spacing="sm"
      px="sm"
      py="6px"
      borderRadius="sm"
      textAlign="left"
      _hover={{ bg: 'surface.subtle' }}
      onClick={choose}
    >
      <ColourSwatch colour={shown} size={16} />
      <Text flex={1} fontSize="sm">
        {name}
      </Text>
      {isChosen && <Check size={14} color="var(--chakra-colors-accent)" />}
    </HStack>
  )
}

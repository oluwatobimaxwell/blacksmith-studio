import { Box } from '@chakra-ui/react'
import { artifactMark } from '@blacksmith/common/docs-screen'
import { Flex, Spinner, Text } from '@blacksmith/ui-kit'
import { TypeTile } from './type-tile'

interface Props {
  format: string
  isMaking: boolean
  isWaiting: boolean
  onMake: () => void
}

/** A new artifact of one type, as a compact chip: its type's mark on a tinted tile and its name, turning while it is
 *  being made. */
export function LauncherNewChip({ format, isMaking, isWaiting, onMake }: Props) {
  const mark = artifactMark(format)
  const isIdle = !isMaking && !isWaiting
  return (
    <Flex
      as="button"
      type="button"
      onClick={onMake}
      disabled={!isIdle}
      aria-busy={isMaking}
      aria-label={`New ${mark.label.toLowerCase()}`}
      flex={1}
      minW={0}
      align="center"
      gap="xs"
      p="6px"
      borderRadius="md"
      border="1px solid"
      borderColor="border.subtle"
      bg="surface.raised"
      opacity={isWaiting ? 0.5 : 1}
      cursor={isIdle ? 'pointer' : 'default'}
      transition="border-color 0.12s ease, opacity 0.12s ease"
      _hover={isIdle ? { borderColor: 'border' } : undefined}
      _focusVisible={{ outline: '2px solid', outlineColor: 'border.focus' }}
    >
      <TypeTile color={mark.color} size={22}>
        {isMaking ? <Spinner size="xs" /> : <Box as={mark.icon} boxSize="13px" />}
      </TypeTile>
      <Text as="span" fontSize="13px" color="ink" noOfLines={1}>
        {isMaking ? 'Creating…' : mark.label}
      </Text>
    </Flex>
  )
}

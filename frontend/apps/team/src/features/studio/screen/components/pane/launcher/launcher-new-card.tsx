import { Box, VStack } from '@chakra-ui/react'
import { artifactMark } from '@blacksmith/common/docs-screen'
import { Spinner, Text } from '@blacksmith/ui-kit'
import { TypeTile } from './type-tile'

interface Props {
  format: string
  blurb: string
  isMaking: boolean
  isWaiting: boolean
  onMake: () => void
}

/** A new artifact of one type, as a card: its type's mark on a tinted tile, its name and what it is for, turning
 *  while it is being made. */
export function LauncherNewCard({ format, blurb, isMaking, isWaiting, onMake }: Props) {
  const mark = artifactMark(format)
  const Icon = mark.icon
  const isIdle = !isMaking && !isWaiting
  return (
    <VStack
      as="button"
      type="button"
      onClick={onMake}
      disabled={!isIdle}
      aria-busy={isMaking}
      aria-label={`New ${mark.label.toLowerCase()}`}
      align="flex-start"
      spacing="sm"
      flex={1}
      minW={0}
      p="md"
      textAlign="left"
      borderRadius="lg"
      bg="surface.raised"
      border="1px solid"
      borderColor="border.subtle"
      opacity={isWaiting ? 0.5 : 1}
      transition="transform 0.16s ease, border-color 0.16s ease, opacity 0.16s ease"
      _hover={isIdle ? { borderColor: 'border', transform: 'translateY(-1px)' } : undefined}
      _active={isIdle ? { transform: 'translateY(0)' } : undefined}
      _focusVisible={{ outline: '2px solid', outlineColor: 'border.focus' }}
      cursor={isIdle ? 'pointer' : 'default'}
    >
      <TypeTile color={mark.color}>{isMaking ? <Spinner size="xs" /> : <Box as={Icon} boxSize="16px" />}</TypeTile>
      <Box minW={0}>
        <Text fontSize="14px" fontWeight="medium" color="ink">
          {isMaking ? 'Creating…' : mark.label}
        </Text>
        <Text fontSize="12.5px" color="ink.faint" noOfLines={1}>
          {blurb}
        </Text>
      </Box>
    </VStack>
  )
}

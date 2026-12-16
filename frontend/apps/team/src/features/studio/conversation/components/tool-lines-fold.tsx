import { HStack } from '@chakra-ui/react'
import { OrbitLoader, Text } from '@blacksmith/ui-kit'
import { FoldToggle } from '../../screen/components/layout/fold-toggle'

interface Props {
  /** What the folded steps did, or the one under way. */
  label: string
  isOpen: boolean
  onToggle: () => void
  /** The steps are under way: a loader leads the line. */
  isLive?: boolean
}

/** The line that folds a run of steps behind what they did, its chevron after it, and opens them again. */
export function ToolLinesFold({ label, isOpen, onToggle, isLive = false }: Props) {
  return (
    <FoldToggle
      isOpen={isOpen}
      onToggle={onToggle}
      isChevronAfter
      alignSelf="flex-start"
      maxW="full"
      py="3px"
      color="ink.faint"
      _hover={{ color: 'ink.muted' }}
      label={
        <HStack as="span" spacing="xs" minW={0}>
          {isLive && <OrbitLoader size="sm" />}
          <Text as="span" fontSize="13px" color="inherit" noOfLines={1} textAlign="left">
            {label}
          </Text>
        </HStack>
      }
    />
  )
}

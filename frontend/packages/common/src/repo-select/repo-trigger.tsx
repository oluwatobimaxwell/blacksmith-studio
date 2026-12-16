import { Box, Flex } from '@chakra-ui/react'
import { ChevronRight, Github } from 'lucide-react'
import { Surface, Text } from '@blacksmith/ui-kit'

interface RepoTriggerProps {
  /** Display label for the current selection — repo `full_name`.
   *  Empty string when nothing's been picked yet. */
  selectionLabel: string
  onClick: () => void
  /** What the selection is, when it is more than a repository —
   *  a road map names the product, and the repository under it is
   *  where that product will live. */
  selectionEyebrow?: string
  /** Headline shown before anything is picked. */
  emptyTitle?: string
  /** Sub-line shown before anything is picked. */
  emptyHint?: string
}

/**
 * The repository, as one row: what is picked, or an invitation to
 * pick. Opens a modal and then stands in for it, so the choice stays
 * visible without the list staying on the page.
 *
 * Shared by the create wizard and the post-creation ceremony so the
 * same decision looks the same in both.
 */
export function RepoTrigger({
  selectionLabel,
  onClick,
  selectionEyebrow = 'Your repo',
  emptyTitle = 'Select a repository',
  emptyHint = 'Pick one of your GitHub repos.',
}: RepoTriggerProps) {
  const hasSelection = selectionLabel.length > 0
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      onClick()
    }
  }
  return (
    <Surface
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={handleKeyDown}
      aria-label={hasSelection ? `Change the selected repository (currently ${selectionLabel})` : emptyTitle}
      display="flex"
      alignItems="center"
      gap="md"
      px="md"
      py="md"
      borderColor={hasSelection ? 'accent' : undefined}
      borderRadius="md"
      cursor="pointer"
      transition="border-color 0.14s ease, background 0.14s ease"
      _hover={{
        borderColor: hasSelection ? 'accent' : 'border',
        bg: hasSelection ? 'surface.paper' : 'surface.subtle',
      }}
      _focusVisible={{
        outline: '2px solid',
        outlineColor: 'accent',
        outlineOffset: '2px',
      }}
    >
      <Flex
        w="32px"
        h="32px"
        borderRadius="md"
        bg="surface.subtle"
        align="center"
        justify="center"
        color="ink.muted"
        flexShrink={0}
      >
        <Github size={16} aria-hidden />
      </Flex>

      <Box flex={1} minW={0}>
        {hasSelection ? (
          <>
            <Text fontSize="11px" color="ink.muted" letterSpacing="0.04em" textTransform="uppercase" fontWeight={600}>
              {selectionEyebrow}
            </Text>
            <Text fontSize="13.5px" color="ink" fontWeight={600} noOfLines={1}>
              {selectionLabel}
            </Text>
          </>
        ) : (
          <>
            <Text fontSize="13.5px" color="ink" fontWeight={600}>
              {emptyTitle}
            </Text>
            <Text fontSize="12.5px" color="ink.muted" lineHeight="1.5">
              {emptyHint}
            </Text>
          </>
        )}
      </Box>

      <Flex align="center" color="ink.muted" flexShrink={0}>
        <Text fontSize="12px" color="ink.muted" mr="xs">
          {hasSelection ? 'Change' : 'Browse'}
        </Text>
        <ChevronRight size={16} aria-hidden />
      </Flex>
    </Surface>
  )
}

import { Box } from '@chakra-ui/react'
import { ChevronDown, ChevronUp } from 'lucide-react'
import { Button, Text } from '@blacksmith/ui-kit'
import { useCollapsedBody } from '@blacksmith/common/hooks'

/** How tall the description is before it folds. */
const FOLDED_HEIGHT = 200

/** What the app says it does, folded with its last lines fading when it runs long. A blank line starts a paragraph. */
export function AppDescription({ text }: { text: string }) {
  const folded = useCollapsedBody(text, FOLDED_HEIGHT)
  return (
    <Box>
      <Box position="relative">
        <Box ref={folded.ref} maxH={folded.maxHeight ? `${folded.maxHeight}px` : undefined} overflow="hidden">
          <Text fontSize="14.5px" color="ink.muted" lineHeight="1.7" whiteSpace="pre-line">
            {text}
          </Text>
        </Box>
        {folded.isOverflowing && !folded.isExpanded && (
          <Box
            position="absolute"
            bottom={0}
            left={0}
            right={0}
            h="56px"
            pointerEvents="none"
            bgGradient="linear(to-t, surface.canvas, transparent)"
          />
        )}
      </Box>
      {folded.isOverflowing && (
        <Button
          variant="subtle"
          size="sm"
          mt="xs"
          ml="-xs"
          onClick={folded.toggle}
          rightIcon={folded.isExpanded ? <ChevronUp size={13} aria-hidden /> : <ChevronDown size={13} aria-hidden />}
        >
          {folded.isExpanded ? 'Show less' : 'Show more'}
        </Button>
      )}
    </Box>
  )
}

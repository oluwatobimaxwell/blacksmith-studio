import { HStack } from '@chakra-ui/react'
import { Button, Text } from '@blacksmith/ui-kit'
import type { FrameAgent } from '@/features/studio/design/hooks/use-frame-agent'
import { PinnedCommentsLayer } from '../../../../comments'
import type { PageCommentsState } from '../hooks/use-page-comments'
import { usePagePins } from '../hooks/use-page-pins'

/** The page's comments over it as it runs: pins on the open threads' elements, moving as the page scrolls, and, while
 *  Comment is pressed, a note saying to click an element, with commenting on the whole page instead. */
export function PageCommentLayer({ page, agent }: { page: PageCommentsState; agent: FrameAgent }) {
  const spots = usePagePins(agent, page.canPin, page.comments.raw)
  return (
    <PinnedCommentsLayer comments={page.comments} spots={spots} draft={page.draft} placed={page.placed}>
      {page.isPicking && (
        <HStack
          position="absolute"
          top="md"
          left="50%"
          transform="translateX(-50%)"
          gap="sm"
          pl="md"
          pr="2xs"
          py="2xs"
          bg="surface.paper"
          border="1px solid"
          borderColor="border"
          borderRadius="full"
          boxShadow="md"
          pointerEvents="auto"
          role="status"
        >
          <Text as="span" variant="muted" fontSize="sm" whiteSpace="nowrap">
            Click an element to comment on it
          </Text>
          <Button size="xs" variant="soft" borderRadius="full" onClick={page.commentOnPage}>
            Comment on the whole page
          </Button>
        </HStack>
      )}
    </PinnedCommentsLayer>
  )
}

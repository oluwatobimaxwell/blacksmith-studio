import { ChevronDown, ChevronUp } from 'lucide-react'
import { Box } from '@chakra-ui/react'
import { Button, Markdown } from '@blacksmith/ui-kit'
import { useCollapsedBody } from '../../hooks/use-collapsed-body'

interface CommentBodyProps {
  body: string
}

/**
 * What somebody wrote, folded when it is long.
 *
 * A thread is read by scanning it, and one comment that runs to a
 * screen and a half pushes everything after it out of sight — so a
 * long one is clamped with the last of it fading out, and opens on
 * request. Short comments, which is most of them, are untouched and
 * carry no control.
 *
 * The fade is drawn over the bottom of the clamp rather than applied
 * to the text, so it works whatever the body contains: a code block
 * and a table fade the same way a paragraph does.
 */
export function CommentBody({ body }: CommentBodyProps) {
  const collapsed = useCollapsedBody(body)

  return (
    <Box>
      <Box position="relative">
        <Box
          ref={collapsed.ref}
          overflow="hidden"
          maxH={collapsed.maxHeight ? `${collapsed.maxHeight}px` : undefined}
          sx={{
            fontSize: '14px',
            lineHeight: '1.6',
            color: 'var(--chakra-colors-ink)',
            '& > *:first-of-type': { mt: 0 },
            '& > *:last-of-type': { mb: 0 },
          }}
        >
          <Markdown>{body}</Markdown>
        </Box>

        {collapsed.isOverflowing && !collapsed.isExpanded && (
          <Box
            position="absolute"
            bottom={0}
            left={0}
            right={0}
            h="56px"
            pointerEvents="none"
            // The list frame's own background, so the fade ends in the
            // colour it is sitting on rather than in white on a dark
            // screen. There is no bare `surface` token; the paper one
            // is what `RecordFrame` paints.
            bgGradient="linear(to-t, surface.paper, transparent)"
          />
        )}
      </Box>

      {collapsed.isOverflowing && (
        <Button
          variant="ghost"
          size="sm"
          mt="xs"
          ml="-xs"
          color="ink.muted"
          onClick={collapsed.toggle}
          rightIcon={collapsed.isExpanded ? <ChevronUp size={13} aria-hidden /> : <ChevronDown size={13} aria-hidden />}
        >
          {collapsed.isExpanded ? 'Show less' : 'Show more'}
        </Button>
      )}
    </Box>
  )
}

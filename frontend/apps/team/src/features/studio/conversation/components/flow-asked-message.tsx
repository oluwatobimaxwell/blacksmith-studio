import { memo, useState } from 'react'
import { ChevronDown, Workflow } from 'lucide-react'
import { Box } from '@chakra-ui/react'
import type { FlowAsked } from '@blacksmith/api'
import { Button, Flex, Markdown, Text } from '@blacksmith/ui-kit'
import { flowAskedLine } from '../utils/flow-asked-line'
import { PROSE_SX } from '../utils/prose-markdown'

interface Props {
  flow: FlowAsked
  /** The brief Flow sent, shown whole when opened. */
  body: string
  /** When it was sent: "10:08 AM". */
  time: string
}

/** A message Flow sent a stage's agent in the owner's name, as a line rather than their words: who it asked, at which
 *  stage, and what; the brief itself is behind Show brief. */
export const FlowAskedMessage = memo(function FlowAskedMessage({ flow, body, time }: Props) {
  const [isOpen, setOpen] = useState(false)
  return (
    <Flex as="article" direction="column" gap="xs" py="xs">
      <Flex align="center" gap="sm" color="ink.faint">
        <Workflow size={14} aria-hidden />
        <Text as="span" fontSize="13px" color="ink.muted">
          {flowAskedLine(flow)}
        </Text>
        <Text as="span" fontSize="11px" color="ink.faint">
          {time}
        </Text>
        <Button
          variant="ghost"
          size="xs"
          ml="auto"
          color="ink.faint"
          rightIcon={
            <Box
              as="span"
              display="inline-flex"
              transform={isOpen ? 'rotate(180deg)' : undefined}
              transition="transform 0.15s"
            >
              <ChevronDown size={12} aria-hidden />
            </Box>
          }
          onClick={() => setOpen((was) => !was)}
          aria-expanded={isOpen}
        >
          {isOpen ? 'Hide brief' : 'Show brief'}
        </Button>
      </Flex>
      <Text fontSize="14px" color="ink" pl="22px">
        {flow.asked}
      </Text>
      {isOpen && (
        <Box
          ml="22px"
          px="md"
          py="sm"
          borderRadius="lg"
          borderWidth="1px"
          borderColor="border.subtle"
          bg="surface.raised"
          fontSize="12.5px"
          color="ink.muted"
          lineHeight="1.55"
        >
          <Markdown sx={{ ...PROSE_SX, '& p': { mb: 'xs' } }}>{body}</Markdown>
        </Box>
      )}
    </Flex>
  )
})

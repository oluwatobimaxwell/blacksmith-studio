import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { Box, Flex } from '@chakra-ui/react'
import { Text } from '@blacksmith/ui-kit'
import { RUN_NOTE_TONES, type RunNoteTone } from '../utils/run-note-tones'

interface Props {
  icon: LucideIcon
  tone: RunNoteTone
  /** How it ended, in a word, named on the mark for whoever cannot see it. */
  label: string
  text: string
  /** The way past it, when there is one, such as adding credits. */
  action?: ReactNode
}

/** How a turn ended short, in the chat: a small colored mark beside what happened, and the way past it. */
export function RunNote({ icon: Icon, tone, label, text, action }: Props) {
  return (
    <Flex align="flex-start" gap="10px" minW={0}>
      <Box
        as="span"
        role="img"
        aria-label={label}
        display="inline-flex"
        h="20px"
        alignItems="center"
        flexShrink={0}
        color={RUN_NOTE_TONES[tone]}
      >
        <Icon size={14} strokeWidth={2} aria-hidden />
      </Box>
      <Flex direction="column" gap="sm" flex={1} minW={0}>
        <Text fontSize="13px" color="ink.muted" lineHeight="20px">
          {text}
        </Text>
        {action && <Flex>{action}</Flex>}
      </Flex>
    </Flex>
  )
}

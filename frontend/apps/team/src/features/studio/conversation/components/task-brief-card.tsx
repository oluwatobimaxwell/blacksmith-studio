import { useState } from 'react'
import { ArrowUpRight, ListTodo } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Box } from '@chakra-ui/react'
import { TaskStatusIcon } from '@blacksmith/common/task-status-icon'
import { Button, Flex, Markdown, Text } from '@blacksmith/ui-kit'
import { TASK_STATUS_META } from '@/shared/utils'
import { useBriefTicket } from '../hooks/use-brief-ticket'
import { isLongBrief, type TaskBrief } from '../utils/task-brief'
import { PROSE_SX } from '../utils/prose-markdown'

interface Props {
  brief: TaskBrief
  /** Fainter while the message is on its way. */
  isSending?: boolean
}

/** A ticket a message handed to the chat, as a card above the person's words: its code and where it stands now, its
 *  title, and what it asks, folded to two lines until opened; Open shows the ticket whole. */
export function TaskBriefCard({ brief, isSending = false }: Props) {
  const [isOpen, setOpen] = useState(false)
  const canFold = isLongBrief(brief.description)
  const { task, href, onOpen } = useBriefTicket(brief)
  const status = task ? TASK_STATUS_META[task.status] : null
  return (
    <Flex
      direction="column"
      gap="xs"
      w="full"
      maxW="560px"
      px="md"
      py="sm"
      borderRadius="lg"
      borderWidth="1px"
      borderColor="border.subtle"
      bg="surface.raised"
      opacity={isSending ? 0.7 : 1}
      transition="opacity 0.2s ease"
    >
      <Flex align="center" gap="sm" minH="24px" color="ink.faint">
        <ListTodo size={13} aria-hidden />
        <Text as="span" fontFamily="mono" fontSize="11.5px" color="ink.muted">
          {brief.code}
        </Text>
        {task && status && (
          <Flex align="center" gap="6px" pl="sm" borderLeftWidth="1px" borderColor="border.subtle">
            <TaskStatusIcon status={task.status} size={12} />
            <Text as="span" fontSize="12px" color="ink.muted">
              {status.label}
            </Text>
          </Flex>
        )}
        {(href || onOpen) && (
          <Button
            {...(href ? { as: Link, to: href } : { onClick: onOpen ?? undefined })}
            variant="ghost"
            size="xs"
            ml="auto"
            color="ink.muted"
            rightIcon={<ArrowUpRight size={12} aria-hidden />}
            aria-label={`Open ${brief.code}`}
          >
            Open
          </Button>
        )}
      </Flex>
      <Text fontSize="14px" fontWeight={600} color="ink" lineHeight="1.4">
        {brief.title}
      </Text>
      {brief.description && (
        <Box
          fontSize="12.5px"
          color="ink.muted"
          lineHeight="1.55"
          maxH={isOpen || !canFold ? 'none' : '40px'}
          overflow="hidden"
        >
          <Markdown sx={{ ...PROSE_SX, '& p': { mb: 'xs' } }}>{brief.description}</Markdown>
        </Box>
      )}
      {canFold && (
        <Box>
          <Button variant="link" size="xs" color="ink.faint" fontWeight={500} onClick={() => setOpen((was) => !was)}>
            {isOpen ? 'Show less' : 'Show more'}
          </Button>
        </Box>
      )}
    </Flex>
  )
}

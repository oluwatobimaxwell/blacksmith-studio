import { Box } from '@chakra-ui/react'
import { Link as RouterLink } from 'react-router-dom'
import type { TaskLink } from '@blacksmith/api'
import { Flex, Text } from '@blacksmith/ui-kit'
import { TASK_STATUS_META } from '../utils/task-meta'

interface TaskLinkRowProps {
  link: TaskLink
  /** Where the linked task's page is, in the app showing it. */
  href: string
}

/** Another task, as a row to go to it: where it stands, its code and its title. */
export function TaskLinkRow({ link, href }: TaskLinkRowProps) {
  const status = TASK_STATUS_META[link.status]
  return (
    <Flex
      as={RouterLink}
      to={href}
      align="center"
      gap="sm"
      px="sm"
      py="xs"
      mx="-sm"
      borderRadius="sm"
      _hover={{ bg: 'surface.subtle' }}
      _focusVisible={{ outline: 'none', boxShadow: 'ring' }}
    >
      <Box w="7px" h="7px" borderRadius="full" bg={status.dotColor} flexShrink={0} aria-hidden />
      <Text as="span" fontFamily="mono" fontSize="12px" color="ink.faint" flexShrink={0}>
        {link.code}
      </Text>
      <Text as="span" fontSize="14px" color="ink" noOfLines={1} flex={1}>
        {link.title}
      </Text>
      <Text as="span" fontSize="12px" color="ink.muted" flexShrink={0}>
        {status.label}
      </Text>
    </Flex>
  )
}

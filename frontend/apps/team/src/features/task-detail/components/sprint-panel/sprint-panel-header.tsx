import { Link as RouterLink } from 'react-router-dom'
import { X } from 'lucide-react'
import { Badge, Flex, IconButton, Link, Text } from '@blacksmith/ui-kit'
import type { Sprint } from '@blacksmith/api'
import { sprintCode } from '@blacksmith/common'
import { getSprintStatus } from '@/shared/utils'

interface Props {
  sprint: Sprint
  sprintHref: string
  /** On a phone the panel lies over the page and its bar, so it closes from here; wider, the bar's toggle does. */
  onClose: () => void
}

/** Which sprint the panel is, level with the page's bar: its code and name, a way to its page, and where it stands. */
export function SprintPanelHeader({ sprint, sprintHref, onClose }: Props) {
  const status = getSprintStatus(sprint)
  return (
    <Flex align="center" gap="sm" minW={0} flex={1}>
      <Text
        as="span"
        fontFamily="mono"
        fontSize="11px"
        fontWeight={600}
        color="ink.muted"
        letterSpacing="0.06em"
        flexShrink={0}
      >
        {sprintCode(sprint.number)}
      </Text>
      <Link as={RouterLink} to={sprintHref} fontSize="14px" fontWeight={600} color="ink" noOfLines={1} minW={0}>
        {sprint.name}
      </Link>
      <Badge intent={status.intent} size="sm" ml="auto" flexShrink={0}>
        {status.label}
      </Badge>
      <IconButton
        aria-label="Close the sprint"
        icon={<X size={16} aria-hidden />}
        variant="ghost"
        size="sm"
        display={{ base: 'inline-flex', md: 'none' }}
        onClick={onClose}
      />
    </Flex>
  )
}

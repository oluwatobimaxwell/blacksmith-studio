import {
  Braces,
  Folder,
  PackagePlus,
  PackageX,
  Pause,
  Play,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Wrench,
  type LucideIcon,
} from 'lucide-react'
import { Badge, Flex, Text } from '@blacksmith/ui-kit'
import { formatRelativeTime } from '@/shared/utils'
import type { AuditLine } from '../../utils'

const ICONS: Record<AuditLine['action'], LucideIcon> = {
  api_call: Braces,
  tool_call: Wrench,
  ai_call: Sparkles,
  installed: PackagePlus,
  updated: RefreshCw,
  permissions_changed: ShieldCheck,
  projects_changed: Folder,
  suspended: Pause,
  resumed: Play,
  removed: PackageX,
}

/** One event: what happened, where and for whom, and when. */
export function AppActivityLine({ line }: { line: AuditLine }) {
  const Icon = ICONS[line.action]

  return (
    <Flex align="start" gap="sm" px="md" py="sm">
      <Flex
        align="center"
        justify="center"
        boxSize="28px"
        flexShrink={0}
        borderRadius="md"
        bg="surface.subtle"
        color="ink.muted"
      >
        <Icon size={14} aria-hidden />
      </Flex>
      <Flex direction="column" gap="2px" flex={1} minW={0} pt="2px">
        <Flex wrap="wrap" gap="xs" align="center">
          <Text fontSize="13.5px" fontWeight={600} color="ink">
            {line.title}
          </Text>
          {line.target && (
            <Text variant="mono" fontSize="12px" color="ink.muted" overflowWrap="anywhere">
              {line.target}
            </Text>
          )}
          {line.outcome && (
            <Badge intent={line.outcome.intent} size="sm">
              {line.outcome.label}
            </Badge>
          )}
        </Flex>
        {line.meta && (
          <Text fontSize="12px" color="ink.muted" overflowWrap="anywhere">
            {line.meta}
          </Text>
        )}
      </Flex>
      <Flex
        as="time"
        dateTime={line.at}
        title={new Date(line.at).toLocaleString()}
        fontSize="12px"
        color="ink.muted"
        flexShrink={0}
        pt="3px"
        sx={{ fontVariantNumeric: 'tabular-nums' }}
      >
        {formatRelativeTime(line.at)}
      </Flex>
    </Flex>
  )
}

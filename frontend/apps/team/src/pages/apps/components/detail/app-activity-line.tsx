import { Box, chakra, HStack, VStack, Wrap } from '@chakra-ui/react'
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
import { Badge, Text } from '@blacksmith/ui-kit'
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
    <HStack align="start" spacing="sm" px="md" py="sm">
      <Box
        display="grid"
        placeItems="center"
        boxSize="28px"
        flexShrink={0}
        borderRadius="md"
        bg="surface.subtle"
        color="ink.muted"
      >
        <Icon size={14} aria-hidden />
      </Box>
      <VStack align="stretch" spacing="2px" flex={1} minW={0} pt="2px">
        <Wrap spacing="xs" align="center">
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
        </Wrap>
        {line.meta && (
          <Text fontSize="12px" color="ink.muted" overflowWrap="anywhere">
            {line.meta}
          </Text>
        )}
      </VStack>
      <chakra.time
        dateTime={line.at}
        title={new Date(line.at).toLocaleString()}
        fontSize="12px"
        color="ink.muted"
        flexShrink={0}
        pt="3px"
        sx={{ fontVariantNumeric: 'tabular-nums' }}
      >
        {formatRelativeTime(line.at)}
      </chakra.time>
    </HStack>
  )
}

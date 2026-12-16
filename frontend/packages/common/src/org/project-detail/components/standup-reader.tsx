import type { ReactNode } from 'react'
import { Avatar, DrawerPanel, Flex, Text, Tooltip } from '@blacksmith/ui-kit'
import { AlertTriangle, ArrowRight, CheckCircle2 } from 'lucide-react'
import type { DeveloperDailySummary } from '@blacksmith/api'
import { formatRelativeTime } from '../../../utils'
import { StandupBlock } from './standup-block'
import { standupDeveloperName } from '../utils/standup-developer-name'

interface Props {
  /** `null` keeps the drawer closed; a summary opens it on that
   *  entry. */
  standup: DeveloperDailySummary | null
  onClose: () => void
  /** Anything to say above the update. */
  children?: ReactNode
}

/**
 * One standup's detail — the three structured fields (shipped /
 * blocked / next-up) — in a side drawer.
 *
 * A drawer rather than a centred dialog, because reading one update
 * is a glance beside the feed rather than a surface that takes over:
 * the list stays where it was, and the developer drawer next door
 * opens the same way, so two reads off one list behave alike.
 */
export function StandupReader({ standup, onClose, children }: Props) {
  if (!standup) {
    return <DrawerPanel isOpen={false} onClose={onClose} />
  }

  const developer = standup.developer
  const project = standup.project
  const displayName = standupDeveloperName(developer)
  const capturedAt = new Date(standup.created_at)
  const hasBlocked = standup.blocked.trim().length > 0

  return (
    <DrawerPanel
      isOpen
      onClose={onClose}
      placement="right"
      size="sm"
      eyebrow="Update"
      title={
        <Flex align="center" gap="md" minW={0}>
          <Avatar size="sm" name={displayName} src={standup.developer.avatar_url || undefined} />
          <Text as="span" fontSize="16px" fontWeight={600} color="ink" noOfLines={1}>
            {displayName}
          </Text>
        </Flex>
      }
      subtitle={
        <Tooltip label={capturedAt.toLocaleString()} placement="bottom-start" openDelay={200}>
          <Text
            as="span"
            variant="muted"
            fontSize="12px"
            fontFamily="mono"
            letterSpacing="0.02em"
            w="fit-content"
            noOfLines={1}
          >
            {project.name} · {formatRelativeTime(standup.created_at)}
          </Text>
        </Tooltip>
      }
    >
      <Flex direction="column" gap="xl" pb="sm">
        {children}
        <Flex direction="column" gap="lg">
          <StandupBlock
            tone="success"
            icon={<CheckCircle2 size={13} aria-hidden />}
            label="Shipped"
            body={standup.shipped}
          />
          {hasBlocked && (
            <StandupBlock
              tone="warning"
              icon={<AlertTriangle size={13} aria-hidden />}
              label="Blocked"
              body={standup.blocked}
            />
          )}
          <StandupBlock
            tone="accent"
            icon={<ArrowRight size={13} aria-hidden />}
            label="Next up"
            body={standup.next_up}
          />
        </Flex>
      </Flex>
    </DrawerPanel>
  )
}

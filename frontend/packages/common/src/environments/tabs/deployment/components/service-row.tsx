import type { RuntimeContainer } from '@blacksmith/api'
import { IconTile, LiveDot, RecordRow, Text } from '@blacksmith/ui-kit'
import { containerStatus, serviceCardStatus } from '../utils/container-status'
import type { ServiceNetwork } from '../utils/service-network'
import { reachLine } from '../utils/service-reach'
import { serviceKind } from '../utils/service-kind'
import { serviceEndLine } from '../utils/service-end-line'

interface Props {
  container: RuntimeContainer
  network: ServiceNetwork
  /** Its server is offline, so how it is is only as it last reported. */
  isStale?: boolean
  onOpen: () => void
  /** In place of the service's name, such as "Copy 2" under a service with several, whose row already says where it
   *  is reached. */
  label?: string
  /** Before how it is at the end, such as "3 copies". */
  endBefore?: string
  /** Copies under it are shown: it is their heading. */
  isExpanded?: boolean
}

/** One service as a row of a page's list: what kind it is on its tile, its name and how it is by its dot, where it is
 *  reached in a grey line, and at the end for how long it has run, or what is wrong; it opens to its details and
 *  logs. */
export function ServiceRow({ container, network, isStale = false, onOpen, label, endBefore, isExpanded }: Props) {
  const status = containerStatus(container)
  const shown = serviceCardStatus(container, isStale)
  const name = container.service || container.name
  const kind = serviceKind(container)
  const reach = reachLine(network, container.service)
  return (
    <RecordRow
      isOnPage
      onClick={onOpen}
      aria-label={`${label ?? name}, ${status.label.toLowerCase()}: ${isExpanded === undefined ? 'open its details and logs' : 'show its copies'}`}
      start={<IconTile icon={kind.icon} color={kind.color} size="sm" title={kind.label} />}
      title={label ?? name}
      aria-expanded={isExpanded}
      titleAfter={!isStale && <LiveDot intent={status.dot} size="sm" />}
      subtitle={label || reach === name ? undefined : reach}
      end={
        <Text as="span" fontSize="13px" color={shown.color} whiteSpace="nowrap">
          {[endBefore, serviceEndLine(shown, status.dot)].filter(Boolean).join(' · ')}
        </Text>
      }
    />
  )
}

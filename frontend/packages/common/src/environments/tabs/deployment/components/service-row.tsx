import type { RuntimeContainer } from '@blacksmith/api'
import { IconTile, LiveDot, RecordRow, Text } from '@blacksmith/ui-kit'
import { containerStatus, serviceCardStatus } from '../utils/container-status'
import type { ServiceNetwork } from '../utils/service-network'
import { reachLine } from '../utils/service-reach'
import { serviceKind } from '../utils/service-kind'

interface Props {
  container: RuntimeContainer
  network: ServiceNetwork
  /** Its server is offline, so how it is is only as it last reported. */
  isStale?: boolean
  onOpen: () => void
}

/** One service as a row of a page's list: what kind it is, its name and how it is, its kind and where it is reached in
 *  a grey line, and for how long it has run at the end; it opens to its details and logs. */
export function ServiceRow({ container, network, isStale = false, onOpen }: Props) {
  const status = containerStatus(container)
  const shown = serviceCardStatus(container, isStale)
  const name = container.service || container.name
  const kind = serviceKind(container)
  return (
    <RecordRow
      isOnPage
      onClick={onOpen}
      aria-label={`${name}, ${status.label.toLowerCase()}: open its details and logs`}
      start={<IconTile icon={kind.icon} color={kind.color} size="sm" title={kind.label} />}
      title={name}
      titleAfter={!isStale && <LiveDot intent={status.dot} size="sm" />}
      subtitle={`${kind.label} · ${reachLine(network, container.service)}`}
      end={
        <Text as="span" fontSize="13px" color={shown.color} whiteSpace="nowrap">
          {[shown.label, shown.detail].filter(Boolean).join(' · ')}
        </Text>
      }
    />
  )
}

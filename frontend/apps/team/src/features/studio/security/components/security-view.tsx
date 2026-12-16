import { Center } from '@chakra-ui/react'
import { SplitScreen, Spinner, useDisclosure } from '@blacksmith/ui-kit'
import type { StudioSubject } from '../../screen/utils/studio-subject'
import { FixDrawer, FixTicketPicker, SecurityEmpty, SecurityScanner } from '@/features/security/components'
import { InnerSidebarToggle } from '@/shared/components/studio-frame'
import type { ThreatRef } from '@/features/security/utils'
import { useStudioSecurity } from '../hooks/use-studio-security'
import { ThreatsPanel } from './threats-panel'

interface Props {
  projectId: string
  target: StudioSubject
  /** Puts a threat in the composer, to hand to the chat with the next message. */
  onPick: (threat: ThreatRef) => void
}

/** A chat's Security tab: the scanner over the project, with its threats in a panel beside it, as wide as it is
 *  dragged, or folded away; a threat opens in a drawer, as on the Security page, to mute, ticket or add to the chat. Before the first
 *  scan, the way to run one. */
export function SecurityView({ projectId, target, onPick }: Props) {
  const security = useStudioSecurity(projectId, target)
  const panel = useDisclosure({ defaultIsOpen: true })
  const { overview, grade } = security
  if (security.isLoading || !overview) {
    return (
      <Center flex={1}>
        <Spinner />
      </Center>
    )
  }
  if (!overview.latest_scan || !grade) {
    return (
      <Center flex={1} p="lg">
        <SecurityEmpty overview={overview} isScanning={security.isScanning} onScanNow={security.scanNow} />
      </Center>
    )
  }
  return (
    <SplitScreen
      isOpen={panel.isOpen}
      right={<ThreatsPanel security={security} onFold={panel.onClose} />}
      rightWidth="320px"
      rightBg="surface.canvas"
      resizable
      minRightWidth={260}
      maxRightWidth="50%"
      minContentWidth={360}
      persistWidthKey="studio:security-panel-width"
    >
      <SecurityScanner
        overview={overview}
        grade={grade}
        radar={security.radar}
        isScanning={security.isScanning}
        onScanNow={security.scanNow}
        picked={security.place}
        onPick={security.pick}
        minH="320px"
        barEnd={
          !panel.isOpen && (
            <InnerSidebarToggle isCollapsed onToggle={panel.onOpen} side="right" label="Show the threats" />
          )
        }
      />
      <FixDrawer
        group={security.opened?.group ?? null}
        isOpen={security.opened !== null}
        onClose={security.close}
        tab={security.opened?.tab ?? 'open'}
        actions={security.actions}
        onOpenTicket={security.openTicket}
        onPick={onPick}
      />
      <FixTicketPicker actions={security.actions} />
    </SplitScreen>
  )
}

import { Center, VStack } from '@chakra-ui/react'
import { FixDrawer, FixTicketPicker, SecurityEmpty, SecurityStatus } from '@/features/security'
import { ShellPage, ShellPageHead } from '@blacksmith/common/shell-page'
import { useSecurityCenter, useThreatsList } from '../hooks'
import { threatTabs } from '../utils'
import { SecurityHeadActions } from './security-head-actions'
import { SecurityMap } from './security-map'
import { SecurityThreats } from './security-threats'

interface Props {
  projectId: string
}

/** The security center: its head with To fix, Fixed, Muted and Map as tabs and Scan now, the grade and last scan in
 *  one line, then the threats of the tab shown by how bad; on Map, the project as a radar over the threats to fix,
 *  picking a place narrowing them to it. A fix, opened from the list, a link or the chat, opens in a drawer. Before the
 *  first scan, or with no repository, one empty state. */
export function SecurityCenter({ projectId }: Props) {
  const center = useSecurityCenter(projectId)
  const threats = useThreatsList()
  const { overview, grade } = center
  const tabs = threats ? threatTabs(threats.views, threats.mapHref, threats.isMap) : null

  if (center.isLoading || !overview || !grade) {
    return <ShellPage isLoading header={<ShellPageHead title="Security" />} />
  }
  if (!overview.latest_scan || !threats) {
    return (
      <ShellPage header={<ShellPageHead title="Security" />}>
        <Center py="xxl">
          <SecurityEmpty overview={overview} isScanning={center.isScanning} onScanNow={center.scanNow} />
        </Center>
      </ShellPage>
    )
  }
  return (
    <ShellPage
      header={
        <ShellPageHead
          title="Security"
          actions={
            <SecurityHeadActions
              selection={threats.selection}
              isScanning={center.isScanning}
              onScanNow={center.scanNow}
            />
          }
          tabs={tabs?.tabs}
          activeTab={tabs?.active}
        />
      }
    >
      <VStack align="stretch" spacing="lg">
        <SecurityStatus overview={overview} grade={grade} onScanNow={center.scanNow} />
        {threats.isMap && <SecurityMap center={center} />}
        <SecurityThreats {...threats} />
      </VStack>
      <FixDrawer
        group={center.opened?.group ?? null}
        isOpen={center.opened !== null}
        onClose={center.close}
        tab={center.opened?.tab ?? center.tab}
        actions={threats.actions}
      />
      <FixTicketPicker actions={threats.actions} />
    </ShellPage>
  )
}

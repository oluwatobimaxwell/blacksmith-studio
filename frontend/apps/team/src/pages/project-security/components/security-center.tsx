import { Center, Flex } from '@chakra-ui/react'
import { Spinner } from '@blacksmith/ui-kit'
import { FixDrawer, FixTicketPicker, SecurityEmpty, SecurityScanner, useFixActions } from '@/features/security'
import { useSecurityCenter } from '../hooks'

interface Props {
  projectId: string
}

/** The security center: the scanner over the project, each threat a blip in the folder it was found in; picking a
 *  place narrows the threats in the sidebar to it. A fix, opened from the sidebar, a link or the chat, opens in a
 *  drawer. Before the first scan, or with no repository, one empty state. */
export function SecurityCenter({ projectId }: Props) {
  const center = useSecurityCenter(projectId)
  const { overview, grade } = center
  const actions = useFixActions(projectId)

  if (center.isLoading || !overview || !grade) {
    return (
      <Center h="full" py="xxl">
        <Spinner />
      </Center>
    )
  }
  if (!overview.latest_scan) {
    return (
      <Center h="full" py="xxl">
        <SecurityEmpty overview={overview} isScanning={center.isScanning} onScanNow={center.scanNow} />
      </Center>
    )
  }
  return (
    <Flex direction="column" h="full" minH="640px">
      <SecurityScanner
        overview={overview}
        grade={grade}
        radar={center.radar}
        isScanning={center.isScanning}
        onScanNow={center.scanNow}
        picked={center.place}
        onPick={center.pick}
      />
      <FixDrawer
        group={center.opened?.group ?? null}
        isOpen={center.opened !== null}
        onClose={center.close}
        tab={center.opened?.tab ?? center.tab}
        actions={actions}
      />
      <FixTicketPicker actions={actions} />
    </Flex>
  )
}

import { Box, Center } from '@chakra-ui/react'
import { PAGE_SIZE_MAX_W, Spinner } from '@blacksmith/ui-kit'
import { FixDrawer, FixTicketPicker, SecurityEmpty, SecurityScanner } from '@/features/security'
import { ShellPageHead } from '@/shared/components/shell-page-head'
import { useSecurityCenter, useThreatsList } from '../hooks'
import { threatTabs } from '../utils'
import { SecurityThreats } from './security-threats'
import { SelectFixesButton } from './select-fixes-button'

interface Props {
  projectId: string
}

/** The security center: its head with To fix, Fixed and Muted as tabs, the scanner over the project, each threat a
 *  blip in the folder it was found in, and the threats of the tab shown under it; picking a place narrows them to it.
 *  A fix, opened from the list, a link or the chat, opens in a drawer. Before the first scan, or with no repository,
 *  one empty state. */
export function SecurityCenter({ projectId }: Props) {
  const center = useSecurityCenter(projectId)
  const threats = useThreatsList()
  const { overview, grade } = center
  const tabs = threats ? threatTabs(threats.views) : null

  if (center.isLoading || !overview || !grade) {
    return (
      <Center h="full" py="xxl">
        <Spinner />
      </Center>
    )
  }
  if (!overview.latest_scan || !threats) {
    return (
      <Center h="full" py="xxl">
        <SecurityEmpty overview={overview} isScanning={center.isScanning} onScanNow={center.scanNow} />
      </Center>
    )
  }
  return (
    <Box h="full" overflowY="auto">
      <Box w="full" maxW={PAGE_SIZE_MAX_W.xl} mx="auto" px={{ base: 'lg', md: 'xxl' }} pt="xl" pb="xxl">
        <ShellPageHead
          title="Security"
          actions={<SelectFixesButton selection={threats.selection} />}
          tabs={tabs?.tabs}
          activeTab={tabs?.active}
        />
        <Box h="560px" display="flex" borderWidth="1px" borderColor="border.subtle" borderRadius="xl" overflow="hidden">
          <SecurityScanner
            overview={overview}
            grade={grade}
            radar={center.radar}
            isScanning={center.isScanning}
            onScanNow={center.scanNow}
            picked={center.place}
            onPick={center.pick}
            minH="0"
          />
        </Box>
        <Box mt="lg">
          <SecurityThreats {...threats} />
        </Box>
      </Box>
      <FixDrawer
        group={center.opened?.group ?? null}
        isOpen={center.opened !== null}
        onClose={center.close}
        tab={center.opened?.tab ?? center.tab}
        actions={threats.actions}
      />
      <FixTicketPicker actions={threats.actions} />
    </Box>
  )
}

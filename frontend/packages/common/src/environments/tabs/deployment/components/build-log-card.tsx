import pluralize from 'pluralize'
import { Box } from '@chakra-ui/react'
import { SettingsCard, Text } from '@blacksmith/ui-kit'
import type { LogSource } from '../../../../log-snippet/log-snippet'
import { LogViewer } from '../../../../log-viewer/log-viewer'
import type { LogSearchModel } from '../hooks/use-log-search'
import { LogToolbar } from './log-toolbar'

interface Props {
  log: LogSearchModel
  isRunning: boolean
  /** Where it comes from, so lines picked from it go to the chat. */
  source?: LogSource
}

/** What the server printed while it built and started the deploy, on the page: finding, copying and downloading it
 *  over the log in its frame. */
export function BuildLogCard({ log, isRunning, source }: Props) {
  return (
    <SettingsCard
      isOnPage
      title="Build log"
      description={isRunning ? 'Following the deploy as it runs on the server.' : undefined}
      action={
        <Text fontSize="13px" color="ink.faint" flexShrink={0}>
          {pluralize('line', log.lineCount, true)}
        </Text>
      }
    >
      <LogToolbar log={log} isOnPage />
      <Box borderWidth="1px" borderColor="border.subtle" borderRadius="lg" overflow="hidden">
        <LogViewer
          lines={log.lines}
          gutterW="32px"
          emptyLabel={log.emptyLabel || 'Nothing printed yet.'}
          source={source}
        />
      </Box>
    </SettingsCard>
  )
}

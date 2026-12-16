import pluralize from 'pluralize'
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

/** What the server printed while it built and started the deploy. */
export function BuildLogCard({ log, isRunning, source }: Props) {
  return (
    <SettingsCard
      title="Build log"
      description={isRunning ? 'Following the deploy as it runs on the server.' : undefined}
      flush
      action={
        <Text fontSize="12px" color="ink.faint" flexShrink={0}>
          {pluralize('line', log.lineCount, true)}
        </Text>
      }
    >
      <LogToolbar log={log} />
      <LogViewer
        lines={log.lines}
        gutterW="32px"
        emptyLabel={log.emptyLabel || 'Nothing printed yet.'}
        source={source}
      />
    </SettingsCard>
  )
}

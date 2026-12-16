import { Download } from 'lucide-react'
import { Button, CopyButton } from '@blacksmith/ui-kit'
import type { LogSearchModel } from '../hooks/use-log-search'

/** Copying a whole log, or downloading it as a file. */
export function LogCopyDownload({ log }: { log: LogSearchModel }) {
  return (
    <>
      <CopyButton value={log.rawLog} label="Copy the log" />
      <Button
        variant="subtle"
        size="xs"
        leftIcon={<Download size={12} aria-hidden />}
        onClick={log.download}
        isDisabled={!log.rawLog}
      >
        Download
      </Button>
    </>
  )
}

import { Download } from 'lucide-react'
import { Button, RecordList, Spinner, Text } from '@blacksmith/ui-kit'
import { useAppActivity } from '../../hooks'
import { AppActivityLine } from './app-activity-line'
import { AppDetailSection } from './app-detail-section'

interface Props {
  installationId: string
  appKey: string
}

/** What the app did and what was done to it, newest first, kept 180 days, more of it as the reader scrolls, and the
 *  whole log to save as a file. Export spins rather than disables while it works: a disabled button drops focus, and
 *  the modal's focus trap would then jump to its top. */
export function AppActivity({ installationId, appKey }: Props) {
  const activity = useAppActivity(installationId, appKey)
  return (
    <AppDetailSection
      title="Activity"
      count={activity.isLoading ? undefined : activity.count}
      aside={
        <Button
          variant="subtle"
          size="sm"
          leftIcon={activity.isExporting ? <Spinner size="xs" /> : <Download size={14} />}
          onClick={activity.exportLog}
          isDisabled={!activity.count}
        >
          Export CSV
        </Button>
      }
    >
      <RecordList
        items={activity.lines}
        getItemKey={(line) => line.id}
        renderItem={(line) => <AppActivityLine line={line} />}
        isLoading={activity.isLoading}
        isFrameless
        emptyState={
          <Text variant="muted" fontSize="13px" pt="xs">
            Nothing yet. Calls the app makes and changes made to it show here.
          </Text>
        }
        paging="scroll"
        hasMore={activity.hasMore}
        isLoadingMore={activity.isLoadingMore}
        onLoadMore={activity.loadMore}
      />
    </AppDetailSection>
  )
}

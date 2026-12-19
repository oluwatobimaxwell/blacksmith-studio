import { ChevronRight, Download } from 'lucide-react'
import { Alert, Button, DrawerPanel, Flex, RecordList, Spinner, Text } from '@blacksmith/ui-kit'
import { useAppAuditExport, type AppAuditView } from '@/api/hooks/apps'
import { useCurrentWorkspace } from '@/shared/hooks'
import { formatRelativeTime } from '@/shared/utils'
import type { useAppActivity } from '../../hooks'
import type { AuditGroup } from '../../utils/audit/group-audit-entries'
import { AppActivityLine } from './app-activity-line'

const VIEWS = {
  all: { label: 'All events', empty: 'No activity recorded yet.' },
  changes: { label: 'Changes', empty: 'No app changes recorded yet.' },
  'api-calls': { label: 'API calls', empty: 'No API calls recorded yet.' },
} satisfies Record<AppAuditView, { label: string; empty: string }>

const VIEW_ORDER: AppAuditView[] = ['all', 'changes', 'api-calls']

interface Props {
  isOpen: boolean
  installationId: string
  appKey: string
  appName: string
  onClose: () => void
  onCloseComplete: () => void
  view: AppAuditView
  setView: (view: AppAuditView) => void
  history: ReturnType<typeof useAppActivity>['history']
  groups: AuditGroup[]
}

export function AppAuditDrawer({
  isOpen,
  installationId,
  appKey,
  appName,
  onClose,
  onCloseComplete,
  view,
  setView,
  history,
  groups,
}: Props) {
  const workspaceId = useCurrentWorkspace().workspaceId ?? ''
  const exporting = useAppAuditExport(workspaceId, installationId, `${appKey}-audit.csv`)

  return (
    <DrawerPanel
      isOpen={isOpen}
      onClose={onClose}
      onCloseComplete={onCloseComplete}
      title="Audit log"
      subtitle={appName}
      titleEnd={
        <Button
          variant="subtle"
          size="sm"
          leftIcon={exporting.isPending ? <Spinner size="xs" /> : <Download size={14} />}
          onClick={() => {
            if (!exporting.isPending) exporting.mutate()
          }}
          isDisabled={!workspaceId || (view === 'all' && history.count === 0)}
        >
          Export CSV
        </Button>
      }
    >
      <Flex direction="column" gap="md" py="md">
        <Flex role="group" aria-label="Filter audit events" wrap="wrap" align="center" gap="sm">
          {VIEW_ORDER.map((id) => (
            <Button
              key={id}
              size="sm"
              variant={view === id ? 'soft' : 'subtle'}
              aria-pressed={view === id}
              onClick={() => setView(id)}
            >
              {VIEWS[id].label}
            </Button>
          ))}
        </Flex>
        <Text variant="muted" fontSize="12.5px">
          Newest first · Export includes all events
        </Text>
        {exporting.isError && <Alert intent="warning">Couldn’t export the audit log. Try again.</Alert>}
        {history.isError && (
          <Alert
            intent="warning"
            action={
              <Button size="sm" variant="subtle" onClick={history.retry}>
                Retry
              </Button>
            }
          >
            {history.isLoadMoreError ? 'Couldn’t load more audit events.' : 'Couldn’t load audit events.'}
          </Alert>
        )}
        <RecordList
          key={view}
          items={groups}
          getItemKey={(group) => group.first.id}
          renderItem={(group) => <AuditGroupRow group={group} />}
          isLoading={history.isLoading}
          emptyState={
            !history.isError && (
              <Text variant="muted" fontSize="13px" px="md" py="sm">
                {VIEWS[view].empty}
              </Text>
            )
          }
          paging="scroll"
          loadMoreLabel="Load older events"
          hasMore={history.hasMore}
          isLoadingMore={history.isLoadingMore}
          onLoadMore={history.loadMore}
        />
      </Flex>
    </DrawerPanel>
  )
}

function AuditGroupRow({ group: { first, repeated } }: { group: AuditGroup }) {
  const last = repeated.at(-1)
  if (!last) return <AppActivityLine line={first} />

  const latest = new Date(first.at)
  const earliest = new Date(last.at)
  return (
    <Flex as="details" display="block" sx={{ '&[open] .audit-chevron': { transform: 'rotate(90deg)' } }}>
      <Flex
        as="summary"
        align="center"
        cursor="pointer"
        listStyleType="none"
        sx={{ '&::-webkit-details-marker': { display: 'none' } }}
        px="md"
        py="sm"
        gap="sm"
        _hover={{ bg: 'surface.subtle' }}
        _focusVisible={{ outline: '2px solid', outlineColor: 'accent', outlineOffset: '-2px' }}
      >
        <Flex as="span" className="audit-chevron" flexShrink={0} color="ink.muted">
          <ChevronRight size={16} aria-hidden />
        </Flex>
        <Flex as="span" direction="column" align="start" minW={0} flex={1} gap="2px">
          <Text as="span" variant="mono" fontSize="13px" fontWeight={600} overflowWrap="anywhere">
            {first.target}
          </Text>
          <Text as="span" variant="muted" fontSize="12px">
            {repeated.length + 1} calls
          </Text>
        </Flex>
        <Flex
          as="time"
          dateTime={first.at}
          title={`${earliest.toLocaleString()} to ${latest.toLocaleString()}`}
          fontSize="12px"
          color="ink.muted"
          flexShrink={0}
        >
          {formatRelativeTime(first.at)}
        </Flex>
      </Flex>
      <Flex direction="column" ms="lg" mb="sm" borderStartWidth="1px" borderColor="border.subtle">
        {[first, ...repeated].map((line) => (
          <AppActivityLine key={line.id} line={line} />
        ))}
      </Flex>
    </Flex>
  )
}

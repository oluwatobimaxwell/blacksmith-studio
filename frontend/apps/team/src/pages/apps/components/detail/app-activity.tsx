import { useRef, useState } from 'react'
import { ChevronRight } from 'lucide-react'
import { Alert, Button, RecordList, Text } from '@blacksmith/ui-kit'
import type { AppAuditView } from '@/api/hooks/apps'
import { useAppActivity } from '../../hooks'
import { AppActivityLine } from './app-activity-line'
import { AppAuditDrawer } from './app-audit-drawer'
import { AppDetailSection } from './app-detail-section'

interface Props {
  installationId: string
  appKey: string
  appName: string
}

export function AppActivity({ installationId, appKey, appName }: Props) {
  const [isOpen, setIsOpen] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const [view, setView] = useState<AppAuditView>('all')
  const { changes, highlights, history, groups } = useAppActivity(installationId, view, isOpen)

  return (
    <AppDetailSection
      title="Recent changes"
      aside={
        <Button
          ref={triggerRef}
          size="sm"
          variant="subtle"
          rightIcon={<ChevronRight size={14} />}
          onClick={() => setIsOpen(true)}
          aria-haspopup="dialog"
        >
          View audit log
        </Button>
      }
    >
      <RecordList
        items={highlights}
        getItemKey={(line) => line.id}
        renderItem={(line) => <AppActivityLine line={line} />}
        isLoading={changes.isLoading}
        skeletonRows={2}
        emptyState={
          changes.isError ? (
            <Alert
              intent="warning"
              action={
                <Button size="sm" variant="subtle" onClick={changes.retry}>
                  Retry
                </Button>
              }
            >
              Couldn’t load recent changes.
            </Alert>
          ) : (
            <Text variant="muted" fontSize="13px" px="md" py="sm">
              No app changes recorded yet.
            </Text>
          )
        }
      />
      <AppAuditDrawer
        isOpen={isOpen}
        installationId={installationId}
        appKey={appKey}
        appName={appName}
        onClose={() => setIsOpen(false)}
        onCloseComplete={() => {
          // Apps already has a focus trap; let it resume before returning to the trigger.
          requestAnimationFrame(() => triggerRef.current?.focus())
        }}
        view={view}
        setView={setView}
        history={history}
        groups={groups}
      />
    </AppDetailSection>
  )
}

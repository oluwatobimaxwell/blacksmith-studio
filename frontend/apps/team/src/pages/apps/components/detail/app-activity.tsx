import { useRef, useState } from 'react'
import { HStack, useDisclosure } from '@chakra-ui/react'
import { ChevronRight } from 'lucide-react'
import { Button, RecordList, Text } from '@blacksmith/ui-kit'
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
  const drawer = useDisclosure()
  const triggerRef = useRef<HTMLButtonElement>(null)
  const [view, setView] = useState<AppAuditView>('all')
  const { changes, highlights, history, groups } = useAppActivity(installationId, view, drawer.isOpen)

  return (
    <AppDetailSection
      title="Recent changes"
      aside={
        <Button
          ref={triggerRef}
          size="sm"
          variant="subtle"
          rightIcon={<ChevronRight size={14} />}
          onClick={drawer.onOpen}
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
            <HStack px="md" py="xs">
              <Text variant="muted" fontSize="13px">
                Couldn’t load recent changes.
              </Text>
              <Button size="sm" variant="subtle" onClick={changes.retry}>
                Retry
              </Button>
            </HStack>
          ) : (
            <Text variant="muted" fontSize="13px" px="md" py="sm">
              No app changes recorded yet.
            </Text>
          )
        }
      />
      <AppAuditDrawer
        isOpen={drawer.isOpen}
        installationId={installationId}
        appKey={appKey}
        appName={appName}
        onClose={drawer.onClose}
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

import { ScrollText } from 'lucide-react'
import { Box } from '@chakra-ui/react'
import { Button, RecordList } from '@blacksmith/ui-kit'
import { FoldingGroup, FoldingGroupEmpty } from '../../../../folding-group'
import type { RuntimeViewModel } from '../hooks/use-runtime-view'
import { serviceRows } from '../utils/service-rows'
import { ServerOfflineNotice } from './server-offline-notice'
import { ServiceRow } from './service-row'

interface Props {
  view: RuntimeViewModel
  /** Every service's logs together: a drawer, or the page's own Logs view. */
  onOpenAll: () => void
}

/** Each service a deploy runs as rows under a folding heading, those the web reaches first, as its server last
 *  reported them, each opening to its details and logs; every service's logs a button away. */
export function RuntimeServices({ view, onOpenAll }: Props) {
  const services = serviceRows(view.ordered, view.networks)
  return (
    <FoldingGroup
      label="Services"
      count={services.length || undefined}
      isOnPage
      action={
        <Button
          variant="ghost"
          size="sm"
          leftIcon={<ScrollText size={14} aria-hidden />}
          onClick={onOpenAll}
          isDisabled={services.length === 0}
        >
          All logs
        </Button>
      }
    >
      {!view.isServerOnline && (
        <Box py="sm">
          <ServerOfflineNotice reportedAt={view.reportedAt} />
        </Box>
      )}
      {services.length === 0 ? (
        <FoldingGroupEmpty>The server has not said which containers it runs yet.</FoldingGroupEmpty>
      ) : (
        <RecordList
          items={services}
          getItemKey={({ container }) => container.name}
          renderItem={({ container, network }) => (
            <ServiceRow
              container={container}
              network={network}
              isStale={!view.isServerOnline}
              onOpen={() => view.open(container)}
            />
          )}
          isOnPage
        />
      )}
    </FoldingGroup>
  )
}

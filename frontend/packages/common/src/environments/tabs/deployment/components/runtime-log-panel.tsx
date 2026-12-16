import { Flex } from '@blacksmith/ui-kit'
import { Box } from '@chakra-ui/react'
import { LogViewer } from '../../../../log-viewer/log-viewer'
import type { RuntimeViewModel } from '../hooks/use-runtime-view'
import { LogToolbar } from './log-toolbar'
import { ServiceFilter } from './service-filter'

interface Props {
  view: RuntimeViewModel
  maxH: string
}

/** A running deploy's logs: narrowed to one service with the pills, unless they already are one service's, found in,
 *  copied or downloaded, newest at the bottom. */
export function RuntimeLogPanel({ view, maxH }: Props) {
  return (
    <Flex direction="column" flex={1} minH={0}>
      {!view.opened && view.serviceOptions.length > 2 && (
        <Box px="lg" py="sm" borderTop="1px solid" borderColor="border.subtle">
          <ServiceFilter
            options={view.serviceOptions}
            services={view.services}
            value={view.service}
            onChange={view.setService}
          />
        </Box>
      )}
      <LogToolbar log={view.log} />
      <LogViewer
        lines={view.log.lines}
        gutterW="40px"
        emptyLabel={view.emptyLabel}
        maxH={maxH}
        source={view.logSource}
      />
    </Flex>
  )
}

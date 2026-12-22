import type { ReactNode } from 'react'
import { Box } from '@chakra-ui/react'
import { Flex, LiveDot, Text } from '@blacksmith/ui-kit'
import { RADAR_BAR_COVERAGE, RADAR_BAR_KEY, RADAR_BAR_LEGEND, type ScanStatus, SEVERITIES } from '../../utils'
import { SUB_BAR_HEIGHT } from '@/shared/components/studio-frame'
import { SeverityDot } from '../severity-dot'

interface Props {
  /** Where scanning stands, as the scan status says it. */
  status: ScanStatus
  isScanning: boolean
  /** The folder the sweep is over, while a scan runs. */
  reading: string | null
  /** How much of the project the radar covers, in a line. */
  coverage: string
  /** When it was last scanned is said by the page's own status line, so only a running scan's folder is said here. */
  isStatusElsewhere?: boolean
  /** At the line's end, after the key. */
  end?: ReactNode
}

/** Over the radar, never on it: what the scanner is doing and how much of the project the radar covers, then the key
 *  to the severities' colours. As it narrows, the key's meaning goes first, then the coverage, then the key; what
 *  scanning says is cut short rather than run into them. */
export function RadarBar({ status, isScanning, reading, coverage, isStatusElsewhere = false, end }: Props) {
  const said = reading ?? (isStatusElsewhere ? '' : status.label)
  return (
    <Box
      flexShrink={0}
      borderBottomWidth="1px"
      borderColor="border.subtle"
      bg="surface"
      sx={{ containerType: 'inline-size', containerName: 'radar-bar' }}
    >
      <Flex align="center" gap="lg" px="lg" h={SUB_BAR_HEIGHT} minW={0}>
        <Flex align="center" gap="sm" minW={0} flex={1} overflow="hidden">
          <LiveDot intent={status.dot ?? 'pending'} size="sm" pulse={isScanning} />
          <Text fontSize="13px" fontWeight={600} color="ink" flexShrink={0}>
            {isScanning ? 'Scanning' : 'Watching'}
          </Text>
          {said && (
            <Text
              fontFamily={reading ? 'mono' : undefined}
              fontSize={reading ? '12px' : '13px'}
              color="ink.muted"
              noOfLines={1}
              minW={0}
              title={said}
            >
              {said}
            </Text>
          )}
          <Text
            fontSize="12px"
            color="ink.faint"
            noOfLines={1}
            minW={0}
            title={coverage}
            display="none"
            sx={{ [RADAR_BAR_COVERAGE]: { display: 'block' } }}
          >
            {said ? `· ${coverage}` : coverage}
          </Text>
        </Flex>
        <Flex align="center" gap="md" flexShrink={0} display="none" sx={{ [RADAR_BAR_KEY]: { display: 'flex' } }}>
          <Text
            fontSize="12px"
            color="ink.faint"
            whiteSpace="nowrap"
            display="none"
            sx={{ [RADAR_BAR_LEGEND]: { display: 'block' } }}
          >
            Worst nearest the centre
          </Text>
          {SEVERITIES.map((severity) => (
            <SeverityDot key={severity} severity={severity} />
          ))}
        </Flex>
        {end}
      </Flex>
    </Box>
  )
}

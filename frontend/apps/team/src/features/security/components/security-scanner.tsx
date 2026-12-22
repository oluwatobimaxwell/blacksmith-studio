import type { ReactNode } from 'react'
import { Box, Flex } from '@chakra-ui/react'
import type { SecurityOverview } from '@blacksmith/api'
import type { SecurityScannerState } from '../hooks'
import { mapCoverage, RADAR_MOTION, scanStatus, securityNotices, type PostureGrade } from '../utils'
import { SecurityBar } from './security-bar'
import { SecurityNotices } from './security-notices'
import { RadarBar, SecurityRadar } from './security-radar'

interface Props {
  /** The project's standing, once it has been scanned. */
  overview: SecurityOverview
  grade: PostureGrade
  radar: SecurityScannerState['radar']
  isScanning: boolean
  onScanNow: () => void
  /** The place picked on the radar; null for the whole project. */
  picked: string | null
  onPick: (id: string | null) => void
  /** How tall the radar stands at least. */
  minH?: string
  /** At the end of the line over the radar, after the severities' key. */
  barEnd?: ReactNode
  /** Leaves out the grade, name and Scan now across its top, and the notices, for a page whose head and status line
   *  already hold them. */
  isBare?: boolean
}

/** The scanner: the project's grade and scanning it now, what the sweep is reading, any notices, then the project as a
 *  radar, each threat a blip in the folder it was found in; picking a place narrows the threats to it. */
export function SecurityScanner({
  overview,
  grade,
  radar,
  isScanning,
  onScanNow,
  picked,
  onPick,
  minH = '480px',
  barEnd,
  isBare = false,
}: Props) {
  const notices = securityNotices(overview)
  return (
    <Flex direction="column" flex="1" minH={0} sx={RADAR_MOTION}>
      {!isBare && <SecurityBar overview={overview} grade={grade} isScanning={isScanning} onScanNow={onScanNow} />}
      <RadarBar
        status={scanStatus(overview)}
        isScanning={isScanning}
        reading={radar.reading}
        coverage={mapCoverage(overview.latest_scan?.project_map)}
        isStatusElsewhere={isBare}
        end={barEnd}
      />
      {!isBare && notices.length > 0 && (
        <Box px="lg" pt="lg" maxW="720px">
          <SecurityNotices notices={notices} onScanNow={onScanNow} />
        </Box>
      )}
      <Flex direction="column" flex="1" minH={minH} minW={0}>
        <SecurityRadar
          repository={overview.repository ?? 'Repository'}
          sectors={radar.sectors}
          clusters={radar.clusters}
          sweep={radar.sweep}
          picked={picked}
          pickedSector={radar.pickedSector}
          onPick={onPick}
        />
      </Flex>
    </Flex>
  )
}

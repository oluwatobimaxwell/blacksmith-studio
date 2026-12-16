import { Box, Flex } from '@chakra-ui/react'
import { RADAR_FACE, RADAR_RIM, DIAL_SHARE, type RadarCluster as Cluster, type RadarSector } from '../../utils'
import { RadarCluster } from './radar-cluster'
import { RadarDial } from './radar-dial'
import { RadarHub } from './radar-hub'
import { RadarSweep } from './radar-sweep'
import { RadarWedges } from './radar-wedges'
import { SectorLabel } from './sector-label'

interface Props {
  repository: string
  sectors: readonly RadarSector[]
  clusters: readonly Cluster[]
  sweep: { seconds: number; isMoving: boolean; reading: string | null }
  picked: string | null
  pickedSector: string | null
  onPick: (id: string | null) => void
}

const DIAL_INSET = `${((1 - DIAL_SHARE) / 2) * 100}%`

/** The project as a radar: the repository at the centre, a slice per top folder and one for the code's history, each
 *  threat a dot, those at one place clustered in the slice they were found in, nearer the centre the worse, and the sweep turning over it all.
 *  Picking a slice or a threat narrows the threats to it; the hub or the space round the radar shows them all. */
export function SecurityRadar({ repository, sectors, clusters, sweep, picked, pickedSector, onPick }: Props) {
  return (
    <Flex
      flex={1}
      minH={0}
      align="center"
      justify="center"
      p="lg"
      bg="surface.canvas"
      overflow="hidden"
      sx={{ containerType: 'size' }}
      onClick={() => onPick(null)}
    >
      <Box position="relative" w="min(100cqw, 100cqh)" maxW="760px" flexShrink={0} sx={{ aspectRatio: '1' }}>
        <Box position="absolute" inset={DIAL_INSET}>
          <Box
            position="absolute"
            inset={0}
            borderRadius="full"
            bg={RADAR_FACE}
            borderWidth="1px"
            borderColor="border.subtle"
            boxShadow={`${RADAR_RIM}, var(--chakra-shadows-lg)`}
            overflow="hidden"
          >
            <RadarDial />
            {sweep.isMoving && <RadarSweep seconds={sweep.seconds} />}
          </Box>
          <RadarWedges sectors={sectors} picked={pickedSector} onPick={onPick} />
          {clusters.map((cluster) => (
            <RadarCluster
              key={cluster.placeId}
              cluster={cluster}
              seconds={sweep.seconds}
              isMoving={sweep.isMoving}
              isPicked={cluster.placeId === picked}
              onPick={() => onPick(cluster.placeId)}
            />
          ))}
          <RadarHub repository={repository} onClear={() => onPick(null)} />
        </Box>
        {sectors.map((sector) => (
          <SectorLabel
            key={sector.id}
            sector={sector}
            isPicked={sector.id === pickedSector}
            isReading={sector.id === sweep.reading}
            onPick={() => onPick(sector.id)}
          />
        ))}
      </Box>
    </Flex>
  )
}

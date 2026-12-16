import { Box } from '@chakra-ui/react'
import { Text } from '@blacksmith/ui-kit'
import { tokenAt } from '@blacksmith/ui-kit/theme'
import { useSweepDelays } from '../../hooks'
import {
  clusterOffsets,
  clusterSummary,
  clusterSize,
  MOST_DOTS,
  radarPosition,
  type RadarCluster as Cluster,
  SEVERITY_LOOK,
} from '../../utils'
import { ThreatDot } from './threat-dot'

interface Props {
  cluster: Cluster
  seconds: number
  isMoving: boolean
  isPicked: boolean
  onPick: () => void
}

/** The threats at one place, kept together: each its own dot, packed worst first inside a faint halo in the worst
 *  one's colour that pings each time the sweep passes. Picking any of them narrows the threats to that place. */
export function RadarCluster({ cluster, seconds, isMoving, isPicked, onPick }: Props) {
  const { ping } = useSweepDelays(cluster.angle, seconds)
  const worst = cluster.threats.worst!
  const color = SEVERITY_LOOK[worst].color
  const size = clusterSize(cluster.findings.length)
  const isSingle = cluster.findings.length === 1
  const hidden = cluster.findings.length - MOST_DOTS
  return (
    <Box
      role="group"
      aria-label={clusterSummary(cluster)}
      position="absolute"
      {...radarPosition(cluster.angle, cluster.distance)}
      boxSize={`${size}px`}
      transform="translate(-50%, -50%)"
      zIndex={isPicked ? 2 : 1}
    >
      {isMoving && (
        <Box
          position="absolute"
          inset={0}
          borderRadius="full"
          borderWidth="1.5px"
          borderColor={color}
          sx={{ animation: `radar-ping ${seconds}s ease-out ${ping} infinite` }}
          aria-hidden
        />
      )}
      <Box
        position="absolute"
        inset={0}
        borderRadius="full"
        bg={isSingle ? 'transparent' : tokenAt(color, 12)}
        borderWidth={isPicked ? '2px' : '1px'}
        borderColor={isPicked ? 'ink' : isSingle ? 'transparent' : tokenAt(color, 35)}
        aria-hidden
      />
      {clusterOffsets(cluster.findings.length).map((offset, index) => {
        const finding = cluster.findings[index]!
        return <ThreatDot key={finding.id} finding={finding} offset={offset} size={isSingle ? 12 : 8} onPick={onPick} />
      })}
      {hidden > 0 && (
        <Text
          position="absolute"
          top="100%"
          left="50%"
          transform="translateX(-50%)"
          mt="2px"
          fontSize="10px"
          fontWeight={600}
          color="ink.muted"
          whiteSpace="nowrap"
        >
          +{hidden} more
        </Text>
      )}
    </Box>
  )
}

import { Box } from '@chakra-ui/react'
import { tokenAt, tokenVar } from '@blacksmith/ui-kit/theme'
import { clickHere, FILE_RADIUS, HUB_RADIUS, polarPoint, wedgeFill, wedgePath, type RadarSector } from '../../utils'

interface Props {
  sectors: readonly RadarSector[]
  picked: string | null
  onPick: (id: string) => void
}

/** The slices of the radar, one per folder and one for the history: the line between each, a mark for each of its
 *  files, faintly tinted by the worst threat in it and more strongly when picked. A pointer target; the labels round
 *  the rim are the buttons. */
export function RadarWedges({ sectors, picked, onPick }: Props) {
  return (
    <Box
      as="svg"
      viewBox="-1 -1 2 2"
      position="absolute"
      inset={0}
      w="full"
      h="full"
      aria-hidden
      sx={{
        '[data-wedge]': { cursor: 'pointer', transition: 'fill 160ms ease' },
        '[data-wedge]:hover': { fill: tokenAt('ink', 5) },
      }}
    >
      {sectors.map((sector) => {
        const from = polarPoint(sector.start, HUB_RADIUS)
        const to = polarPoint(sector.start, 0.99)
        return (
          <g key={sector.id}>
            <path
              data-wedge
              d={wedgePath(sector.start, sector.end, HUB_RADIUS, 0.99)}
              fill={wedgeFill(sector, picked)}
              onClick={clickHere(() => onPick(sector.id))}
            />
            {sectors.length > 1 && (
              <line
                x1={from.x}
                y1={from.y}
                x2={to.x}
                y2={to.y}
                stroke={tokenVar('border')}
                strokeWidth={0.004}
                pointerEvents="none"
              />
            )}
            {sector.slots
              .filter((slot) => slot.isFile)
              .map((slot) => {
                const at = polarPoint(slot.angle, FILE_RADIUS)
                return (
                  <circle
                    key={slot.placeId}
                    cx={at.x}
                    cy={at.y}
                    r={0.009}
                    fill={tokenVar('ink.faint')}
                    pointerEvents="none"
                  />
                )
              })}
          </g>
        )
      })}
    </Box>
  )
}

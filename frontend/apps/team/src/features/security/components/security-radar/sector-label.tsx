import { Box } from '@chakra-ui/react'
import { Flex, Text } from '@blacksmith/ui-kit'
import {
  clickHere,
  LABEL_SHARE,
  labelShift,
  radarPosition,
  SECTOR_ICONS,
  type RadarSector,
  SEVERITY_LOOK,
} from '../../utils'

interface Props {
  sector: RadarSector
  isPicked: boolean
  /** The sweep is over it while a scan runs. */
  isReading: boolean
  onPick: () => void
}

/** A slice's name outside the rim, growing away from the dial, with how many threats are in it in the worst one's
 *  colour. The button for picking the slice. */
export function SectorLabel({ sector, isPicked, isReading, onPick }: Props) {
  const { count, worst } = sector.threats
  const Icon = SECTOR_ICONS[sector.kind]
  return (
    <Box position="absolute" {...radarPosition(sector.mid, LABEL_SHARE)} transform={labelShift(sector.mid)}>
      <Flex
        as="button"
        align="center"
        gap="6px"
        maxW="148px"
        px="sm"
        py="2px"
        borderRadius="md"
        bg={isPicked ? 'surface.raised' : 'transparent'}
        boxShadow={isPicked ? 'sm' : undefined}
        aria-label={`${sector.label}: ${count ? `${count} open` : 'clear'}`}
        aria-pressed={isPicked}
        onClick={clickHere(onPick)}
        _hover={{ bg: 'surface.raised' }}
        _focusVisible={{ outline: '2px solid', outlineColor: 'brand', outlineOffset: '2px' }}
      >
        {Icon && (
          <Box color="ink.faint" lineHeight={0} aria-hidden>
            <Icon size={12} />
          </Box>
        )}
        <Text
          fontSize="12px"
          fontWeight={isPicked ? 600 : 500}
          color={isReading ? 'success' : isPicked ? 'ink' : 'ink.muted'}
          transition="color 200ms ease"
          noOfLines={1}
        >
          {sector.label}
        </Text>
        {worst && (
          <Text
            as="span"
            fontSize="11px"
            fontWeight={700}
            color={SEVERITY_LOOK[worst].color}
            sx={{ fontVariantNumeric: 'tabular-nums' }}
          >
            {count}
          </Text>
        )}
      </Flex>
    </Box>
  )
}

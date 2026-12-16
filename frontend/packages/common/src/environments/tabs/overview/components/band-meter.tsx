import { Flex, Text } from '@blacksmith/ui-kit'
import type { NoteTone } from '../../../../tone-note'
import { BAND_LADDER } from '../utils/band-ladder'

/** Where a figure stands among the bands, good to trouble: three segments, the one it reaches lit in its colour and
 *  named; all dim, and "Not judged yet", with nothing to judge. */
export function BandMeter({ tone }: { tone?: NoteTone }) {
  const band = BAND_LADDER.find((each) => each.tone === tone)
  return (
    <Flex direction="column" gap="6px" w="full" minW={0}>
      <Flex gap="3px" w="full" aria-hidden>
        {BAND_LADDER.map((each) => (
          <Flex key={each.tone} h="6px" flex={1} borderRadius="full" bg={each.tone === tone ? each.tone : 'border'} />
        ))}
      </Flex>
      <Text as="span" fontSize="11.5px" fontWeight={band ? 500 : 400} color={band ? band.tone : 'ink.faint'}>
        {band?.label ?? 'Not judged yet'}
      </Text>
    </Flex>
  )
}

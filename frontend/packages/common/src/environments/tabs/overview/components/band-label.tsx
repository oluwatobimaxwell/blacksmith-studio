import { Text } from '@blacksmith/ui-kit'
import type { NoteTone } from '../../../../tone-note'
import { BAND_LADDER } from '../utils/band-ladder'

/** Where a figure stands among the bands, good to trouble, named in its colour; "Not judged yet" with nothing to
 *  judge. */
export function BandLabel({ tone }: { tone?: NoteTone }) {
  const band = BAND_LADDER.find((each) => each.tone === tone)
  return (
    <Text as="span" fontSize="13px" fontWeight={band ? 500 : 400} color={band ? band.tone : 'ink.faint'}>
      {band?.label ?? 'Not judged yet'}
    </Text>
  )
}

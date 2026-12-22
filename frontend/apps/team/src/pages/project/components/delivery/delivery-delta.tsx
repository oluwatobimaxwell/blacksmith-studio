import { Text } from '@blacksmith/ui-kit'
import { DELTA_COLOR, type MetricDelta } from '../../utils'

/** A figure's change on the period before, green when it went the right way; shown only when it changed. */
export function DeliveryDelta({ delta }: { delta: MetricDelta }) {
  return (
    <Text as="span" fontSize="13px" color="ink.faint">
      <Text as="span" fontWeight={500} color={DELTA_COLOR[delta.tone]} sx={{ fontVariantNumeric: 'tabular-nums' }}>
        {delta.text}
      </Text>{' '}
      vs the period before
    </Text>
  )
}

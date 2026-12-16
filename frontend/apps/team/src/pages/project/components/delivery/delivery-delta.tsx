import { Text } from '@blacksmith/ui-kit'
import { DELTA_COLOR, type MetricDelta } from '../../utils'

/** A figure's change on the period before, green when it went the right way. */
export function DeliveryDelta({ delta }: { delta: MetricDelta }) {
  return (
    <Text as="span" fontSize="11.5px" color="ink.faint" mt="xs">
      <Text as="span" fontFamily="mono" fontWeight={600} color={DELTA_COLOR[delta.tone]}>
        {delta.text}
      </Text>
      {delta.tone === 'flat' ? '' : ' vs the period before'}
    </Text>
  )
}

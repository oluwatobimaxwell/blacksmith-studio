import { SimpleGrid } from '@chakra-ui/react'
import type { CreditBundle } from '../../utils/estimate'
import { creditsToCents } from '../../utils/estimate'
import { BundleTile } from './bundle-tile'

interface BundlePickerProps {
  bundles: CreditBundle[]
  selected: number | null
  isCustom: boolean
  unitMicros: number
  /** Writes a USD-cent amount in the reader's currency. */
  formatPrice: (cents: number) => string
  isDisabled?: boolean
  onSelect: (index: number) => void
  onCustomise: () => void
}

/**
 * The amounts, as finished choices, and a fourth for a number of your
 * own. Credits lead and the price sits under them, because credits are
 * what is bought and the price is its consequence.
 */
export function BundlePicker({
  bundles,
  selected,
  isCustom,
  unitMicros,
  formatPrice,
  isDisabled,
  onSelect,
  onCustomise,
}: BundlePickerProps) {
  return (
    <SimpleGrid columns={{ base: 1, sm: 2 }} spacing="md">
      {bundles.map((bundle, index) => (
        <BundleTile
          key={bundle.guidance}
          title={bundle.credits.toLocaleString()}
          detail={`credits · ${formatPrice(creditsToCents(bundle.credits, unitMicros))}`}
          guidance={bundle.guidance}
          isSelected={selected === index}
          isDisabled={isDisabled}
          onSelect={() => onSelect(index)}
        />
      ))}
      <BundleTile
        title="Custom"
        isFigure={false}
        detail="A different amount"
        guidance="Any number from the minimum up"
        isSelected={isCustom}
        isDisabled={isDisabled}
        onSelect={onCustomise}
      />
    </SimpleGrid>
  )
}

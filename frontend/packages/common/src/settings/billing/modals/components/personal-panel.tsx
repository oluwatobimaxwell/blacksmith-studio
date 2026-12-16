import { Box } from '@chakra-ui/react'
import { Text } from '@blacksmith/ui-kit'
import type { useTopUp } from '../../hooks/use-top-up'
import { BundlePicker } from './bundle-picker'
import { CustomAmount } from './custom-amount'

interface PersonalPanelProps {
  topUp: ReturnType<typeof useTopUp>
  formatPrice: (cents: number) => string
  isDisabled?: boolean
}

/** Buying for yourself: three amounts, or a number of your own. */
export function PersonalPanel({ topUp, formatPrice, isDisabled }: PersonalPanelProps) {
  return (
    <Box>
      <BundlePicker
        bundles={topUp.bundles}
        selected={topUp.bundle}
        isCustom={topUp.isCustom}
        unitMicros={topUp.unitMicros}
        formatPrice={formatPrice}
        isDisabled={isDisabled}
        onSelect={topUp.setBundle}
        onCustomise={topUp.customise}
      />

      {topUp.isCustom && (
        <Box mt="lg">
          <CustomAmount
            credits={topUp.credits}
            minCredits={topUp.minCredits}
            isDisabled={isDisabled}
            onChange={topUp.setCredits}
          />
        </Box>
      )}

      {/* The hedge, once, under all of them: a bundle sold as "a month"
          is a promise usage will break, and saying credits keep is what
          makes guessing high cost nothing. */}
      <Text fontSize="12.5px" color="ink.muted" mt="md">
        A rough guide: nobody spends evenly, and anything you do not use stays in your balance.
      </Text>
    </Box>
  )
}

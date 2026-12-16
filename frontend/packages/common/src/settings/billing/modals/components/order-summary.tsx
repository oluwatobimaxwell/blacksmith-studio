import type { ReactNode } from 'react'
import { Box, Flex } from '@chakra-ui/react'
import { Badge, Divider, Surface, Text } from '@blacksmith/ui-kit'
import { AssuranceList } from './assurance-list'
import { BalanceChange } from './balance-change'

interface OrderSummaryProps {
  credits: number
  /** The price in the reader's currency. */
  price: string
  /** What the card is actually debited, in words; empty when the reader
   *  is already looking at that currency. */
  chargeNote: string
  /** The plan's discount on this purchase, already formatted. */
  saving?: { standardPrice: string; savedPrice: string; percent: number; planName: string }
  /** What the amount buys as a stretch of time. */
  horizon: string
  /** Purchased credits already in the wallet. */
  currentBalance: number
  /** The checkout button: only the flow knows whether a provider will
   *  take the amount. */
  action: ReactNode
}

/** What is being bought and the button that buys it, side by side with
 *  the choices so neither ever leaves the screen. */
export function OrderSummary({
  credits,
  price,
  chargeNote,
  saving,
  horizon,
  currentBalance,
  action,
}: OrderSummaryProps) {
  return (
    <Surface as="section" borderRadius="xl" p="xl" aria-labelledby="order-summary-title">
      <Text id="order-summary-title" variant="eyebrow" color="ink.muted">
        Your top-up
      </Text>

      <Flex align="baseline" justify="space-between" gap="md" mt="md">
        <Text as="span" fontSize="15px" fontWeight={600} color="ink">
          {credits.toLocaleString()} credits
        </Text>
        <Text as="span" fontFamily="mono" fontSize="32px" fontWeight={600} lineHeight="1" letterSpacing="-0.03em">
          {price}
        </Text>
      </Flex>

      {saving && (
        <Flex direction="column" align="flex-end" gap="xs" mt="sm">
          <Flex align="center" gap="sm">
            <Text as="span" fontSize="14px" color="ink.muted" textDecoration="line-through">
              {saving.standardPrice}
            </Text>
            <Badge intent="success">{saving.percent}% off</Badge>
          </Flex>
          <Text fontSize="12.5px" color="ink.muted" textAlign="right">
            Your {saving.planName} plan saves you {saving.savedPrice} on these credits.
          </Text>
        </Flex>
      )}

      {chargeNote && (
        <Text fontSize="12.5px" color="ink.muted" mt="sm" textAlign="right">
          {chargeNote}
        </Text>
      )}

      <Box my="lg">
        <Divider />
      </Box>
      <BalanceChange before={currentBalance} after={currentBalance + credits} />
      <Text fontSize="13px" color="ink.subtle" mt="md">
        {horizon}
      </Text>

      <Box mt="xl">{action}</Box>

      <Box mt="lg">
        <AssuranceList />
      </Box>
    </Surface>
  )
}

import type { ReactNode } from 'react'
import { Receipt } from 'lucide-react'
import { Box, Flex } from '@chakra-ui/react'
import { Button, Dialog, Text } from '@blacksmith/ui-kit'
import type { CreditPurchase } from '@blacksmith/api'
import { formatCreditRate, formatLongDateTime, formatPriceCents } from '../utils/format'
import { ReceiptDetails } from './receipt-details'

interface Props {
  purchase: CreditPurchase | null
  onClose: () => void
}

/**
 * One purchase, opened.
 *
 * The list answers what somebody scanning for a payment is scanning
 * for. This answers what they open a receipt to ask: what the credits
 * cost each, who took the money, what the card was actually debited
 * in, and the reference to quote when asking their bank or us about
 * it. All of it was recorded and none of it had a way to reach the
 * person who paid.
 *
 * A dialog rather than a second drawer: it opens from inside one, and
 * a panel sliding over a panel reads as having gone somewhere rather
 * than having looked closer.
 */
export function PurchaseReceiptDialog({ purchase, onClose }: Props) {
  const rate = purchase ? formatCreditRate(purchase.amount_paid_cents, purchase.credits_added) : ''

  return (
    <Dialog
      isOpen={purchase !== null}
      onClose={onClose}
      size="md"
      icon={<Receipt size={17} aria-hidden />}
      title="Purchase receipt"
      description={purchase ? formatLongDateTime(purchase.created_at) : ''}
      footer={
        <Button variant="secondary" size="sm" onClick={onClose}>
          Close
        </Button>
      }
    >
      {purchase && (
        <Flex direction="column" gap="lg">
          <Flex
            justify="space-between"
            align="flex-start"
            gap="md"
            borderWidth="1px"
            borderColor="border.subtle"
            borderRadius="lg"
            bg="surface.subtle"
            px="lg"
            py="md"
          >
            <Box minW={0}>
              <Text fontSize="16px" fontWeight="600" color="ink">
                {purchase.credits_added.toLocaleString()} credits
              </Text>
              {rate && (
                <Text fontSize="12px" color="ink.muted" mt="xs">
                  {rate} per credit
                </Text>
              )}
            </Box>
            <Text fontSize="20px" fontFamily="mono" fontWeight="600" color="ink" flexShrink={0}>
              {formatPriceCents(purchase.amount_paid_cents)}
            </Text>
          </Flex>

          <ReceiptDetails purchase={purchase} />

          {purchase.charge_currency_label && purchase.charge_currency_label !== 'dollars' && (
            <Note>
              Your card was charged in {purchase.charge_currency_label} at checkout. The amount above is the price in US
              dollars.
            </Note>
          )}

          {purchase.status === 'refunded' && (
            <Note>This payment was refunded, and the credits it added were taken back out of your balance.</Note>
          )}

          {purchase.status === 'pending' && (
            <Note>We have not heard back from the payment yet. The credits land in your balance as soon as we do.</Note>
          )}
        </Flex>
      )}
    </Dialog>
  )
}

function Note({ children }: { children: ReactNode }) {
  return (
    <Text fontSize="12.5px" color="ink.muted" lineHeight="1.6">
      {children}
    </Text>
  )
}

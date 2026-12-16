import { Box, Flex } from '@chakra-ui/react'
import { Text } from '@blacksmith/ui-kit'
import type { CreditPurchaseStatusEnum } from '@blacksmith/api'

interface Props {
  status: CreditPurchaseStatusEnum
}

/** What a status means to somebody looking at their own money.
 *
 *  "Succeeded" is our word for it; a receipt says paid. Pending is
 *  worth showing because the credits are not in the wallet yet, and
 *  refunded because they were taken back out.
 *
 *  Reversed says the same thing as refunded from this side of the
 *  desk — the credits are gone — and stays a separate word because
 *  the two mean different things about the money: one went back to
 *  them, and one was a sale that should not have been recorded. The
 *  statement line beside it carries the why. */
const COPY: Record<CreditPurchaseStatusEnum, { label: string; bg: string; dot: string } | null> = {
  succeeded: null,
  pending: { label: 'Pending', bg: 'surface.subtle', dot: 'ink.muted' },
  refunded: { label: 'Refunded', bg: 'warning.soft', dot: 'warning' },
  reversed: { label: 'Reversed', bg: 'warning.soft', dot: 'warning' },
}

/** The chip a row wears when its purchase is anything other than
 *  plainly paid. Renders nothing for a paid one: a receipt that says
 *  "Paid" on every line has stopped saying anything. */
export function PurchaseStatusChip({ status }: Props) {
  const copy = COPY[status]
  if (!copy) return null

  return (
    <Flex align="center" gap="6px" pl="8px" pr="10px" h="20px" borderRadius="full" bg={copy.bg} flexShrink={0}>
      <Box w="5px" h="5px" borderRadius="full" bg={copy.dot} flexShrink={0} />
      <Text fontSize="11px" fontWeight="500" color="ink" letterSpacing="0.01em" lineHeight="1">
        {copy.label}
      </Text>
    </Flex>
  )
}

/** The same status spelled out, for the receipt's own detail line
 *  where every row has a value and "Paid" is the useful word. */
export function purchaseStatusLabel(status: CreditPurchaseStatusEnum): string {
  return COPY[status]?.label ?? 'Paid'
}

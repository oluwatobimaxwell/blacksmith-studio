import { ExternalLink } from 'lucide-react'
import type { AiAccount } from '@blacksmith/api'
import { formatMajorMoney } from '@blacksmith/common/money'
import { Alert, Button, Flex, SettingsCard, Text } from '@blacksmith/ui-kit'
import { BalanceFigure } from './balance-figure'
import { PROVIDER_BILLING_URLS } from '../utils/provider-billing-urls'

/** What is left on the instance's account with one AI provider, or why it could not be read, and where to top it up. */
export function AiAccountCard({ account }: { account: AiAccount }) {
  return (
    <SettingsCard
      title={account.name}
      action={
        <Button
          as="a"
          href={PROVIDER_BILLING_URLS[account.vendor]}
          target="_blank"
          rel="noreferrer"
          variant="secondary"
          size="sm"
          rightIcon={<ExternalLink size={13} aria-hidden />}
        >
          Top up
        </Button>
      }
    >
      {account.balance === null ? (
        <Alert intent="warning">
          {account.name} did not give the balance. Check the key is still valid, or try again in a moment.
        </Alert>
      ) : (
        <Flex direction="column" gap="md">
          {!account.balance.is_available && (
            <Alert intent="danger" title="The balance has run out">
              Work that runs on {account.name} stops until the account is topped up.
            </Alert>
          )}
          {account.balance.amounts.map((amount) => (
            <Flex key={amount.currency} direction="column" gap="xs">
              <BalanceFigure value={formatMajorMoney(Number(amount.total), amount.currency)} />
              <Text fontSize="13px" color="ink.muted">
                {formatMajorMoney(Number(amount.topped_up), amount.currency)} topped up,{' '}
                {formatMajorMoney(Number(amount.granted), amount.currency)} granted by {account.name}
              </Text>
            </Flex>
          ))}
        </Flex>
      )}
    </SettingsCard>
  )
}

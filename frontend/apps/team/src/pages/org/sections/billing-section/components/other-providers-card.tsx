import type { AiAccount } from '@blacksmith/api'
import { Flex, Link, SettingsCard, Text } from '@blacksmith/ui-kit'
import { PROVIDER_BILLING_URLS } from '../utils/provider-billing-urls'

/** The other AI providers in use, which do not tell a key its balance, and where each shows it. */
export function OtherProvidersCard({ accounts }: { accounts: AiAccount[] }) {
  return (
    <SettingsCard
      title="Other providers"
      description="These do not share their balance with a key. Each shows it in its own console."
    >
      <Flex direction="column" gap="sm">
        {accounts.map((account) => (
          <Text key={account.vendor} fontSize="sm">
            {account.name}:{' '}
            <Link href={PROVIDER_BILLING_URLS[account.vendor]} isExternal>
              billing and balance
            </Link>
          </Text>
        ))}
      </Flex>
    </SettingsCard>
  )
}

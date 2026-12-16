import { Bot } from 'lucide-react'
import { PageEmpty } from '@blacksmith/common/page-empty'
import { Flex, SettingsSectionPage } from '@blacksmith/ui-kit'
import { useAiAccount } from '../hooks/use-ai-account'
import { AI_ACCOUNT_DESCRIPTION } from '../utils/copy'
import { AiAccountCard } from './ai-account-card'
import { OtherProvidersCard } from './other-providers-card'

/** A self-hosted workspace's billing: it buys nothing from us, so this is what is left on its own AI accounts. */
export function AiAccountPage() {
  const account = useAiAccount()

  if (account.isError) {
    return (
      <PageEmpty
        isFramed
        icon={<Bot />}
        title="Couldn't load the AI account"
        description="Refresh the page or try again in a moment."
      />
    )
  }
  return (
    <SettingsSectionPage title="AI account" description={AI_ACCOUNT_DESCRIPTION} isLoading={account.isLoading}>
      <Flex direction="column" gap="lg">
        {account.isEmpty && (
          <PageEmpty
            isFramed
            icon={<Bot />}
            title="No AI account yet"
            description="Add an AI provider's key to this instance to see its account here."
          />
        )}
        {account.sharing.map((one) => (
          <AiAccountCard key={one.vendor} account={one} />
        ))}
        {account.others.length > 0 && <OtherProvidersCard accounts={account.others} />}
      </Flex>
    </SettingsSectionPage>
  )
}

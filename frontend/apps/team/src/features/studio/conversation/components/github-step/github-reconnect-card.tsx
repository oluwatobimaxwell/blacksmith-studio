import { memo, useState } from 'react'
import { Github } from 'lucide-react'
import { ChatCard, ChatCardStatus } from '@blacksmith/ui-kit'
import { ConnectGithubButton } from '@/shared/components/connect-github-button'

/** GitHub refused the developer's access: the way to reconnect it, right where the teammate said it could not go on.
 *  Once they have, the card says so, and they tell the teammate to carry on. */
export const GithubReconnectCard = memo(function GithubReconnectCard({ teammateName }: { teammateName: string }) {
  const [isReconnected, setIsReconnected] = useState(false)
  return (
    <ChatCard
      icon={Github}
      title="Reconnect GitHub"
      status={isReconnected && <ChatCardStatus label="Connected" intent="success" />}
      description={
        isReconnected
          ? `GitHub is connected again. Tell ${teammateName} to carry on.`
          : `GitHub refused your access, so ${teammateName} cannot open or update pull requests as you.`
      }
      footer={
        !isReconnected && (
          <ConnectGithubButton
            label="Reconnect GitHub"
            size="xs"
            showError
            onConnected={() => setIsReconnected(true)}
          />
        )
      }
    />
  )
})

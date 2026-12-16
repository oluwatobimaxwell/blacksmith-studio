import { Github } from 'lucide-react'
import {
  Avatar,
  Badge,
  Button,
  ConfirmModal,
  Flex,
  Link as UiLink,
  Page,
  Skeleton,
  Surface,
  Text,
  useDisclosure,
  useToast,
} from '@blacksmith/ui-kit'
import type { GithubConnection } from '@blacksmith/api'
import { useDisconnectGithub, useGithubConnection, useGithubInstallation } from '@/api/hooks/github'
import { ConnectGithubButton } from '@/shared/components/connect-github-button'
import { GithubAccessPrompt } from '@/shared/components/repo-select'
import { BRAND_NAME } from '@/shared/brand'

const TITLE = 'Integrations'
const DESCRIPTION = `Outside services connected to your ${BRAND_NAME} account.`

export default function IntegrationsSection() {
  const { data, isLoading } = useGithubConnection()

  return (
    <Page title={TITLE} description={DESCRIPTION}>
      <Flex direction="column" gap="lg">
        <Text variant="eyebrow">GitHub</Text>
        {isLoading ? (
          <Skeleton height="86px" borderRadius="md" />
        ) : data ? (
          <>
            <ConnectedCard connection={data} />
            <AccessRow username={data.github_username} />
          </>
        ) : (
          <DisconnectedCard />
        )}
      </Flex>
    </Page>
  )
}

/**
 * The half of the grant this page used to leave out.
 *
 * "Connected" is true and not the whole truth: the token it describes
 * carries whatever the App's installations carry, so an account
 * without the App reads as wired up here and refuses every write
 * elsewhere. Said here, it is a click; met at the repository step, it
 * is a wall in the middle of setting up.
 */
function AccessRow({ username }: { username: string }) {
  const installation = useGithubInstallation()

  if (installation.isInstalled !== false) return null

  return (
    <GithubAccessPrompt
      installUrl={installation.installUrl}
      owner={username}
      onRecheck={() => installation.refetch()}
      isChecking={installation.isFetching}
      description={
        `${BRAND_NAME} is connected to your account but not installed on ` +
        'it, so it cannot create repositories there or review the ' +
        'code it finds.'
      }
    />
  )
}

function ConnectedCard({ connection }: { connection: GithubConnection }) {
  const confirm = useDisclosure()
  const toast = useToast()
  const disconnect = useDisconnectGithub()

  const handleDisconnect = () => {
    disconnect.mutate(
      {},
      {
        onSuccess: () => {
          toast({
            intent: 'success',
            title: 'GitHub disconnected',
            description: 'We dropped your stored credentials. Reconnect anytime to fork starters or wire repos.',
          })
          confirm.onClose()
        },
        onError: (err) => {
          toast({
            intent: 'danger',
            title: 'Could not disconnect GitHub',
            description: err instanceof Error ? err.message : 'Try again in a moment.',
          })
        },
      },
    )
  }

  return (
    <>
      <Surface tone="paper" size="md">
        <Flex align="center" justify="space-between" gap="md" wrap="wrap">
          <Flex align="center" gap="md" flex={1} minW={0}>
            <Avatar
              size="md"
              name={connection.github_username}
              src={connection.github_avatar_url || undefined}
              flexShrink={0}
            />
            <Flex direction="column" gap="xs" minW={0}>
              <Flex align="center" gap="sm" wrap="wrap">
                <Text fontSize="14px" color="ink" fontWeight={500}>
                  @{connection.github_username}
                </Text>
                <Badge intent="success" size="sm">
                  Connected
                </Badge>
              </Flex>
              <UiLink
                href={`https://github.com/${connection.github_username}`}
                isExternal
                fontSize="12.5px"
                color="ink.muted"
                _hover={{ color: 'accent' }}
              >
                github.com/{connection.github_username}
              </UiLink>
            </Flex>
          </Flex>
          <Button variant="subtle" size="sm" onClick={confirm.onOpen}>
            Disconnect
          </Button>
        </Flex>
      </Surface>

      <ConfirmModal
        isOpen={confirm.isOpen}
        onClose={confirm.onClose}
        onConfirm={handleDisconnect}
        intent="danger"
        title="Disconnect GitHub?"
        description={`Your stored credentials are removed from ${BRAND_NAME}. Projects you've already wired stay set up, and the reviewer App stays installed on your repos. You'll need to reconnect to fork new starters or pick existing repos.`}
        confirmLabel="Disconnect"
        isLoading={disconnect.isPending}
      />
    </>
  )
}

function DisconnectedCard() {
  return (
    <Surface tone="paper" size="md">
      <Flex align="center" justify="space-between" gap="md" wrap="wrap">
        <Flex align="center" gap="md" flex={1} minW={0}>
          <Flex
            align="center"
            justify="center"
            boxSize="40px"
            borderRadius="full"
            bg="surface.subtle"
            color="ink.muted"
            flexShrink={0}
          >
            <Github size={18} aria-hidden />
          </Flex>
          <Flex direction="column" gap="xs" minW={0}>
            <Text fontSize="14px" color="ink" fontWeight={500}>
              GitHub isn't connected
            </Text>
            <Text fontSize="12.5px" color="ink.muted">
              Required to fork starters, link existing repos, and let {BRAND_NAME}
              open PRs on your behalf.
            </Text>
          </Flex>
        </Flex>
        <ConnectGithubButton />
      </Flex>
    </Surface>
  )
}

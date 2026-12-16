import type { ReactNode } from 'react'
import { Box, VStack } from '@chakra-ui/react'
import { Link } from 'react-router-dom'
import { Flex, Link as TextLink, Text } from '@blacksmith/ui-kit'
import { ConnectGithubButton } from '../connect-github-button'
import { SettingsPath } from '../settings'
import { GithubSignupHint } from './github-signup-hint'

/**
 * Shown to someone who has never connected GitHub.
 *
 * The picker used to fall through to the reconnect alert here, which
 * told a first-time apprentice their connection had gone stale when
 * they had never made one.
 */
export function GithubConnectPrompt() {
  return (
    <Prompt label="Connect GitHub" help={<GithubSignupHint />}>
      Connect your GitHub account and we&apos;ll show the repositories you can build in. You stay in control of what we
      can reach.
    </Prompt>
  )
}

/**
 * Shown when the list itself fails — usually a stale OAuth token that
 * still looks connected on our side, which no amount of retrying the
 * list will fix.
 *
 * The fix is the button that is already here. This used to be a
 * three-paragraph warning ending in "Open integrations settings",
 * which sent somebody out of the picker they were halfway through to
 * find, on another page, the same reconnect they could have pressed
 * where they stood.
 *
 * The settings link stays as a quiet second line, because re-running
 * OAuth reissues the token but does not always repair a GitHub App
 * installation that lost access — and disconnecting first is the fix
 * for that one.
 */
export function GithubReconnectPrompt() {
  return (
    <Prompt
      label="Reconnect GitHub"
      help={
        <>
          Still nothing after reconnecting?{' '}
          <TextLink {...({ as: Link, to: SettingsPath.Integrations } as object)} color="accent.text" fontWeight={600}>
            Disconnect and reconnect in settings
          </TextLink>
          .
        </>
      }
    >
      We can&apos;t reach your GitHub — the token has expired, or the App lost access. Reconnect and the list refreshes
      on its own.
    </Prompt>
  )
}

/** One shape for both states. They differ in a sentence and a verb;
 *  written twice they drifted on which one offered a button at all. */
function Prompt({
  label,
  help,
  children,
}: {
  label: string
  /** Quiet line under the button, for the case the button can't fix. */
  help?: ReactNode
  children: ReactNode
}) {
  return (
    <VStack align="stretch" spacing="md">
      <Text variant="muted">{children}</Text>
      <Flex justify="flex-start">
        <ConnectGithubButton label={label} size="md" showError />
      </Flex>
      {help && (
        <Box fontSize="12px" color="ink.faint">
          {help}
        </Box>
      )}
    </VStack>
  )
}

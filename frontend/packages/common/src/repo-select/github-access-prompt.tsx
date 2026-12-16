import { Github } from 'lucide-react'
import { Flex, VStack } from '@chakra-ui/react'
import { Alert, Button, Link, Text } from '@blacksmith/ui-kit'

interface GithubAccessPromptProps {
  /** GitHub's install page for our App. Blank when no App is
   *  configured, which is when this offers the manual route alone. */
  installUrl: string
  /** Whose account it would be created on, for the manual route. */
  owner: string
  onRecheck: () => void
  isChecking: boolean
  /** What the grant is for, in the words of wherever this is
   *  standing. The default is the repository step, which is where
   *  people meet it. */
  description?: string
}

/**
 * The second grant, asked for at the moment it is needed.
 *
 * Connecting GitHub authorises us to act as them. It does not give us
 * anything to act *with*: the token a connection yields carries the
 * permissions of the App's installations and nothing else, so on an
 * account where Blacksmith is not installed, creating a repository
 * comes back refused however many times they try it.
 *
 * This used to read "Blacksmith hasn't been granted permission to
 * create repositories — create one on GitHub and it will appear in
 * your list", which is true, unfixable from where they stood, and
 * asks them to do by hand the one thing the step exists to do for
 * them. The grant is one click; the page just never offered it.
 *
 * Nothing comes back to tell us they are done, as the install lands on
 * GitHub's own page. The answer is read again when they come back to
 * this tab; `I've done it` is for a window that never lost focus.
 */
const DEFAULT_DESCRIPTION =
  'GitHub asks for this separately: install Blacksmith Experience on ' +
  'your account so it can create the repository. Come back here when ' +
  'you have, and this step carries on by itself.'

export function GithubAccessPrompt({
  installUrl,
  owner,
  onRecheck,
  isChecking,
  description = DEFAULT_DESCRIPTION,
}: GithubAccessPromptProps) {
  return (
    <Alert intent="warning" title="One more step on GitHub">
      <VStack align="stretch" spacing="sm">
        <Text fontSize="13px" lineHeight="1.55">
          {description}
        </Text>
        <Flex gap="sm" align="center" wrap="wrap">
          {installUrl && (
            <>
              <Button
                as={Link}
                href={installUrl}
                isExternal
                variant="secondary"
                size="sm"
                leftIcon={<Github size={13} aria-hidden />}
              >
                Install on GitHub
              </Button>
              <Button variant="ghost" size="sm" onClick={onRecheck} isLoading={isChecking} loadingText="Checking">
                I&apos;ve done it
              </Button>
            </>
          )}
          {/* The way out for somebody whose account will not take the
              App at all. Quietest of the three, because it is the one
              that leaves with work still to do. */}
          <Link href="https://github.com/new" isExternal fontSize="12.5px" color="ink.muted" _hover={{ color: 'ink' }}>
            {owner ? 'Or make one yourself' : 'Create one on GitHub'}
          </Link>
        </Flex>
      </VStack>
    </Alert>
  )
}

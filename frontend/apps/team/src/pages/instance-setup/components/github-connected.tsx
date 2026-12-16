import { ExternalLink } from 'lucide-react'
import { Alert, Button, Flex, Link } from '@blacksmith/ui-kit'

interface Props {
  appSlug: string
  installUrl: string
  onDone: () => void
}

/** The App is made: install it on the repositories it should see, then go on. */
export function GithubConnected({ appSlug, installUrl, onDone }: Props) {
  return (
    <Flex direction="column" gap="md">
      <Alert intent="success" title={`GitHub made the App ${appSlug}.`}>
        Install it on the repositories Blacksmith Studio should work in. Projects can also ask for more later.
      </Alert>
      <Flex justify="flex-end" gap="sm">
        {installUrl && (
          <Button
            as={Link}
            href={installUrl}
            isExternal
            variant="secondary"
            rightIcon={<ExternalLink size={14} aria-hidden />}
          >
            Pick repositories
          </Button>
        )}
        <Button variant="primary" onClick={onDone}>
          Continue
        </Button>
      </Flex>
    </Flex>
  )
}

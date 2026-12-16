import { VStack } from '@chakra-ui/react'
import { Github } from 'lucide-react'
import { Alert, Button, Flex, Skeleton, TextField } from '@blacksmith/ui-kit'
import { useGithubStep } from '../hooks'
import { GITHUB_ACCOUNTS } from '../utils'
import { ChoiceRows } from './choice-rows'
import { GithubConnected } from './github-connected'
import { StepActions } from './step-actions'
import { StepHeading } from './step-heading'

interface Props {
  code: string
  index: number
  onDone: () => void
  onBack?: () => void
}

/** Connecting GitHub: GitHub makes the App with our permissions and webhook, in the owner's account or organisation. */
export function GithubStep({ code, index, onDone, onBack }: Props) {
  const github = useGithubStep(code)
  return (
    <VStack align="stretch" spacing="xl">
      <StepHeading
        index={index}
        title="GitHub"
        isOptional
        description="GitHub makes an App for this instance, with the permissions it needs and its webhook filled in. You then pick the repositories it can see. You can skip this and connect it later."
      />
      {github.isReturning ? (
        <Skeleton h="120px" borderRadius="xl" />
      ) : github.appSlug ? (
        <GithubConnected appSlug={github.appSlug} installUrl={github.installUrl} onDone={onDone} />
      ) : (
        <Flex as="form" direction="column" gap="md" onSubmit={github.submit}>
          <ChoiceRows
            label="Where GitHub makes the App"
            choices={GITHUB_ACCOUNTS}
            value={github.account}
            onChange={github.setAccount}
          >
            {github.account === 'organization' && (
              <TextField
                label="Organisation"
                helper="Its name on GitHub, as in github.com/acme-inc."
                value={github.organization}
                onChange={(event) => github.setOrganization(event.target.value)}
                isRequired
              />
            )}
          </ChoiceRows>
          {github.error && <Alert intent="danger">{github.error}</Alert>}
          <StepActions onBack={onBack}>
            <Button variant="subtle" onClick={onDone}>
              Skip for now
            </Button>
            <Button
              type="submit"
              variant="primary"
              leftIcon={<Github size={14} aria-hidden />}
              isLoading={github.isLeaving}
            >
              Make the App on GitHub
            </Button>
          </StepActions>
        </Flex>
      )}
    </VStack>
  )
}

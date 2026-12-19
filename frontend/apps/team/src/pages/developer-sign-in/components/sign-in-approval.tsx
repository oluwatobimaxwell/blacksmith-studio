import { Alert, Button, Flex, SelectField, Text } from '@blacksmith/ui-kit'
import type { DeveloperSignIn, DeveloperWorkspace } from '@blacksmith/api'
import { SignInNotice } from './sign-in-notice'

interface SignInApprovalProps {
  signIn: DeveloperSignIn
  workspaces: DeveloperWorkspace[]
  workspace: string
  onChooseWorkspace: (id: string) => void
  failed: string
  isDeciding: boolean
  onApprove: () => void
  onDeny: () => void
}

export function SignInApproval({
  signIn,
  workspaces,
  workspace,
  onChooseWorkspace,
  failed,
  isDeciding,
  onApprove,
  onDeny,
}: SignInApprovalProps) {
  return (
    <Flex direction="column" gap="lg" w="full">
      <SignInNotice title={`Sign in the apps CLI on ${signIn.name}?`}>
        Check that your terminal shows this code. The CLI can then upload and add apps in the workspace you pick, as
        you. It can do nothing else.
      </SignInNotice>

      <Text variant="mono" fontSize="2xl" letterSpacing="widest" textAlign="center" w="full">
        {signIn.code}
      </Text>

      {workspaces.length === 0 ? (
        <Alert intent="warning" title="No workspace to sign in to">
          You can only sign in the CLI to a team workspace where you manage apps.
        </Alert>
      ) : (
        <SelectField
          label="Workspace"
          helper="The CLI can only manage apps here."
          value={workspace}
          onChange={(event) => onChooseWorkspace(event.target.value)}
        >
          {workspaces.map((each) => (
            <option key={each.id} value={each.id}>
              {each.name}
            </option>
          ))}
        </SelectField>
      )}

      {failed && (
        <Alert intent="danger" title="That didn't work">
          {failed}
        </Alert>
      )}

      <Flex gap="sm" w="full">
        <Button variant="primary" flex={1} onClick={onApprove} isLoading={isDeciding} isDisabled={!workspace}>
          Approve
        </Button>
        <Button variant="subtle" onClick={onDeny} isDisabled={isDeciding}>
          Deny
        </Button>
      </Flex>
    </Flex>
  )
}

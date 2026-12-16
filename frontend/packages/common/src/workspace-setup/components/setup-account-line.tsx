import { Flex } from '@chakra-ui/react'
import { Button, Text } from '@blacksmith/ui-kit'
import { SignOutDialog } from '../../sign-out/sign-out-dialog'
import { useSetupSignOut } from '../hooks'

/** Who is signed in, and signing out: under the setup form, for someone
 *  in the wrong account or not ready to set one up. */
export function SetupAccountLine() {
  const account = useSetupSignOut()
  return (
    <Flex justify="space-between" align="center" gap="md">
      <Text variant="muted" fontSize="13px" noOfLines={1}>
        {account.email && `Signed in as ${account.email}`}
      </Text>
      <Button variant="subtle" size="sm" onClick={account.ask}>
        Sign out
      </Button>
      <SignOutDialog {...account.dialog} />
    </Flex>
  )
}

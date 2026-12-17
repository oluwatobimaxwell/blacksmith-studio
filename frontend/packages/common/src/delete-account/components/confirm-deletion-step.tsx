import { Box, ListItem, UnorderedList } from '@chakra-ui/react'
import { Alert, Flex, Text, TextField } from '@blacksmith/ui-kit'
import type { DeleteAccount } from '../hooks/use-delete-account'
import { withGraceDays } from '../utils/with-grace-days'

/** What deleting does, then their email typed to show they mean it. */
export function ConfirmDeletionStep({
  account,
  consequences,
}: {
  account: DeleteAccount
  consequences: readonly string[]
}) {
  return (
    <Flex direction="column" gap="lg">
      <Alert intent="warning" title="What happens next">
        <Box as={UnorderedList} spacing="xs" ml="md" mt="xs">
          {withGraceDays(consequences, account.graceDays).map((line) => (
            <ListItem key={line} fontSize="13.5px">
              {line}
            </ListItem>
          ))}
        </Box>
      </Alert>
      <TextField
        label="Type your email to confirm"
        placeholder={account.email}
        autoComplete="off"
        {...account.form.register('confirmEmail')}
      />
      <Text variant="muted" fontSize="12.5px">
        You sign in with {account.email}.
      </Text>
    </Flex>
  )
}

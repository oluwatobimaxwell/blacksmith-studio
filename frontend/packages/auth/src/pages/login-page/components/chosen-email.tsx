import { Button, Flex, Text } from '@ui-kit/atoms'

interface ChosenEmailProps {
  email: string
  onChange: () => void
}

/** The address being signed in as, once given, with the way back to give another. */
export function ChosenEmail({ email, onChange }: ChosenEmailProps) {
  return (
    <Flex
      align="center"
      justify="space-between"
      gap="sm"
      px="md"
      py="sm"
      borderWidth="1px"
      borderColor="border.subtle"
      borderRadius="md"
    >
      <Text fontSize="sm" noOfLines={1}>
        {email}
      </Text>
      <Button variant="subtle" size="xs" onClick={onChange}>
        Change
      </Button>
    </Flex>
  )
}

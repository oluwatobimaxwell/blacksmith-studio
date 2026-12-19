import { Flex, Heading, Text } from '@blacksmith/ui-kit'

interface SignInNoticeProps {
  title: string
  children: string
}

/** The heading of the sign-in page, whatever it shows: what is asked, or where the sign-in stands. */
export function SignInNotice({ title, children }: SignInNoticeProps) {
  return (
    <Flex direction="column" gap="xs">
      <Text variant="eyebrow" color="ink.muted">
        Apps CLI
      </Text>
      <Heading size="xl" lineHeight="1.15">
        {title}
      </Heading>
      <Text variant="muted">{children}</Text>
    </Flex>
  )
}

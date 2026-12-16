import { Mail } from 'lucide-react'
import { Alert, Button, Flex, Page, Text } from '@blacksmith/ui-kit'
import { BRAND_NAME } from '@/shared/brand'

const TITLE = 'Danger zone'
const DESCRIPTION = "Account-level actions that can't be undone from the app."

const SUPPORT_EMAIL = 'hello@blacksmithexp.dev'

export default function DangerSection() {
  return (
    <Page title={TITLE} description={DESCRIPTION}>
      <Flex direction="column" gap="lg">
        <Alert intent="warning">
          Deleting your account removes every project, sprint, and conversation you own. Take a beat before you reach
          out.
        </Alert>

        <Flex align="flex-start" justify="space-between" gap="md">
          <Flex direction="column" align="flex-start" gap="xs" flex={1} minW={0}>
            <Text variant="eyebrow">Delete account</Text>
            <Text fontSize="13px" color="ink.muted">
              We don't run account deletion from the app yet — email the team and we'll wipe everything tied to your
              address within one business day.
            </Text>
          </Flex>
          <Button
            variant="subtle"
            size="sm"
            leftIcon={<Mail size={13} />}
            onClick={() => {
              window.location.href = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(`Delete my ${BRAND_NAME} account`)}`
            }}
          >
            Email support
          </Button>
        </Flex>
      </Flex>
    </Page>
  )
}

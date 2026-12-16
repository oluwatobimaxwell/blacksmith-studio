import { Flex, Page, PasswordField, SettingsSaveBar } from '@blacksmith/ui-kit'
import { usePasswordForm } from './hooks/use-password-form'

const TITLE = 'Security'
const DESCRIPTION = 'Update the password you use to sign in. Eight characters or more.'

export default function SecuritySection() {
  const form = usePasswordForm()

  return (
    <Page
      title={TITLE}
      description={DESCRIPTION}
      footer={
        <SettingsSaveBar
          isDirty={form.isDirty}
          isValid={form.isValid}
          isSubmitting={form.isSubmitting}
          onSave={form.submit}
          onDiscard={form.discard}
          saveLabel="Update password"
        />
      }
    >
      <Flex
        as="form"
        direction="column"
        gap="md"
        maxW="440px"
        onSubmit={(e) => {
          e.preventDefault()
          form.submit()
        }}
      >
        <PasswordField
          label="Current password"
          autoComplete="current-password"
          isRequired
          error={form.errors.old_password}
          {...form.register('old_password')}
        />
        <PasswordField
          label="New password"
          autoComplete="new-password"
          isRequired
          error={form.errors.new_password}
          {...form.register('new_password')}
        />
        <PasswordField
          label="Confirm new password"
          autoComplete="new-password"
          isRequired
          error={form.errors.confirm_password}
          {...form.register('confirm_password')}
        />
      </Flex>
    </Page>
  )
}

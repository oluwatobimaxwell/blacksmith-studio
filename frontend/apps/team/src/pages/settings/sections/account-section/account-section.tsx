import { UserCircle } from 'lucide-react'
import { DescriptionList, EmptyState, Flex, Page, SettingsSaveBar, Text, TextField } from '@blacksmith/ui-kit'
import type { User } from '@blacksmith/api'
import { useMe } from '@/api/hooks/auth'
import { useAccountForm } from './hooks/use-account-form'

const TITLE = 'Account'
const DESCRIPTION = 'Your name and contact details. Email and the date you joined are locked.'

export default function AccountSection() {
  const { data: user, isLoading, isError } = useMe()

  if (isError || !user) {
    return (
      <Page title={TITLE} description={DESCRIPTION}>
        <Flex py="lg">
          <EmptyState
            icon={<UserCircle size={24} strokeWidth={1.5} />}
            title="Couldn't load your account"
            description="Refresh the page or try again in a moment."
          />
        </Flex>
      </Page>
    )
  }

  if (isLoading) {
    return <Page title={TITLE} description={DESCRIPTION} isLoading />
  }

  return <AccountContent user={user} />
}

function AccountContent({ user }: { user: User }) {
  const form = useAccountForm({ user })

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
        />
      }
    >
      <Flex direction="column" gap="lg">
        <Flex
          as="form"
          direction="column"
          gap="md"
          onSubmit={(e) => {
            e.preventDefault()
            form.submit()
          }}
        >
          <Flex gap="md" wrap="wrap">
            <Flex flex={1} minW="220px">
              <TextField
                label="First name"
                isRequired
                error={form.errors.first_name}
                {...form.register('first_name')}
              />
            </Flex>
            <Flex flex={1} minW="220px">
              <TextField label="Last name" error={form.errors.last_name} {...form.register('last_name')} />
            </Flex>
          </Flex>
        </Flex>

        <Flex direction="column" gap="sm" pt="sm">
          <Text variant="eyebrow">Account details</Text>
          <DescriptionList
            items={[
              {
                label: 'Email',
                value: (
                  <Text fontSize="13px" color="ink" fontFamily="mono">
                    {user.email}
                  </Text>
                ),
              },
              {
                label: 'Joined',
                value: (
                  <Text fontSize="13px" color="ink">
                    {user.date_joined
                      ? new Date(user.date_joined).toLocaleDateString(undefined, {
                          month: 'long',
                          day: 'numeric',
                          year: 'numeric',
                        })
                      : '—'}
                  </Text>
                ),
              },
            ]}
          />
        </Flex>
      </Flex>
    </Page>
  )
}

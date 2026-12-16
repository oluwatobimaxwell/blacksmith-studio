import { Button, Card, Flex, Heading, Text, TextField } from '@blacksmith/ui-kit'
import { Building2 } from 'lucide-react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { z } from 'zod'

const schema = z.object({
  name: z.string().trim().min(2, 'Give your organisation a name.'),
  billingEmail: z.string().trim().email('Enter a valid billing email.'),
})

type CreateOrgInput = z.infer<typeof schema>

interface Props {
  onCreate: (name: string, billingEmail: string) => void
  isCreating?: boolean
  defaultBillingEmail?: string
}

/** First-run state — the user has no team organisation yet. */
export function CreateOrgCard({ onCreate, isCreating, defaultBillingEmail = '' }: Props) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CreateOrgInput>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', billingEmail: defaultBillingEmail },
  })

  const onSubmit = handleSubmit(({ name, billingEmail }) => {
    onCreate(name.trim(), billingEmail.trim())
  })

  return (
    <Card p="lg" maxW="560px">
      <form onSubmit={onSubmit} noValidate>
        <Flex direction="column" gap="md">
          <Flex align="center" gap="sm">
            <Building2 size={18} aria-hidden />
            <Heading size="md">Create your organisation</Heading>
          </Flex>
          <Text variant="muted">
            An organisation is the home for your team: invite people once, then assign them to any of your projects. The
            organisation carries the team plan and pays for members' usage on team projects.
          </Text>
          <TextField
            label="Organisation name"
            placeholder="Forge Collective"
            isRequired
            error={errors.name?.message}
            {...register('name')}
          />
          <TextField
            label="Billing email"
            type="email"
            placeholder="billing@yourteam.dev"
            isRequired
            error={errors.billingEmail?.message}
            {...register('billingEmail')}
          />
          <Button type="submit" variant="primary" alignSelf="flex-end" isLoading={isCreating}>
            Create organisation
          </Button>
        </Flex>
      </form>
    </Card>
  )
}

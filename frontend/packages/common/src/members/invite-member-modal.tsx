import { Button, Dialog, Flex, Text, TextField } from '@blacksmith/ui-kit'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { z } from 'zod'

export interface InviteMemberModalProps {
  isOpen: boolean
  onClose: () => void
  /** Fires with a validated email. The caller owns the mutation and
   *  closes the modal on success. */
  onInvite: (email: string) => void
  isSubmitting?: boolean
  description?: string
}

const FORM_ID = 'shared-invite-member-form'

const schema = z.object({
  email: z.string().trim().email('Enter a valid email address.'),
})

type InviteInput = z.infer<typeof schema>

/**
 * Email-invite dialog shared by every "add someone to the org"
 * surface. Presentational — submit is delegated to the caller.
 */
export function InviteMemberModal({
  isOpen,
  onClose,
  onInvite,
  isSubmitting,
  description = "They'll get an email with a link to join your organisation.",
}: InviteMemberModalProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<InviteInput>({
    resolver: zodResolver(schema),
    defaultValues: { email: '' },
  })

  const handleClose = () => {
    reset()
    onClose()
  }

  const onSubmit = handleSubmit(({ email }) => {
    onInvite(email.trim())
  })

  return (
    <Dialog
      isOpen={isOpen}
      onClose={handleClose}
      title="Invite a member"
      footer={
        <Flex gap="sm">
          <Button variant="subtle" onClick={handleClose} type="button">
            Cancel
          </Button>
          <Button variant="primary" type="submit" form={FORM_ID} isLoading={isSubmitting}>
            Send invite
          </Button>
        </Flex>
      }
    >
      <form id={FORM_ID} onSubmit={onSubmit} noValidate>
        <Flex direction="column" gap="md">
          <Text variant="muted" fontSize="sm">
            {description}
          </Text>
          <TextField
            label="Email"
            type="email"
            placeholder="alex@example.com"
            isRequired
            autoFocus
            error={errors.email?.message}
            {...register('email')}
          />
        </Flex>
      </form>
    </Dialog>
  )
}

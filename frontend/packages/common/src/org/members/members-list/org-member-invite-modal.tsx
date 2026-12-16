import { Button, Dialog, Flex, SelectField, Text, TextField } from '@blacksmith/ui-kit'
import type { InviteRoleOption } from './invite-role-option'
import { useInviteMemberForm } from './use-invite-member-form'

export interface OrgMemberInviteModalProps {
  isOpen: boolean
  onClose: () => void
  orgId: string
  /** The roles the invite may give; none hides the choice. */
  roles?: readonly InviteRoleOption[]
}

const FORM_ID = 'shared-org-invite-member-form'

/**
 * Single-email invite dialog for the shared org members surface.
 * Owns its form + mutation via `useInviteMemberForm`.
 */
export function OrgMemberInviteModal({ isOpen, onClose, orgId, roles }: OrgMemberInviteModalProps) {
  const { register, errors, isSubmitting, onSubmit, reset } = useInviteMemberForm({ orgId, roles, onSuccess: onClose })

  const handleClose = () => {
    reset()
    onClose()
  }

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
            They'll get an email with a link to join the org. Bulk invites are also available from the invite menu.
          </Text>
          <TextField
            label="Email"
            type="email"
            placeholder="alex@example.com"
            isRequired
            autoFocus
            {...register('email')}
            error={errors.email?.message}
          />
          {roles && roles.length > 1 && (
            <SelectField label="Role" {...register('role')}>
              {roles.map((role) => (
                <option key={role.value} value={role.value}>
                  {role.label}
                </option>
              ))}
            </SelectField>
          )}
        </Flex>
      </form>
    </Dialog>
  )
}

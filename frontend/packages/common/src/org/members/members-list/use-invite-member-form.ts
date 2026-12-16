import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { useToast } from '@blacksmith/ui-kit'
import {
  organizationsEnrollmentsInviteCreateMutation,
  organizationsEnrollmentsListQueryKey,
  parseApiError,
  useApiMutation,
} from '@blacksmith/api'
import type { InviteRoleOption } from './invite-role-option'

const schema = z.object({
  email: z.string().email('That doesn’t look like an email.'),
  role: z.enum(['admin', 'billing', 'member']).optional(),
})

type InviteInput = z.infer<typeof schema>

export interface UseInviteMemberFormOptions {
  orgId: string
  /** The roles the invite may give, first the default; none for a workspace without roles. */
  roles?: readonly InviteRoleOption[]
  /** Fires after a successful invite — usually closes the modal. */
  onSuccess: () => void
}

/** Form + mutation for the invite-member modal; a failure toasts. */
export function useInviteMemberForm({ orgId, roles, onSuccess }: UseInviteMemberFormOptions) {
  const defaults = { email: '', role: roles?.[0]?.value }
  const form = useForm<InviteInput>({
    resolver: zodResolver(schema),
    defaultValues: defaults,
  })
  const mutation = useApiMutation({
    ...organizationsEnrollmentsInviteCreateMutation(),
    invalidateKeys: [organizationsEnrollmentsListQueryKey({ path: { org_id: orgId } })],
  })
  const toast = useToast()
  const onSubmit = form.handleSubmit(({ email, role }) => {
    mutation.mutate(
      { path: { org_id: orgId }, body: { email, role } },
      {
        onSuccess: () => {
          toast({
            intent: 'success',
            title: 'Invite sent',
            description: `${email} will get the link by email.`,
          })
          form.reset(defaults)
          onSuccess()
        },
        onError: (err) => {
          const parsed = parseApiError(err)
          toast({
            intent: 'danger',
            title: "Couldn't send the invite",
            description: parsed.message,
          })
        },
      },
    )
  })

  return {
    register: form.register,
    errors: form.formState.errors,
    isSubmitting: form.formState.isSubmitting || mutation.isPending,
    onSubmit,
    reset: () => form.reset(defaults),
  }
}

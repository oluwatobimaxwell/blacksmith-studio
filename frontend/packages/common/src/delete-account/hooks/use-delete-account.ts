import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { parseApiError, type AccountDeletionRequestReasonEnum } from '@blacksmith/api'
import { AuthPath, useAuth } from '@blacksmith/auth'
import { useAccountDeletion, useMe, useRequestAccountDeletion } from '../../queries/auth'
import { useDisclosure, useToast } from '@blacksmith/ui-kit'
import { deleteAccountSchema, EMPTY_DELETE_ACCOUNT } from '../utils/delete-account-schema'
import { deletionScheduledToast } from '../utils/deletion-scheduled-toast'

export type DeleteAccountStep = 'why' | 'confirm'

/** Deleting the account: why first, then what it does and their email typed to confirm. Once set, they are
 *  signed out, since signing back in is how they would keep the account. */
export function useDeleteAccount() {
  const dialog = useDisclosure()
  const [step, setStep] = useState<DeleteAccountStep>('why')
  const form = useForm({ resolver: zodResolver(deleteAccountSchema), defaultValues: EMPTY_DELETE_ACCOUNT })
  const status = useAccountDeletion()
  const request = useRequestAccountDeletion()
  const { data: me } = useMe()
  const { logout } = useAuth()
  const navigate = useNavigate()
  const toast = useToast()

  const email = me?.email ?? ''
  const typed = form.watch('confirmEmail')

  const close = () => {
    dialog.onClose()
    setStep('why')
    form.reset(EMPTY_DELETE_ACCOUNT)
  }

  const next = async () => {
    if (status.data && (await form.trigger(['reason', 'details']))) setStep('confirm')
  }

  const submit = form.handleSubmit(({ reason, details, confirmEmail }) =>
    request.mutate(
      {
        body: {
          reason: reason as AccountDeletionRequestReasonEnum,
          details: details.trim(),
          confirm_email: confirmEmail.trim(),
        },
      },
      {
        onSuccess: (result) => {
          toast(deletionScheduledToast(result.scheduled_for))
          logout.mutate(undefined, { onSettled: () => navigate(AuthPath.Login, { replace: true }) })
        },
        onError: (err) =>
          toast({ intent: 'danger', title: "Couldn't delete your account", description: parseApiError(err).message }),
      },
    ),
  )

  return {
    dialog: { ...dialog, onClose: close },
    step,
    form,
    reasons: status.data?.reasons ?? [],
    reasonsState: status.isPending ? ('loading' as const) : status.isError ? ('failed' as const) : ('ready' as const),
    retryReasons: () => void status.refetch(),
    graceDays: status.data?.grace_days ?? 14,
    email,
    canConfirm: !!email && typed.trim().toLowerCase() === email.toLowerCase(),
    isSending: request.isPending || logout.isPending,
    next,
    back: () => setStep('why'),
    submit,
  }
}

export type DeleteAccount = ReturnType<typeof useDeleteAccount>

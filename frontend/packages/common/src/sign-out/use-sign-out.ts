import { useNavigate } from 'react-router-dom'
import { AuthPath, useAuth } from '@blacksmith/auth'
import { useDisclosure } from '@blacksmith/ui-kit'

/** Signing out, asked first: `ask` opens the confirmation, and `dialog`
 *  is what `SignOutDialog` takes. Once out, the sign-in page. */
export function useSignOut() {
  const navigate = useNavigate()
  const { logout } = useAuth()
  const confirm = useDisclosure()
  return {
    ask: confirm.onOpen,
    dialog: {
      isOpen: confirm.isOpen,
      onClose: confirm.onClose,
      onConfirm: () => logout.mutate(undefined, { onSuccess: () => navigate(AuthPath.Login, { replace: true }) }),
      isLoading: logout.isPending,
    },
  }
}

export type SignOutDialogState = ReturnType<typeof useSignOut>['dialog']

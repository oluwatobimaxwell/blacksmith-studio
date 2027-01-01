import { forwardRef, type ReactNode } from 'react'
import { Box } from '@chakra-ui/react'
import { Avatar } from '@blacksmith/ui-kit'

interface AccountAvatarTriggerProps {
  email: string
  name?: string
  photoUrl?: string
  /** A mark on it, e.g. a dot when something in the workspace needs a manager. */
  badge?: ReactNode
}

/** A top bar's way into the account popup: your picture, or your initials. */
export const AccountAvatarTrigger = forwardRef<HTMLButtonElement, AccountAvatarTriggerProps>(
  function AccountAvatarTrigger({ email, name, photoUrl, badge, ...rest }, ref) {
    return (
      <Box
        ref={ref}
        as="button"
        type="button"
        aria-label={`Account — ${name || email}`}
        position="relative"
        display="inline-flex"
        borderRadius="full"
        _focusVisible={{ outline: 'none', boxShadow: 'focus' }}
        {...rest}
      >
        <Avatar size="sm" name={name || email} src={photoUrl} />
        {badge && (
          <Box position="absolute" top="-2px" right="-2px">
            {badge}
          </Box>
        )}
      </Box>
    )
  },
)
